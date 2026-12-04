import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '@/src/components/ui/Button';
import { ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { DATA_PLACEHOLDER, OFFICIAL_ORG_NAME } from '@/src/constants/branding';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { formatDateId, getDateBadgeParts } from '@/src/lib/format';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { listUpcomingAgendas } from '@/src/services/agendaService';
import { listHomeHighlightArticles } from '@/src/services/articleService';
import { listManagementPeriods } from '@/src/services/managementService';
import type { Agenda, Article, ManagementPeriod } from '@/src/types/models';

export function HomePage() {
  const { settings } = useSiteSettings();
  const [articles, setArticles] = useState<Article[]>([]);
  const [agendas, setAgendas] = useState<Agenda[]>([]);
  const [activePeriod, setActivePeriod] = useState<ManagementPeriod | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const loadHomeData = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [articleList, agendaList, periods] = await Promise.all([
        listHomeHighlightArticles(5),
        listUpcomingAgendas(4),
        listManagementPeriods(),
      ]);
      setArticles(articleList);
      setAgendas(agendaList);
      setActivePeriod(periods.find((p) => p.is_active) || periods[0] || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data beranda.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  const featuredArticle = articles[0] || null;
  const secondaryArticles = articles.slice(1, 5);
  const hasHeroImage = Boolean(settings.home_hero_image_url);

  return (
    <PublicLayout settings={settings}>
      {/* Blok 1: Editorial Lead Adaptif */}
      <section className="py-12 sm:py-16 lg:py-24 border-b border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)]">
        <div className="site-container">
          <div
            className={
              hasHeroImage
                ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center'
                : 'max-w-4xl'
            }
          >
            <div className={hasHeroImage ? 'lg:col-span-7' : ''}>
              <p className="text-[0.8125rem] font-medium text-[var(--color-ink-muted)] mb-3">
                Portal Resmi Organisasi Mahasiswa
              </p>
              <h1 className="text-[2rem] lg:text-[3rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)] text-balance">
                {settings.organization_name || OFFICIAL_ORG_NAME}
              </h1>
              <p className="mt-5 text-base lg:text-lg text-[var(--color-ink-muted)] leading-relaxed max-w-[65ch]">
                {settings.home_statement?.trim() || DATA_PLACEHOLDER}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink to="/profil" variant="primary">
                  Baca Profil & Sejarah
                </ButtonLink>
                <ButtonLink to="/berita" variant="secondary">
                  Lihat Berita Terbaru
                </ButtonLink>
              </div>
            </div>

            {hasHeroImage && settings.home_hero_image_url && (
              <div className="lg:col-span-5">
                <div className="aspect-[16/10] w-full overflow-hidden rounded-[2px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)]">
                  <img
                    src={settings.home_hero_image_url}
                    alt={
                      settings.home_hero_image_alt ||
                      `Dokumentasi kegiatan ${settings.organization_name || OFFICIAL_ORG_NAME}`
                    }
                    width={800}
                    height={500}
                    fetchPriority="high"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Blok 2: Sorotan Berita & Dokumentasi (Asimetris 7:5 di Desktop) */}
      <section className="py-12 sm:py-16 border-b border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)]">
        <div className="site-container">
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
            <h2 className="text-[1.5rem] lg:text-[2.125rem] font-bold leading-[1.22] tracking-[-0.015em] text-[var(--color-ink-primary)]">
              Sorotan Berita & Kajian
            </h2>
            <Link
              to="/berita"
              className="text-sm font-semibold text-[var(--color-link-default)] hover:text-[var(--color-link-hover)] hover:underline underline-offset-4 py-1"
            >
              Lihat Semua Berita
            </Link>
          </div>

          {loading ? (
            <LoadingState message="Memuat sorotan berita dan agenda..." rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadHomeData} />
          ) : !featuredArticle ? (
            <div className="p-6 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]">
              <p className="text-sm text-[var(--color-ink-muted)] m-0">
                Belum ada berita atau kajian yang diterbitkan saat ini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* Artikel Utama */}
              <article className="lg:col-span-7">
                {featuredArticle.cover_image_url && (
                  <div className="mb-4 aspect-[16/9] w-full overflow-hidden rounded-[2px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)]">
                    <img
                      src={featuredArticle.cover_image_url}
                      alt={featuredArticle.cover_image_alt || featuredArticle.title}
                      width={800}
                      height={450}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] font-medium text-[var(--color-ink-muted)] mb-2">
                  <span className="text-[var(--color-brand-primary)] font-semibold">
                    {featuredArticle.category?.name || 'Publikasi'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <time
                    dateTime={featuredArticle.published_at || featuredArticle.created_at}
                    className="tabular-nums"
                  >
                    {formatDateId(featuredArticle.published_at || featuredArticle.created_at)}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span>{featuredArticle.author_label}</span>
                </div>
                <h3 className="text-[1.375rem] lg:text-[1.625rem] font-bold leading-snug text-[var(--color-ink-primary)]">
                  <Link
                    to={`/berita/${featuredArticle.slug}`}
                    className="text-[var(--color-ink-primary)] hover:text-[var(--color-link-hover)] hover:underline underline-offset-4 no-underline"
                  >
                    {featuredArticle.title}
                  </Link>
                </h3>
                <p className="mt-2.5 text-base text-[var(--color-ink-muted)] leading-relaxed line-clamp-3">
                  {featuredArticle.excerpt}
                </p>
              </article>

              {/* Daftar Berita Pendamping */}
              <div className="lg:col-span-5">
                {secondaryArticles.length > 0 ? (
                  <ul className="list-none p-0 m-0 divide-y divide-[var(--color-border-hairline)] border-t border-b border-[var(--color-border-hairline)]">
                    {secondaryArticles.map((article) => (
                      <li key={article.id} className="py-4 first:pt-3 last:pb-3">
                        <div className="flex flex-wrap items-center gap-x-2 text-[0.8125rem] font-medium text-[var(--color-ink-muted)] mb-1">
                          <span className="text-[var(--color-brand-primary)]">
                            {article.category?.name || 'Publikasi'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <time
                            dateTime={article.published_at || article.created_at}
                            className="tabular-nums"
                          >
                            {formatDateId(article.published_at || article.created_at)}
                          </time>
                        </div>
                        <h3 className="text-base font-semibold leading-snug text-[var(--color-ink-primary)]">
                          <Link
                            to={`/berita/${article.slug}`}
                            className="text-[var(--color-ink-primary)] hover:text-[var(--color-link-hover)] hover:underline underline-offset-4 no-underline"
                          >
                            {article.title}
                          </Link>
                        </h3>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="p-5 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]">
                    <p className="text-sm text-[var(--color-ink-muted)] m-0">
                      Publikasi tambahan akan tampil di daftar ini setelah diterbitkan.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Blok 3: Agenda Mendatang */}
      <section className="py-12 sm:py-16 bg-[var(--color-surface-paper)] border-b border-[var(--color-border-hairline)]">
        <div className="site-container">
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
            <h2 className="text-[1.5rem] lg:text-[2.125rem] font-bold leading-[1.22] tracking-[-0.015em] text-[var(--color-ink-primary)]">
              Agenda Mendatang
            </h2>
            <Link
              to="/agenda"
              className="text-sm font-semibold text-[var(--color-link-default)] hover:text-[var(--color-link-hover)] hover:underline underline-offset-4 py-1"
            >
              Lihat Semua Agenda
            </Link>
          </div>

          {loading ? (
            <LoadingState message="Memuat jadwal agenda..." rows={2} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadHomeData} />
          ) : agendas.length === 0 ? (
            <div className="p-6 bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <p className="text-sm text-[var(--color-ink-muted)] m-0">
                Belum ada agenda terdekat yang dijadwalkan saat ini.
              </p>
              <div className="flex flex-wrap gap-3">
                <ButtonLink to="/agenda" variant="secondary" size="sm">
                  Lihat Arsip Agenda
                </ButtonLink>
                <ButtonLink to="/kontak" variant="secondary" size="sm">
                  Hubungi Pengurus
                </ButtonLink>
              </div>
            </div>
          ) : (
            <ul className="list-none p-0 m-0 divide-y divide-[var(--color-border-hairline)] border-t border-b border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)]">
              {agendas.map((agenda) => {
                const badge = getDateBadgeParts(agenda.start_date);
                return (
                  <li
                    key={agenda.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6"
                  >
                    <div
                      aria-hidden="true"
                      className="shrink-0 w-16 py-2 px-2 text-center bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px] tabular-nums"
                    >
                      <span className="block text-xl font-bold leading-none text-[var(--color-brand-primary)]">
                        {badge.day}
                      </span>
                      <span className="block mt-1 text-xs font-semibold text-[var(--color-ink-muted)]">
                        {badge.month} {badge.year}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-semibold text-[var(--color-ink-primary)] leading-snug">
                        <Link
                          to={`/agenda/${agenda.slug}`}
                          className="text-[var(--color-ink-primary)] hover:text-[var(--color-link-hover)] hover:underline underline-offset-4 no-underline"
                        >
                          {agenda.title}
                        </Link>
                      </h3>
                      <p className="mt-1 text-sm text-[var(--color-ink-muted)] tabular-nums">
                        {formatDateId(agenda.start_date)} · {agenda.time_label} ·{' '}
                        {agenda.location_or_platform} · {agenda.organizer_unit}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <ButtonLink to={`/agenda/${agenda.slug}`} variant="secondary" size="sm">
                        Lihat Detail
                      </ButtonLink>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Blok 4: Pengantar Kelembagaan & Kepengurusan (Blok Kontras Deep HMI Green) */}
      <section className="on-brand py-12 sm:py-16 lg:py-20 bg-[var(--color-brand-primary)] text-white">
        <div className="site-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <p className="text-[0.8125rem] font-semibold text-[var(--color-accent-gold)] mb-2 tabular-nums">
                {activePeriod
                  ? `Kepengurusan Periode ${activePeriod.period_range}${
                      activePeriod.cabinet_name ? ` (${activePeriod.cabinet_name})` : ''
                    }`
                  : 'Kelembagaan Komisariat'}
              </p>
              <h2 className="text-[1.5rem] lg:text-[2.125rem] font-bold leading-[1.22] tracking-[-0.015em] text-white">
                Struktur Kepengurusan & Sejarah Komisariat
              </h2>
              <p className="mt-3 text-base text-[var(--color-surface-paper)] leading-relaxed max-w-[65ch]">
                Telusuri susunan pengurus aktif, arsip periode kepengurusan terdahulu, serta
                landasan sejarah, visi, dan misi {settings.organization_name || OFFICIAL_ORG_NAME}.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <Link
                to="/kepengurusan"
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-[0.9375rem] font-medium rounded-[4px] bg-white text-[var(--color-brand-primary)] hover:bg-[var(--color-surface-paper)] no-underline transition-colors whitespace-nowrap"
              >
                Struktur Kepengurusan
              </Link>
              <Link
                to="/profil"
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-[0.9375rem] font-medium rounded-[4px] border border-white/60 text-white hover:bg-white/10 no-underline transition-colors whitespace-nowrap"
              >
                Profil Organisasi
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
