import { z } from 'zod';

// =================
// Auth schemas
// =================

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['CLIENT', 'PROVIDER', 'ADMIN']).optional().default('CLIENT'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// =================
// Service schemas
// =================

export const createServiceSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  durationMinutes: z.number().int().min(5, 'Duration must be at least 5 minutes'),
  price: z.number().nonnegative(),
  category: z.string().optional(),
});

export const updateServiceSchema = createServiceSchema.partial();

// =================
// Provider schemas
// =================

export const createProviderSchema = z.object({
  bio: z.string().optional(),
});

export const providerServiceSchema = z.object({
  serviceId: z.string().uuid('Invalid service ID'),
});

// =================
// Availability schemas
// =================

export const availabilitySchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6, 'Day of week must be 0-6 (Sunday=0)'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid time format (HH:MM)'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid time format (HH:MM)'),
});

export const setAvailabilitySchema = z.object({
  availabilities: z.array(availabilitySchema),
});

// =================
// Blocked slot schemas
// =================

export const blockedSlotSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid time format (HH:MM)'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid time format (HH:MM)'),
  reason: z.string().optional(),
});

// =================
// Appointment schemas
// =================

export const createAppointmentSchema = z.object({
  providerId: z.string().uuid('Invalid provider ID'),
  serviceId: z.string().uuid('Invalid service ID'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid time format (HH:MM)'),
  notes: z.string().optional(),
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']),
});

// =================
// Query param schemas
// =================

export const appointmentQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: z.enum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']).optional(),
});

// =================
// Param schemas
// =================

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid ID'),
});
