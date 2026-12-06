import { useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/Button';

const navLinks = [
  { href: '#inicio', label: 'Início' },
  { href: '#servicos', label: 'Serviços' },
  { href: '#profissionais', label: 'Profissionais' },
  { href: '#agendar', label: 'Agendar' },
  { href: '#meus-agendamentos', label: 'Meus Agendamentos' },
];

export function Topbar() {
  const { viewMode, setViewMode, authUser, setLoginModalOpen, logout, addToast } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    addToast({ type: 'info', message: 'Sessão encerrada.' });
  };

  const goToDashboard = () => {
    if (!authUser) {
      setLoginModalOpen(true);
      return;
    }
    setViewMode(authUser.role === 'admin' ? 'admin' : 'provider');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <a
          href="#inicio"
          onClick={() => {
            if (viewMode !== 'landing') setViewMode('landing');
          }}
          className="flex items-center gap-3 group"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 shadow-lg shadow-teal-600/25 transition-transform group-hover:scale-105">
            <CalendarClock className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-slate-100 leading-tight">
              AgendaPro
            </span>
            <span className="block text-[11px] text-slate-400 leading-tight">
              {viewMode === 'admin'
                ? 'Painel Administrativo'
                : viewMode === 'provider'
                ? 'Painel do Prestador'
                : 'Agendamento Inteligente'}
            </span>
          </div>
        </a>

        {/* Landing Navigation */}
        {viewMode === 'landing' && (
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/70 hover:text-teal-400 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {viewMode === 'landing' ? (
            <>
              <a href="#agendar" className="hidden sm:inline-flex">
                <Button size="sm">
                  <CalendarPlus className="h-4 w-4" />
                  Agendar Horário
                </Button>
              </a>

              {authUser ? (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={goToDashboard}>
                    <LayoutDashboard className="h-4 w-4 text-teal-400" />
                    <span className="hidden sm:inline">Painel</span>
                  </Button>
                  <button
                    onClick={handleLogout}
                    className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition-colors"
                    title="Sair"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setLoginModalOpen(true)}
                  className="border-slate-700 bg-slate-900/70"
                >
                  <Lock className="h-3.5 w-3.5 text-teal-400" />
                  <span>Área Admin</span>
                </Button>
              )}

              <button
                onClick={() => setMobileOpen((o) => !o)}
                className="lg:hidden rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:text-white"
                aria-label="Menu"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Button size="sm" variant="outline" onClick={() => setViewMode('landing')}>
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Voltar ao Site</span>
              </Button>

              {authUser && (
                <div className="hidden md:flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900 py-1.5 pl-2 pr-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-600/20 text-teal-400">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-100 leading-tight">{authUser.name}</p>
                    <p className="text-[10px] uppercase tracking-wider text-teal-400 leading-tight">
                      {authUser.role === 'admin' ? 'Administrador' : 'Prestador'}
                    </p>
                  </div>
                </div>
              )}

              <Button size="sm" variant="ghost" onClick={handleLogout} className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sair</span>
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {viewMode === 'landing' && mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-slate-950/95 px-4 py-3 space-y-1">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-teal-400"
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}
