import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Breadcrumb } from '@/src/components/ui/Breadcrumb';
import { ButtonLink } from '@/src/components/ui/Button';
import { AlertBanner, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { StatusBadge, type StatusTone } from '@/src/components/ui/StatusBadge';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { formatDateRangeId } from '@/src/lib/format';
import { isSafeUrl } from '@/src/lib/sanitize';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { NotFoundPage } from '@/src/pages/errors/NotFoundPage';
import { getAgendaBySlug } from '@/src/services/agendaService';
import type { Agenda, AgendaStatus } from '@/src/types/models';

function getStatusDisplay(status: AgendaStatus): { label: string; tone: StatusTone } {
  if (status === 'draft') return { label: 'Draf', tone: 'warning' };
  if (status === 'scheduled') return { label: 'Terjadwal', tone: 'success' };
  if (status === 'cancelled') return { label: 'Dibatalkan', tone: 'error' };
  return { label: 'Selesai', tone: 'neutral' };
}

export function AgendaDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSiteSettings();

  const [agenda, setAgenda] = useState<Agenda | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!slug || !isSupabaseConfigured) {
      setLoading(false);
      setNotFound(!slug);
      return;
    }

    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const data = await getAgendaBySlug(slug, true);
      if (!data) {
        setNotFound(true);
        return;
      }
      setAgenda(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat rincian agenda.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (notFound) {
    return <NotFoundPage />;
  }

  return (
    <PublicLayout settings={settings}>
      <div className="site-container py-10 sm:py-14">
        {loading ? (
          <LoadingState message="Memuat rincian agenda..." rows={3} />
        ) : error ? (
          <div className="space-y-4">
            <ErrorState message={error} onRetry={loadDetail} />
            <ButtonLink to="/agenda" variant="secondary">
              Kembali ke Daftar Agenda
            </ButtonLink>
          </div>
        ) : agenda ? (
          <div>
            <Breadcrumb
              items={[
                { label: 'Beranda', to: '/' },
                { label: 'Agenda', to: '/agenda' },
                { label: agenda.title },
              ]}
            />

            <header className="mb-8 pb-6 border-b border-[var(--color-border-hairline)]">
              <div className="mb-3">
                <StatusBadge
                  label={getStatusDisplay(agenda.status).label}
                  tone={getStatusDisplay(agenda.status).tone}
                />
              </div>
              <h1 className="text-[1.875rem] sm:text-[2.375rem] lg:text-[2.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)] max-w-4xl">
                {agenda.title}
              </h1>
              <p className="mt-2 text-base font-medium text-[var(--color-ink-muted)]">
                Penyelenggara: {agenda.organizer_unit}
              </p>
            </header>

            {/* Mobile/Tablet (< 1024px): Panel ringkasan tampil lebih dulu; Desktop (>= 1024px): Deskripsi kiri 8 col, Panel kanan 4 col */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <aside className="lg:col-span-4 lg:order-2 space-y-4">
                <div className="p-6 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]">
                  <h2 className="text-base font-bold text-[var(--color-ink-primary)] pb-3 border-b border-[var(--color-border-hairline)] mb-4">
                    Informasi Kegiatan
                  </h2>
                  <dl className="m-0 space-y-3 text-sm">
                    <div>
                      <dt className="font-semibold text-[var(--color-ink-primary)]">Tanggal</dt>
                      <dd className="m-0 mt-0.5 text-[var(--color-ink-muted)] tabular-nums">
                        {formatDateRangeId(agenda.start_date, agenda.end_date)}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[var(--color-ink-primary)]">Waktu</dt>
                      <dd className="m-0 mt-0.5 text-[var(--color-ink-muted)] tabular-nums">
                        {agenda.time_label}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[var(--color-ink-primary)]">
                        Lokasi / Platform
                      </dt>
                      <dd className="m-0 mt-0.5 text-[var(--color-ink-muted)]">
                        {agenda.location_or_platform}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[var(--color-ink-primary)]">
                        Penyelenggara
                      </dt>
                      <dd className="m-0 mt-0.5 text-[var(--color-ink-muted)]">
                        {agenda.organizer_unit}
                      </dd>
                    </div>
                    {agenda.target_audience && (
                      <div>
                        <dt className="font-semibold text-[var(--color-ink-primary)]">
                          Sasaran Peserta
                        </dt>
                        <dd className="m-0 mt-0.5 text-[var(--color-ink-muted)]">
                          {agenda.target_audience}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {agenda.status === 'scheduled' &&
                    agenda.registration_url &&
                    isSafeUrl(agenda.registration_url) && (
                      <div className="mt-6 pt-4 border-t border-[var(--color-border-hairline)]">
                        <a
                          href={agenda.registration_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-[0.9375rem] font-medium rounded-[4px] bg-[var(--color-btn-primary-bg)] text-[var(--color-btn-primary-text)] hover:bg-[var(--color-btn-primary-bg-hover)] no-underline transition-colors text-center"
                        >
                          Daftar Kegiatan (Tautan Resmi)
                        </a>
                      </div>
                    )}
                </div>

                {agenda.status === 'cancelled' && (
                  <AlertBanner
                    tone="error"
                    title="Kegiatan Dibatalkan"
                    message={
                      agenda.status_note ||
                      'Kegiatan ini telah dibatalkan oleh penyelenggara.'
                    }
                  />
                )}

                {agenda.status === 'completed' && agenda.registration_url && (
                  <AlertBanner
                    tone="info"
                    message="Pendaftaran ditutup karena kegiatan telah selesai dilaksanakan."
                  />
                )}
              </aside>

              <div className="lg:col-span-8 lg:order-1">
                <h2 className="text-xl font-bold text-[var(--color-ink-primary)] mb-4">
                  Deskripsi Kegiatan
                </h2>
                <div className="font-serif-editorial text-[1.0625rem] lg:text-[1.125rem] leading-[1.7] text-[var(--color-ink-primary)] max-w-[var(--layout-prose-max-width)] whitespace-pre-line">
                  {agenda.description}
                </div>

                {agenda.status === 'scheduled' && agenda.status_note && (
                  <div className="mt-6 max-w-[var(--layout-prose-max-width)]">
                    <AlertBanner tone="info" title="Catatan Kegiatan" message={agenda.status_note} />
                  </div>
                )}

                <div className="mt-10 pt-6 border-t border-[var(--color-border-hairline)]">
                  <ButtonLink to="/agenda" variant="secondary">
                    Kembali ke Daftar Agenda
                  </ButtonLink>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </PublicLayout>
  );
}
