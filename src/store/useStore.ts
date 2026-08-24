import { create } from 'zustand';
import type { Role, Toast } from '@/types';
import { mockUsers } from '@/services/mockData';

interface AppState {
  role: Role;
  user: (typeof mockUsers)[keyof typeof mockUsers];
  darkMode: boolean;
  toasts: Toast[];
  setRole: (role: Role) => void;
  toggleDarkMode: () => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useStore = create<AppState>((set) => ({
  role: 'client',
  user: mockUsers.client,
  darkMode: true,
  toasts: [],
  setRole: (role) =>
    set({ role, user: mockUsers[role] }),
  toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),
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
