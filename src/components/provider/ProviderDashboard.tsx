import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Check, X, Clock, Banknote, CalendarDays, TrendingUp } from 'lucide-react';
import { formatCurrency } from '@/utils/formatCurrency';
import { apiMock } from '@/services/apiMock';
import { useStore } from '@/store/useStore';
import type { Appointment } from '@/types';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { FullSpinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';

export function ProviderDashboard() {
  const { user, addToast } = useStore();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  const load = () => {
    if (!user) return;
    setLoading(true);
    apiMock.getAppointmentsByProvider(user.id).then((a) => {
      setAppointments(a);
      setLoading(false);
    });
  };

  useEffect(load, [user]);

  const today = format(new Date(), 'yyyy-MM-dd');
  const todayAppts = appointments.filter((a) => a.date === today);
  const upcoming = appointments.filter((a) => a.date > today && a.status !== 'cancelled');
  const revenue = todayAppts
    .filter((a) => a.status === 'completed')
    .reduce((sum, a) => sum + a.price, 0);
  const pendingCount = todayAppts.filter((a) => a.status === 'pending').length;

  const handleAction = async (apt: Appointment, action: 'confirm' | 'complete' | 'cancel') => {
    setActing(apt.id);
    try {
      if (action === 'confirm') await apiMock.confirmAppointment(apt.id);
      if (action === 'complete') await apiMock.completeAppointment(apt.id);
      if (action === 'cancel') await apiMock.cancelAppointment(apt.id);
      addToast({ type: 'success', message: `Agendamento ${action === 'confirm' ? 'confirmado' : action === 'complete' ? 'concluído' : 'cancelado'}.` });
      load();
    } catch {
      addToast({ type: 'error', message: 'Erro ao atualizar agendamento.' });
    } finally {
      setActing(null);
    }
  };

  if (loading) return <FullSpinner label="Carregando painel..." />;

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={CalendarDays} label="Atendimentos hoje" value={String(todayAppts.length)} accent="teal" />
        <StatCard icon={Clock} label="Pendentes" value={String(pendingCount)} accent="amber" />
        <StatCard icon={Banknote} label="Receita de hoje" value={formatCurrency(revenue)} accent="emerald" />
      </div>

      {/* Today's appointments */}
      <div>
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
          Atendimentos de hoje
        </h3>
        {todayAppts.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-8 w-8" />}
            title="Nenhum atendimento hoje"
            description="Seus atendimentos do dia aparecerão aqui."
          />
        ) : (
          <div className="space-y-3">
            {todayAppts.map((apt) => (
              <Card key={apt.id}>
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-slate-700/50 text-slate-300 font-bold text-sm">
                      {apt.startTime}
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-100">{apt.serviceName}</h4>
                      <p className="text-sm text-slate-400">{apt.clientName}</p>
                      <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-500">
                        <span>{apt.startTime} — {apt.endTime}</span>
                        <span className="text-teal-400">{formatCurrency(apt.price)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={apt.status} />
                    {apt.status === 'pending' && (
                      <Button size="sm" onClick={() => handleAction(apt, 'confirm')} loading={acting === apt.id}>
                        <Check className="h-3.5 w-3.5" /> Confirmar
                      </Button>
                    )}
                    {apt.status === 'confirmed' && (
                      <Button size="sm" variant="secondary" onClick={() => handleAction(apt, 'complete')} loading={acting === apt.id}>
                        <Check className="h-3.5 w-3.5" /> Concluir
                      </Button>
                    )}
                    {(apt.status === 'pending' || apt.status === 'confirmed') && (
                      <Button size="sm" variant="outline" onClick={() => handleAction(apt, 'cancel')} loading={acting === apt.id}>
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

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Próximos atendimentos
          </h3>
          <div className="space-y-3">
            {upcoming.map((apt) => (
              <Card key={apt.id}>
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="text-sm font-medium text-slate-200">
                      {format(new Date(apt.date + 'T00:00:00'), "dd MMM", { locale: ptBR })}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-100">{apt.serviceName}</p>
                      <p className="text-xs text-slate-500">{apt.clientName} · {apt.startTime}</p>
                    </div>
                  </div>
                  <StatusBadge status={apt.status} />
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof TrendingUp;
  label: string;
  value: string;
  accent: 'teal' | 'amber' | 'emerald';
}) {
  const accents = {
    teal: 'bg-teal-600/15 text-teal-400',
    amber: 'bg-amber-600/15 text-amber-400',
    emerald: 'bg-emerald-600/15 text-emerald-400',
  };
  return (
    <Card>
      <div className="flex items-center gap-4 p-5">
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${accents[accent]}`}>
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
