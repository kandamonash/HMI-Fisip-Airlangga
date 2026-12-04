import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { OfficialLogo } from '@/src/components/ui/OfficialLogo';
import { OFFICIAL_SHORT_NAME } from '@/src/constants/branding';

const PUBLIC_NAV_ITEMS = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/profil', label: 'Profil', end: false },
  { to: '/kepengurusan', label: 'Kepengurusan', end: false },
  { to: '/berita', label: 'Berita', end: false },
  { to: '/agenda', label: 'Agenda', end: false },
  { to: '/galeri', label: 'Galeri', end: false },
  { to: '/kontak', label: 'Kontak', end: false },
] as const;

interface PublicHeaderProps {
  organizationName?: string;
  logoUrl?: string | null;
}

export function PublicHeader({
  organizationName = OFFICIAL_SHORT_NAME,
  logoUrl,
}: PublicHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, location.search]);

  // Keyboard Escape + body scroll lock + focus management
  useEffect(() => {
    if (!drawerOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setDrawerOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen]);

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
    window.setTimeout(() => {
      triggerRef.current?.focus();
    }, 0);
  };

  return (
    <header
      style={{ zIndex: 'var(--z-sticky)' }}
      className="sticky top-0 bg-[var(--color-surface-canvas)] border-b border-[var(--color-border-hairline)]"
    >
      <div className="site-container flex items-center justify-between gap-4 min-h-[4rem] py-2.5">
        <Link
          to="/"
          className="inline-flex items-center gap-3 text-[var(--color-brand-primary)] no-underline min-h-[44px] min-w-0"
        >
          <OfficialLogo src={logoUrl} size={40} decorative />
          <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[var(--color-ink-primary)] truncate">
            {organizationName}
          </span>
        </Link>

        {/* Desktop Navigation (>= 1024px) */}
        <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-6">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `py-2 text-[0.9375rem] whitespace-nowrap shrink-0 no-underline transition-colors border-b-2 ${
                  isActive
                    ? 'font-semibold text-[var(--color-brand-primary)] border-[var(--color-brand-primary)]'
                    : 'font-medium text-[var(--color-ink-primary)] border-transparent hover:text-[var(--color-link-hover)] hover:border-[var(--color-border-hairline)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Mobile & Tablet Menu Button (< 1024px) */}
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={drawerOpen}
          aria-controls={drawerId}
          aria-label="Buka menu navigasi"
          onClick={() => setDrawerOpen(true)}
          className="lg:hidden inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3 border border-[var(--color-border-control)] rounded-[4px] bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
          <span className="text-sm font-medium">Menu</span>
        </button>
      </div>

      {/* Mobile Drawer Backdrop & Panel */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0"
          style={{ zIndex: 'var(--z-drawer-backdrop)', backgroundColor: 'rgba(24, 26, 24, 0.45)' }}
          onClick={handleCloseDrawer}
        >
          <div
            id={drawerId}
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi utama"
            style={{ zIndex: 'var(--z-drawer)' }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-xs bg-[var(--color-surface-canvas)] border-l border-[var(--color-border-hairline)] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border-hairline)]">
              <span className="font-display font-bold text-base text-[var(--color-brand-primary)]">
                Menu Navigasi
              </span>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Tutup menu navigasi"
                onClick={handleCloseDrawer}
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[4px] border border-[var(--color-border-control)] text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Navigasi utama mobile" className="flex-1 overflow-y-auto p-4">
              <ul className="list-none p-0 m-0 divide-y divide-[var(--color-border-hairline)]">
                {PUBLIC_NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center min-h-[44px] px-2 py-2.5 text-base no-underline transition-colors ${
                          isActive
                            ? 'font-semibold text-[var(--color-brand-primary)] bg-[var(--color-surface-paper)]'
                            : 'font-medium text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-paper)]'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
