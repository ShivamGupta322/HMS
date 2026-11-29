import { Loader2 } from 'lucide-react';
import { useAuth } from './lib/auth';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';

export default function App() {
  const { user, restoring } = useAuth();
  if (restoring) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  return user ? <DashboardPage /> : <LoginPage />;
}
