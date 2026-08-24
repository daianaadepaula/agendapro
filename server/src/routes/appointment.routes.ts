import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { AppointmentService, ServiceError } from '@/services/AppointmentService';
import { prisma } from '@/lib/prisma';
import { createAppointmentSchema, updateAppointmentStatusSchema, appointmentQuerySchema, idParamSchema } from '@/schemas';

// =================
// Appointment Routes — create, list, update status, cancel
// CLIENT creates appointments, PROVIDER/ADMIN manage status
// =================

export async function appointmentRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // POST /api/appointments — CLIENT or ADMIN
  app.post('/', {
    preHandler: fastify.requireRole('CLIENT', 'ADMIN'),
    schema: {
      body: createAppointmentSchema,
      response: {
        201: z.object({
          id: z.string(),
          date: z.string(),
          startTime: z.string(),
          endTime: z.string(),
          status: z.string(),
        }),
      },
      tags: ['Appointments'],
      summary: 'Create a new appointment (Client)',
      description:
        'Creates an appointment with double-booking prevention. ' +
        'Validates provider working hours, blocked slots, and existing appointment overlaps. ' +
        'Conflict detection: existing.startTime < new.endTime AND existing.endTime > new.startTime',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    try {
      const userId = request.user.sub;
      const { providerId, serviceId, date, startTime, notes } = request.body;

      const appointment = await AppointmentService.createAppointment({
        clientId: userId,
        providerId,
        serviceId,
        date,
        startTime,
        notes,
      });

      return reply.code(201).send(appointment);
    } catch (error) {
      if (error instanceof ServiceError) {
        return reply.code(error.statusCode).send({
          error: error.statusCode === 409 ? 'Conflict' : 'Bad Request',
          message: error.message,
        } as any);
      }
      throw error;
    }
  });

  // GET /api/appointments — role-filtered
  app.get('/', {
    preHandler: fastify.authenticate,
    schema: {
      querystring: appointmentQuerySchema,
      tags: ['Appointments'],
      summary: 'List appointments (role-filtered)',
      description:
        'CLIENT sees only their own appointments. PROVIDER sees appointments assigned to them. ' +
        'ADMIN sees all appointments. Supports filtering by date and status.',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { role, sub } = request.user;
    const { date, status } = request.query;
    const filters = { date, status };

    let appointments;
    if (role === 'CLIENT') {
      appointments = await AppointmentService.getAppointmentsByClient(sub, filters);
    } else if (role === 'PROVIDER') {
      const provider = await prisma.provider.findUnique({ where: { userId: sub } });
      if (!provider) {
        return reply.send([]);
      }
      appointments = await AppointmentService.getAppointmentsByProvider(provider.id, filters);
    } else {
      appointments = await AppointmentService.getAllAppointments(filters);
    }

    return reply.send(appointments);
  });

  // GET /api/appointments/:id
  app.get('/:id', {
    preHandler: fastify.authenticate,
    schema: {
      params: idParamSchema,
      tags: ['Appointments'],
      summary: 'Get an appointment by ID',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const appointment = await AppointmentService.getAppointmentById(id);
    if (!appointment) {
      return reply.code(404).send({ error: 'Not Found', message: 'Appointment not found' });
    }

    // Ownership check: clients can only see their own
    if (request.user.role === 'CLIENT' && appointment.clientId !== request.user.sub) {
      return reply.code(403).send({ error: 'Forbidden', message: 'Not your appointment' });
    }

    return reply.send(appointment);
  });

  // PATCH /api/appointments/:id/status
  app.patch('/:id/status', {
    preHandler: fastify.requireRole('CLIENT', 'PROVIDER', 'ADMIN'),
    schema: {
      params: idParamSchema,
      body: updateAppointmentStatusSchema,
      tags: ['Appointments'],
      summary: 'Update appointment status',
      description:
        'Updates the status of an appointment. ' +
        'CONFIRMED/COMPLETED: PROVIDER or ADMIN only. ' +
        'CANCELLED: any role (with restrictions on completed/cancelled). ' +
        'When confirming, re-checks for double-booking conflicts.',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { status } = request.body;

    try {
      const updated = await AppointmentService.updateStatus(id, status, request.user.role);
      return reply.send(updated);
    } catch (error) {
      if (error instanceof ServiceError) {
        return reply.code(error.statusCode).send({
          error: error.statusCode === 403 ? 'Forbidden' : 'Bad Request',
          message: error.message,
        });
      }
      throw error;
    }
  });
}
