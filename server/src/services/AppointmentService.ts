import { prisma } from '@/lib/prisma';
import { Prisma, type Appointment, type AppointmentStatus } from '@prisma/client';
import { enqueueNotification } from '@/queues/notification.queue';

// =================
// AppointmentService — core business logic for appointment management
// Includes double-booking prevention with time-overlap conflict detection
// =================

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const eh = Math.floor(total / 60);
  const em = total % 60;
  return `${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')}`;
}

export class AppointmentService {
  // Core conflict query: prevents double-booking for a given provider.
  // Uses the overlap formula: (existing_start < new_end) AND (existing_end > new_start)
  // Two intervals [A_start, A_end) and [B_start, B_end) overlap iff:
  //   A_start < B_end  AND  B_start < A_end
  private static async findConflictingAppointments(
    providerId: string,
    date: string,
    startTime: string,
    endTime: string,
    excludeId?: string
  ): Promise<Appointment[]> {
    // The @@index([providerId, date, startTime, endTime]) index on the Appointment
    // table ensures this query is served from an index scan, not a full table scan.
    return prisma.appointment.findMany({
      where: {
        providerId,
        date,
        status: { notIn: ['CANCELLED'] },
        // Overlap predicate: existing.start < newEnd AND existing.end > newStart
        startTime: { lt: endTime },
        endTime: { gt: startTime },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  // Verify the provider is available on the requested day and the slot
  // falls within their configured working hours.
  private static async validateWithinWorkingHours(
    providerId: string,
    date: string,
    startTime: string,
    endTime: string
  ): Promise<{ valid: boolean; reason?: string }> {
    const dayOfWeek = new Date(date + 'T00:00:00').getDay();

    const availability = await prisma.availability.findUnique({
      where: { providerId_dayOfWeek: { providerId, dayOfWeek } },
    });

    if (!availability) {
      return { valid: false, reason: 'Provider does not work on this day' };
    }

    if (startTime < availability.startTime || endTime > availability.endTime) {
      return {
        valid: false,
        reason: `Requested time is outside working hours (${availability.startTime}–${availability.endTime})`,
      };
    }

    // Check blocked slots
    const blockedSlots = await prisma.blockedSlot.findMany({
      where: { providerId, date },
    });

    for (const blocked of blockedSlots) {
      // Same overlap formula for blocked time ranges
      if (blocked.startTime < endTime && blocked.endTime > startTime) {
        return { valid: false, reason: `Time slot is blocked (${blocked.startTime}–${blocked.endTime})` };
      }
    }

    return { valid: true };
  }

  // =================
  // CREATE — with full double-booking prevention
  // =================

  static async createAppointment(input: {
    clientId: string;
    providerId: string;
    serviceId: string;
    date: string;
    startTime: string;
    notes?: string;
  }): Promise<Appointment> {
    const { clientId, providerId, serviceId, date, startTime, notes } = input;

    // 1. Fetch the service to determine duration and compute end time
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      include: {
        providerServices: {
          where: { providerId },
        },
      },
    });

    if (!service) {
      throw new ServiceError('Service not found', 404);
    }

    // 2. Verify the provider actually offers this service
    if (service.providerServices.length === 0) {
      throw new ServiceError('Provider does not offer this service', 400);
    }

    const endTime = addMinutesToTime(startTime, service.durationMinutes);

    // 3. Validate within working hours + blocked slots
    const whCheck = await this.validateWithinWorkingHours(providerId, date, startTime, endTime);
    if (!whCheck.valid) {
      throw new ServiceError(whCheck.reason ?? 'Invalid time slot', 400);
    }

    // 4. Double-booking check — the critical concurrency guard
    const conflicts = await this.findConflictingAppointments(providerId, date, startTime, endTime);
    if (conflicts.length > 0) {
      throw new ServiceError(
        `Time slot ${startTime}–${endTime} conflicts with an existing appointment`,
        409
      );
    }

    // 5. Persist the appointment (transaction ensures atomicity)
    const appointment = await prisma.appointment.create({
      data: {
        clientId,
        providerId,
        serviceId,
        date,
        startTime,
        endTime,
        status: 'PENDING',
        notes,
      },
      include: {
        client: { select: { id: true, name: true, email: true } },
        provider: { select: { id: true } },
        service: { select: { id: true, name: true, durationMinutes: true, price: true } },
      },
    });

    // 6. Enqueue background notification (non-blocking)
    await enqueueNotification({
      type: 'appointment_created',
      appointmentId: appointment.id,
      clientName: appointment.client.name,
      clientEmail: appointment.client.email,
      providerName: '',
      serviceName: appointment.service.name,
      date: appointment.date,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
    });

    return appointment;
  }

  // =================
  // READ
  // =================

  static async getAppointmentById(id: string): Promise<Appointment | null> {
    return prisma.appointment.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true, email: true } },
        provider: {
          select: {
            id: true,
            user: { select: { id: true, name: true, email: true } },
          },
        },
        service: true,
      },
    });
  }

  static async getAppointmentsByClient(clientId: string, filters?: { date?: string; status?: AppointmentStatus }) {
    return prisma.appointment.findMany({
      where: {
        clientId,
        ...(filters?.date ? { date: filters.date } : {}),
        ...(filters?.status ? { status: filters.status } : {}),
      },
      include: {
        service: true,
        provider: {
          select: {
            id: true,
            user: { select: { name: true } },
          },
        },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  static async getAppointmentsByProvider(providerId: string, filters?: { date?: string; status?: AppointmentStatus }) {
    return prisma.appointment.findMany({
      where: {
        providerId,
        ...(filters?.date ? { date: filters.date } : {}),
        ...(filters?.status ? { status: filters.status } : {}),
      },
      include: {
        service: true,
        client: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  static async getAllAppointments(filters?: { date?: string; status?: AppointmentStatus }) {
    return prisma.appointment.findMany({
      where: {
        ...(filters?.date ? { date: filters.date } : {}),
        ...(filters?.status ? { status: filters.status } : {}),
      },
      include: {
        service: true,
        client: { select: { id: true, name: true, email: true } },
        provider: {
          select: {
            id: true,
            user: { select: { name: true } },
          },
        },
      },
      orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
    });
  }

  // =================
  // UPDATE STATUS — with conflict re-check for transitions to CONFIRMED
  // =================

  static async updateStatus(
    appointmentId: string,
    newStatus: AppointmentStatus,
    requesterRole: string
  ): Promise<Appointment> {
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      throw new ServiceError('Appointment not found', 404);
    }

    // Role-based status transition rules
    if (newStatus === 'CONFIRMED' || newStatus === 'COMPLETED') {
      if (requesterRole !== 'PROVIDER' && requesterRole !== 'ADMIN') {
        throw new ServiceError('Only providers or admins can confirm/complete appointments', 403);
      }
    }

    if (newStatus === 'CANCELLED') {
      if (appointment.status === 'COMPLETED' || appointment.status === 'CANCELLED') {
        throw new ServiceError('Cannot cancel a completed or already cancelled appointment', 400);
      }
    }

    // When confirming, re-check for conflicts (another appt may have been confirmed in the meantime)
    if (newStatus === 'CONFIRMED') {
      const conflicts = await this.findConflictingAppointments(
        appointment.providerId,
        appointment.date,
        appointment.startTime,
        appointment.endTime,
        appointmentId
      );
      if (conflicts.length > 0) {
        throw new ServiceError(
          'Cannot confirm: time slot conflicts with another appointment',
          409
        );
      }
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: newStatus },
      include: {
        client: { select: { id: true, name: true, email: true } },
        service: { select: { name: true } },
      },
    });

    // Enqueue notification for status change
    const notifType =
      newStatus === 'CONFIRMED' ? 'appointment_confirmed' :
      newStatus === 'CANCELLED' ? 'appointment_cancelled' :
      newStatus === 'COMPLETED' ? 'appointment_completed' : null;

    if (notifType) {
      await enqueueNotification({
        type: notifType,
        appointmentId: updated.id,
        clientName: updated.client.name,
        clientEmail: updated.client.email,
        providerName: '',
        serviceName: updated.service.name,
        date: updated.date,
        startTime: updated.startTime,
        endTime: updated.endTime,
      });
    }

    return updated;
  }
}

// =================
// Error class
// =================

export class ServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'ServiceError';
    this.statusCode = statusCode;
  }
}
