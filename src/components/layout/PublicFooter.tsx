import { Link } from 'react-router-dom';
import { DATA_PLACEHOLDER, OFFICIAL_ORG_NAME } from '@/src/constants/branding';
import { isSafeUrl } from '@/src/lib/sanitize';
import type { SiteSettings } from '@/src/types/models';

const QUICK_LINKS = [
  { to: '/profil', label: 'Profil & Sejarah' },
  { to: '/kepengurusan', label: 'Kepengurusan' },
  { to: '/berita', label: 'Berita & Kajian' },
  { to: '/agenda', label: 'Agenda Kegiatan' },
  { to: '/galeri', label: 'Galeri Dokumentasi' },
  { to: '/kontak', label: 'Kontak & Sekretariat' },
] as const;

interface PublicFooterProps {
  settings?: Partial<SiteSettings> | null;
}

export function PublicFooter({ settings }: PublicFooterProps) {
  const orgName = settings?.organization_name || OFFICIAL_ORG_NAME;
  const address = settings?.secretariat_address?.trim() || DATA_PLACEHOLDER;
  const email = settings?.official_email?.trim() || DATA_PLACEHOLDER;
  const socialLinks = (settings?.social_links || []).filter((item) => isSafeUrl(item.url));
  const currentYear = new Date().getFullYear();

  return (
    <footer className="on-brand bg-[var(--color-brand-primary)] text-white mt-auto border-t border-[#034630]">
      <div className="site-container py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
          {/* Bagian 1: Identitas & Kontak Ringkas */}
          <div className="md:col-span-7 flex flex-col gap-3">
            <h2 className="font-display text-lg font-bold text-white tracking-tight">
              {orgName}
            </h2>
            <dl className="m-0 space-y-2 text-sm text-[var(--color-surface-paper)] leading-relaxed">
              <div>
                <dt className="inline font-semibold text-white">Sekretariat: </dt>
                <dd className="inline m-0">{address}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-white">Surel Resmi: </dt>
                <dd className="inline m-0">
                  {settings?.official_email ? (
                    <a
                      href={`mailto:${settings.official_email}`}
                      className="text-white underline underline-offset-4 hover:text-[var(--color-accent-gold)]"
                    >
                      {settings.official_email}
                    </a>
                  ) : (
                    <span>{email}</span>
                  )}
                </dd>
              </div>
            </dl>

            {socialLinks.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                {socialLinks.map((social) => (
                  <a
                    key={`${social.platform}-${social.url}`}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-white underline underline-offset-4 hover:text-[var(--color-accent-gold)] py-1"
                  >
                    {social.platform}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Bagian 2: Navigasi Cepat */}
          <div className="md:col-span-5">
            <h2 className="font-display text-base font-semibold text-white mb-3">
              Navigasi Cepat
            </h2>
            <ul className="list-none p-0 m-0 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="inline-block py-1 text-[var(--color-surface-paper)] hover:text-[var(--color-accent-gold)] underline-offset-4 hover:underline no-underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bagian 3: Baris Bawah */}
        <div className="mt-10 pt-6 border-t border-white/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-[var(--color-surface-paper)]">
          <p className="m-0 tabular-nums">
            &copy; {currentYear} {orgName}. Seluruh hak cipta dilindungi.
          </p>
          <Link
            to="/admin/login"
            className="text-[var(--color-surface-paper)] hover:text-[var(--color-accent-gold)] underline underline-offset-4 self-start sm:self-auto py-1"
          >
            Portal Pengurus
          </Link>
        </div>
      </div>
    </footer>
  );
}
