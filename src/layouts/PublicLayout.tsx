import React from 'react';
import { PublicHeader } from '@/src/components/layout/PublicHeader';
import { PublicFooter } from '@/src/components/layout/PublicFooter';
import type { SiteSettings } from '@/src/types/models';

interface PublicLayoutProps {
  children: React.ReactNode;
  settings?: Partial<SiteSettings> | null;
}

export function PublicLayout({ children, settings }: PublicLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)]">
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>
      <PublicHeader
        organizationName={settings?.organization_name}
        logoUrl={settings?.official_logo_url}
      />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <PublicFooter settings={settings} />
    </div>
  );
}
