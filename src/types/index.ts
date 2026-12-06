export type Role = 'client' | 'provider' | 'admin';

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  price: number;
  category: string;
  icon?: string;
}

export interface Provider {
  id: string;
  name: string;
  email: string;
  title: string;
  bio: string;
  avatarUrl?: string;
  rating: number;
  reviewCount: number;
  serviceIds: string[];
  workingHours: WorkingHours[];
  blockedSlots: BlockedSlot[];
}

export interface WorkingHours {
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  start: string; // "08:00"
  end: string; // "18:00"
}

export interface BlockedSlot {
  date: string; // ISO date "2026-08-23"
  startTime: string; // "14:00"
  endTime: string; // "15:00"
  reason?: string;
}

export interface Appointment {
  id: string;
  clientId: string;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  providerId: string;
  providerName: string;
  serviceId: string;
  serviceName: string;
  date: string; // ISO date
  startTime: string; // "09:00"
  endTime: string; // "09:30"
  status: AppointmentStatus;
  price: number;
  durationMin: number;
  notes?: string;
  createdAt: string;
}

export interface TimeSlot {
  time: string; // "09:00"
  available: boolean;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}
