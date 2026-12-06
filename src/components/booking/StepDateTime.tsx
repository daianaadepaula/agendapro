import { useMemo, useState } from 'react';
import { addDays, format, isToday, startOfWeek } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, CalendarDays, Clock } from 'lucide-react';
import type { Provider, Service, TimeSlot } from '@/types';
import { Spinner } from '@/components/ui/Spinner';

interface StepDateTimeProps {
  provider: Provider;
  service: Service;
  slots: TimeSlot[];
  loading: boolean;
  selectedDate: string | null;
  selectedTime: string | null;
  onDateSelect: (date: string) => void;
  onTimeSelect: (time: string) => void;
}

export function StepDateTime({
  provider,
  service,
  slots,
  loading,
  selectedDate,
  selectedTime,
  onDateSelect,
  onTimeSelect,
}: StepDateTimeProps) {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const workingDayMap = useMemo(() => {
    const map = new Set<number>();
    provider.workingHours.forEach((w) => map.add(w.dayOfWeek));
    return map;
  }, [provider.workingHours]);

  const availableCount = slots.filter((s) => s.available).length;

  const selectedEndTime = useMemo(() => {
    if (!selectedTime) return '';
    const [h, m] = selectedTime.split(':').map(Number);
    const total = h * 60 + m + service.durationMin;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }, [selectedTime, service.durationMin]);

  return (
    <div className="space-y-6">
      {/* Date picker */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200">Escolha a data</h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setWeekStart((d) => addDays(d, -7))}
              className="rounded-lg border border-slate-700 bg-slate-800/60 p-1.5 text-slate-400 hover:text-slate-200 transition-colors"
              title="Semana anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2.5 text-sm font-medium capitalize text-slate-300">
              {format(weekStart, 'MMM yyyy', { locale: ptBR })}
            </span>
            <button
              type="button"
              onClick={() => setWeekStart((d) => addDays(d, 7))}
              className="rounded-lg border border-slate-700 bg-slate-800/60 p-1.5 text-slate-400 hover:text-slate-200 transition-colors"
              title="Próxima semana"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((day) => {
            const iso = format(day, 'yyyy-MM-dd');
            const isWorking = workingDayMap.has(day.getDay());
            const isPast = day < new Date() && !isToday(day);
            const isDisabled = !isWorking || isPast;
            const isSelected = selectedDate === iso;
            return (
              <button
                key={iso}
                type="button"
                disabled={isDisabled}
                onClick={() => onDateSelect(iso)}
                className={`flex flex-col items-center gap-1 rounded-xl border py-3 transition-all ${
                  isSelected
                    ? 'border-teal-500 bg-teal-600 text-white shadow-md shadow-teal-600/25'
                    : isDisabled
                    ? 'border-slate-800 bg-slate-800/20 text-slate-600 cursor-not-allowed'
                    : 'border-slate-700 bg-slate-800/50 text-slate-300 hover:border-teal-500/50 hover:bg-slate-800'
                }`}
              >
                <span className="text-[10px] uppercase">
                  {format(day, 'EEE', { locale: ptBR })}
                </span>
                <span className="text-lg font-semibold">{format(day, 'd')}</span>
                {isToday(day) && (
                  <span className={`text-[9px] font-medium ${isSelected ? 'text-teal-100' : 'text-teal-400'}`}>
                    Hoje
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Time slots */}
      {selectedDate ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-200">
              <CalendarDays className="h-4 w-4 text-teal-400" />
              Horários para {format(new Date(selectedDate + 'T00:00:00'), "dd 'de' MMMM", { locale: ptBR })}
            </h3>
            {!loading && slots.length > 0 && (
              <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-xs font-medium text-teal-300">
                {availableCount} {availableCount === 1 ? 'vaga livre' : 'vagas livres'}
              </span>
            )}
          </div>

          {loading ? (
            <Spinner label="Buscando horários disponíveis..." />
          ) : slots.length === 0 ? (
            <p className="rounded-xl border border-slate-800 bg-slate-900/40 py-8 text-center text-sm text-slate-500">
              Nenhum horário disponível para esta data.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => onTimeSelect(slot.time)}
                    className={`rounded-lg border py-2.5 text-sm font-medium transition-all ${
                      selectedTime === slot.time
                        ? 'border-teal-500 bg-teal-600 text-white shadow-sm shadow-teal-600/30'
                        : slot.available
                        ? 'border-slate-700 bg-slate-800/50 text-slate-200 hover:border-teal-500/50 hover:bg-slate-800'
                        : 'border-slate-800 bg-slate-800/20 text-slate-600 cursor-not-allowed line-through'
                    }`}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-400">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-slate-600 bg-slate-800" />
                    Livre
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" />
                    Selecionado
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-slate-800/30 border border-slate-800" />
                    Ocupado
                  </span>
                </div>
                {selectedTime && (
                  <span className="flex items-center gap-1.5 font-medium text-teal-300">
                    <Clock className="h-3.5 w-3.5" />
                    Duração prevista: {selectedTime} às {selectedEndTime}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-700/70 bg-slate-900/30 p-6 text-center text-sm text-slate-400">
          Selecione um dia no calendário acima para visualizar os horários disponíveis.
        </div>
      )}
    </div>
  );
}
