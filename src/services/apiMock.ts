import {
  mockAppointments,
  mockAuthAccounts,
  mockProviders,
  mockServices,
} from './mockData';
import type {
  Appointment,
  AppointmentStatus,
  BlockedSlot,
  Provider,
  Service,
  TimeSlot,
  User,
  WorkingHours,
} from '@/types';

const LATENCY = 250;
const FAIL_RATE = 0;

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < FAIL_RATE) {
        reject(new Error('Erro simulado de rede. Tente novamente.'));
      } else {
        resolve(value);
      }
    }, LATENCY);
  });
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

let appointments: Appointment[] = [...mockAppointments];
let providers: Provider[] = structuredClone(mockProviders);

async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus
): Promise<Appointment> {
  const apt = appointments.find((a) => a.id === id);
  if (!apt) throw new Error('Agendamento não encontrado.');
  const updated = { ...apt, status };
  appointments = appointments.map((a) => (a.id === id ? updated : a));
  return delay(updated);
}

export const apiMock = {
  async login(email: string, password: string): Promise<User> {
    const normalized = email.trim().toLowerCase();
    const account = mockAuthAccounts.find(
      (acc) => acc.email.toLowerCase() === normalized && acc.password === password
    );
    if (!account) {
      await delay(null);
      throw new Error('E-mail ou senha inválidos.');
    }
    return delay({ ...account.user });
  },

  async getServices(): Promise<Service[]> {
    return delay([...mockServices]);
  },

  async getProviders(): Promise<Provider[]> {
    return delay(structuredClone(providers));
  },

  async getProvider(id: string): Promise<Provider | undefined> {
    return delay(providers.find((p) => p.id === id));
  },

  async getAppointments(): Promise<Appointment[]> {
    return delay([...appointments]);
  },

  async getAppointmentsByClient(clientId: string): Promise<Appointment[]> {
    return delay(
      appointments
        .filter((a) => a.clientId === clientId)
        .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))
    );
  },

  async getAppointmentsByProvider(providerId: string): Promise<Appointment[]> {
    return delay(
      appointments
        .filter((a) => a.providerId === providerId)
        .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))
    );
  },

  async createAppointment(
    data: Omit<Appointment, 'id' | 'createdAt' | 'status'>
  ): Promise<Appointment> {
    const newStart = toMinutes(data.startTime);
    const newEnd = toMinutes(data.endTime);

    const hasConflict = appointments.some(
      (a) =>
        a.providerId === data.providerId &&
        a.date === data.date &&
        a.status !== 'cancelled' &&
        toMinutes(a.startTime) < newEnd &&
        toMinutes(a.endTime) > newStart
    );

    if (hasConflict) {
      await delay(null);
      throw new Error('Este horário acabou de ser reservado. Escolha outro horário.');
    }

    const prov = providers.find((p) => p.id === data.providerId);
    const isBlocked = prov?.blockedSlots.some(
      (b) =>
        b.date === data.date &&
        toMinutes(b.startTime) < newEnd &&
        toMinutes(b.endTime) > newStart
    );

    if (isBlocked) {
      await delay(null);
      throw new Error('O horário selecionado está bloqueado pelo profissional.');
    }

    const apt: Appointment = {
      ...data,
      id: `apt-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    appointments = [...appointments, apt];
    return delay(apt);
  },

  async cancelAppointment(id: string): Promise<Appointment> {
    return updateAppointmentStatus(id, 'cancelled');
  },

  async confirmAppointment(id: string): Promise<Appointment> {
    return updateAppointmentStatus(id, 'confirmed');
  },

  async completeAppointment(id: string): Promise<Appointment> {
    return updateAppointmentStatus(id, 'completed');
  },

  async markNoShowAppointment(id: string): Promise<Appointment> {
    return updateAppointmentStatus(id, 'no_show');
  },

  async updateWorkingHours(
    providerId: string,
    workingHours: WorkingHours[]
  ): Promise<Provider> {
    const prov = providers.find((p) => p.id === providerId);
    if (!prov) throw new Error('Prestador não encontrado.');
    const updated = { ...prov, workingHours };
    providers = providers.map((p) => (p.id === providerId ? updated : p));
    return delay(updated);
  },

  async blockSlot(providerId: string, slot: BlockedSlot): Promise<Provider> {
    const prov = providers.find((p) => p.id === providerId);
    if (!prov) throw new Error('Prestador não encontrado.');
    const updated = {
      ...prov,
      blockedSlots: [...prov.blockedSlots, slot],
    };
    providers = providers.map((p) => (p.id === providerId ? updated : p));
    return delay(updated);
  },

  async unblockSlot(
    providerId: string,
    date: string,
    startTime: string
  ): Promise<Provider> {
    const prov = providers.find((p) => p.id === providerId);
    if (!prov) throw new Error('Prestador não encontrado.');
    const updated = {
      ...prov,
      blockedSlots: prov.blockedSlots.filter(
        (s) => !(s.date === date && s.startTime === startTime)
      ),
    };
    providers = providers.map((p) => (p.id === providerId ? updated : p));
    return delay(updated);
  },

  async getAvailableSlots(
    providerId: string,
    date: string,
    durationMin: number
  ): Promise<TimeSlot[]> {
    const prov = providers.find((p) => p.id === providerId);
    if (!prov) return delay([]);

    const dayOfWeek = new Date(date + 'T00:00:00').getDay();
    const wh = prov.workingHours.find((w) => w.dayOfWeek === dayOfWeek);
    if (!wh) return delay([]);

    const slots: TimeSlot[] = [];
    let current = toMinutes(wh.start);
    const end = toMinutes(wh.end);

    const dayAppointments = appointments.filter(
      (a) =>
        a.providerId === providerId &&
        a.date === date &&
        a.status !== 'cancelled'
    );

    const blocked = prov.blockedSlots.filter((b) => b.date === date);

    while (current + durationMin <= end) {
      const h = Math.floor(current / 60);
      const m = current % 60;
      const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const slotEnd = current + durationMin;

      const isBooked = dayAppointments.some((a) => {
        return current < toMinutes(a.endTime) && slotEnd > toMinutes(a.startTime);
      });

      const isBlocked = blocked.some((b) => {
        return current < toMinutes(b.endTime) && slotEnd > toMinutes(b.startTime);
      });

      slots.push({ time, available: !isBooked && !isBlocked });
      current += 30;
    }

    return delay(slots);
  },
};
