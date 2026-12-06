import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { apiMock } from '@/services/apiMock';
import { mockUsers } from '@/services/mockData';
import { useStore } from '@/store/useStore';
import type { Appointment, Provider, Service, TimeSlot } from '@/types';
import { Stepper } from '@/components/ui/Stepper';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { StepService } from './StepService';
import { StepProvider } from './StepProvider';
import { StepDateTime } from './StepDateTime';
import { StepSummary } from './StepSummary';
import { formatCurrency } from '@/utils/formatCurrency';

const steps = ['Serviço', 'Profissional', 'Data & Hora', 'Confirmação'];

interface BookingFlowProps {
  onBooked?: (apt: Appointment) => void;
}

export function BookingFlow({ onBooked }: BookingFlowProps) {
  const {
    addToast,
    preselectedServiceId,
    preselectedProviderId,
    clearBookingPreselection,
    bumpAppointmentsRefresh,
  } = useStore();

  const [step, setStep] = useState(0);
  const [services, setServices] = useState<Service[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [providersLoading, setProvidersLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);

  const [clientName, setClientName] = useState(mockUsers.client.name);
  const [clientEmail, setClientEmail] = useState(mockUsers.client.email);
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    apiMock.getServices().then((s) => {
      setServices(s);
      setServicesLoading(false);
    });
    apiMock.getProviders().then((p) => {
      setProviders(p);
      setProvidersLoading(false);
    });
  }, []);

  // Apply preselection triggered from Landing Page service/provider cards
  useEffect(() => {
    if (servicesLoading || providersLoading) return;
    if (!preselectedServiceId && !preselectedProviderId) return;

    setConfirmedAppointment(null);

    if (preselectedServiceId) {
      const svc = services.find((s) => s.id === preselectedServiceId) ?? null;
      if (svc) {
        setSelectedService(svc);
        setSelectedProvider(null);
        setSelectedDate(null);
        setSelectedTime(null);
        setStep(1);
      }
    } else if (preselectedProviderId) {
      const prov = providers.find((p) => p.id === preselectedProviderId) ?? null;
      if (prov) {
        setSelectedProvider(prov);
        setSelectedDate(null);
        setSelectedTime(null);
        if (selectedService && prov.serviceIds.includes(selectedService.id)) {
          setStep(2);
        } else {
          setSelectedService(null);
          setStep(0);
        }
      }
    }

    clearBookingPreselection();
  }, [
    preselectedServiceId,
    preselectedProviderId,
    servicesLoading,
    providersLoading,
    services,
    providers,
    selectedService,
    clearBookingPreselection,
  ]);

  const availableProviders = selectedService
    ? providers.filter((p) => p.serviceIds.includes(selectedService.id))
    : providers;

  useEffect(() => {
    if (!selectedProvider || !selectedDate || !selectedService) return;
    setSlotsLoading(true);
    setSlots([]);
    apiMock
      .getAvailableSlots(selectedProvider.id, selectedDate, selectedService.durationMin)
      .then((s) => {
        setSlots(s);
        setSlotsLoading(false);
      });
  }, [selectedProvider, selectedDate, selectedService]);

  const endTime = (() => {
    if (!selectedService || !selectedTime) return '';
    const [h, m] = selectedTime.split(':').map(Number);
    const total = h * 60 + m + selectedService.durationMin;
    const eh = Math.floor(total / 60);
    const em = total % 60;
    return `${String(eh).padStart(2, '0')}:${String(em).padStart(2, '0')}`;
  })();

  const canProceed = (() => {
    switch (step) {
      case 0:
        return selectedService !== null;
      case 1:
        return selectedProvider !== null;
      case 2:
        return selectedDate !== null && selectedTime !== null;
      case 3:
        return clientName.trim().length >= 2 && clientEmail.includes('@');
      default:
        return false;
    }
  })();

  const resetFlow = () => {
    setConfirmedAppointment(null);
    setStep(0);
    setSelectedService(null);
    setSelectedProvider(null);
    setSelectedDate(null);
    setSelectedTime(null);
    setNotes('');
  };

  const handleConfirm = async () => {
    if (!selectedService || !selectedProvider || !selectedDate || !selectedTime) return;
    if (clientName.trim().length < 2 || !clientEmail.includes('@')) {
      addToast({ type: 'warning', message: 'Preencha seu nome e um e-mail válido.' });
      return;
    }

    setSubmitting(true);
    try {
      const apt = await apiMock.createAppointment({
        clientId: mockUsers.client.id,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientPhone: clientPhone.trim() || undefined,
        providerId: selectedProvider.id,
        providerName: selectedProvider.name,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        date: selectedDate,
        startTime: selectedTime,
        endTime,
        price: selectedService.price,
        durationMin: selectedService.durationMin,
        notes: notes.trim() || undefined,
      });
      setConfirmedAppointment(apt);
      bumpAppointmentsRefresh();
      addToast({ type: 'success', message: 'Marcação realizada com sucesso!' });
      onBooked?.(apt);
    } catch (err) {
      addToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'Erro ao criar agendamento.',
      });
      // Reload slots in case of conflict
      if (selectedProvider && selectedDate && selectedService) {
        apiMock
          .getAvailableSlots(selectedProvider.id, selectedDate, selectedService.durationMin)
          .then(setSlots);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedAppointment) {
    return (
      <Card className="border-teal-500/30 bg-slate-900/70">
        <div className="p-8 text-center max-w-xl mx-auto space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-400 border border-teal-500/30">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 px-3 py-1 text-xs font-semibold text-teal-300">
              <Sparkles className="h-3.5 w-3.5" /> Reserva registrada
            </span>
            <h3 className="mt-3 text-2xl font-bold text-slate-100">
              Agendamento Confirmado!
            </h3>
            <p className="mt-1.5 text-sm text-slate-400">
              Código da marcação: <span className="font-mono text-slate-200">{confirmedAppointment.id}</span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-700/70 bg-slate-800/50 p-5 text-left space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Status</span>
              <StatusBadge status={confirmedAppointment.status} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Serviço</span>
              <span className="font-semibold text-slate-100">{confirmedAppointment.serviceName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Profissional</span>
              <span className="font-semibold text-slate-100">{confirmedAppointment.providerName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Data e Horário</span>
              <span className="font-semibold text-slate-100">
                {format(new Date(confirmedAppointment.date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })} ·{' '}
                {confirmedAppointment.startTime} — {confirmedAppointment.endTime}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-700/60 pt-3">
              <span className="text-slate-400">Valor</span>
              <span className="text-lg font-bold text-teal-400">
                {formatCurrency(confirmedAppointment.price)}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a href="#meus-agendamentos" className="w-full sm:w-auto">
              <Button className="w-full">
                <CalendarCheck2 className="h-4 w-4" />
                Ver em Meus Agendamentos
              </Button>
            </a>
            <Button variant="outline" onClick={resetFlow} className="w-full sm:w-auto">
              <RotateCcw className="h-4 w-4" />
              Fazer Nova Marcação
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 items-start">
      {/* Main Stepper Column */}
      <div className="lg:col-span-8 space-y-6">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
          <Stepper steps={steps} currentStep={step} />
        </div>

        <div className="min-h-[320px]">
          {step === 0 && (
            <StepService
              services={services}
              loading={servicesLoading}
              selected={selectedService}
              onSelect={(s) => {
                setSelectedService(s);
                if (selectedProvider && !selectedProvider.serviceIds.includes(s.id)) {
                  setSelectedProvider(null);
                }
                setSelectedDate(null);
                setSelectedTime(null);
              }}
            />
          )}
          {step === 1 && (
            <StepProvider
              providers={availableProviders}
              loading={providersLoading}
              selected={selectedProvider}
              onSelect={(p) => {
                setSelectedProvider(p);
                setSelectedDate(null);
                setSelectedTime(null);
              }}
            />
          )}
          {step === 2 && selectedProvider && selectedService && (
            <StepDateTime
              provider={selectedProvider}
              service={selectedService}
              slots={slots}
              loading={slotsLoading}
              selectedDate={selectedDate}
              selectedTime={selectedTime}
              onDateSelect={(d) => {
                setSelectedDate(d);
                setSelectedTime(null);
              }}
              onTimeSelect={setSelectedTime}
            />
          )}
          {step === 3 && selectedService && selectedProvider && selectedDate && selectedTime && (
            <StepSummary
              service={selectedService}
              provider={selectedProvider}
              date={selectedDate}
              time={selectedTime}
              endTime={endTime}
              clientName={clientName}
              clientEmail={clientEmail}
              clientPhone={clientPhone}
              notes={notes}
              onClientNameChange={setClientName}
              onClientEmailChange={setClientEmail}
              onClientPhoneChange={setClientPhone}
              onNotesChange={setNotes}
            />
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 pt-5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
          {step < 3 ? (
            <Button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              disabled={!canProceed}
            >
              Continuar
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleConfirm}
              loading={submitting}
              disabled={!canProceed}
            >
              <Check className="h-4 w-4" />
              Confirmar Agendamento
            </Button>
          )}
        </div>
      </div>

      {/* Live Booking Sidebar Summary */}
      <aside className="lg:col-span-4 lg:sticky lg:top-24">
        <Card className="border-slate-700/80 bg-slate-900/80">
          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-teal-400">
                Sua Marcação
              </h3>
              {(selectedService || selectedProvider) && (
                <button
                  type="button"
                  onClick={resetFlow}
                  className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  Limpar
                </button>
              )}
            </div>

            <div className="space-y-3 text-sm">
              <SummaryItem
                label="Serviço"
                value={selectedService ? selectedService.name : 'Não selecionado'}
                sub={selectedService ? `${selectedService.durationMin} min` : undefined}
              />
              <SummaryItem
                label="Profissional"
                value={selectedProvider ? selectedProvider.name : 'Não selecionado'}
                sub={selectedProvider?.title}
              />
              <SummaryItem
                label="Data"
                value={
                  selectedDate
                    ? format(new Date(selectedDate + 'T00:00:00'), "dd 'de' MMM, yyyy", { locale: ptBR })
                    : 'Não selecionada'
                }
              />
              <SummaryItem
                label="Horário"
                value={selectedTime ? `${selectedTime} — ${endTime}` : 'Não selecionado'}
              />
            </div>

            <div className="border-t border-slate-800 pt-4 flex items-center justify-between">
              <span className="text-sm text-slate-400">Total estimado</span>
              <span className="text-xl font-bold text-teal-400">
                {selectedService ? formatCurrency(selectedService.price) : 'R$ 0,00'}
              </span>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center gap-2 text-slate-300 font-medium">
                <ShieldCheck className="h-4 w-4 text-teal-400" />
                Reserva protegida
              </div>
              <p className="leading-relaxed">
                Bloqueio automático contra choques de horário e cancelamento gratuito direto pelo site.
              </p>
              <div className="flex items-center gap-1.5 pt-1 text-[11px] text-slate-500">
                <Clock className="h-3.5 w-3.5" />
                Grade atualizada em tempo real
              </div>
            </div>
          </div>
        </Card>
      </aside>
    </div>
  );
}

function SummaryItem({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  const isEmpty = value.startsWith('Não ');
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-slate-500">{label}</span>
      <div className="text-right">
        <p className={isEmpty ? 'text-slate-600 italic' : 'font-medium text-slate-100'}>{value}</p>
        {sub && <p className="text-xs text-slate-400">{sub}</p>}
      </div>
    </div>
  );
}
