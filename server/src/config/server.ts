import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { ZodTypeProvider, jsonSchemaTransform, serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { env } from '@/lib/env';
import { authPlugin } from '@/plugins/auth';
import { authRoutes } from '@/routes/auth.routes';
import { serviceRoutes } from '@/routes/service.routes';
import { providerRoutes } from '@/routes/provider.routes';
import { appointmentRoutes } from '@/routes/appointment.routes';

// =================
// Server configuration
// Registers: Zod Type Provider, CORS, Swagger, JWT, Cookie, all route plugins
// =================

export async function buildServer(): Promise<FastifyInstance> {
  const fastify = Fastify({
    logger: {
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
  });

  // --- Zod Type Provider integration ---
  // Enables request/response validation through Zod schemas,
  // auto-generates OpenAPI schemas from the Zod definitions.
  fastify.setValidatorCompiler(validatorCompiler);
  fastify.setSerializerCompiler(serializerCompiler);

  // --- CORS ---
  await fastify.register(cors, {
    origin: env.CORS_ORIGIN.split(','),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  // --- Swagger / OpenAPI 3.0 documentation ---
  await fastify.register(swagger, {
    transform: jsonSchemaTransform,
    openapi: {
      info: {
        title: 'AgendaPro API',
        description:
          'Backend for the Service Scheduling & Management System. ' +
          'Features JWT auth with refresh tokens (HttpOnly cookies), RBAC for CLIENT/PROVIDER/ADMIN, ' +
          'double-booking prevention, and async notifications via BullMQ.',
        version: '1.0.0',
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
      security: [{ bearerAuth: [] }],
    },
  });

  await fastify.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
  });

  // --- JWT + Cookie auth plugins ---
  await fastify.register(authPlugin);

  // --- Apply Zod type provider to the instance ---
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // --- Register route handlers ---
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(serviceRoutes, { prefix: '/api/services' });
  await app.register(providerRoutes, { prefix: '/api/providers' });
  await app.register(appointmentRoutes, { prefix: '/api/appointments' });

  // --- Health check ---
  app.get('/health', {
    schema: {
      tags: ['Health'],
      summary: 'Health check endpoint',
    },
  }, async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // --- Global error handler ---
  app.setErrorHandler((error, request, reply) => {
    request.log.error(error);
    const statusCode = error.statusCode ?? 500;
    reply.code(statusCode).send({
      error: statusCode >= 500 ? 'Internal Server Error' : error.name,
      message: statusCode >= 500 ? 'Something went wrong' : error.message,
    });
  });

  return fastify;
}
