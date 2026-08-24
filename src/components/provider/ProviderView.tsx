import { useState } from 'react';
import { LayoutDashboard, CalendarRange, Clock } from 'lucide-react';
import { Sidebar, providerNavItems } from '@/components/layout/Sidebar';
import type { ProviderTab } from '@/components/layout/Sidebar';
import { ProviderDashboard } from './ProviderDashboard';
import { ProviderSchedule } from './ProviderSchedule';
import { ProviderAvailability } from './ProviderAvailability';

export function ProviderView() {
  const [tab, setTab] = useState<ProviderTab>('dashboard');

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="lg:w-64 lg:flex-shrink-0">
          <Sidebar
            items={[...providerNavItems]}
            active={tab}
            onSelect={(id) => setTab(id as ProviderTab)}
          />
        </aside>
        <main className="flex-1 min-w-0">
          <div className="mb-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-100">
              {tab === 'dashboard' && <><LayoutDashboard className="h-5 w-5 text-teal-400" /> Painel de Gestão</>}
              {tab === 'schedule' && <><CalendarRange className="h-5 w-5 text-teal-400" /> Agenda</>}
              {tab === 'availability' && <><Clock className="h-5 w-5 text-teal-400" /> Disponibilidade</>}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {tab === 'dashboard' && 'Gerencie seus atendimentos do dia com ações rápidas.'}
              {tab === 'schedule' && 'Visualize sua agenda por dia com horários ocupados.'}
              {tab === 'availability' && 'Configure sua jornada e bloqueie horários.'}
            </p>
          </div>
          {tab === 'dashboard' && <ProviderDashboard />}
          {tab === 'schedule' && <ProviderSchedule />}
          {tab === 'availability' && <ProviderAvailability />}
        </main>
      </div>
    </div>
  );
}
