import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarX2, Clock, CalendarDays, Search, MessageSquare } from 'lucide-react';
import { apiMock } from '@/services/apiMock';
import { mockUsers } from '@/services/mockData';
import { useStore } from '@/store/useStore';
import type { Appointment } from '@/types';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { FullSpinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { formatCurrency } from '@/utils/formatCurrency';

type FilterTab = 'all' | 'active' | 'completed' | 'cancelled';

const filterLabels: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'active', label: 'Ativos' },
  { id: 'completed', label: 'Concluídos' },
  { id: 'cancelled', label: 'Cancelados' },
];

export function MyAppointments() {
  const { addToast, appointmentsRefreshKey } = useStore();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');

  const load = () => {
    setLoading(true);
    apiMock.getAppointmentsByClient(mockUsers.client.id).then((a) => {
      setAppointments(a);
      setLoading(false);
    });
  };

  useEffect(load, [appointmentsRefreshKey]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((apt) => {
      if (filter === 'active' && apt.status !== 'pending' && apt.status !== 'confirmed') {
        return false;
      }
      if (filter === 'completed' && apt.status !== 'completed') return false;
      if (filter === 'cancelled' && apt.status !== 'cancelled' && apt.status !== 'no_show') {
        return false;
      }
      if (!q) return true;
      return (
        apt.serviceName.toLowerCase().includes(q) ||
        apt.providerName.toLowerCase().includes(q) ||
        apt.date.includes(q)
      );
    });
  }, [appointments, filter, search]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiMock.cancelAppointment(cancelTarget.id);
      addToast({ type: 'success', message: 'Agendamento cancelado.' });
      setCancelTarget(null);
      load();
    } catch {
      addToast({ type: 'error', message: 'Erro ao cancelar agendamento.' });
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <FullSpinner label="Carregando seus agendamentos..." />;

  if (appointments.length === 0) {
    return (
      <EmptyState
        icon={<CalendarX2 className="h-8 w-8" />}
        title="Nenhum agendamento ainda"
        description="Seus agendamentos aparecerão aqui assim que você fizer sua primeira marcação."
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {filterLabels.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                filter === tab.id
                  ? 'bg-teal-600 text-white'
                  : 'border border-slate-700 bg-slate-800/50 text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar serviço ou profissional..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900/70 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-teal-500 focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarX2 className="h-8 w-8" />}
          title="Nenhum resultado encontrado"
          description="Tente alterar o filtro ou o termo de busca."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((apt) => (
            <Card key={apt.id} className="bg-slate-900/60">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-teal-600/15 text-teal-400 border border-teal-500/20">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-100">{apt.serviceName}</h3>
                    <p className="text-sm text-slate-400">
                      com <span className="text-slate-200">{apt.providerName}</span>
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 text-slate-500" />
                        {format(new Date(apt.date + 'T00:00:00'), "dd 'de' MMMM", { locale: ptBR })}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-500" />
                        {apt.startTime} — {apt.endTime}
                      </span>
                      <span className="font-semibold text-teal-400">
                        {formatCurrency(apt.price)}
                      </span>
                    </div>
                    {apt.notes && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400 italic">
                        <MessageSquare className="h-3.5 w-3.5 text-slate-500" />
                        {apt.notes}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end sm:self-center">
                  <StatusBadge status={apt.status} />
                  {(apt.status === 'pending' || apt.status === 'confirmed') && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCancelTarget(apt)}
                    >
                      Cancelar
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        title="Cancelar Agendamento"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>Voltar</Button>
            <Button variant="danger" onClick={handleCancel} loading={cancelling}>
              Sim, cancelar
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-300">
          Tem certeza que deseja cancelar o agendamento de{' '}
          <span className="font-semibold text-slate-100">{cancelTarget?.serviceName}</span> em{' '}
          <span className="font-semibold text-slate-100">
            {cancelTarget &&
              format(new Date(cancelTarget.date + 'T00:00:00'), 'dd/MM/yyyy', { locale: ptBR })}
          </span>{' '}
          às {cancelTarget?.startTime}?
        </p>
      </Modal>
    </div>
  );
}
