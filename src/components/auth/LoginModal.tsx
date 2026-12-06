import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, AlertCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { useStore } from '@/store/useStore';

export function LoginModal() {
  const { loginModalOpen, setLoginModalOpen, login, addToast } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setLoginModalOpen(false);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Informe e-mail e senha para entrar.');
      return;
    }

    setLoading(true);
    try {
      const user = await login(email, password);
      addToast({
        type: 'success',
        message: `Bem-vindo(a), ${user.name}!`,
      });
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na autenticação.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <Modal open={loginModalOpen} onClose={handleClose} title="Acesso Restrito — Painel de Gestão">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-teal-500/20 bg-teal-500/10 p-3.5">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-teal-600/20 text-teal-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Entre com sua conta de <strong className="text-slate-100">Administrador</strong> ou{' '}
            <strong className="text-slate-100">Prestador</strong> para gerenciar agendamentos, horários e métricas.
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="relative">
          <Input
            label="E-mail"
            type="email"
            placeholder="admin@agendapro.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="pl-10"
          />
          <Mail className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-slate-500" />
        </div>

        <div className="relative">
          <Input
            label="Senha"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="pl-10 pr-10"
          />
          <Lock className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-slate-500" />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-[36px] rounded p-1 text-slate-400 hover:text-slate-200 transition-colors"
            tabIndex={-1}
            title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <div className="rounded-xl border border-slate-700/70 bg-slate-900/60 p-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">
            Contas de demonstração (clique para preencher)
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fillDemo('admin@agendapro.com', 'admin123')}
              className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-300 hover:border-teal-500/50 hover:text-teal-300 transition-colors"
            >
              Admin: admin@agendapro.com
            </button>
            <button
              type="button"
              onClick={() => fillDemo('carlos@agendapro.com', 'provider123')}
              className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-300 hover:border-teal-500/50 hover:text-teal-300 transition-colors"
            >
              Prestador: carlos@agendapro.com
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={loading}>
            <Lock className="h-4 w-4" />
            Entrar no Painel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
