interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'verified' | 'error';
}

export function Badge({ variant = 'default', className = '', children, ...props }: BadgeProps) {
  const variants = {
    default: 'bg-surface text-body px-2 py-0.5 rounded text-xs font-mono border border-border',
    verified: 'bg-verified-tint text-verified px-2 py-0.5 rounded text-xs font-mono border border-emerald-100',
    error: 'bg-red-50 text-error px-2 py-0.5 rounded text-xs font-mono border border-red-100',
  };
  return (
    <span className={`inline-flex items-center gap-1 ${variants[variant]} ${className}`} {...props}>
      {children}
    </span>
  );
}
