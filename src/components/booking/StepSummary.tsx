import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarDays, Clock, Banknote, User2, Check } from 'lucide-react';
import { formatCurrency } from '@/utils/formatCurrency';
import type { Provider, Service } from '@/types';
import { Card } from '@/components/ui/Card';

interface StepSummaryProps {
  service: Service;
  provider: Provider;
  date: string;
  time: string;
  endTime: string;
}

export function StepSummary({ service, provider, date, time, endTime }: StepSummaryProps) {
  const dateObj = new Date(date + 'T00:00:00');
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card>
        <div className="p-6">
          <div className="flex items-center gap-2 text-teal-400">
            <Check className="h-5 w-5" />
            <h3 className="text-sm font-semibold uppercase tracking-wide">Resumo do Agendamento</h3>
          </div>
          <div className="mt-5 space-y-4">
            <Row icon={User2} label="Serviço">
              <span className="font-semibold text-slate-100">{service.name}</span>
              <span className="text-sm text-slate-400"> · {service.category}</span>
            </Row>
            <Row icon={User2} label="Profissional">
              <span className="font-semibold text-slate-100">{provider.name}</span>
              <span className="text-sm text-slate-400"> · {provider.title}</span>
            </Row>
            <Row icon={CalendarDays} label="Data">
              <span className="font-semibold text-slate-100 capitalize">
                {format(dateObj, "EEEE, dd 'de' MMMM", { locale: ptBR })}
              </span>
            </Row>
            <Row icon={Clock} label="Horário">
              <span className="font-semibold text-slate-100">{time} — {endTime}</span>
              <span className="text-sm text-slate-400"> · {service.durationMin} min</span>
            </Row>
            <div className="border-t border-slate-700/60 pt-4">
              <Row icon={Banknote} label="Valor total">
                <span className="text-xl font-bold text-teal-400">{formatCurrency(service.price)}</span>
              </Row>
            </div>
          </div>
        </div>
      </Card>
      <p className="text-center text-sm text-slate-500">
        Confirme os detalhes acima para finalizar seu agendamento.
      </p>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof CalendarDays;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5 text-sm text-slate-400">
        <Icon className="h-4 w-4 text-slate-500" />
        {label}
      </div>
      <div className="text-right">{children}</div>
    </div>
  );
}
