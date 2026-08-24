import { CalendarClock, Moon, Sun, User2, Scissors, ShieldCheck } from 'lucide-react';
import { useStore } from '@/store/useStore';
import type { Role } from '@/types';

const roleLabels: Record<Role, string> = {
  client: 'Cliente',
  provider: 'Prestador',
  admin: 'Admin',
};

const roleIcons: Record<Role, typeof User2> = {
  client: User2,
  provider: Scissors,
  admin: ShieldCheck,
};

export function Topbar() {
  const { role, setRole, darkMode, toggleDarkMode, user } = useStore();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-700/60 bg-slate-900/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-teal-600 shadow-lg shadow-teal-600/20">
            <CalendarClock className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-100 leading-tight">AgendaPro</h1>
            <p className="text-[11px] text-slate-500 leading-tight">Gestão de Serviços</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Role Toggle */}
          <div className="hidden sm:flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/60 p-1">
            {(Object.keys(roleLabels) as Role[]).map((r) => {
              const Icon = roleIcons[r];
              return (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                    role === r
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {roleLabels[r]}
                </button>
              );
            })}
          </div>

          {/* Mobile role select */}
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            className="sm:hidden rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-200"
          >
            {(Object.keys(roleLabels) as Role[]).map((r) => (
              <option key={r} value={r}>{roleLabels[r]}</option>
            ))}
          </select>

          {/* Dark mode toggle */}
          <button
            onClick={toggleDarkMode}
            className="rounded-lg border border-slate-700 bg-slate-800/60 p-2 text-slate-400 hover:text-slate-200 transition-colors"
            title="Alternar tema"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* User avatar */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 py-1.5 pl-1.5 pr-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-600/20 text-teal-400 text-xs font-bold">
              {user.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
            </div>
            <div className="hidden md:block">
              <p className="text-xs font-medium text-slate-200 leading-tight">{user.name}</p>
              <p className="text-[10px] text-slate-500 leading-tight">{roleLabels[role]}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
