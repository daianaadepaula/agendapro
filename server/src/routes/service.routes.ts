import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { createServiceSchema, updateServiceSchema, idParamSchema } from '@/schemas';

// =================
// Service Routes — CRUD for services (catalog)
// ADMIN can create/update; all authenticated users can read
// =================

export async function serviceRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // GET /api/services
  app.get('/', {
    schema: {
      response: {
        200: z.array(z.object({
          id: z.string(),
          name: z.string(),
          description: z.string().nullable(),
          durationMinutes: z.number(),
          price: z.any(),
          category: z.string().nullable(),
        })),
      },
      tags: ['Services'],
      summary: 'List all services',
    },
  }, async (_request, reply) => {
    const services = await prisma.service.findMany({
      orderBy: { name: 'asc' },
    });
    return reply.send(services);
  });

  // GET /api/services/:id
  app.get('/:id', {
    schema: {
      params: idParamSchema,
      response: {
        200: z.object({
          id: z.string(),
          name: z.string(),
          description: z.string().nullable(),
          durationMinutes: z.number(),
          price: z.any(),
          category: z.string().nullable(),
        }),
      },
      tags: ['Services'],
      summary: 'Get a service by ID',
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const service = await prisma.service.findUnique({ where: { id } });
    if (!service) {
      return reply.code(404).send({ error: 'Not Found', message: 'Service not found' } as any);
    }
    return reply.send(service);
  });

  // POST /api/services — ADMIN only
  app.post('/', {
    preHandler: fastify.requireRole('ADMIN'),
    schema: {
      body: createServiceSchema,
      response: {
        201: z.object({
          id: z.string(),
          name: z.string(),
          durationMinutes: z.number(),
          price: z.any(),
        }),
      },
      tags: ['Services'],
      summary: 'Create a new service (Admin only)',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { name, description, durationMinutes, price, category } = request.body;
    const service = await prisma.service.create({
      data: { name, description, durationMinutes, price, category },
    });
    return reply.code(201).send(service);
  });

  // PUT /api/services/:id — ADMIN only
  app.put('/:id', {
    preHandler: fastify.requireRole('ADMIN'),
    schema: {
      params: idParamSchema,
      body: updateServiceSchema,
      tags: ['Services'],
      summary: 'Update a service (Admin only)',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const existing = await prisma.service.findUnique({ where: { id } });
    if (!existing) {
      return reply.code(404).send({ error: 'Not Found', message: 'Service not found' });
    }
    const updated = await prisma.service.update({
      where: { id },
      data: request.body,
    });
    return reply.send(updated);
  });

  // DELETE /api/services/:id — ADMIN only
  app.delete('/:id', {
    preHandler: fastify.requireRole('ADMIN'),
    schema: {
      params: idParamSchema,
      tags: ['Services'],
      summary: 'Delete a service (Admin only)',
      security: [{ bearerAuth: [] }],
    },
  }, async (request, reply) => {
    const { id } = request.params;
    try {
      await prisma.service.delete({ where: { id } });
      return reply.code(204).send();
    } catch {
      return reply.code(404).send({ error: 'Not Found', message: 'Service not found' });
    }
  });
}
