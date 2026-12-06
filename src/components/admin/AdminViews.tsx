import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Users, CalendarDays, Banknote, TrendingUp, Scissors, User2 } from 'lucide-react';
import { formatCurrency } from '@/utils/formatCurrency';
import { apiMock } from '@/services/apiMock';
import { useStore } from '@/store/useStore';
import type { Appointment, Provider } from '@/types';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FullSpinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';

export function AdminOverview() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([apiMock.getAppointments(), apiMock.getProviders()]).then(([a, p]) => {
      setAppointments(a);
      setProviders(p);
      setLoading(false);
    });
  }, []);

  if (loading) return <FullSpinner label="Carregando dados..." />;

  const totalRevenue = appointments
    .filter((a) => a.status === 'completed')
    .reduce((sum, a) => sum + a.price, 0);
  const today = format(new Date(), 'yyyy-MM-dd');
  const todayCount = appointments.filter((a) => a.date === today).length;
  const activeCount = appointments.filter((a) => a.status === 'pending' || a.status === 'confirmed').length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Profissionais" value={String(providers.length)} />
        <StatCard icon={CalendarDays} label="Agendamentos hoje" value={String(todayCount)} />
        <StatCard icon={TrendingUp} label="Ativos" value={String(activeCount)} />
        <StatCard icon={Banknote} label="Receita total" value={formatCurrency(totalRevenue)} />
      </div>

      {/* Provider list */}
      <div>
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">Profissionais cadastrados</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {providers.map((p) => {
            const provAppts = appointments.filter((a) => a.providerId === p.id);
            const provRevenue = provAppts
              .filter((a) => a.status === 'completed')
              .reduce((sum, a) => sum + a.price, 0);
            return (
              <Card key={p.id}>
                <div className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-600/15 text-teal-400 font-bold">
                      {p.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-100">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.title}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className="text-slate-400">{provAppts.length} agendamentos</span>
                    <span className="font-medium text-teal-400">{formatCurrency(provRevenue)}</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value: string;
}) {
  return (
    <Card>
      <div className="flex items-center gap-4 p-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600/15 text-teal-400">
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="text-2xl font-bold text-slate-100">{value}</p>
        </div>
      </div>
    </Card>
  );
}

export function AdminUsers() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiMock.getProviders().then((p) => {
      setProviders(p);
      setLoading(false);
    });
  }, []);

  if (loading) return <FullSpinner label="Carregando usuários..." />;

  return (
    <div className="space-y-3">
      {providers.map((p) => (
        <Card key={p.id}>
          <div className="flex items-center justify-between p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-600/15 text-teal-400 font-bold">
                {p.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <p className="font-semibold text-slate-100">{p.name}</p>
                <p className="text-sm text-slate-400">{p.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 rounded-full bg-teal-600/15 px-3 py-1 text-xs font-medium text-teal-400">
                <Scissors className="h-3.5 w-3.5" /> Prestador
              </span>
              <span className="text-sm text-slate-400">★ {p.rating}</span>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function AdminAppointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiMock.getAppointments().then((a) => {
      setAppointments(a.sort((x, y) => (y.date + y.startTime).localeCompare(x.date + x.startTime)));
      setLoading(false);
    });
  }, []);

  if (loading) return <FullSpinner label="Carregando agendamentos..." />;

  if (appointments.length === 0) {
    return (
      <EmptyState
        icon={<CalendarDays className="h-8 w-8" />}
        title="Nenhum agendamento"
        description="Todos os agendamentos do sistema aparecerão aqui."
      />
    );
  }

  return (
    <div className="space-y-3">
      {appointments.map((apt) => (
        <Card key={apt.id}>
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-slate-700/50 text-slate-300">
                <User2 className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-slate-100">{apt.serviceName}</p>
                <p className="text-sm text-slate-400">{apt.clientName} → {apt.providerName}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {format(new Date(apt.date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })} · {apt.startTime}—{apt.endTime} · {formatCurrency(apt.price)}
                </p>
              </div>
            </div>
            <StatusBadge status={apt.status} />
          </div>
        </Card>
      ))}
    </div>
  );
}
