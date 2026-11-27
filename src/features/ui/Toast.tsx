interface ToastProps {
  message: string;
  type: 'info' | 'error' | 'success';
  onDismiss: () => void;
}

export function Toast({ message, type, onDismiss }: ToastProps) {
  const styles = {
    info: 'bg-blue-50 text-blue-900 border border-blue-200',
    error: 'bg-red-50 text-red-900 border border-red-200',
    success: 'bg-emerald-50 text-emerald-900 border border-emerald-200',
  };
  return (
    <div
      className={`flex items-center gap-3 border rounded-md px-4 py-3 ${styles[type]} mb-4`}
      role="alert"
    >
      <span className="text-sm">{message}</span>
      <button onClick={onDismiss} className="ml-auto text-body hover:text-heading">
        ✕
      </button>
    </div>
  );
}
