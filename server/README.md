# AgendaPro — Backend API

Backend for the **Service Scheduling & Management System** built with Node.js, TypeScript, Fastify, Prisma, and PostgreSQL.

## Architecture

```
server/
├── prisma/
│   ├── schema.prisma       # Database schema: tables, enums, relations, indexes
│   └── seed.ts             # Seed script with test data
├── src/
│   ├── config/
│   │   └── server.ts        # Fastify server setup (Swagger, JWT, CORS, Zod)
│   ├── lib/
│   │   ├── prisma.ts        # Prisma client singleton
│   │   ├── redis.ts         # Redis (ioredis) for BullMQ
│   │   ├── env.ts           # Zod-validated environment variables
│   │   └── auth.ts          # Password hashing + RBAC helpers
│   ├── plugins/
│   │   └── auth.ts          # JWT plugin with authenticate + requireRole decorators
│   ├── queues/
│   │   └── notification.queue.ts  # BullMQ queue + worker (async email/webhook)
│   ├── routes/
│   │   ├── auth.routes.ts          # Register, login, refresh, logout
│   │   ├── service.routes.ts       # Service CRUD (Admin-managed)
│   │   ├── provider.routes.ts      # Provider profiles, availability, blocked slots
│   │   └── appointment.routes.ts  # Create, list, update status
│   ├── schemas/
│   │   └── index.ts               # Zod validation schemas
│   ├── services/
│   │   └── AppointmentService.ts  # Business logic + double-booking prevention
│   └── index.ts                   # Server entry point
├── package.json
└── tsconfig.json
```

## Key Features

### 1. Double-Booking Prevention
The `AppointmentService.findConflictingAppointments()` method uses the standard overlap formula:

```sql
WHERE provider_id = ?
  AND date = ?
  AND status NOT IN ('CANCELLED')
  AND start_time < new_end   -- existing starts before new ends
  AND end_time > new_start    -- existing ends after new starts
```

This is backed by the index `@@index([providerId, date, startTime, endTime])` on the `appointments` table.

### 2. RBAC (Role-Based Access Control)
- **JWT** access tokens (15 min) via `Authorization: Bearer <token>` header
- **Refresh tokens** (7 days) via `HttpOnly` cookies (not accessible by JS)
- `authenticate` preHandler: validates JWT on protected routes
- `requireRole(...roles)` preHandler: validates JWT + checks role authorization

### 3. Async Notifications (BullMQ)
Appointment creation/status changes enqueue a job to a BullMQ queue backed by Redis. The worker simulates sending emails/webhooks without blocking the HTTP response.

## API Endpoints

| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Login, get access + refresh tokens |
| POST | `/api/auth/refresh` | Public | Exchange refresh cookie for new access token |
| POST | `/api/auth/logout` | Public | Clear refresh cookie |
| GET | `/api/services` | Auth | List all services |
| GET | `/api/services/:id` | Auth | Get service by ID |
| POST | `/api/services` | ADMIN | Create service |
| PUT | `/api/services/:id` | ADMIN | Update service |
| DELETE | `/api/services/:id` | ADMIN | Delete service |
| GET | `/api/providers` | Auth | List all providers |
| GET | `/api/providers/:id` | Auth | Get provider by ID |
| GET | `/api/providers/:id/availability` | Auth | Get working hours |
| PUT | `/api/providers/:id/availability` | PROVIDER, ADMIN | Set working hours |
| POST | `/api/providers/:id/blocked-slots` | PROVIDER, ADMIN | Block a time slot |
| DELETE | `/api/providers/:id/blocked-slots/:slotId` | PROVIDER, ADMIN | Unblock |
| POST | `/api/providers/:id/services` | PROVIDER, ADMIN | Assign service |
| GET | `/api/providers/:id/available-slots` | Auth | Get available slots for a date |
| POST | `/api/appointments` | CLIENT, ADMIN | Create appointment |
| GET | `/api/appointments` | Auth | List (role-filtered) |
| GET | `/api/appointments/:id` | Auth | Get by ID (ownership-checked) |
| PATCH | `/api/appointments/:id/status` | Auth | Update status |
| GET | `/docs` | — | Swagger UI |
| GET | `/health` | — | Health check |

## Getting Started

```bash
cd server
cp .env.example .env    # Fill in DATABASE_URL, JWT secrets, etc.
npm install
npm run prisma:generate
npm run prisma:push      # Push schema to database
npm run seed             # Seed test data
npm run dev              # Start dev server (http://localhost:4000)
```

### Test Accounts
- **Admin:** admin@agendapro.com / admin123
- **Provider:** carlos@agendapro.com / provider123
- **Client:** ana@agendapro.com / client123
