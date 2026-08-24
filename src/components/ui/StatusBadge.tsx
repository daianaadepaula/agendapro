import type { AppointmentStatus } from '@/types';

const statusConfig: Record<AppointmentStatus, { label: string; classes: string; dot: string }> = {
  pending: {
    label: 'Pendente',
    classes: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    dot: 'bg-amber-400',
  },
  confirmed: {
    label: 'Confirmado',
    classes: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
    dot: 'bg-teal-400',
  },
  completed: {
    label: 'Concluído',
    classes: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    dot: 'bg-sky-400',
  },
  cancelled: {
    label: 'Cancelado',
    classes: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    dot: 'bg-rose-400',
  },
  no_show: {
    label: 'Não compareceu',
    classes: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
    dot: 'bg-slate-400',
  },
};

interface BadgeProps {
  status: AppointmentStatus;
}

export function StatusBadge({ status }: BadgeProps) {
  const config = statusConfig[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}
