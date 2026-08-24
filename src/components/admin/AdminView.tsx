import { useState } from 'react';
import { LayoutDashboard, Users, CalendarDays } from 'lucide-react';
import { Sidebar, adminNavItems } from '@/components/layout/Sidebar';
import type { AdminTab } from '@/components/layout/Sidebar';
import { AdminOverview, AdminUsers, AdminAppointments } from './AdminViews';

export function AdminView() {
  const [tab, setTab] = useState<AdminTab>('overview');

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="lg:w-64 lg:flex-shrink-0">
          <Sidebar
            items={[...adminNavItems]}
            active={tab}
            onSelect={(id) => setTab(id as AdminTab)}
          />
        </aside>
        <main className="flex-1 min-w-0">
          <div className="mb-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-100">
              {tab === 'overview' && <><LayoutDashboard className="h-5 w-5 text-teal-400" /> Visão Geral</>}
              {tab === 'users' && <><Users className="h-5 w-5 text-teal-400" /> Usuários</>}
              {tab === 'appointments' && <><CalendarDays className="h-5 w-5 text-teal-400" /> Todos os Agendamentos</>}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {tab === 'overview' && 'Métricas e resumo do sistema.'}
              {tab === 'users' && 'Profissionais cadastrados no sistema.'}
              {tab === 'appointments' && 'Todos os agendamentos com status.'}
            </p>
          </div>
          {tab === 'overview' && <AdminOverview />}
          {tab === 'users' && <AdminUsers />}
          {tab === 'appointments' && <AdminAppointments />}
        </main>
      </div>
    </div>
  );
}
