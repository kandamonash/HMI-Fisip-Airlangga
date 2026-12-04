import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ButtonLink } from '@/src/components/ui/Button';
import { FilterToolbar } from '@/src/components/ui/FilterToolbar';
import { Pagination } from '@/src/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { StatusBadge, type StatusTone } from '@/src/components/ui/StatusBadge';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { formatDateRangeId, getDateBadgeParts } from '@/src/lib/format';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { listAgendas } from '@/src/services/agendaService';
import type { Agenda, AgendaStatus } from '@/src/types/models';

const ARCHIVE_PAGE_SIZE = 10;

function getAgendaStatusBadge(status: AgendaStatus): { label: string; tone: StatusTone } {
  if (status === 'draft') return { label: 'Draf', tone: 'warning' };
  if (status === 'scheduled') return { label: 'Terjadwal', tone: 'success' };
  if (status === 'cancelled') return { label: 'Dibatalkan', tone: 'error' };
  return { label: 'Selesai', tone: 'neutral' };
}

export function AgendaListPage() {
  const { settings } = useSiteSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeStatus = (searchParams.get('status') as AgendaStatus | 'all') || 'all';
  const activeQuery = searchParams.get('q') || '';
  const archivePage = Math.max(1, Number(searchParams.get('page') || '1') || 1);

  const [searchInput, setSearchInput] = useState(activeQuery);
  const [agendas, setAgendas] = useState<Agenda[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(activeQuery);
  }, [activeQuery]);

  const loadAgendas = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await listAgendas({
        page: 1,
        pageSize: 200,
        status: activeStatus,
        publishedOnly: true,
        search: activeQuery,
        sortAsc: true,
      });
      setAgendas(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat jadwal agenda.');
    } finally {
      setLoading(false);
    }
  }, [activeStatus, activeQuery]);

  useEffect(() => {
    void loadAgendas();
  }, [loadAgendas]);

  const isFiltered = activeStatus !== 'all' || activeQuery.trim().length > 0;

  const todayStr = new Date().toISOString().slice(0, 10);

  const upcomingAgendas = useMemo(
    () =>
      agendas
        .filter((a) => a.status === 'scheduled' && a.start_date >= todayStr)
        .sort((a, b) => a.start_date.localeCompare(b.start_date)),
    [agendas, todayStr]
  );

  const archiveAgendasAll = useMemo(
    () =>
      agendas
        .filter((a) => !(a.status === 'scheduled' && a.start_date >= todayStr))
        .sort((a, b) => b.start_date.localeCompare(a.start_date)),
    [agendas, todayStr]
  );

  const archiveTotalPages = Math.max(1, Math.ceil(archiveAgendasAll.length / ARCHIVE_PAGE_SIZE));
  const safeArchivePage = Math.min(archivePage, archiveTotalPages);
  const archiveAgendas = archiveAgendasAll.slice(
    (safeArchivePage - 1) * ARCHIVE_PAGE_SIZE,
    safeArchivePage * ARCHIVE_PAGE_SIZE
  );

  const updateParams = (next: { q?: string; status?: string; page?: number }) => {
    const params = new URLSearchParams();
    const qVal = next.q !== undefined ? next.q.trim() : activeQuery.trim();
    const statusVal = next.status !== undefined ? next.status : activeStatus;
    const pageVal = next.page ?? 1;

    if (qVal) params.set('q', qVal);
    if (statusVal && statusVal !== 'all') params.set('status', statusVal);
    if (pageVal > 1) params.set('page', String(pageVal));
    setSearchParams(params);
  };

  const handleReset = () => {
    setSearchInput('');
    setSearchParams({});
  };

  return (
    <PublicLayout settings={settings}>
      <section className="py-10 sm:py-14 border-b border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)]">
        <div className="site-container">
          <h1 className="text-[2rem] lg:text-[2.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)]">
            Agenda Kegiatan
          </h1>
          <p className="mt-3 text-base text-[var(--color-ink-muted)] max-w-[65ch]">
            Jadwal kronologis agenda mendatang serta arsip kegiatan HMI Komisariat FISIP
            Universitas Airlangga.
          </p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="site-container">
          <FilterToolbar
            searchLabel="Cari Nama Kegiatan"
            searchPlaceholder="Judul kegiatan, tempat, atau bidang..."
            searchValue={searchInput}
            onSearchChange={setSearchInput}
            onSearchSubmit={() => updateParams({ q: searchInput, page: 1 })}
            filters={[
              {
                id: 'filter-status-agenda',
                label: 'Status',
                value: activeStatus,
                options: [
                  { value: 'all', label: 'Semua Status' },
                  { value: 'scheduled', label: 'Terjadwal' },
                  { value: 'completed', label: 'Selesai' },
                  { value: 'cancelled', label: 'Dibatalkan' },
                ],
                onChange: (val) => updateParams({ status: val, page: 1 }),
              },
            ]}
            isFiltered={isFiltered}
            resultCount={agendas.length}
            onReset={handleReset}
          />

          <div aria-live="polite" className="sr-only">
            {!loading && `Ditemukan ${agendas.length} agenda kegiatan.`}
          </div>

          {loading ? (
            <LoadingState message="Memuat jadwal agenda..." rows={4} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadAgendas} />
          ) : agendas.length === 0 ? (
            <EmptyState
              title={isFiltered ? 'Agenda Tidak Ditemukan' : 'Belum Ada Agenda Kegiatan'}
              description={
                isFiltered
                  ? 'Tidak ada agenda yang sesuai dengan filter yang dipilih.'
                  : 'Belum ada agenda mendatang maupun arsip kegiatan yang tercatat.'
              }
              isFilteredEmpty={isFiltered}
              onResetFilter={handleReset}
            />
          ) : (
            <div className="space-y-12">
              {/* Bagian 1: Agenda Mendatang */}
              {(activeStatus === 'all' || activeStatus === 'scheduled') && (
                <section aria-labelledby="heading-agenda-mendatang">
                  <h2
                    id="heading-agenda-mendatang"
                    className="text-[1.375rem] lg:text-[1.75rem] font-bold text-[var(--color-ink-primary)] pb-3 border-b border-[var(--color-border-hairline)] mb-4"
                  >
                    Agenda Mendatang
                  </h2>
                  {upcomingAgendas.length === 0 ? (
                    <div className="p-6 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]">
                      <p className="text-sm text-[var(--color-ink-muted)] m-0">
                        Belum ada agenda mendatang yang dijadwalkan saat ini.
                      </p>
                    </div>
                  ) : (
                    <AgendaChronologicalList items={upcomingAgendas} />
                  )}
                </section>
              )}

              {/* Bagian 2: Arsip Agenda */}
              {archiveAgendasAll.length > 0 && (
                <section aria-labelledby="heading-arsip-agenda">
                  <h2
                    id="heading-arsip-agenda"
                    className="text-[1.375rem] lg:text-[1.75rem] font-bold text-[var(--color-ink-primary)] pb-3 border-b border-[var(--color-border-hairline)] mb-4"
                  >
                    Arsip Agenda
                  </h2>
                  <AgendaChronologicalList items={archiveAgendas} />
                  <Pagination
                    currentPage={safeArchivePage}
                    totalPages={archiveTotalPages}
                    onPageChange={(page) => updateParams({ page })}
                    ariaLabel="Navigasi halaman arsip agenda"
                  />
                </section>
              )}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}

function AgendaChronologicalList({ items }: { items: Agenda[] }) {
  return (
    <ul className="list-none p-0 m-0 divide-y divide-[var(--color-border-hairline)] border border-[var(--color-border-hairline)] rounded-[4px] bg-[var(--color-surface-canvas)]">
      {items.map((agenda) => {
        const badge = getDateBadgeParts(agenda.start_date);
        const statusInfo = getAgendaStatusBadge(agenda.status);
        return (
          <li key={agenda.id} className="p-4 sm:p-5">
            {/* Desktop & Tablet (>= 640px): 3-zona horizontal */}
            <div className="hidden sm:flex sm:items-center gap-6">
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
                  {formatDateRangeId(agenda.start_date, agenda.end_date)} · {agenda.time_label} ·{' '}
                  {agenda.location_or_platform} · {agenda.organizer_unit}
                </p>
              </div>

              <div className="shrink-0 flex items-center gap-3">
                <StatusBadge label={statusInfo.label} tone={statusInfo.tone} />
                <ButtonLink to={`/agenda/${agenda.slug}`} variant="secondary" size="sm">
                  Lihat Detail
                </ButtonLink>
              </div>
            </div>

            {/* Mobile (< 640px): Stacked Editorial Row */}
            <div className="flex sm:hidden flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-[var(--color-ink-primary)] leading-snug min-w-0 flex-1">
                  <Link
                    to={`/agenda/${agenda.slug}`}
                    className="text-[var(--color-ink-primary)] hover:text-[var(--color-link-hover)] no-underline"
                  >
                    {agenda.title}
                  </Link>
                </h3>
                <StatusBadge label={statusInfo.label} tone={statusInfo.tone} />
              </div>
              <dl className="m-0 space-y-1 text-sm text-[var(--color-ink-muted)] tabular-nums">
                <div>
                  <dt className="inline font-medium">Waktu: </dt>
                  <dd className="inline m-0">
                    {formatDateRangeId(agenda.start_date, agenda.end_date)} ({agenda.time_label})
                  </dd>
                </div>
                <div>
                  <dt className="inline font-medium">Tempat: </dt>
                  <dd className="inline m-0">{agenda.location_or_platform}</dd>
                </div>
                <div>
                  <dt className="inline font-medium">Penyelenggara: </dt>
                  <dd className="inline m-0">{agenda.organizer_unit}</dd>
                </div>
              </dl>
              <div className="pt-1">
                <ButtonLink to={`/agenda/${agenda.slug}`} variant="secondary" size="md">
                  Lihat Detail
                </ButtonLink>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
