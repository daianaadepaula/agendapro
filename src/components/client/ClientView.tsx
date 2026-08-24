import { useState } from 'react';
import { CalendarPlus, CalendarDays } from 'lucide-react';
import { Sidebar, clientNavItems } from '@/components/layout/Sidebar';
import type { ClientTab } from '@/components/layout/Sidebar';
import { BookingFlow } from '@/components/booking/BookingFlow';
import { MyAppointments } from './MyAppointments';
import { useStore } from '@/store/useStore';

export function ClientView() {
  const [tab, setTab] = useState<ClientTab>('book');
  const addToast = useStore((s) => s.addToast);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="lg:w-64 lg:flex-shrink-0">
          <Sidebar
            items={[...clientNavItems]}
            active={tab}
            onSelect={(id) => setTab(id as ClientTab)}
          />
        </aside>
        <main className="flex-1 min-w-0">
          <div className="mb-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-100">
              {tab === 'book' ? (
                <><CalendarPlus className="h-5 w-5 text-teal-400" /> Novo Agendamento</>
              ) : (
                <><CalendarDays className="h-5 w-5 text-teal-400" /> Meus Agendamentos</>
              )}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {tab === 'book'
                ? 'Escolha um serviço, profissional e horário em poucos passos.'
                : 'Acompanhe o status dos seus agendamentos.'}
            </p>
          </div>
          {tab === 'book' ? (
            <BookingFlow onBooked={() => { setTab('appointments'); }} />
          ) : (
            <MyAppointments />
          )}
        </main>
      </div>
    </div>
  );
}
