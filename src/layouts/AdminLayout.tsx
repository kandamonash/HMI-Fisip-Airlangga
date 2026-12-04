import React, { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { OfficialLogo } from '@/src/components/ui/OfficialLogo';
import { OFFICIAL_SHORT_NAME } from '@/src/constants/branding';
import { useAuth } from '@/src/contexts/AuthContext';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';

interface NavGroup {
  label: string;
  items: Array<{
    to: string;
    label: string;
    end?: boolean;
    superAdminOnly?: boolean;
  }>;
}

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Ringkasan',
    items: [{ to: '/admin', label: 'Dashboard', end: true }],
  },
  {
    label: 'Publikasi',
    items: [
      { to: '/admin/artikel', label: 'Artikel' },
      { to: '/admin/agenda', label: 'Agenda' },
      { to: '/admin/galeri', label: 'Galeri' },
    ],
  },
  {
    label: 'Kelembagaan',
    items: [{ to: '/admin/kepengurusan', label: 'Pengurus & Periode' }],
  },
  {
    label: 'Operasional & Sistem',
    items: [
      { to: '/admin/pesan', label: 'Pesan Kontak' },
      { to: '/admin/administrator', label: 'Akun Administrator', superAdminOnly: true },
      { to: '/admin/log-aktivitas', label: 'Log Aktivitas' },
      { to: '/admin/pengaturan', label: 'Pengaturan Situs', superAdminOnly: true },
    ],
  },
];

interface AdminLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function AdminLayout({ title, children }: AdminLayoutProps) {
  const { profile, isSuperAdmin, signOut } = useAuth();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const drawerId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  const handleCloseDrawer = () => {
    setMobileOpen(false);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  };

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/admin/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const renderSidebarNav = (onLinkClick?: () => void) => (
    <nav aria-label="Menu navigasi administrator" className="space-y-6">
      {ADMIN_NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(
          (item) => !item.superAdminOnly || isSuperAdmin
        );
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.label}>
            <p className="px-3 mb-1.5 text-xs font-semibold text-[var(--color-ink-muted)]">
              {group.label}
            </p>
            <ul className="list-none p-0 m-0 space-y-1">
              {visibleItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onLinkClick}
                    className={({ isActive }) =>
                      `flex items-center min-h-[44px] px-3 py-2 text-sm rounded-[4px] no-underline transition-colors ${
                        isActive
                          ? 'bg-[var(--color-brand-primary)] text-white font-semibold on-brand'
                          : 'text-[var(--color-ink-primary)] font-medium hover:bg-[var(--color-surface-interactive-hover)]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)]">
      <a href="#admin-main-content" className="skip-link">
        Langsung ke area kerja admin
      </a>

      {/* Topbar Admin */}
      <header
        style={{ zIndex: 'var(--z-sticky)' }}
        className="sticky top-0 bg-[var(--color-surface-canvas)] border-b border-[var(--color-border-hairline)]"
      >
        <div className="px-4 lg:px-6 min-h-[4rem] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={triggerRef}
              type="button"
              aria-expanded={mobileOpen}
              aria-controls={drawerId}
              aria-label="Buka menu samping administrator"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[4px] border border-[var(--color-border-control)] bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-expanded={!sidebarCollapsed}
              aria-label={sidebarCollapsed ? 'Tampilkan panel samping' : 'Sembunyikan panel samping'}
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-[4px] border border-[var(--color-border-hairline)] text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] cursor-pointer shrink-0"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <Link
              to="/admin"
              className="inline-flex items-center gap-2.5 no-underline min-w-0"
            >
              <OfficialLogo src={settings.official_logo_url} size={32} decorative />
              <span className="font-display font-bold text-sm sm:text-base text-[var(--color-ink-primary)] truncate">
                Portal Admin · {OFFICIAL_SHORT_NAME}
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center min-h-[36px] px-2.5 text-sm font-medium text-[var(--color-link-default)] hover:text-[var(--color-link-hover)] hover:underline underline-offset-4 whitespace-nowrap"
            >
              Lihat Situs Publik
            </Link>

            {profile && (
              <div className="hidden md:flex flex-col items-end leading-tight">
                <span className="text-sm font-semibold text-[var(--color-ink-primary)]">
                  {profile.full_name}
                </span>
                <span className="text-xs text-[var(--color-ink-muted)]">
                  {profile.role === 'super_admin' ? 'Super Admin' : 'Editor'}
                </span>
              </div>
            )}

            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={signingOut}
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{signingOut ? 'Keluar...' : 'Keluar'}</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex min-w-0">
        {/* Desktop Sidebar */}
        {!sidebarCollapsed && (
          <aside className="hidden lg:block w-64 shrink-0 bg-[var(--color-surface-paper)] border-r border-[var(--color-border-hairline)] p-4">
            {renderSidebarNav()}
          </aside>
        )}

        {/* Mobile Sidebar Drawer */}
        {mobileOpen && (
          <div
            className="lg:hidden fixed inset-0"
            style={{ zIndex: 'var(--z-drawer-backdrop)', backgroundColor: 'rgba(24, 26, 24, 0.45)' }}
            onClick={handleCloseDrawer}
          >
            <div
              id={drawerId}
              role="dialog"
              aria-modal="true"
              aria-label="Menu samping administrator"
              style={{ zIndex: 'var(--z-drawer)' }}
              className="fixed top-0 left-0 bottom-0 w-full max-w-xs bg-[var(--color-surface-paper)] border-r border-[var(--color-border-hairline)] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)]">
                <span className="font-display font-bold text-base text-[var(--color-brand-primary)]">
                  Navigasi Admin
                </span>
                <button
                  ref={closeBtnRef}
                  type="button"
                  aria-label="Tutup menu samping"
                  onClick={handleCloseDrawer}
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[4px] border border-[var(--color-border-control)] bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                {profile && (
                  <div className="mb-4 pb-3 border-b border-[var(--color-border-hairline)]">
                    <p className="text-sm font-semibold text-[var(--color-ink-primary)] m-0">
                      {profile.full_name}
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)] m-0 mt-0.5">
                      {profile.role === 'super_admin' ? 'Super Admin' : 'Editor'}
                    </p>
                  </div>
                )}
                {renderSidebarNav(() => setMobileOpen(false))}
                <div className="mt-6 pt-4 border-t border-[var(--color-border-hairline)]">
                  <Link
                    to="/"
                    className="flex items-center min-h-[44px] px-3 text-sm font-medium text-[var(--color-link-default)] underline underline-offset-4"
                  >
                    Lihat Situs Publik
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Workspace */}
        <main
          id="admin-main-content"
          tabIndex={-1}
          className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 focus:outline-none"
        >
          <div className="max-w-6xl mx-auto">
            <h1 className="text-[1.5rem] sm:text-[1.875rem] font-bold tracking-[-0.015em] text-[var(--color-ink-primary)] mb-6">
              {title}
            </h1>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
