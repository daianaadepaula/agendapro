import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { apiMock } from '@/services/apiMock';
import { useStore } from '@/store/useStore';
import type { Appointment, Provider, Service, TimeSlot } from '@/types';
import { Stepper } from '@/components/ui/Stepper';
import { Button } from '@/components/ui/Button';
import { StepService } from './StepService';
import { StepProvider } from './StepProvider';
import { StepDateTime } from './StepDateTime';
import { StepSummary } from './StepSummary';

const steps = ['Serviço', 'Profissional', 'Data & Hora', 'Confirmação'];

interface BookingFlowProps {
  onBooked: (apt: Appointment) => void;
}

export function BookingFlow({ onBooked }: BookingFlowProps) {
  const { user, addToast } = useStore();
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

  useEffect(() => {
    apiMock.getServices().then((s) => {
      setServices(s);
      setServicesLoading(false);
    });
  }, []);

  useEffect(() => {
    setProvidersLoading(true);
    apiMock.getProviders().then((p) => {
      setProviders(p);
      setProvidersLoading(false);
    });
  }, []);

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
      case 0: return selectedService !== null;
      case 1: return selectedProvider !== null;
      case 2: return selectedDate !== null && selectedTime !== null;
      case 3: return true;
      default: return false;
    }
  })();

  const handleConfirm = async () => {
    if (!selectedService || !selectedProvider || !selectedDate || !selectedTime || !user) return;
    setSubmitting(true);
    try {
      const apt = await apiMock.createAppointment({
        clientId: user.id,
        clientName: user.name,
        providerId: selectedProvider.id,
        providerName: selectedProvider.name,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        date: selectedDate,
        startTime: selectedTime,
        endTime,
        price: selectedService.price,
        durationMin: selectedService.durationMin,
      });
      addToast({ type: 'success', message: 'Agendamento criado com sucesso!' });
      onBooked(apt);
      // reset
      setStep(0);
      setSelectedService(null);
      setSelectedProvider(null);
      setSelectedDate(null);
      setSelectedTime(null);
    } catch {
      addToast({ type: 'error', message: 'Erro ao criar agendamento. Tente novamente.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="mx-auto max-w-2xl">
        <Stepper steps={steps} currentStep={step} />
      </div>

      <div className="min-h-[300px]">
        {step === 0 && (
          <StepService
            services={services}
            loading={servicesLoading}
            selected={selectedService}
            onSelect={(s) => { setSelectedService(s); setSelectedProvider(null); setSelectedDate(null); setSelectedTime(null); }}
          />
        )}
        {step === 1 && (
          <StepProvider
            providers={availableProviders}
            loading={providersLoading}
            selected={selectedProvider}
            onSelect={setSelectedProvider}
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
            onDateSelect={(d) => { setSelectedDate(d); setSelectedTime(null); }}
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
          />
        )}
      </div>

      <div className="flex items-center justify-between border-t border-slate-700/60 pt-6">
        <Button
          variant="outline"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Button>
        {step < 3 ? (
          <Button
            onClick={() => setStep((s) => s + 1)}
            disabled={!canProceed}
          >
            Continuar
            <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={handleConfirm} loading={submitting}>
            <Check className="h-4 w-4" />
            Confirmar Agendamento
          </Button>
        )}
      </div>
    </div>
  );
}
