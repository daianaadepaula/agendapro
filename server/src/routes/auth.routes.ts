import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { env } from '@/lib/env';
import { hashPassword, verifyPassword, type JwtPayload } from '@/lib/auth';
import { loginSchema, registerSchema } from '@/schemas';

// =================
// Auth Routes — register, login, refresh, logout
// Access tokens via JWT in Authorization header
// Refresh tokens via HttpOnly cookies for security
// =================

export async function authRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // POST /api/auth/register
  app.post('/register', {
    schema: {
      body: registerSchema,
      response: {
        201: z.object({
          id: z.string(),
          name: z.string(),
          email: z.string(),
          role: z.string(),
        }),
      },
      tags: ['Auth'],
      summary: 'Register a new user',
    },
  }, async (request, reply) => {
    const { name, email, password, role } = request.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return reply.code(409).send({ error: 'Conflict', message: 'Email already registered' } as any);
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, role },
      select: { id: true, name: true, email: true, role: true },
    });

    // If registering as PROVIDER, create the provider profile
    if (role === 'PROVIDER') {
      await prisma.provider.create({ data: { userId: user.id } });
    }

    return reply.code(201).send(user);
  });

  // POST /api/auth/login
  app.post('/login', {
    schema: {
      body: loginSchema,
      response: {
        200: z.object({
          accessToken: z.string(),
          user: z.object({
            id: z.string(),
            name: z.string(),
            email: z.string(),
            role: z.string(),
          }),
        }),
      },
      tags: ['Auth'],
      summary: 'Login and receive access + refresh tokens',
    },
  }, async (request, reply) => {
    const { email, password } = request.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return reply.code(401).send({ error: 'Unauthorized', message: 'Invalid credentials' } as any);
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return reply.code(401).send({ error: 'Unauthorized', message: 'Invalid credentials' } as any);
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    // Access token via JWT
    const accessToken = app.jwt.sign(payload);

    // Refresh token via HttpOnly cookie (more secure — not accessible by JS)
    const refreshToken = app.jwt.refresh.sign(payload);
    reply.setCookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/auth',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return reply.send({
      accessToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  });

  // POST /api/auth/refresh
  app.post('/refresh', {
    schema: {
      tags: ['Auth'],
      summary: 'Exchange refresh token cookie for a new access token',
    },
  }, async (request, reply) => {
    const refreshToken = request.cookies.refreshToken;
    if (!refreshToken) {
      return reply.code(401).send({ error: 'Unauthorized', message: 'No refresh token' });
    }

    try {
      const payload = await app.jwt.refresh.verify(refreshToken) as JwtPayload;
      const accessToken = app.jwt.sign({
        sub: payload.sub,
        email: payload.email,
        role: payload.role,
      });
      return reply.send({ accessToken });
    } catch {
      return reply.code(401).send({ error: 'Unauthorized', message: 'Invalid refresh token' });
    }
  });

  // POST /api/auth/logout
  app.post('/logout', {
    schema: {
      tags: ['Auth'],
      summary: 'Clear the refresh token cookie',
    },
  }, async (_request, reply) => {
    reply.clearCookie('refreshToken', { path: '/api/auth' });
    return reply.send({ message: 'Logged out' });
  });
}
