import { useEffect, useState } from 'react';
import { format, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Plus, Trash2, Clock } from 'lucide-react';
import { apiMock } from '@/services/apiMock';
import { useStore } from '@/store/useStore';
import type { BlockedSlot, Provider, WorkingHours } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { FullSpinner } from '@/components/ui/Spinner';

const DAYS = [
  { dow: 1, label: 'Segunda' },
  { dow: 2, label: 'Terça' },
  { dow: 3, label: 'Quarta' },
  { dow: 4, label: 'Quinta' },
  { dow: 5, label: 'Sexta' },
  { dow: 6, label: 'Sábado' },
  { dow: 0, label: 'Domingo' },
];

const TIMES = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);

export function ProviderAvailability() {
  const { user, addToast } = useStore();
  const [provider, setProvider] = useState<Provider | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workingHours, setWorkingHours] = useState<WorkingHours[]>([]);
  const [blockDate, setBlockDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [blockStart, setBlockStart] = useState('12:00');
  const [blockEnd, setBlockEnd] = useState('13:00');
  const [blocking, setBlocking] = useState(false);

  const load = () => {
    if (!user) return;
    setLoading(true);
    apiMock.getProvider(user.id).then((p) => {
      setProvider(p ?? null);
      setWorkingHours(p?.workingHours ?? []);
      setLoading(false);
    });
  };

  useEffect(load, [user]);

  const getDayWH = (dow: number) => workingHours.find((w) => w.dayOfWeek === dow);

  const toggleDay = (dow: number) => {
    const existing = getDayWH(dow);
    if (existing) {
      setWorkingHours(workingHours.filter((w) => w.dayOfWeek !== dow));
    } else {
      setWorkingHours([...workingHours, { dayOfWeek: dow, start: '09:00', end: '18:00' }]);
    }
  };

  const updateHours = (dow: number, field: 'start' | 'end', value: string) => {
    setWorkingHours(
      workingHours.map((w) => (w.dayOfWeek === dow ? { ...w, [field]: value } : w))
    );
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await apiMock.updateWorkingHours(user.id, workingHours);
      addToast({ type: 'success', message: 'Jornada de trabalho atualizada.' });
      load();
    } catch {
      addToast({ type: 'error', message: 'Erro ao salvar disponibilidade.' });
    } finally {
      setSaving(false);
    }
  };

  const handleBlock = async () => {
    if (!user || !provider) return;
    setBlocking(true);
    try {
      const slot: BlockedSlot = { date: blockDate, startTime: blockStart, endTime: blockEnd, reason: 'Bloqueado manualmente' };
      await apiMock.blockSlot(user.id, slot);
      addToast({ type: 'success', message: 'Horário bloqueado.' });
      load();
    } catch {
      addToast({ type: 'error', message: 'Erro ao bloquear horário.' });
    } finally {
      setBlocking(false);
    }
  };

  const handleUnblock = async (slot: BlockedSlot) => {
    if (!user) return;
    try {
      await apiMock.unblockSlot(user.id, slot.date, slot.startTime);
      addToast({ type: 'info', message: 'Bloqueio removido.' });
      load();
    } catch {
      addToast({ type: 'error', message: 'Erro ao desbloquear.' });
    }
  };

  if (loading) return <FullSpinner label="Carregando disponibilidade..." />;

  return (
    <div className="space-y-6">
      {/* Working hours */}
      <Card>
        <div className="p-6">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-100">
            <Clock className="h-5 w-5 text-teal-400" />
            Jornada de Trabalho
          </h3>
          <p className="mt-1 text-sm text-slate-400">Configure os dias e horários em que você atende.</p>
          <div className="mt-5 space-y-3">
            {DAYS.map((day) => {
              const wh = getDayDayWH(workingHours, day.dow);
              return (
                <div key={day.dow} className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="flex w-32 flex-shrink-0 items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={!!wh}
                      onChange={() => toggleDay(day.dow)}
                      className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-teal-600 focus:ring-teal-500"
                    />
                    <span className="text-sm font-medium text-slate-200">{day.label}</span>
                  </label>
                  {wh && (
                    <div className="flex items-center gap-2">
                      <Select value={wh.start} onChange={(e) => updateHours(day.dow, 'start', e.target.value)} className="w-28 py-1.5">
                        {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </Select>
                      <span className="text-slate-500">—</span>
                      <Select value={wh.end} onChange={(e) => updateHours(day.dow, 'end', e.target.value)} className="w-28 py-1.5">
                        {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </Select>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex justify-end">
            <Button onClick={handleSave} loading={saving}>
              Salvar Jornada
            </Button>
          </div>
        </div>
      </Card>

      {/* Block slots */}
      <Card>
        <div className="p-6">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-100">
            <Plus className="h-5 w-5 text-teal-400" />
            Bloquear Horário
          </h3>
          <p className="mt-1 text-sm text-slate-400">Bloqueie horários específicos (ex.: almoço, pausa).</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-300">Data</label>
              <input
                type="date"
                value={blockDate}
                onChange={(e) => setBlockDate(e.target.value)}
                className="w-full rounded-lg border border-slate-600 bg-slate-800/60 px-3 py-2.5 text-sm text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <Select label="Início" value={blockStart} onChange={(e) => setBlockStart(e.target.value)}>
              {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
            <Select label="Fim" value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)}>
              {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
            <Button onClick={handleBlock} loading={blocking}>
              <Plus className="h-4 w-4" /> Bloquear
            </Button>
          </div>

          {/* Existing blocks */}
          {provider && provider.blockedSlots.length > 0 && (
            <div className="mt-5 space-y-2">
              <p className="text-sm font-medium text-slate-300">Horários bloqueados:</p>
              {provider.blockedSlots.map((slot, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/40 px-4 py-2.5">
                  <div className="text-sm text-slate-300">
                    {format(new Date(slot.date + 'T00:00:00'), "dd 'de' MMM", { locale: ptBR })} · {slot.startTime}—{slot.endTime}
                  </div>
                  <button
                    onClick={() => handleUnblock(slot)}
                    className="text-rose-400 hover:text-rose-300 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

function getDayDayWH(wh: WorkingHours[], dow: number): WorkingHours | undefined {
  return wh.find((w) => w.dayOfWeek === dow);
}
