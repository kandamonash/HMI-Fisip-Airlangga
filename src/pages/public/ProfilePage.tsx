import { useState } from 'react';
import { ButtonLink } from '@/src/components/ui/Button';
import { ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { DATA_PLACEHOLDER, HISTORY_PLACEHOLDER } from '@/src/constants/branding';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { formatDateId } from '@/src/lib/format';
import { sanitizeEditorialHtml } from '@/src/lib/sanitize';

const SECTIONS = [
  { id: 'profil-organisasi', label: '1. Profil Organisasi' },
  { id: 'sejarah-organisasi', label: '2. Sejarah Organisasi' },
  { id: 'visi-misi', label: '3. Visi dan Misi' },
] as const;

export function ProfilePage() {
  const { settings, loading, error, reloadSettings } = useSiteSettings();
  const [activeAnchor, setActiveAnchor] = useState<string>('profil-organisasi');

  const aboutHtml = settings.profile_about_html
    ? sanitizeEditorialHtml(settings.profile_about_html)
    : '';
  const historyHtml = settings.profile_history_html
    ? sanitizeEditorialHtml(settings.profile_history_html)
    : '';
  const vision = settings.profile_vision?.trim() || '';
  const missions = settings.profile_missions || [];

  return (
    <PublicLayout settings={settings}>
      <section className="py-10 sm:py-14 border-b border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)]">
        <div className="site-container">
          <h1 className="text-[2rem] lg:text-[2.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)] max-w-3xl">
            Profil HMI Komisariat FISIP Universitas Airlangga
          </h1>
          <p className="mt-3 text-base text-[var(--color-ink-muted)] max-w-[65ch]">
            Jati diri kelembagaan, catatan sejarah, serta arah gerak (Visi dan Misi) komisariat di
            lingkungan Fakultas Ilmu Sosial dan Ilmu Politik Universitas Airlangga.
          </p>
          {settings.profile_updated_at && (
            <p className="mt-2 text-[0.8125rem] font-medium text-[var(--color-ink-muted)] tabular-nums">
              Pembaruan terakhir: {formatDateId(settings.profile_updated_at)}
            </p>
          )}
        </div>
      </section>

      <section className="py-10 sm:py-14 lg:py-16">
        <div className="site-container">
          {loading ? (
            <LoadingState message="Memuat informasi profil organisasi..." rows={4} />
          ) : error ? (
            <ErrorState message={error} onRetry={reloadSettings} />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Daftar Isi: Statis di mobile/tablet, Sticky di Desktop (DESIGN.md 6.2) */}
              <aside className="lg:col-span-3 lg:sticky lg:top-24">
                <nav
                  aria-label="Daftar isi halaman profil"
                  className="p-4 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]"
                >
                  <p className="text-[0.8125rem] font-semibold text-[var(--color-ink-primary)] mb-2">
                    Daftar Isi
                  </p>
                  <ul className="list-none p-0 m-0 space-y-1">
                    {SECTIONS.map((sec) => {
                      const isCurrent = activeAnchor === sec.id;
                      return (
                        <li key={sec.id}>
                          <a
                            href={`#${sec.id}`}
                            aria-current={isCurrent ? 'location' : undefined}
                            onClick={() => setActiveAnchor(sec.id)}
                            className={`flex items-center min-h-[44px] lg:min-h-[36px] px-2.5 py-1.5 text-sm rounded-[4px] no-underline transition-colors ${
                              isCurrent
                                ? 'font-semibold text-[var(--color-brand-primary)] bg-[var(--color-surface-canvas)] border-l-2 border-[var(--color-brand-primary)]'
                                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-canvas)]/70'
                            }`}
                          >
                            {sec.label}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              </aside>

              {/* Kolom Baca Tunggal (max 68ch, Source Serif 4) */}
              <div className="lg:col-span-9 space-y-12">
                <section id="profil-organisasi" aria-labelledby="heading-profil" className="scroll-mt-24">
                  <h2
                    id="heading-profil"
                    className="text-[1.5rem] lg:text-[2rem] font-bold leading-[1.22] tracking-[-0.015em] text-[var(--color-ink-primary)] pb-3 border-b border-[var(--color-border-hairline)] mb-6"
                  >
                    Profil Organisasi
                  </h2>
                  {aboutHtml ? (
                    <div
                      className="editorial-prose"
                      dangerouslySetInnerHTML={{ __html: aboutHtml }}
                    />
                  ) : (
                    <p className="editorial-prose text-[var(--color-ink-muted)]">
                      {DATA_PLACEHOLDER} Naskah profil resmi organisasi belum diisi oleh pengurus
                      melalui portal administrator.
                    </p>
                  )}
                </section>

                <section id="sejarah-organisasi" aria-labelledby="heading-sejarah" className="scroll-mt-24">
                  <h2
                    id="heading-sejarah"
                    className="text-[1.5rem] lg:text-[2rem] font-bold leading-[1.22] tracking-[-0.015em] text-[var(--color-ink-primary)] pb-3 border-b border-[var(--color-border-hairline)] mb-6"
                  >
                    Sejarah Organisasi
                  </h2>
                  {historyHtml ? (
                    <div
                      className="editorial-prose"
                      dangerouslySetInnerHTML={{ __html: historyHtml }}
                    />
                  ) : (
                    <p className="editorial-prose text-[var(--color-ink-muted)]">
                      {HISTORY_PLACEHOLDER} Naskah sejarah terverifikasi HMI Komisariat FISIP
                      Universitas Airlangga belum diterbitkan.
                    </p>
                  )}
                </section>

                <section id="visi-misi" aria-labelledby="heading-visi-misi" className="scroll-mt-24">
                  <h2
                    id="heading-visi-misi"
                    className="text-[1.5rem] lg:text-[2rem] font-bold leading-[1.22] tracking-[-0.015em] text-[var(--color-ink-primary)] pb-3 border-b border-[var(--color-border-hairline)] mb-6"
                  >
                    Visi dan Misi
                  </h2>

                  <div className="max-w-[var(--layout-prose-max-width)] space-y-8">
                    <div className="p-6 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]">
                      <h3 className="text-base font-bold text-[var(--color-brand-primary)] mb-2">
                        Visi
                      </h3>
                      <p className="font-serif-editorial text-lg leading-relaxed text-[var(--color-ink-primary)] m-0">
                        {vision || `${DATA_PLACEHOLDER} Pernyataan visi resmi belum diisi.`}
                      </p>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-[var(--color-ink-primary)] mb-3">
                        Misi
                      </h3>
                      {missions.length > 0 ? (
                        <ol className="editorial-prose list-decimal pl-6 space-y-2.5">
                          {missions.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ol>
                      ) : (
                        <p className="text-sm text-[var(--color-ink-muted)]">
                          {DATA_PLACEHOLDER} Daftar poin misi resmi belum diisi.
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                {/* Blok Penutup */}
                <div className="pt-8 border-t border-[var(--color-border-hairline)] flex flex-wrap gap-3">
                  <ButtonLink to="/kepengurusan" variant="primary">
                    Lihat Struktur Kepengurusan
                  </ButtonLink>
                  <ButtonLink to="/kontak" variant="secondary">
                    Hubungi Komisariat
                  </ButtonLink>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
