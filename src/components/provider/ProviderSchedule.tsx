import { useEffect, useMemo, useState } from 'react';
import { addDays, format, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, CalendarRange } from 'lucide-react';
import { apiMock } from '@/services/apiMock';
import { useStore } from '@/store/useStore';
import type { Appointment } from '@/types';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FullSpinner } from '@/components/ui/Spinner';

export function ProviderSchedule() {
  const { user } = useStore();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const load = () => {
    if (!user) return;
    setLoading(true);
    apiMock.getAppointmentsByProvider(user.id).then((a) => {
      setAppointments(a);
      setLoading(false);
    });
  };

  useEffect(load, [user]);

  const dayAppts = useMemo(
    () =>
      appointments
        .filter((a) => isSameDay(new Date(a.date + 'T00:00:00'), selectedDate))
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [appointments, selectedDate]
  );

  const hours = Array.from({ length: 13 }, (_, i) => i + 8); // 08:00 — 20:00

  if (loading) return <FullSpinner label="Carregando agenda..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-100">
          <CalendarRange className="h-5 w-5 text-teal-400" />
          {format(selectedDate, "EEEE, dd 'de' MMMM", { locale: ptBR })}
        </h3>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setSelectedDate((d) => addDays(d, -1))}
            className="rounded-lg border border-slate-700 bg-slate-800/60 p-2 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => setSelectedDate(new Date())}
            className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-300 hover:text-slate-100 transition-colors"
          >
            Hoje
          </button>
          <button
            onClick={() => setSelectedDate((d) => addDays(d, 1))}
            className="rounded-lg border border-slate-700 bg-slate-800/60 p-2 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Week strip */}
      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: 7 }, (_, i) => {
          const day = addDays(new Date(), i - (new Date().getDay() === 0 ? 6 : new Date().getDay() - 1));
          const isSelected = isSameDay(day, selectedDate);
          const hasAppts = appointments.some((a) => isSameDay(new Date(a.date + 'T00:00:00'), day));
          return (
            <button
              key={i}
              onClick={() => setSelectedDate(day)}
              className={`flex flex-col items-center gap-1 rounded-xl border py-3 transition-all ${
                isSelected
                  ? 'border-teal-500 bg-teal-600 text-white'
                  : 'border-slate-700 bg-slate-800/50 text-slate-300 hover:border-slate-600'
              }`}
            >
              <span className="text-[10px] uppercase">{format(day, 'EEE', { locale: ptBR })}</span>
              <span className="text-lg font-semibold">{format(day, 'd')}</span>
              {hasAppts && (
                <span className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-teal-400'}`} />
              )}
            </button>
          );
        })}
      </div>

      {/* Day timeline */}
      <Card>
        <div className="divide-y divide-slate-700/40">
          {hours.map((h) => {
            const hourStr = `${String(h).padStart(2, '0')}:00`;
            const apptsAtHour = dayAppts.filter((a) => a.startTime.startsWith(`${String(h).padStart(2, '0')}:`));
            return (
              <div key={h} className="flex gap-4 px-5 py-3 min-h-[60px]">
                <div className="w-16 flex-shrink-0 text-sm font-medium text-slate-500">
                  {hourStr}
                </div>
                <div className="flex-1 space-y-2">
                  {apptsAtHour.map((apt) => (
                    <div
                      key={apt.id}
                      className="flex items-center justify-between rounded-lg border border-teal-500/20 bg-teal-900/20 px-4 py-2"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-100">{apt.serviceName}</p>
                        <p className="text-xs text-slate-400">
                          {apt.clientName} · {apt.startTime}—{apt.endTime}
                        </p>
                      </div>
                      <StatusBadge status={apt.status} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
