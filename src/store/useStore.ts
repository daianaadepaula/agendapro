import { create } from 'zustand';
import type { Toast, User } from '@/types';
import { mockUsers } from '@/services/mockData';
import { apiMock } from '@/services/apiMock';

export type ViewMode = 'landing' | 'admin' | 'provider';

const SESSION_KEY = 'agendapro_auth_user';

function loadSessionUser(): User | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

const initialAuthUser = loadSessionUser();

interface AppState {
  viewMode: ViewMode;
  authUser: User | null;
  user: User;
  loginModalOpen: boolean;
  preselectedServiceId: string | null;
  preselectedProviderId: string | null;
  appointmentsRefreshKey: number;
  toasts: Toast[];
  setViewMode: (mode: ViewMode) => void;
  setLoginModalOpen: (open: boolean) => void;
  preselectBooking: (opts: { serviceId?: string | null; providerId?: string | null }) => void;
  clearBookingPreselection: () => void;
  bumpAppointmentsRefresh: () => void;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useStore = create<AppState>((set) => ({
  viewMode:
    initialAuthUser?.role === 'admin'
      ? 'admin'
      : initialAuthUser?.role === 'provider'
      ? 'provider'
      : 'landing',
  authUser: initialAuthUser,
  user: initialAuthUser ?? mockUsers.client,
  loginModalOpen: false,
  preselectedServiceId: null,
  preselectedProviderId: null,
  appointmentsRefreshKey: 0,
  toasts: [],

  setViewMode: (mode) =>
    set((s) => {
      if ((mode === 'admin' || mode === 'provider') && !s.authUser) {
        return { loginModalOpen: true };
      }
      if (mode === 'admin' && s.authUser?.role !== 'admin') {
        return { loginModalOpen: true };
      }
      if (mode === 'provider' && s.authUser?.role !== 'provider' && s.authUser?.role !== 'admin') {
        return { loginModalOpen: true };
      }
      return {
        viewMode: mode,
        user: mode === 'landing' ? mockUsers.client : (s.authUser ?? mockUsers.client),
      };
    }),

  setLoginModalOpen: (open) => set({ loginModalOpen: open }),

  preselectBooking: ({ serviceId, providerId }) =>
    set((s) => ({
      preselectedServiceId: serviceId !== undefined ? serviceId : s.preselectedServiceId,
      preselectedProviderId: providerId !== undefined ? providerId : s.preselectedProviderId,
    })),

  clearBookingPreselection: () =>
    set({ preselectedServiceId: null, preselectedProviderId: null }),

  bumpAppointmentsRefresh: () =>
    set((s) => ({ appointmentsRefreshKey: s.appointmentsRefreshKey + 1 })),

  login: async (email, password) => {
    const loggedUser = await apiMock.login(email, password);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(loggedUser));
    } catch {
      // ignore storage failure in private modes
    }
    const targetMode: ViewMode =
      loggedUser.role === 'admin' ? 'admin' : loggedUser.role === 'provider' ? 'provider' : 'landing';
    set({
      authUser: loggedUser,
      user: loggedUser,
      viewMode: targetMode,
      loginModalOpen: false,
    });
    return loggedUser;
  },

  logout: () => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    set({
      authUser: null,
      user: mockUsers.client,
      viewMode: 'landing',
    });
  },

  addToast: (toast) =>
    set((s) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const fullToast: Toast = { ...toast, id };
      setTimeout(() => {
        set((st) => ({ toasts: st.toasts.filter((t) => t.id !== id) }));
      }, 4000);
      return { toasts: [...s.toasts, fullToast] };
    }),

  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
