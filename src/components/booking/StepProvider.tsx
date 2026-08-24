import { Star } from 'lucide-react';
import type { Provider } from '@/types';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';

interface StepProviderProps {
  providers: Provider[];
  loading: boolean;
  selected: Provider | null;
  onSelect: (provider: Provider) => void;
}

export function StepProvider({ providers, loading, selected, onSelect }: StepProviderProps) {
  if (loading) return <Spinner label="Carregando profissionais..." />;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {providers.map((provider) => (
        <Card
          key={provider.id}
          onClick={() => onSelect(provider)}
          selected={selected?.id === provider.id}
          hoverable
        >
          <div className="p-5">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-500/20 to-slate-600/20 text-teal-400 font-bold">
                {provider.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div className="flex-1">
                <h3 className="text-base font-semibold text-slate-100">{provider.name}</h3>
                <p className="text-sm text-teal-400">{provider.title}</p>
                <p className="mt-1.5 text-sm text-slate-400">{provider.bio}</p>
                <div className="mt-3 flex items-center gap-1.5">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="text-sm font-medium text-slate-200">{provider.rating}</span>
                  <span className="text-xs text-slate-500">({provider.reviewCount} avaliações)</span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
