import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarDays, Clock, Banknote, User2, Check, Scissors } from 'lucide-react';
import type { Provider, Service } from '@/types';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Field';
import { formatCurrency } from '@/utils/formatCurrency';

interface StepSummaryProps {
  service: Service;
  provider: Provider;
  date: string;
  time: string;
  endTime: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  notes: string;
  onClientNameChange: (v: string) => void;
  onClientEmailChange: (v: string) => void;
  onClientPhoneChange: (v: string) => void;
  onNotesChange: (v: string) => void;
}

export function StepSummary({
  service,
  provider,
  date,
  time,
  endTime,
  clientName,
  clientEmail,
  clientPhone,
  notes,
  onClientNameChange,
  onClientEmailChange,
  onClientPhoneChange,
  onNotesChange,
}: StepSummaryProps) {
  const dateObj = new Date(date + 'T00:00:00');
  return (
    <div className="space-y-5">
      <Card>
        <div className="p-6">
          <div className="flex items-center gap-2 text-teal-400">
            <Check className="h-5 w-5" />
            <h3 className="text-sm font-semibold uppercase tracking-wide">Resumo do Agendamento</h3>
          </div>
          <div className="mt-5 space-y-3.5">
            <Row icon={Scissors} label="Serviço">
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
            <div className="border-t border-slate-700/60 pt-3.5">
              <Row icon={Banknote} label="Valor total">
                <span className="text-xl font-bold text-teal-400">
                  {formatCurrency(service.price)}
                </span>
              </Row>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <div className="p-6 space-y-4">
          <h4 className="text-sm font-semibold text-slate-200">Seus dados para confirmação</h4>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Nome completo *"
              placeholder="Seu nome"
              value={clientName}
              onChange={(e) => onClientNameChange(e.target.value)}
            />
            <Input
              label="WhatsApp / Telefone"
              placeholder="(11) 99999-9999"
              value={clientPhone}
              onChange={(e) => onClientPhoneChange(e.target.value)}
            />
          </div>
          <Input
            label="E-mail *"
            type="email"
            placeholder="seu@email.com"
            value={clientEmail}
            onChange={(e) => onClientEmailChange(e.target.value)}
          />
          <Textarea
            label="Observações (opcional)"
            rows={2}
            placeholder="Alguma preferência ou observação para o profissional?"
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
          />
        </div>
      </Card>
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
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-2.5 text-sm text-slate-400">
        <Icon className="h-4 w-4 text-slate-500" />
        {label}
      </div>
      <div className="text-right">{children}</div>
    </div>
  );
}
