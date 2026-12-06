import { Clock, Banknote } from 'lucide-react';
import { formatCurrency } from '@/utils/formatCurrency';
import type { Service } from '@/types';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';

interface StepServiceProps {
  services: Service[];
  loading: boolean;
  selected: Service | null;
  onSelect: (service: Service) => void;
}

export function StepService({ services, loading, selected, onSelect }: StepServiceProps) {
  if (loading) return <Spinner label="Carregando serviços..." />;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {services.map((service) => (
        <Card
          key={service.id}
          onClick={() => onSelect(service)}
          selected={selected?.id === service.id}
          hoverable
        >
          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wide text-teal-400">
                  {service.category}
                </span>
                <h3 className="mt-1 text-base font-semibold text-slate-100">{service.name}</h3>
              </div>
              <div className="flex h-10 flex-shrink-0 items-center justify-center rounded-lg bg-teal-600/15 px-2.5 text-teal-400 text-sm font-bold whitespace-nowrap">
                {formatCurrency(service.price)}
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-400">{service.description}</p>
            <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {service.durationMin} min
              </span>
              <span className="flex items-center gap-1.5">
                <Banknote className="h-3.5 w-3.5" />
                {formatCurrency(service.price)}
              </span>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
