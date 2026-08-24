import { CalendarDays, CalendarPlus, LayoutDashboard, Clock, Users, CalendarRange } from 'lucide-react';

export type ClientTab = 'book' | 'appointments';
export type ProviderTab = 'dashboard' | 'schedule' | 'availability';
export type AdminTab = 'overview' | 'users' | 'appointments';

interface SidebarProps {
  items: { id: string; label: string; icon: typeof CalendarDays }[];
  active: string;
  onSelect: (id: string) => void;
}

export function Sidebar({ items, active, onSelect }: SidebarProps) {
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={`flex flex-shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all whitespace-nowrap ${
              isActive
                ? 'bg-teal-600/15 text-teal-400 border border-teal-500/30'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

export const clientNavItems = [
  { id: 'book', label: 'Novo Agendamento', icon: CalendarPlus },
  { id: 'appointments', label: 'Meus Agendamentos', icon: CalendarDays },
] as const;

export const providerNavItems = [
  { id: 'dashboard', label: 'Painel', icon: LayoutDashboard },
  { id: 'schedule', label: 'Agenda', icon: CalendarRange },
  { id: 'availability', label: 'Disponibilidade', icon: Clock },
] as const;

export const adminNavItems = [
  { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
  { id: 'users', label: 'Usuários', icon: Users },
  { id: 'appointments', label: 'Agendamentos', icon: CalendarDays },
] as const;
