import { useMemo, useState } from 'react';
import { Banknote, Check, Clock } from 'lucide-react';
import type { Service } from '@/types';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { formatCurrency } from '@/utils/formatCurrency';

interface StepServiceProps {
  services: Service[];
  loading: boolean;
  selected: Service | null;
  onSelect: (service: Service) => void;
}

export function StepService({ services, loading, selected, onSelect }: StepServiceProps) {
  const [category, setCategory] = useState<string>('Todos');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return ['Todos', ...unique];
  }, [services]);

  const filtered = useMemo(
    () => (category === 'Todos' ? services : services.filter((s) => s.category === category)),
    [services, category]
  );

  if (loading) return <Spinner label="Carregando serviços..." />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
              category === cat
                ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/30'
                : 'border border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600 hover:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((service) => {
          const isSelected = selected?.id === service.id;
          return (
            <Card
              key={service.id}
              onClick={() => onSelect(service)}
              selected={isSelected}
              hoverable
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-400">
                        {service.category}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-2 py-0.5 text-[10px] font-semibold text-teal-300">
                          <Check className="h-3 w-3" /> Selecionado
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-100">{service.name}</h3>
                  </div>
                  <div className="flex h-10 flex-shrink-0 items-center justify-center rounded-lg bg-teal-600/15 px-2.5 text-teal-400 text-sm font-bold whitespace-nowrap">
                    {formatCurrency(service.price)}
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-400">{service.description}</p>
                <div className="mt-4 flex items-center gap-4 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-500" />
                    {service.durationMin} min
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Banknote className="h-3.5 w-3.5 text-slate-500" />
                    {formatCurrency(service.price)}
                  </span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
