import { useMemo, useState } from 'react';
import { addDays, format, isSameDay, isToday, startOfWeek } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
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

  return (
    <div className="space-y-6">
      {/* Date picker */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200">Escolha a data</h3>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setWeekStart((d) => addDays(d, -7))}
              className="rounded-lg border border-slate-700 bg-slate-800/60 p-1.5 text-slate-400 hover:text-slate-200 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-sm text-slate-300">
              {format(weekStart, 'MMM yyyy', { locale: ptBR })}
            </span>
            <button
              onClick={() => setWeekStart((d) => addDays(d, 7))}
              className="rounded-lg border border-slate-700 bg-slate-800/60 p-1.5 text-slate-400 hover:text-slate-200 transition-colors"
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
                disabled={isDisabled}
                onClick={() => onDateSelect(iso)}
                className={`flex flex-col items-center gap-1 rounded-xl border py-3 transition-all ${
                  isSelected
                    ? 'border-teal-500 bg-teal-600 text-white'
                    : isDisabled
                    ? 'border-slate-800 bg-slate-800/30 text-slate-600 cursor-not-allowed'
                    : 'border-slate-700 bg-slate-800/50 text-slate-300 hover:border-slate-600 hover:bg-slate-800'
                }`}
              >
                <span className="text-[10px] uppercase">
                  {format(day, 'EEE', { locale: ptBR })}
                </span>
                <span className="text-lg font-semibold">{format(day, 'd')}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Time slots */}
      {selectedDate && (
        <div>
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
            <CalendarDays className="h-4 w-4 text-teal-400" />
            Horários para {format(new Date(selectedDate + 'T00:00:00'), "dd 'de' MMMM", { locale: ptBR })}
          </h3>
          {loading ? (
            <Spinner label="Buscando horários..." />
          ) : slots.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Nenhum horário disponível para esta data.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
              {slots.map((slot) => (
                <button
                  key={slot.time}
                  disabled={!slot.available}
                  onClick={() => onTimeSelect(slot.time)}
                  className={`rounded-lg border py-2.5 text-sm font-medium transition-all ${
                    selectedTime === slot.time
                      ? 'border-teal-500 bg-teal-600 text-white'
                      : slot.available
                      ? 'border-slate-700 bg-slate-800/50 text-slate-200 hover:border-teal-500/50 hover:bg-slate-800'
                      : 'border-slate-800 bg-slate-800/20 text-slate-600 cursor-not-allowed line-through'
                  }`}
                >
                  {slot.time}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
