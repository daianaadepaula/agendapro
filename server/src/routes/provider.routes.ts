import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { availabilitySchema, setAvailabilitySchema, blockedSlotSchema, providerServiceSchema, idParamSchema } from '@/schemas';

// =================
// Provider Routes — profile, availability, blocked slots, service assignment
// =================

export async function providerRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // GET /api/providers — list all providers (authenticated)
  app.get('/', {
    preHandler: fastify.authenticate,
    schema: {
      tags: ['Providers'],
      summary: 'List all providers',
      security: [{ bearerAuth: [] }],
    },
  }, async (_request, reply) => {
    const providers = await prisma.provider.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        providerServices: { include: { service: true } },
        availabilities: true,
      },
    });
    return reply.send(providers);
  });

  // GET /api/providers/:id
  app.get('/:id', {
    preHandler: fastify.authenticate,
    schema: {
      params: idParamSchema,
      tags: ['Providers'],
      summary: 'Get a provider by ID',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const provider = await prisma.provider.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        providerServices: { include: { service: true } },
        availabilities: true,
        blockedSlots: true,
      },
    });
    if (!provider) {
      return reply.code(404).send({ error: 'Not Found', message: 'Provider not found' });
    }
    return reply.send(provider);
  });

  // GET /api/providers/:id/availability
  app.get('/:id/availability', {
    preHandler: fastify.authenticate,
    schema: {
      params: idParamSchema,
      tags: ['Providers'],
      summary: 'Get provider working hours and availability',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const availabilities = await prisma.availability.findMany({
      where: { providerId: id },
      orderBy: { dayOfWeek: 'asc' },
    });
    return reply.send(availabilities);
  });

  // PUT /api/providers/:id/availability — PROVIDER or ADMIN
  app.put('/:id/availability', {
    preHandler: fastify.requireRole('PROVIDER', 'ADMIN'),
    schema: {
      params: idParamSchema,
      body: setAvailabilitySchema,
      tags: ['Providers'],
      summary: 'Set provider working hours (replaces all)',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { availabilities } = request.body;

    const provider = await prisma.provider.findUnique({ where: { id } });
    if (!provider) {
      return reply.code(404).send({ error: 'Not Found', message: 'Provider not found' });
    }

    // Delete existing and create new in a transaction for atomicity
    await prisma.$transaction([
      prisma.availability.deleteMany({ where: { providerId: id } }),
      ...availabilities.map((a) =>
        prisma.availability.create({
          data: {
            providerId: id,
            dayOfWeek: a.dayOfWeek,
            startTime: a.startTime,
            endTime: a.endTime,
          },
        })
      ),
    ]);

    return reply.send({ message: 'Availability updated', count: availabilities.length });
  });

  // POST /api/providers/:id/blocked-slots — PROVIDER or ADMIN
  app.post('/:id/blocked-slots', {
    preHandler: fastify.requireRole('PROVIDER', 'ADMIN'),
    schema: {
      params: idParamSchema,
      body: blockedSlotSchema,
      tags: ['Providers'],
      summary: 'Block a time slot for a provider',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { date, startTime, endTime, reason } = request.body;

    const provider = await prisma.provider.findUnique({ where: { id } });
    if (!provider) {
      return reply.code(404).send({ error: 'Not Found', message: 'Provider not found' });
    }

    const blocked = await prisma.blockedSlot.create({
      data: { providerId: id, date, startTime, endTime, reason },
    });
    return reply.code(201).send(blocked);
  });

  // DELETE /api/providers/:id/blocked-slots/:slotId
  app.delete('/:id/blocked-slots/:slotId', {
    preHandler: fastify.requireRole('PROVIDER', 'ADMIN'),
    schema: {
      params: z.object({
        id: z.string().uuid(),
        slotId: z.string().uuid(),
      }),
      tags: ['Providers'],
      summary: 'Remove a blocked slot',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { slotId } = request.params;
    try {
      await prisma.blockedSlot.delete({ where: { id: slotId } });
      return reply.code(204).send();
    } catch {
      return reply.code(404).send({ error: 'Not Found', message: 'Blocked slot not found' });
    }
  });

  // POST /api/providers/:id/services — assign a service to a provider
  app.post('/:id/services', {
    preHandler: fastify.requireRole('PROVIDER', 'ADMIN'),
    schema: {
      params: idParamSchema,
      body: providerServiceSchema,
      tags: ['Providers'],
      summary: 'Assign a service to a provider',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { serviceId } = request.body;

    try {
      const link = await prisma.providerService.create({
        data: { providerId: id, serviceId },
      });
      return reply.code(201).send(link);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Bad Request', message: 'Invalid input' });
      }
      return reply.code(409).send({ error: 'Conflict', message: 'Service already assigned or invalid IDs' });
    }
  });

  // GET /api/providers/:id/available-slots?date=YYYY-MM-DD&serviceId=...
  app.get('/:id/available-slots', {
    preHandler: fastify.authenticate,
    schema: {
      params: idParamSchema,
      querystring: z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        serviceId: z.string().uuid(),
      }),
      tags: ['Providers'],
      summary: 'Get available time slots for a provider on a date',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { date, serviceId } = request.query;

    const provider = await prisma.provider.findUnique({
      where: { id },
      include: {
        availabilities: true,
        providerServices: { where: { serviceId } },
      },
    });

    if (!provider) {
      return reply.code(404).send({ error: 'Not Found', message: 'Provider not found' });
    }

    if (provider.providerServices.length === 0) {
      return reply.code(400).send({ error: 'Bad Request', message: 'Provider does not offer this service' });
    }

    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service) {
      return reply.code(404).send({ error: 'Not Found', message: 'Service not found' });
    }

    const dayOfWeek = new Date(date + 'T00:00:00').getDay();
    const availability = provider.availabilities.find((a) => a.dayOfWeek === dayOfWeek);

    if (!availability) {
      return reply.send([]);
    }

    // Generate 30-min interval slots within working hours
    const [startH, startM] = availability.startTime.split(':').map(Number);
    const [endH, endM] = availability.endTime.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    const dayAppointments = await prisma.appointment.findMany({
      where: { providerId: id, date, status: { notIn: ['CANCELLED'] } },
    });

    const blockedSlots = await prisma.blockedSlot.findMany({
      where: { providerId: id, date },
    });

    const slots: { time: string; available: boolean }[] = [];
    let current = startMinutes;

    while (current + service.durationMinutes <= endMinutes) {
      const h = Math.floor(current / 60);
      const m = current % 60;
      const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const slotEnd = current + service.durationMinutes;

      const isBooked = dayAppointments.some((a) => {
        const [aH, aM] = a.startTime.split(':').map(Number);
        const [eH, eM] = a.endTime.split(':').map(Number);
        return current < (eH * 60 + eM) && slotEnd > (aH * 60 + aM);
      });

      const isBlocked = blockedSlots.some((b) => {
        const [bH, bM] = b.startTime.split(':').map(Number);
        const [beH, beM] = b.endTime.split(':').map(Number);
        return current < (beH * 60 + beM) && slotEnd > (bH * 60 + bM);
      });

      slots.push({ time, available: !isBooked && !isBlocked });
      current += 30;
    }

    return reply.send(slots);
  });
}
