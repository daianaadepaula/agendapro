import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Users,
  CalendarDays,
  Banknote,
  TrendingUp,
  Scissors,
  User2,
  Check,
  X,
  Search,
  UserX,
} from 'lucide-react';
import { apiMock } from '@/services/apiMock';
import { useStore } from '@/store/useStore';
import type { Appointment, AppointmentStatus, Provider } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FullSpinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatCurrency } from '@/utils/formatCurrency';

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
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
          Profissionais cadastrados
        </h3>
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
  const addToast = useStore((s) => s.addToast);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [search, setSearch] = useState('');

  const load = () => {
    setLoading(true);
    apiMock.getAppointments().then((a) => {
      setAppointments(a.sort((x, y) => (y.date + y.startTime).localeCompare(x.date + x.startTime)));
      setLoading(false);
    });
  };

  useEffect(load, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((apt) => {
      if (statusFilter !== 'all' && apt.status !== statusFilter) return false;
      if (!q) return true;
      return (
        apt.clientName.toLowerCase().includes(q) ||
        apt.providerName.toLowerCase().includes(q) ||
        apt.serviceName.toLowerCase().includes(q)
      );
    });
  }, [appointments, statusFilter, search]);

  const handleAction = async (
    apt: Appointment,
    action: 'confirm' | 'complete' | 'cancel' | 'no_show'
  ) => {
    setActing(apt.id);
    try {
      if (action === 'confirm') await apiMock.confirmAppointment(apt.id);
      if (action === 'complete') await apiMock.completeAppointment(apt.id);
      if (action === 'cancel') await apiMock.cancelAppointment(apt.id);
      if (action === 'no_show') await apiMock.markNoShowAppointment(apt.id);
      addToast({ type: 'success', message: 'Status do agendamento atualizado.' });
      load();
    } catch {
      addToast({ type: 'error', message: 'Erro ao atualizar agendamento.' });
    } finally {
      setActing(null);
    }
  };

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
    <div className="space-y-4">
      {/* Search + Status filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'pending', label: 'Pendentes' },
              { id: 'confirmed', label: 'Confirmados' },
              { id: 'completed', label: 'Concluídos' },
              { id: 'cancelled', label: 'Cancelados' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                statusFilter === item.id
                  ? 'bg-teal-600 text-white'
                  : 'border border-slate-700 bg-slate-800/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente, serviço..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900/70 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-teal-500 focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-8 w-8" />}
          title="Nenhum agendamento correspondente"
          description="Ajuste o filtro ou a busca para visualizar outros registros."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((apt) => (
            <Card key={apt.id}>
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-slate-700/50 text-slate-300">
                    <User2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-100">{apt.serviceName}</p>
                    <p className="text-sm text-slate-400">
                      {apt.clientName} → {apt.providerName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {format(new Date(apt.date + 'T00:00:00'), 'dd/MM/yyyy', { locale: ptBR })} ·{' '}
                      {apt.startTime}—{apt.endTime} · {formatCurrency(apt.price)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={apt.status} />
                  {apt.status === 'pending' && (
                    <Button
                      size="sm"
                      onClick={() => handleAction(apt, 'confirm')}
                      loading={acting === apt.id}
                    >
                      <Check className="h-3.5 w-3.5" /> Confirmar
                    </Button>
                  )}
                  {apt.status === 'confirmed' && (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleAction(apt, 'complete')}
                        loading={acting === apt.id}
                      >
                        <Check className="h-3.5 w-3.5" /> Concluir
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAction(apt, 'no_show')}
                        loading={acting === apt.id}
                        title="Marcar não comparecimento"
                      >
                        <UserX className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                  {(apt.status === 'pending' || apt.status === 'confirmed') && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleAction(apt, 'cancel')}
                      loading={acting === apt.id}
                      title="Cancelar agendamento"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
