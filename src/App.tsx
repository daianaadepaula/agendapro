import { useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { Topbar } from '@/components/layout/Topbar';
import { ToastContainer } from '@/components/ui/Toast';
import { ClientView } from '@/components/client/ClientView';
import { ProviderView } from '@/components/provider/ProviderView';
import { AdminView } from '@/components/admin/AdminView';

function App() {
  const { role, darkMode } = useStore();

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <Topbar />
      <div key={role}>
        {role === 'client' && <ClientView />}
        {role === 'provider' && <ProviderView />}
        {role === 'admin' && <AdminView />}
      </div>
      <ToastContainer />
    </div>
  );
}

export default App;
