import { mockAppointments, mockProviders, mockServices } from './mockData';
import type {
  Appointment,
  AppointmentStatus,
  BlockedSlot,
  Provider,
  Service,
  TimeSlot,
  WorkingHours,
} from '@/types';

const LATENCY = 600;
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

let appointments: Appointment[] = [...mockAppointments];
let providers: Provider[] = structuredClone(mockProviders);

export const apiMock = {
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
    const apt = appointments.find((a) => a.id === id);
    if (!apt) throw new Error('Agendamento não encontrado.');
    const updated = { ...apt, status: 'cancelled' as AppointmentStatus };
    appointments = appointments.map((a) => (a.id === id ? updated : a));
    return delay(updated);
  },

  async confirmAppointment(id: string): Promise<Appointment> {
    const apt = appointments.find((a) => a.id === id);
    if (!apt) throw new Error('Agendamento não encontrado.');
    const updated = { ...apt, status: 'confirmed' as AppointmentStatus };
    appointments = appointments.map((a) => (a.id === id ? updated : a));
    return delay(updated);
  },

  async completeAppointment(id: string): Promise<Appointment> {
    const apt = appointments.find((a) => a.id === id);
    if (!apt) throw new Error('Agendamento não encontrado.');
    const updated = { ...apt, status: 'completed' as AppointmentStatus };
    appointments = appointments.map((a) => (a.id === id ? updated : a));
    return delay(updated);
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

  async blockSlot(
    providerId: string,
    slot: BlockedSlot
  ): Promise<Provider> {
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
    const [startH, startM] = wh.start.split(':').map(Number);
    const [endH, endM] = wh.end.split(':').map(Number);
    let current = startH * 60 + startM;
    const end = endH * 60 + endM;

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
        const [aH, aM] = a.startTime.split(':').map(Number);
        const [eH, eM] = a.endTime.split(':').map(Number);
        const aStart = aH * 60 + aM;
        const aEnd = eH * 60 + eM;
        return current < aEnd && slotEnd > aStart;
      });

      const isBlocked = blocked.some((b) => {
        const [bH, bM] = b.startTime.split(':').map(Number);
        const [beH, beM] = b.endTime.split(':').map(Number);
        const bStart = bH * 60 + bM;
        const bEnd = beH * 60 + beM;
        return current < bEnd && slotEnd > bStart;
      });

      slots.push({ time, available: !isBooked && !isBlocked });
      current += 30;
    }

    return delay(slots);
  },
};
