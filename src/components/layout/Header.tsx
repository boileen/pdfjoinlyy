import { NavLink } from 'react-router-dom';
import { Icon } from '@/features/ui/Icon';

const LINKS = [
  { to: '/merge-pdf', label: 'Merge PDF', icon: 'call_merge' },
  { to: '/split-pdf', label: 'Split PDF', icon: 'call_split' },
  { to: '/tools', label: 'All Tools', icon: 'grid_view' },
] as const;

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-white/90 backdrop-blur-xl">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 md:px-6">
        <NavLink to="/" className="flex min-w-0 items-center" aria-label="PDFJoinly home">
          <img
            src="/brand-logo.png"
            alt="PDFJoinly"
            className="h-8 w-auto object-contain flex-shrink-0 md:h-9"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        </NavLink>

        <nav
          className="hidden items-center gap-1 rounded-full bg-surface-low p-1 md:flex"
          aria-label="Main navigation"
        >
          {LINKS.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-full px-4 py-1.5 text-body-sm transition-all ${
                  isActive
                    ? 'bg-surface font-semibold text-primary-container shadow-sm'
                    : 'text-body hover:text-heading'
                }`
              }
            >
              <Icon name={icon} size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        <span aria-hidden="true" />
      </div>

      <nav
        className="flex items-center justify-center gap-2 border-t border-border bg-white px-4 py-2 md:hidden"
        aria-label="Mobile navigation"
      >
        {LINKS.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-1 rounded-full px-3 py-1.5 text-body-sm ${
                isActive ? 'bg-primary-fixed font-semibold text-primary' : 'text-body'
              }`
            }
          >
            <Icon name={icon} size={16} />
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
