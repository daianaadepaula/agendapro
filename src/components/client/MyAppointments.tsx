import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarX2, Clock, MapPin } from 'lucide-react';
import { apiMock } from '@/services/apiMock';
import { formatCurrency } from '@/utils/formatCurrency';
import { useStore } from '@/store/useStore';
import type { Appointment } from '@/types';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { FullSpinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';

export function MyAppointments() {
  const { user, addToast } = useStore();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = () => {
    if (!user) return;
    setLoading(true);
    apiMock.getAppointmentsByClient(user.id).then((a) => {
      setAppointments(a);
      setLoading(false);
    });
  };

  useEffect(load, [user]);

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
        description="Seus agendamentos aparecerão aqui assim você os criar."
      />
    );
  }

  return (
    <>
      <div className="space-y-3">
        {appointments.map((apt) => (
          <Card key={apt.id}>
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-teal-600/15 text-teal-400">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-100">{apt.serviceName}</h3>
                  <p className="text-sm text-slate-400">com {apt.providerName}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" />
                      {format(new Date(apt.date + 'T00:00:00'), "dd 'de' MMMM", { locale: ptBR })}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      {apt.startTime} — {apt.endTime}
                    </span>
                    <span className="font-medium text-teal-400">{formatCurrency(apt.price)}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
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
            {cancelTarget && format(new Date(cancelTarget.date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })}
          </span>{' '}
          às {cancelTarget?.startTime}?
        </p>
      </Modal>
    </>
  );
}
