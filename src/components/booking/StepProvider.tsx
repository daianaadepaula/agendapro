import { CalendarCheck, Check, Star } from 'lucide-react';
import type { Provider } from '@/types';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';

const DAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

interface StepProviderProps {
  providers: Provider[];
  loading: boolean;
  selected: Provider | null;
  onSelect: (provider: Provider) => void;
}

export function StepProvider({ providers, loading, selected, onSelect }: StepProviderProps) {
  if (loading) return <Spinner label="Carregando profissionais..." />;

  if (providers.length === 0) {
    return (
      <div className="rounded-xl border border-slate-700/60 bg-slate-800/30 p-8 text-center">
        <p className="text-sm text-slate-400">
          Nenhum profissional disponível para o serviço selecionado.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {providers.map((provider) => {
        const isSelected = selected?.id === provider.id;
        const workingDaysLabel = provider.workingHours
          .map((w) => DAY_NAMES[w.dayOfWeek])
          .join(' · ');

        return (
          <Card
            key={provider.id}
            onClick={() => onSelect(provider)}
            selected={isSelected}
            hoverable
          >
            <div className="p-5">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-500/25 to-slate-700/40 text-teal-400 font-bold border border-teal-500/20">
                  {provider.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-100 truncate">
                      {provider.name}
                    </h3>
                    {isSelected && (
                      <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-teal-500 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-teal-400">{provider.title}</p>
                  <p className="mt-1.5 text-sm text-slate-400">{provider.bio}</p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-700/40">
                    <div className="flex items-center gap-1.5">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span className="text-sm font-semibold text-slate-200">{provider.rating}</span>
                      <span className="text-xs text-slate-500">({provider.reviewCount})</span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400">
                      <CalendarCheck className="h-3.5 w-3.5 text-teal-400" />
                      <span>{workingDaysLabel}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
