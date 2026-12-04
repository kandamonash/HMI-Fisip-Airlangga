import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FilterToolbar } from '@/src/components/ui/FilterToolbar';
import { FormField, SelectInput, TextArea, TextInput } from '@/src/components/ui/FormControls';
import { Pagination } from '@/src/components/ui/Pagination';
import { ResponsiveDataView } from '@/src/components/ui/ResponsiveDataView';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { StatusBadge, type StatusTone } from '@/src/components/ui/StatusBadge';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { AdminLayout } from '@/src/layouts/AdminLayout';
import { formatDateRangeId } from '@/src/lib/format';
import { generateSlug, isValidSlug } from '@/src/lib/slug';
import { isValidHttpsUrl } from '@/src/lib/validation';
import {
  deleteAgenda,
  listAgendas,
  saveAgenda,
  updateAgendaStatus,
} from '@/src/services/agendaService';
import type { Agenda, AgendaStatus, PaginatedResult } from '@/src/types/models';

const PAGE_SIZE = 10;

interface AgendaFormState {
  id?: string;
  title: string;
  slug: string;
  start_date: string;
  end_date: string;
  time_label: string;
  location_or_platform: string;
  organizer_unit: string;
  target_audience: string;
  description: string;
  registration_url: string;
  status: AgendaStatus;
  status_note: string;
}

function getStatusDisplay(status: AgendaStatus): { label: string; tone: StatusTone } {
  if (status === 'draft') return { label: 'Draf', tone: 'warning' };
  if (status === 'scheduled') return { label: 'Terjadwal', tone: 'success' };
  if (status === 'cancelled') return { label: 'Dibatalkan', tone: 'error' };
  return { label: 'Selesai', tone: 'neutral' };
}

export function AgendasAdminPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [result, setResult] = useState<PaginatedResult<Agenda>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: PAGE_SIZE,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AgendaStatus | 'all'>('all');
  const [monthFilter, setMonthFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingForm, setEditingForm] = useState<AgendaFormState | null>(null);
  const [slugManual, setSlugManual] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Agenda | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAgendas({
        page,
        pageSize: PAGE_SIZE,
        status: statusFilter,
        search: appliedSearch,
        month: monthFilter || undefined,
        sortAsc: false,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar agenda.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, appliedSearch, monthFilter]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const openNewForm = useCallback(() => {
    setEditingForm({
      title: '',
      slug: '',
      start_date: new Date().toISOString().slice(0, 10),
      end_date: '',
      time_label: '',
      location_or_platform: '',
      organizer_unit: '',
      target_audience: '',
      description: '',
      registration_url: '',
      status: 'scheduled',
      status_note: '',
    });
    setSlugManual(false);
    setFormErrors({});
  }, []);

  useEffect(() => {
    if (searchParams.get('baru') === '1' && !editingForm) {
      openNewForm();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, editingForm, openNewForm, setSearchParams]);

  const openEditForm = (agenda: Agenda) => {
    setEditingForm({
      id: agenda.id,
      title: agenda.title,
      slug: agenda.slug,
      start_date: agenda.start_date,
      end_date: agenda.end_date || '',
      time_label: agenda.time_label,
      location_or_platform: agenda.location_or_platform,
      organizer_unit: agenda.organizer_unit,
      target_audience: agenda.target_audience || '',
      description: agenda.description,
      registration_url: agenda.registration_url || '',
      status: agenda.status,
      status_note: agenda.status_note || '',
    });
    setSlugManual(true);
    setFormErrors({});
  };

  const validateForm = (form: AgendaFormState): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (form.title.trim().length < 3) errs.title = 'Nama kegiatan minimal 3 karakter.';
    if (!isValidSlug(form.slug.trim())) {
      errs.slug = 'Slug URL hanya boleh huruf kecil, angka, dan tanda hubung (-).';
    }
    if (!form.start_date) errs.start_date = 'Tanggal mulai wajib diisi.';
    if (form.end_date && form.start_date && form.end_date < form.start_date) {
      errs.end_date = 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.';
    }
    if (form.time_label.trim().length < 2) errs.time_label = 'Waktu pelaksanaan wajib diisi.';
    if (form.location_or_platform.trim().length < 2) {
      errs.location_or_platform = 'Lokasi atau platform wajib diisi.';
    }
    if (form.organizer_unit.trim().length < 2) {
      errs.organizer_unit = 'Bidang penyelenggara wajib diisi.';
    }
    if (form.description.trim().length < 10) {
      errs.description = 'Deskripsi kegiatan minimal 10 karakter.';
    }
    if (form.registration_url.trim() && !isValidHttpsUrl(form.registration_url)) {
      errs.registration_url = 'Tautan pendaftaran harus berupa URL https:// yang valid.';
    }
    return errs;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm || !profile) return;

    const errs = validateForm(editingForm);
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      showToast('Periksa kembali isian formulir agenda.', 'error');
      return;
    }

    setSaving(true);
    try {
      await saveAgenda(
        {
          id: editingForm.id,
          title: editingForm.title,
          slug: editingForm.slug,
          start_date: editingForm.start_date,
          end_date: editingForm.end_date || null,
          time_label: editingForm.time_label,
          location_or_platform: editingForm.location_or_platform,
          organizer_unit: editingForm.organizer_unit,
          target_audience: editingForm.target_audience || null,
          description: editingForm.description,
          registration_url: editingForm.registration_url || null,
          status: editingForm.status,
          status_note: editingForm.status_note || null,
        },
        profile
      );
      showToast('Data agenda berhasil disimpan.', 'success');
      setEditingForm(null);
      await loadList();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan agenda.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (agenda: Agenda, status: AgendaStatus) => {
    if (!profile) return;
    try {
      await updateAgendaStatus(agenda, status, profile);
      showToast('Status agenda berhasil diperbarui.', 'success');
      await loadList();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui status agenda.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !profile) return;
    setDeleting(true);
    try {
      await deleteAgenda(deleteTarget, profile);
      showToast('Agenda berhasil dihapus.', 'success');
      setDeleteTarget(null);
      await loadList();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus agenda.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const isFiltered =
    appliedSearch.trim().length > 0 || statusFilter !== 'all' || monthFilter.length > 0;

  const handleReset = () => {
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('all');
    setMonthFilter('');
    setPage(1);
  };

  if (editingForm) {
    return (
      <AdminLayout title={editingForm.id ? 'Sunting Agenda' : 'Tambah Agenda Baru'}>
        <div className="mb-6">
          <Button variant="secondary" onClick={() => setEditingForm(null)}>
            Kembali ke Daftar Agenda
          </Button>
        </div>

        <form
          onSubmit={handleSave}
          noValidate
          className="space-y-5 bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[4px] p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FormField id="ag-title" label="Nama Kegiatan" required error={formErrors.title}>
              <TextInput
                id="ag-title"
                value={editingForm.title}
                hasError={Boolean(formErrors.title)}
                placeholder="Nama resmi agenda kegiatan"
                onChange={(e) => {
                  const val = e.target.value;
                  setEditingForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          title: val,
                          slug: slugManual ? prev.slug : generateSlug(val),
                        }
                      : prev
                  );
                }}
              />
            </FormField>

            <FormField id="ag-slug" label="Slug URL" required error={formErrors.slug}>
              <TextInput
                id="ag-slug"
                value={editingForm.slug}
                hasError={Boolean(formErrors.slug)}
                placeholder="nama-kegiatan-agenda"
                onChange={(e) => {
                  setSlugManual(true);
                  setEditingForm((prev) =>
                    prev ? { ...prev, slug: generateSlug(e.target.value) } : prev
                  );
                }}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <FormField
              id="ag-start-date"
              label="Tanggal Mulai"
              required
              error={formErrors.start_date}
            >
              <TextInput
                id="ag-start-date"
                type="date"
                value={editingForm.start_date}
                hasError={Boolean(formErrors.start_date)}
                onChange={(e) =>
                  setEditingForm((prev) =>
                    prev ? { ...prev, start_date: e.target.value } : prev
                  )
                }
              />
            </FormField>

            <FormField
              id="ag-end-date"
              label="Tanggal Selesai (Opsional)"
              error={formErrors.end_date}
            >
              <TextInput
                id="ag-end-date"
                type="date"
                value={editingForm.end_date}
                hasError={Boolean(formErrors.end_date)}
                onChange={(e) =>
                  setEditingForm((prev) =>
                    prev ? { ...prev, end_date: e.target.value } : prev
                  )
                }
              />
            </FormField>

            <FormField id="ag-time" label="Waktu" required error={formErrors.time_label}>
              <TextInput
                id="ag-time"
                value={editingForm.time_label}
                hasError={Boolean(formErrors.time_label)}
                placeholder="Contoh: 15.00 - 17.30 WIB"
                onChange={(e) =>
                  setEditingForm((prev) =>
                    prev ? { ...prev, time_label: e.target.value } : prev
                  )
                }
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <FormField
              id="ag-location"
              label="Lokasi / Platform"
              required
              error={formErrors.location_or_platform}
            >
              <TextInput
                id="ag-location"
                value={editingForm.location_or_platform}
                hasError={Boolean(formErrors.location_or_platform)}
                placeholder="Ruang A FISIP Unair atau Zoom"
                onChange={(e) =>
                  setEditingForm((prev) =>
                    prev ? { ...prev, location_or_platform: e.target.value } : prev
                  )
                }
              />
            </FormField>

            <FormField
              id="ag-organizer"
              label="Bidang Penyelenggara"
              required
              error={formErrors.organizer_unit}
            >
              <TextInput
                id="ag-organizer"
                value={editingForm.organizer_unit}
                hasError={Boolean(formErrors.organizer_unit)}
                placeholder="Contoh: Bidang PTKP"
                onChange={(e) =>
                  setEditingForm((prev) =>
                    prev ? { ...prev, organizer_unit: e.target.value } : prev
                  )
                }
              />
            </FormField>

            <FormField id="ag-status" label="Status Kegiatan" required>
              <SelectInput
                id="ag-status"
                value={editingForm.status}
                onChange={(e) =>
                  setEditingForm((prev) =>
                    prev ? { ...prev, status: e.target.value as AgendaStatus } : prev
                  )
                }
              >
                <option value="draft">Draf (Belum Publikasi)</option>
                <option value="scheduled">Terjadwal</option>
                <option value="completed">Selesai</option>
                <option value="cancelled">Dibatalkan</option>
              </SelectInput>
            </FormField>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FormField id="ag-target" label="Sasaran Peserta (Opsional)">
              <TextInput
                id="ag-target"
                value={editingForm.target_audience}
                placeholder="Contoh: Kader HMI dan Mahasiswa FISIP Unair"
                onChange={(e) =>
                  setEditingForm((prev) =>
                    prev ? { ...prev, target_audience: e.target.value } : prev
                  )
                }
              />
            </FormField>

            <FormField
              id="ag-reg-url"
              label="Tautan Pendaftaran Resmi (Opsional)"
              error={formErrors.registration_url}
            >
              <TextInput
                id="ag-reg-url"
                type="url"
                value={editingForm.registration_url}
                hasError={Boolean(formErrors.registration_url)}
                placeholder="https://..."
                onChange={(e) =>
                  setEditingForm((prev) =>
                    prev ? { ...prev, registration_url: e.target.value } : prev
                  )
                }
              />
            </FormField>
          </div>

          <FormField
            id="ag-description"
            label="Deskripsi Kegiatan"
            required
            error={formErrors.description}
          >
            <TextArea
              id="ag-description"
              rows={5}
              value={editingForm.description}
              hasError={Boolean(formErrors.description)}
              placeholder="Tujuan acara, pokok bahasan, dan keterangan resmi lainnya..."
              onChange={(e) =>
                setEditingForm((prev) =>
                  prev ? { ...prev, description: e.target.value } : prev
                )
              }
            />
          </FormField>

          <FormField
            id="ag-note"
            label="Catatan Perubahan atau Pembatalan (Opsional)"
            helperText="Ditampilkan di halaman detail agenda apabila kegiatan mengalami perubahan atau pembatalan."
          >
            <TextInput
              id="ag-note"
              value={editingForm.status_note}
              placeholder="Contoh: Jadwal digeser ke minggu berikutnya..."
              onChange={(e) =>
                setEditingForm((prev) =>
                  prev ? { ...prev, status_note: e.target.value } : prev
                )
              }
            />
          </FormField>

          <div className="pt-4 border-t border-[var(--color-border-hairline)] flex flex-wrap gap-3">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Agenda'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setEditingForm(null)}>
              Batal
            </Button>
          </div>
        </form>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Pengelolaan Agenda">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--color-ink-muted)] m-0">
          Kelola jadwal kegiatan mendatang, arsip kegiatan selesai, serta status pembatalan.
        </p>
        <Button variant="primary" onClick={openNewForm}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Agenda</span>
        </Button>
      </div>

      <FilterToolbar
        searchLabel="Cari Nama Kegiatan"
        searchPlaceholder="Nama kegiatan, tempat, atau bidang..."
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        onSearchSubmit={() => {
          setAppliedSearch(searchInput);
          setPage(1);
        }}
        filters={[
          {
            id: 'admin-ag-status',
            label: 'Status',
            value: statusFilter,
            options: [
              { value: 'all', label: 'Semua Status' },
              { value: 'draft', label: 'Draf' },
              { value: 'scheduled', label: 'Terjadwal' },
              { value: 'completed', label: 'Selesai' },
              { value: 'cancelled', label: 'Dibatalkan' },
            ],
            onChange: (val) => {
              setStatusFilter(val as AgendaStatus | 'all');
              setPage(1);
            },
          },
        ]}
        extraControl={
          <div className="flex flex-col gap-1">
            <label
              htmlFor="admin-ag-month"
              className="text-sm font-medium text-[var(--color-ink-primary)]"
            >
              Bulan
            </label>
            <input
              id="admin-ag-month"
              type="month"
              value={monthFilter}
              onChange={(e) => {
                setMonthFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[44px] px-3 py-2 text-sm bg-white border border-[var(--color-border-control)] rounded-[4px]"
            />
          </div>
        }
        isFiltered={isFiltered}
        resultCount={result.total}
        onReset={handleReset}
      />

      {loading ? (
        <LoadingState message="Memuat daftar agenda..." rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadList} />
      ) : result.items.length === 0 ? (
        <EmptyState
          title={isFiltered ? 'Agenda Tidak Ditemukan' : 'Belum Ada Agenda'}
          description={
            isFiltered
              ? 'Tidak ada agenda yang cocok dengan kata kunci atau filter status/bulan.'
              : 'Belum ada agenda kegiatan yang tercatat. Tambahkan agenda pertama untuk menampilkannya di situs publik.'
          }
          isFilteredEmpty={isFiltered}
          onResetFilter={handleReset}
          action={
            <Button variant="primary" onClick={openNewForm}>
              Tambah Agenda
            </Button>
          }
        />
      ) : (
        <>
          <ResponsiveDataView
            items={result.items}
            keyExtractor={(item) => item.id}
            tableLabel="Daftar agenda kegiatan"
            columns={[
              {
                key: 'title',
                header: 'Nama Kegiatan',
                render: (item) => (
                  <div>
                    <p className="font-semibold text-[var(--color-ink-primary)] m-0">
                      {item.title}
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)] m-0 mt-0.5">
                      {item.organizer_unit}
                    </p>
                  </div>
                ),
              },
              {
                key: 'datetime',
                header: 'Tanggal & Waktu',
                className: 'tabular-nums',
                render: (item) => (
                  <div>
                    <div>{formatDateRangeId(item.start_date, item.end_date)}</div>
                    <div className="text-xs text-[var(--color-ink-muted)]">{item.time_label}</div>
                  </div>
                ),
              },
              {
                key: 'location',
                header: 'Lokasi / Platform',
                render: (item) => item.location_or_platform,
              },
              {
                key: 'status',
                header: 'Status',
                render: (item) => {
                  const st = getStatusDisplay(item.status);
                  return <StatusBadge label={st.label} tone={st.tone} />;
                },
              },
            ]}
            mobilePrimaryTitle={(item) => item.title}
            mobileStatus={(item) => {
              const st = getStatusDisplay(item.status);
              return <StatusBadge label={st.label} tone={st.tone} />;
            }}
            mobileMetadata={(item) => [
              {
                label: 'Tanggal & Waktu',
                value: `${formatDateRangeId(item.start_date, item.end_date)} (${item.time_label})`,
              },
              { label: 'Lokasi', value: item.location_or_platform },
              { label: 'Bidang', value: item.organizer_unit },
            ]}
            actions={{
              primary: {
                label: 'Sunting',
                onClick: openEditForm,
              },
              secondary: (item) => [
                ...(item.status !== 'draft'
                  ? [
                      {
                        label: 'Tandai Draf',
                        onClick: () => void handleQuickStatus(item, 'draft'),
                      },
                    ]
                  : []),
                ...(item.status !== 'scheduled'
                  ? [
                      {
                        label: 'Tandai Terjadwal',
                        onClick: () => void handleQuickStatus(item, 'scheduled'),
                      },
                    ]
                  : []),
                ...(item.status !== 'completed'
                  ? [
                      {
                        label: 'Tandai Selesai',
                        onClick: () => void handleQuickStatus(item, 'completed'),
                      },
                    ]
                  : []),
                ...(item.status !== 'cancelled'
                  ? [
                      {
                        label: 'Tandai Dibatalkan',
                        onClick: () => void handleQuickStatus(item, 'cancelled'),
                      },
                    ]
                  : []),
                {
                  label: 'Hapus',
                  destructive: true,
                  onClick: () => setDeleteTarget(item),
                },
              ],
            }}
          />

          <Pagination
            currentPage={result.page}
            totalPages={result.totalPages}
            onPageChange={setPage}
            ariaLabel="Navigasi halaman daftar agenda admin"
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Agenda"
        description={`Yakin ingin menghapus agenda "${deleteTarget?.title || ''}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus Agenda"
        destructive
        isSubmitting={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
