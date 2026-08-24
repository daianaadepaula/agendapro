import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { env } from '@/lib/env';
import type { JwtPayload } from '@/lib/auth';

// =================
// JWT Plugin — registers @fastify/jwt and exposes decorator methods
// =================

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireRole: (...roles: string[]) => (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload;
    user: JwtPayload;
  }
  interface JWT {
    refresh: JWT;
  }
}

export const authPlugin = fp(async (fastify: FastifyInstance) => {
  await fastify.register(import('@fastify/jwt'), {
    secret: env.JWT_SECRET,
    sign: { expiresIn: env.JWT_EXPIRES_IN },
  });

  await fastify.register(import('@fastify/jwt'), {
    secret: env.JWT_REFRESH_SECRET,
    namespace: 'refresh',
    sign: { expiresIn: env.JWT_REFRESH_EXPIRES_IN },
  });

  await fastify.register(import('@fastify/cookie'), {
    secret: env.JWT_SECRET,
  });

  // Decorator: verifies the access token from the Authorization header
  fastify.decorate(
    'authenticate',
    async (req: FastifyRequest, reply: FastifyReply) => {
      try {
        await req.jwtVerify();
      } catch {
        reply.code(401).send({ error: 'Unauthorized', message: 'Invalid or expired token' });
      }
    }
  );

  // Decorator: checks if the authenticated user has one of the allowed roles
  fastify.decorate(
    'requireRole',
    (...roles: string[]) =>
      async (req: FastifyRequest, reply: FastifyReply) => {
        try {
          await req.jwtVerify();
        } catch {
          reply.code(401).send({ error: 'Unauthorized', message: 'Invalid or expired token' });
          return;
        }

        if (!roles.includes(req.user.role)) {
          reply.code(403).send({ error: 'Forbidden', message: 'Insufficient permissions' });
        }
      }
  );
});
