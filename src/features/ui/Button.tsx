interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({ variant = 'primary', size = 'md', className = '', ...props }: ButtonProps) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all disabled:opacity-50 disabled:pointer-events-none';
  const variants = {
    primary: 'bg-primary-container text-white hover:bg-primary focus:outline-none focus:ring-2 focus:ring-primary/30 focus:ring-offset-2',
    ghost: 'bg-surface border border-border text-heading hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-border',
    destructive: 'bg-red-50 text-error hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-error',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props} />
  );
}
