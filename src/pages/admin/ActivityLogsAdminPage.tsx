import { useCallback, useEffect, useState } from 'react';
import { FilterToolbar } from '@/src/components/ui/FilterToolbar';
import { FormField, TextInput } from '@/src/components/ui/FormControls';
import { Pagination } from '@/src/components/ui/Pagination';
import { ResponsiveDataView } from '@/src/components/ui/ResponsiveDataView';
import { AlertBanner, EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { AdminLayout } from '@/src/layouts/AdminLayout';
import { formatDateTimeId } from '@/src/lib/format';
import { listActivityLogs } from '@/src/services/activityLogService';
import { listAdminProfiles } from '@/src/services/adminService';
import type { ActivityLog, ActivityModule, AdminProfile, PaginatedResult } from '@/src/types/models';

const PAGE_SIZE = 15;

const MODULE_LABELS: Record<ActivityModule, string> = {
  auth: 'Autentikasi',
  artikel: 'Artikel',
  agenda: 'Agenda',
  kepengurusan: 'Kepengurusan',
  galeri: 'Galeri',
  pesan: 'Pesan Kontak',
  administrator: 'Administrator',
  pengaturan: 'Pengaturan Situs',
};

export function ActivityLogsAdminPage() {
  const [admins, setAdmins] = useState<AdminProfile[]>([]);
  const [result, setResult] = useState<PaginatedResult<ActivityLog>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: PAGE_SIZE,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [actorFilter, setActorFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void listAdminProfiles()
      .then(setAdmins)
      .catch(() => {
        // Daftar aktor opsional jika gagal dimuat
      });
  }, []);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listActivityLogs({
        page,
        pageSize: PAGE_SIZE,
        moduleName: moduleFilter,
        actorId: actorFilter,
        search: appliedSearch,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat catatan log aktivitas.');
    } finally {
      setLoading(false);
    }
  }, [page, moduleFilter, actorFilter, appliedSearch, dateFrom, dateTo]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const isFiltered =
    appliedSearch.trim().length > 0 ||
    moduleFilter !== 'all' ||
    actorFilter !== 'all' ||
    dateFrom.length > 0 ||
    dateTo.length > 0;

  const handleResetFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setModuleFilter('all');
    setActorFilter('all');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <AdminLayout title="Log Aktivitas Administrator">
      <AlertBanner
        tone="info"
        className="mb-6"
        message="Catatan aktivitas bersifat hanya-baca (read-only) dan merekam tindakan nyata administrator pada portal ini."
      />

      <FilterToolbar
        searchLabel="Cari Ringkasan atau Target"
        searchPlaceholder="Kata kunci aksi atau judul objek..."
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        onSearchSubmit={() => {
          setAppliedSearch(searchInput);
          setPage(1);
        }}
        filters={[
          {
            id: 'log-module-filter',
            label: 'Modul',
            value: moduleFilter,
            options: [
              { value: 'all', label: 'Semua Modul' },
              { value: 'auth', label: 'Autentikasi' },
              { value: 'artikel', label: 'Artikel' },
              { value: 'agenda', label: 'Agenda' },
              { value: 'kepengurusan', label: 'Kepengurusan' },
              { value: 'galeri', label: 'Galeri' },
              { value: 'pesan', label: 'Pesan Kontak' },
              { value: 'administrator', label: 'Administrator' },
              { value: 'pengaturan', label: 'Pengaturan Situs' },
            ],
            onChange: (val) => {
              setModuleFilter(val);
              setPage(1);
            },
          },
          {
            id: 'log-actor-filter',
            label: 'Aktor (Admin)',
            value: actorFilter,
            options: [
              { value: 'all', label: 'Semua Administrator' },
              ...admins.map((a) => ({ value: a.id, label: a.full_name })),
            ],
            onChange: (val) => {
              setActorFilter(val);
              setPage(1);
            },
          },
        ]}
        extraControl={
          <div className="flex flex-wrap items-end gap-2">
            <FormField id="log-date-from" label="Dari Tanggal">
              <TextInput
                id="log-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
              />
            </FormField>
            <FormField id="log-date-to" label="Sampai Tanggal">
              <TextInput
                id="log-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
              />
            </FormField>
          </div>
        }
        isFiltered={isFiltered}
        resultCount={result.total}
        onReset={handleResetFilters}
      />

      {loading ? (
        <LoadingState message="Memuat catatan log aktivitas..." rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadLogs} />
      ) : result.items.length === 0 ? (
        <EmptyState
          title={isFiltered ? 'Log Tidak Ditemukan' : 'Belum Ada Catatan Aktivitas'}
          description={
            isFiltered
              ? 'Tidak ada catatan aktivitas yang sesuai dengan filter yang dipilih.'
              : 'Belum ada peristiwa administratif yang tercatat di basis data.'
          }
          isFilteredEmpty={isFiltered}
          onResetFilter={handleResetFilters}
        />
      ) : (
        <>
          <ResponsiveDataView
            items={result.items}
            keyExtractor={(item) => item.id}
            tableLabel="Daftar log aktivitas administrator"
            columns={[
              {
                key: 'summary',
                header: 'Ringkasan Aksi & Target',
                render: (item) => (
                  <div>
                    <p className="font-medium text-[var(--color-ink-primary)] m-0">
                      {item.summary}
                    </p>
                    {item.target_label && (
                      <p className="text-xs text-[var(--color-ink-muted)] m-0 mt-0.5">
                        Target: {item.target_label}
                      </p>
                    )}
                  </div>
                ),
              },
              {
                key: 'module',
                header: 'Modul',
                render: (item) => (
                  <StatusBadge
                    label={MODULE_LABELS[item.module_name] || item.module_name}
                    tone="neutral"
                  />
                ),
              },
              {
                key: 'actor',
                header: 'Aktor',
                render: (item) => item.actor_name,
              },
              {
                key: 'created_at',
                header: 'Waktu Kejadian',
                className: 'tabular-nums whitespace-nowrap',
                render: (item) => formatDateTimeId(item.created_at),
              },
            ]}
            mobilePrimaryTitle={(item) => item.summary}
            mobileStatus={(item) => (
              <StatusBadge
                label={MODULE_LABELS[item.module_name] || item.module_name}
                tone="neutral"
              />
            )}
            mobileMetadata={(item) => [
              { label: 'Aktor', value: item.actor_name },
              { label: 'Waktu', value: formatDateTimeId(item.created_at) },
              ...(item.target_label ? [{ label: 'Target', value: item.target_label }] : []),
            ]}
          />

          <Pagination
            currentPage={result.page}
            totalPages={result.totalPages}
            onPageChange={setPage}
            ariaLabel="Navigasi halaman log aktivitas"
          />
        </>
      )}
    </AdminLayout>
  );
}
