import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Upload } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FilterToolbar } from '@/src/components/ui/FilterToolbar';
import { FormField, SelectInput, TextArea, TextInput } from '@/src/components/ui/FormControls';
import { Pagination } from '@/src/components/ui/Pagination';
import { ResponsiveDataView } from '@/src/components/ui/ResponsiveDataView';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { AdminLayout } from '@/src/layouts/AdminLayout';
import { formatDateId } from '@/src/lib/format';
import { generateSlug, isValidSlug } from '@/src/lib/slug';
import { validateImageFile } from '@/src/lib/validation';
import {
  deleteGalleryAlbum,
  deleteGalleryPhoto,
  listDistinctAlbumPeriods,
  listGalleryAlbums,
  listPhotosByAlbum,
  saveGalleryAlbum,
  setAlbumCoverPhoto,
  updateGalleryPhotoMeta,
  uploadAlbumPhotos,
} from '@/src/services/galleryService';
import type { AlbumStatus, GalleryAlbum, GalleryPhoto, PaginatedResult } from '@/src/types/models';

const PAGE_SIZE = 10;

interface AlbumFormState {
  id?: string;
  title: string;
  slug: string;
  event_date: string;
  period_label: string;
  description: string;
  status: AlbumStatus;
}

interface PendingUploadItem {
  file: File;
  previewUrl: string;
  altText: string;
  caption: string;
}

export function GalleryAdminPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [periods, setPeriods] = useState<string[]>([]);
  const [result, setResult] = useState<PaginatedResult<GalleryAlbum>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: PAGE_SIZE,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [periodFilter, setPeriodFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form Album
  const [albumForm, setAlbumForm] = useState<AlbumFormState | null>(null);
  const [slugManual, setSlugManual] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [savingAlbum, setSavingAlbum] = useState(false);

  // Kelola Foto dalam Album
  const [managingAlbum, setManagingAlbum] = useState<GalleryAlbum | null>(null);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [pendingUploads, setPendingUploads] = useState<PendingUploadItem[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const multiFileRef = useRef<HTMLInputElement>(null);

  // Edit metadata foto tunggal
  const [editingPhoto, setEditingPhoto] = useState<{
    photo: GalleryPhoto;
    alt_text: string;
    caption: string;
    display_order: number;
  } | null>(null);

  // Delete confirmations
  const [deleteAlbumTarget, setDeleteAlbumTarget] = useState<GalleryAlbum | null>(null);
  const [deletePhotoTarget, setDeletePhotoTarget] = useState<GalleryPhoto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAlbums = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [periodList, albumsRes] = await Promise.all([
        listDistinctAlbumPeriods(false),
        listGalleryAlbums({
          page,
          pageSize: PAGE_SIZE,
          periodLabel: periodFilter,
          search: appliedSearch,
          publishedOnly: false,
        }),
      ]);
      setPeriods(periodList);
      setResult(albumsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar album galeri.');
    } finally {
      setLoading(false);
    }
  }, [page, periodFilter, appliedSearch]);

  useEffect(() => {
    void loadAlbums();
  }, [loadAlbums]);

  const openNewAlbumForm = useCallback(() => {
    setAlbumForm({
      title: '',
      slug: '',
      event_date: new Date().toISOString().slice(0, 10),
      period_label: '',
      description: '',
      status: 'draft',
    });
    setSlugManual(false);
    setFormErrors({});
  }, []);

  useEffect(() => {
    if (searchParams.get('baru') === '1' && !albumForm && !managingAlbum) {
      openNewAlbumForm();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, albumForm, managingAlbum, openNewAlbumForm, setSearchParams]);

  const loadAlbumPhotos = useCallback(async (albumId: string) => {
    setLoadingPhotos(true);
    try {
      const list = await listPhotosByAlbum(albumId);
      setPhotos(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat foto album.', 'error');
    } finally {
      setLoadingPhotos(false);
    }
  }, [showToast]);

  const openManagePhotos = async (album: GalleryAlbum) => {
    setManagingAlbum(album);
    setPendingUploads([]);
    await loadAlbumPhotos(album.id);
  };

  const handleSaveAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!albumForm || !profile) return;

    const errs: Record<string, string> = {};
    if (albumForm.title.trim().length < 3) errs.title = 'Nama album minimal 3 karakter.';
    if (!isValidSlug(albumForm.slug.trim())) {
      errs.slug = 'Slug URL hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).';
    }
    if (!albumForm.event_date) errs.event_date = 'Tanggal kegiatan wajib diisi.';
    if (albumForm.period_label.trim().length < 4) {
      errs.period_label = 'Periode wajib diisi (contoh: 2024-2025).';
    }
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingAlbum(true);
    try {
      await saveGalleryAlbum(
        {
          id: albumForm.id,
          title: albumForm.title,
          slug: albumForm.slug,
          event_date: albumForm.event_date,
          period_label: albumForm.period_label,
          description: albumForm.description || null,
          status: albumForm.status,
        },
        profile
      );
      showToast('Album galeri berhasil disimpan.', 'success');
      setAlbumForm(null);
      await loadAlbums();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan album.', 'error');
    } finally {
      setSavingAlbum(false);
    }
  };

  const handleSelectMultiFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    if (fileList.length === 0) return;

    const validItems: PendingUploadItem[] = [];
    for (const file of fileList) {
      const errMsg = validateImageFile(file);
      if (errMsg) {
        showToast(`${file.name}: ${errMsg}`, 'error');
        continue;
      }
      validItems.push({
        file,
        previewUrl: URL.createObjectURL(file),
        altText: '',
        caption: '',
      });
    }
    setPendingUploads((prev) => [...prev, ...validItems]);
  };

  const handleUploadPendingPhotos = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingAlbum || !profile || pendingUploads.length === 0) return;

    if (pendingUploads.some((item) => item.altText.trim().length < 3)) {
      showToast('Isi Alt Text (minimal 3 karakter) untuk setiap foto sebelum mengunggah.', 'error');
      return;
    }

    setUploadingPhotos(true);
    try {
      await uploadAlbumPhotos(
        managingAlbum,
        pendingUploads.map((item) => ({
          file: item.file,
          altText: item.altText,
          caption: item.caption,
        })),
        profile
      );
      pendingUploads.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      setPendingUploads([]);
      showToast('Foto dokumentasi berhasil diunggah.', 'success');
      await Promise.all([loadAlbumPhotos(managingAlbum.id), loadAlbums()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah foto.', 'error');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleSetCover = async (photo: GalleryPhoto) => {
    if (!managingAlbum || !profile) return;
    try {
      await setAlbumCoverPhoto(managingAlbum, photo, profile);
      showToast('Foto sampul album diperbarui.', 'success');
      await Promise.all([loadAlbumPhotos(managingAlbum.id), loadAlbums()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menetapkan sampul.', 'error');
    }
  };

  const handleSavePhotoMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPhoto || !profile || !managingAlbum) return;
    if (editingPhoto.alt_text.trim().length < 3) {
      showToast('Alt Text wajib diisi minimal 3 karakter.', 'error');
      return;
    }
    try {
      await updateGalleryPhotoMeta(
        editingPhoto.photo,
        {
          alt_text: editingPhoto.alt_text,
          caption: editingPhoto.caption || null,
          display_order: editingPhoto.display_order,
        },
        profile
      );
      showToast('Keterangan foto diperbarui.', 'success');
      setEditingPhoto(null);
      await loadAlbumPhotos(managingAlbum.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui foto.', 'error');
    }
  };

  const handleConfirmDeleteAlbum = async () => {
    if (!deleteAlbumTarget || !profile) return;
    setDeleting(true);
    try {
      await deleteGalleryAlbum(deleteAlbumTarget, profile);
      showToast('Album dan seluruh fotonya berhasil dihapus.', 'success');
      setDeleteAlbumTarget(null);
      await loadAlbums();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus album.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmDeletePhoto = async () => {
    if (!deletePhotoTarget || !managingAlbum || !profile) return;
    setDeleting(true);
    try {
      await deleteGalleryPhoto(managingAlbum, deletePhotoTarget, profile);
      showToast('Foto berhasil dihapus.', 'success');
      setDeletePhotoTarget(null);
      await Promise.all([loadAlbumPhotos(managingAlbum.id), loadAlbums()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus foto.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  // Tampilan Kelola Foto dalam Album
  if (managingAlbum) {
    return (
      <AdminLayout title={`Kelola Foto: ${managingAlbum.title}`}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              pendingUploads.forEach((p) => URL.revokeObjectURL(p.previewUrl));
              setPendingUploads([]);
              setManagingAlbum(null);
            }}
          >
            Kembali ke Daftar Album
          </Button>
          <Button variant="primary" onClick={() => multiFileRef.current?.click()}>
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Pilih Foto untuk Diunggah</span>
          </Button>
          <input
            ref={multiFileRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleSelectMultiFiles}
            className="sr-only"
          />
        </div>

        <p className="text-sm text-[var(--color-ink-muted)] mb-6">
          Format yang didukung: JPG, PNG, atau WebP (maksimal 3 MB per foto). Setiap foto wajib
          memiliki Alt Text deskriptif.
        </p>

        {/* Antrean Unggah Multi-Foto */}
        {pendingUploads.length > 0 && (
          <form
            onSubmit={handleUploadPendingPhotos}
            className="mb-8 p-5 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--color-ink-primary)] m-0">
                Foto Siap Diunggah ({pendingUploads.length})
              </h2>
              <div className="flex gap-2">
                <Button type="submit" variant="primary" size="sm" disabled={uploadingPhotos}>
                  {uploadingPhotos ? 'Mengunggah...' : 'Unggah Semua Foto'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={uploadingPhotos}
                  onClick={() => {
                    pendingUploads.forEach((p) => URL.revokeObjectURL(p.previewUrl));
                    setPendingUploads([]);
                  }}
                >
                  Batalkan Antrean
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingUploads.map((item, idx) => (
                <div
                  key={`${item.file.name}-${idx}`}
                  className="p-3 bg-white border border-[var(--color-border-hairline)] rounded-[4px] flex flex-col sm:flex-row gap-3"
                >
                  <img
                    src={item.previewUrl}
                    alt="Pratinjau unggahan"
                    className="w-full sm:w-28 aspect-[4/3] object-cover rounded-[2px] shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <TextInput
                      required
                      placeholder="Alt Text wajib (min. 3 karakter)"
                      value={item.altText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPendingUploads((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, altText: val } : p))
                        );
                      }}
                    />
                    <TextInput
                      placeholder="Caption foto (opsional)"
                      value={item.caption}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPendingUploads((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, caption: val } : p))
                        );
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </form>
        )}

        {/* Modal sunting metadata foto */}
        {editingPhoto && (
          <form
            onSubmit={handleSavePhotoMeta}
            className="mb-8 p-5 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px] space-y-4"
          >
            <h2 className="text-base font-bold text-[var(--color-ink-primary)] m-0">
              Sunting Keterangan Foto
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField id="edit-photo-alt" label="Alt Text" required>
                <TextInput
                  id="edit-photo-alt"
                  required
                  value={editingPhoto.alt_text}
                  onChange={(e) =>
                    setEditingPhoto((p) => (p ? { ...p, alt_text: e.target.value } : p))
                  }
                />
              </FormField>
              <FormField id="edit-photo-caption" label="Caption">
                <TextInput
                  id="edit-photo-caption"
                  value={editingPhoto.caption}
                  onChange={(e) =>
                    setEditingPhoto((p) => (p ? { ...p, caption: e.target.value } : p))
                  }
                />
              </FormField>
              <FormField id="edit-photo-order" label="Urutan Tampil">
                <TextInput
                  id="edit-photo-order"
                  type="number"
                  min={1}
                  value={editingPhoto.display_order}
                  onChange={(e) =>
                    setEditingPhoto((p) =>
                      p ? { ...p, display_order: Math.max(1, Number(e.target.value) || 1) } : p
                    )
                  }
                />
              </FormField>
            </div>
            <div className="flex gap-2">
              <Button type="submit" variant="primary" size="sm">
                Simpan Keterangan
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setEditingPhoto(null)}
              >
                Batal
              </Button>
            </div>
          </form>
        )}

        {loadingPhotos ? (
          <LoadingState message="Memuat foto dalam album..." rows={3} />
        ) : photos.length === 0 ? (
          <EmptyState
            title="Album Belum Memiliki Foto"
            description="Pilih foto dokumentasi kegiatan untuk diunggah ke dalam album ini."
            action={
              <Button variant="primary" onClick={() => multiFileRef.current?.click()}>
                Pilih Foto Sekarang
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {photos.map((photo) => (
              <article
                key={photo.id}
                className="border border-[var(--color-border-hairline)] rounded-[4px] bg-[var(--color-surface-canvas)] overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[var(--color-surface-paper)] border-b border-[var(--color-border-hairline)]">
                  <img
                    src={photo.image_url}
                    alt={photo.alt_text}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-medium text-[var(--color-ink-muted)] tabular-nums">
                        Urutan #{photo.display_order}
                      </span>
                      {photo.is_cover && <StatusBadge label="Sampul Album" tone="success" />}
                    </div>
                    <p className="text-sm font-semibold text-[var(--color-ink-primary)] m-0">
                      {photo.alt_text}
                    </p>
                    {photo.caption && (
                      <p className="text-xs text-[var(--color-ink-muted)] m-0 mt-1">
                        {photo.caption}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--color-border-hairline)]">
                    {!photo.is_cover && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleSetCover(photo)}
                      >
                        Jadikan Sampul Album
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setEditingPhoto({
                          photo,
                          alt_text: photo.alt_text,
                          caption: photo.caption || '',
                          display_order: photo.display_order,
                        })
                      }
                    >
                      Sunting
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setDeletePhotoTarget(photo)}
                      className="text-[var(--color-status-error-text)]"
                    >
                      Hapus
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <ConfirmDialog
          open={Boolean(deletePhotoTarget)}
          title="Hapus Foto Dokumentasi"
          description={`Yakin ingin menghapus foto "${deletePhotoTarget?.alt_text || ''}" dari album ini?`}
          confirmLabel="Hapus Foto"
          destructive
          isSubmitting={deleting}
          onConfirm={() => void handleConfirmDeletePhoto()}
          onCancel={() => setDeletePhotoTarget(null)}
        />
      </AdminLayout>
    );
  }

  // Form Buat / Sunting Album
  if (albumForm) {
    return (
      <AdminLayout title={albumForm.id ? 'Sunting Info Album' : 'Tambah Album Galeri'}>
        <div className="mb-6">
          <Button variant="secondary" onClick={() => setAlbumForm(null)}>
            Kembali ke Daftar Album
          </Button>
        </div>

        <form
          onSubmit={handleSaveAlbum}
          noValidate
          className="max-w-2xl space-y-5 bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[4px] p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField
              id="alb-title"
              label="Nama Album / Kegiatan"
              required
              error={formErrors.title}
            >
              <TextInput
                id="alb-title"
                value={albumForm.title}
                hasError={Boolean(formErrors.title)}
                placeholder="Nama kegiatan dokumentasi"
                onChange={(e) => {
                  const val = e.target.value;
                  setAlbumForm((prev) =>
                    prev
                      ? { ...prev, title: val, slug: slugManual ? prev.slug : generateSlug(val) }
                      : prev
                  );
                }}
              />
            </FormField>

            <FormField id="alb-slug" label="Slug URL" required error={formErrors.slug}>
              <TextInput
                id="alb-slug"
                value={albumForm.slug}
                hasError={Boolean(formErrors.slug)}
                placeholder="nama-album-kegiatan"
                onChange={(e) => {
                  setSlugManual(true);
                  setAlbumForm((prev) =>
                    prev ? { ...prev, slug: generateSlug(e.target.value) } : prev
                  );
                }}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <FormField id="alb-date" label="Tanggal Kegiatan" required error={formErrors.event_date}>
              <TextInput
                id="alb-date"
                type="date"
                value={albumForm.event_date}
                hasError={Boolean(formErrors.event_date)}
                onChange={(e) =>
                  setAlbumForm((prev) => (prev ? { ...prev, event_date: e.target.value } : prev))
                }
              />
            </FormField>

            <FormField id="alb-period" label="Periode" required error={formErrors.period_label}>
              <TextInput
                id="alb-period"
                value={albumForm.period_label}
                hasError={Boolean(formErrors.period_label)}
                placeholder="2024-2025"
                onChange={(e) =>
                  setAlbumForm((prev) =>
                    prev ? { ...prev, period_label: e.target.value } : prev
                  )
                }
              />
            </FormField>

            <FormField id="alb-status" label="Status" required>
              <SelectInput
                id="alb-status"
                value={albumForm.status}
                onChange={(e) =>
                  setAlbumForm((prev) =>
                    prev ? { ...prev, status: e.target.value as AlbumStatus } : prev
                  )
                }
              >
                <option value="draft">Draf</option>
                <option value="published">Tampil</option>
              </SelectInput>
            </FormField>
          </div>

          <FormField id="alb-desc" label="Deskripsi Singkat (Opsional)">
            <TextArea
              id="alb-desc"
              rows={3}
              value={albumForm.description}
              placeholder="Konteks singkat kegiatan dokumentasi..."
              onChange={(e) =>
                setAlbumForm((prev) => (prev ? { ...prev, description: e.target.value } : prev))
              }
            />
          </FormField>

          <div className="pt-4 border-t border-[var(--color-border-hairline)] flex gap-3">
            <Button type="submit" variant="primary" disabled={savingAlbum}>
              {savingAlbum ? 'Menyimpan...' : 'Simpan Album'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setAlbumForm(null)}>
              Batal
            </Button>
          </div>
        </form>
      </AdminLayout>
    );
  }

  const isFiltered = appliedSearch.trim().length > 0 || periodFilter !== 'all';
  const handleReset = () => {
    setSearchInput('');
    setAppliedSearch('');
    setPeriodFilter('all');
    setPage(1);
  };

  return (
    <AdminLayout title="Pengelolaan Galeri">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--color-ink-muted)] m-0">
          Kelola album dokumentasi kegiatan serta unggah foto rasio 4:3 untuk publik.
        </p>
        <Button variant="primary" onClick={openNewAlbumForm}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Album</span>
        </Button>
      </div>

      <FilterToolbar
        searchLabel="Cari Nama Album"
        searchPlaceholder="Nama album atau kegiatan..."
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        onSearchSubmit={() => {
          setAppliedSearch(searchInput);
          setPage(1);
        }}
        filters={[
          {
            id: 'admin-gal-period',
            label: 'Periode',
            value: periodFilter,
            options: [
              { value: 'all', label: 'Semua Periode' },
              ...periods.map((p) => ({ value: p, label: p })),
            ],
            onChange: (val) => {
              setPeriodFilter(val);
              setPage(1);
            },
          },
        ]}
        isFiltered={isFiltered}
        resultCount={result.total}
        onReset={handleReset}
      />

      {loading ? (
        <LoadingState message="Memuat daftar album galeri..." rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAlbums} />
      ) : result.items.length === 0 ? (
        <EmptyState
          title={isFiltered ? 'Album Tidak Ditemukan' : 'Belum Ada Album Galeri'}
          description={
            isFiltered
              ? 'Tidak ada album yang cocok dengan pencarian atau periode yang dipilih.'
              : 'Belum ada album dokumentasi yang dibuat. Tambahkan album pertama untuk mulai mengunggah foto.'
          }
          isFilteredEmpty={isFiltered}
          onResetFilter={handleReset}
          action={
            <Button variant="primary" onClick={openNewAlbumForm}>
              Tambah Album Pertama
            </Button>
          }
        />
      ) : (
        <>
          <ResponsiveDataView
            items={result.items}
            keyExtractor={(a) => a.id}
            tableLabel="Daftar album galeri"
            columns={[
              {
                key: 'title',
                header: 'Nama Album / Kegiatan',
                render: (a) => <span className="font-semibold">{a.title}</span>,
              },
              {
                key: 'date',
                header: 'Tanggal Kegiatan',
                className: 'tabular-nums',
                render: (a) => formatDateId(a.event_date),
              },
              {
                key: 'period',
                header: 'Periode',
                className: 'tabular-nums',
                render: (a) => a.period_label,
              },
              {
                key: 'count',
                header: 'Jumlah Foto',
                className: 'tabular-nums',
                render: (a) => `${a.photo_count ?? 0} foto`,
              },
              {
                key: 'status',
                header: 'Status',
                render: (a) => (
                  <StatusBadge
                    label={a.status === 'published' ? 'Tampil' : 'Draf'}
                    tone={a.status === 'published' ? 'success' : 'warning'}
                  />
                ),
              },
            ]}
            mobilePrimaryTitle={(a) => a.title}
            mobileStatus={(a) => (
              <StatusBadge
                label={a.status === 'published' ? 'Tampil' : 'Draf'}
                tone={a.status === 'published' ? 'success' : 'warning'}
              />
            )}
            mobileMetadata={(a) => [
              { label: 'Tanggal', value: formatDateId(a.event_date) },
              { label: 'Periode', value: a.period_label },
              { label: 'Jumlah Foto', value: `${a.photo_count ?? 0} foto` },
            ]}
            actions={{
              primary: {
                label: 'Kelola Foto',
                onClick: (a) => void openManagePhotos(a),
              },
              secondary: (a) => [
                {
                  label: 'Sunting Info Album',
                  onClick: () => {
                    setFormErrors({});
                    setSlugManual(true);
                    setAlbumForm({
                      id: a.id,
                      title: a.title,
                      slug: a.slug,
                      event_date: a.event_date,
                      period_label: a.period_label,
                      description: a.description || '',
                      status: a.status,
                    });
                  },
                },
                {
                  label: 'Hapus',
                  destructive: true,
                  onClick: () => setDeleteAlbumTarget(a),
                },
              ],
            }}
          />

          <Pagination
            currentPage={result.page}
            totalPages={result.totalPages}
            onPageChange={setPage}
            ariaLabel="Navigasi halaman album galeri admin"
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteAlbumTarget)}
        title="Hapus Album Galeri"
        description={`Yakin ingin menghapus album "${deleteAlbumTarget?.title || ''}" beserta seluruh foto di dalamnya?`}
        confirmLabel="Hapus Album"
        destructive
        isSubmitting={deleting}
        onConfirm={() => void handleConfirmDeleteAlbum()}
        onCancel={() => setDeleteAlbumTarget(null)}
      />
    </AdminLayout>
  );
}
