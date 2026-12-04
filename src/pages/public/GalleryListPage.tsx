import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FilterToolbar } from '@/src/components/ui/FilterToolbar';
import { Pagination } from '@/src/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { formatDateId } from '@/src/lib/format';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { listDistinctAlbumPeriods, listGalleryAlbums } from '@/src/services/galleryService';
import type { GalleryAlbum, PaginatedResult } from '@/src/types/models';

const PAGE_SIZE = 9;

export function GalleryListPage() {
  const { settings } = useSiteSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const currentPage = Math.max(1, Number(searchParams.get('page') || '1') || 1);
  const activePeriod = searchParams.get('periode') || 'all';
  const activeQuery = searchParams.get('q') || '';

  const [searchInput, setSearchInput] = useState(activeQuery);
  const [periods, setPeriods] = useState<string[]>([]);
  const [result, setResult] = useState<PaginatedResult<GalleryAlbum>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: PAGE_SIZE,
    totalPages: 1,
  });
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(activeQuery);
  }, [activeQuery]);

  const loadGallery = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [periodList, albumsRes] = await Promise.all([
        listDistinctAlbumPeriods(true),
        listGalleryAlbums({
          page: currentPage,
          pageSize: PAGE_SIZE,
          periodLabel: activePeriod,
          search: activeQuery,
          publishedOnly: true,
        }),
      ]);
      setPeriods(periodList);
      setResult(albumsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar album galeri.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, activePeriod, activeQuery]);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery]);

  const isFiltered = activePeriod !== 'all' || activeQuery.trim().length > 0;

  const updateParams = (next: { q?: string; periode?: string; page?: number }) => {
    const params = new URLSearchParams();
    const qVal = next.q !== undefined ? next.q.trim() : activeQuery.trim();
    const periodVal = next.periode !== undefined ? next.periode : activePeriod;
    const pageVal = next.page ?? 1;

    if (qVal) params.set('q', qVal);
    if (periodVal && periodVal !== 'all') params.set('periode', periodVal);
    if (pageVal > 1) params.set('page', String(pageVal));
    setSearchParams(params);
  };

  const handleReset = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const buildPageHref = (page: number) => {
    const params = new URLSearchParams();
    if (activeQuery.trim()) params.set('q', activeQuery.trim());
    if (activePeriod !== 'all') params.set('periode', activePeriod);
    if (page > 1) params.set('page', String(page));
    const qs = params.toString();
    return qs ? `/galeri?${qs}` : '/galeri';
  };

  return (
    <PublicLayout settings={settings}>
      <section className="py-10 sm:py-14 border-b border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)]">
        <div className="site-container">
          <h1 className="text-[2rem] lg:text-[2.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)]">
            Galeri Dokumentasi
          </h1>
          <p className="mt-3 text-base text-[var(--color-ink-muted)] max-w-[65ch]">
            Arsip visual kegiatan perkaderan, diskusi publik, dan aktivitas kelembagaan HMI
            Komisariat FISIP Universitas Airlangga.
          </p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="site-container">
          <FilterToolbar
            searchLabel="Cari Judul Album"
            searchPlaceholder="Nama kegiatan atau album..."
            searchValue={searchInput}
            onSearchChange={setSearchInput}
            onSearchSubmit={() => updateParams({ q: searchInput, page: 1 })}
            filters={[
              {
                id: 'filter-periode-galeri',
                label: 'Periode',
                value: activePeriod,
                options: [
                  { value: 'all', label: 'Semua Periode' },
                  ...periods.map((p) => ({ value: p, label: p })),
                ],
                onChange: (val) => updateParams({ periode: val, page: 1 }),
              },
            ]}
            isFiltered={isFiltered}
            resultCount={result.total}
            onReset={handleReset}
          />

          <div aria-live="polite" className="sr-only">
            {!loading && `Menampilkan ${result.items.length} dari ${result.total} album dokumentasi.`}
          </div>

          {loading ? (
            <LoadingState message="Memuat daftar album galeri..." rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadGallery} />
          ) : result.items.length === 0 ? (
            <EmptyState
              title={isFiltered ? 'Album Tidak Ditemukan' : 'Belum Ada Album Dokumentasi'}
              description={
                isFiltered
                  ? 'Tidak ada album yang cocok dengan pencarian atau periode yang dipilih.'
                  : 'Belum ada album dokumentasi kegiatan yang dipublikasikan.'
              }
              isFilteredEmpty={isFiltered}
              onResetFilter={handleReset}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {result.items.map((album) => (
                  <article
                    key={album.id}
                    className="border-b border-[var(--color-border-hairline)] pb-5 flex flex-col"
                  >
                    <Link
                      to={`/galeri/${album.slug}`}
                      className="block aspect-[4/3] w-full overflow-hidden rounded-[2px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)] mb-3.5"
                    >
                      {album.cover_photo_url ? (
                        <img
                          src={album.cover_photo_url}
                          alt={`Sampul album ${album.title}`}
                          width={600}
                          height={450}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-4 text-center text-sm text-[var(--color-ink-muted)]">
                          Belum ada foto sampul
                        </div>
                      )}
                    </Link>

                    <div className="flex flex-wrap items-center gap-x-2 text-[0.8125rem] font-medium text-[var(--color-ink-muted)] tabular-nums mb-1">
                      <span>{formatDateId(album.event_date)}</span>
                      <span aria-hidden="true">·</span>
                      <span>Periode {album.period_label}</span>
                      <span aria-hidden="true">·</span>
                      <span>{album.photo_count ?? 0} foto</span>
                    </div>

                    <h2 className="text-lg font-semibold leading-snug text-[var(--color-ink-primary)]">
                      <Link
                        to={`/galeri/${album.slug}`}
                        className="text-[var(--color-ink-primary)] hover:text-[var(--color-link-hover)] hover:underline underline-offset-4 no-underline"
                      >
                        {album.title}
                      </Link>
                    </h2>
                  </article>
                ))}
              </div>

              <Pagination
                currentPage={result.page}
                totalPages={result.totalPages}
                buildHref={buildPageHref}
                ariaLabel="Navigasi halaman galeri"
              />
            </>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
