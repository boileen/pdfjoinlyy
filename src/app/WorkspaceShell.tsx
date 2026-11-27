import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { ToastContainer } from '@/features/ui/ToastContainer';

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
      <ToastContainer />
    </div>
  );
}
