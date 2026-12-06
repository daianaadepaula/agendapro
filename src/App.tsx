import { useStore } from '@/store/useStore';
import { Topbar } from '@/components/layout/Topbar';
import { ToastContainer } from '@/components/ui/Toast';
import { LandingPage } from '@/components/landing/LandingPage';
import { ProviderView } from '@/components/provider/ProviderView';
import { AdminView } from '@/components/admin/AdminView';
import { LoginModal } from '@/components/auth/LoginModal';

function App() {
  const { viewMode, authUser } = useStore();

  const renderContent = () => {
    if (viewMode === 'admin' && authUser?.role === 'admin') {
      return <AdminView />;
    }
    if (viewMode === 'provider' && (authUser?.role === 'provider' || authUser?.role === 'admin')) {
      return <ProviderView />;
    }
    return <LandingPage />;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Topbar />
      <div key={viewMode}>{renderContent()}</div>
      <LoginModal />
      <ToastContainer />
    </div>
  );
}

export default App;
