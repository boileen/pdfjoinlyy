import { useEffect } from 'react';
import { useAppStore } from '@/app/store';
import { Toast } from './Toast';

function ToastItem({ id, message, type }: { id: string; message: string; type: 'info' | 'error' | 'success' }) {
  const dismiss = useAppStore((s) => s.dismissToast);

  useEffect(() => {
    const timer = setTimeout(() => dismiss(id), 5000);
    return () => clearTimeout(timer);
  }, [id, dismiss]);

  return <Toast message={message} type={type} onDismiss={() => dismiss(id)} />;
}

export function ToastContainer() {
  const toasts = useAppStore((s) => s.toasts);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 w-80 max-w-[calc(100vw-2rem)]">
      {toasts.map((t) => (
        <ToastItem key={t.id} id={t.id} message={t.message} type={t.type} />
      ))}
    </div>
  );
}
