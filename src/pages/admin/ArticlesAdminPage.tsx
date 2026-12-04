import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Plus } from 'lucide-react';
import { MediaImageField } from '@/src/components/admin/MediaImageField';
import { RichTextEditor } from '@/src/components/admin/RichTextEditor';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FilterToolbar } from '@/src/components/ui/FilterToolbar';
import { FormField, SelectInput, TextArea, TextInput } from '@/src/components/ui/FormControls';
import { Pagination } from '@/src/components/ui/Pagination';
import { ResponsiveDataView } from '@/src/components/ui/ResponsiveDataView';
import { AlertBanner, EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { AdminLayout } from '@/src/layouts/AdminLayout';
import { formatDateId, formatDateTimeId } from '@/src/lib/format';
import { sanitizeEditorialHtml, stripHtmlToText } from '@/src/lib/sanitize';
import { generateSlug, isValidSlug } from '@/src/lib/slug';
import { requireSupabase } from '@/src/lib/supabase';
import {
  deleteArticle,
  listArticleCategories,
  listArticles,
  saveArticle,
  toggleArticleStatus,
} from '@/src/services/articleService';
import type { Article, ArticleCategory, ArticleStatus, PaginatedResult } from '@/src/types/models';

const PAGE_SIZE = 10;

interface ArticleFormState {
  id?: string;
  title: string;
  slug: string;
  category_id: string;
  author_label: string;
  excerpt: string;
  content_html: string;
  cover_image_url: string | null;
  cover_image_path: string | null;
  cover_image_alt: string;
  cover_image_caption: string;
  status: ArticleStatus;
  is_featured: boolean;
  published_at: string;
}

export function ArticlesAdminPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<ArticleCategory[]>([]);
  const [result, setResult] = useState<PaginatedResult<Article>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: PAGE_SIZE,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<ArticleStatus | 'all'>('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Mode form vs daftar
  const [editingForm, setEditingForm] = useState<ArticleFormState | null>(null);
  const [slugManual, setSlugManual] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, articlesRes] = await Promise.all([
        listArticleCategories(),
        listArticles({
          page,
          pageSize: PAGE_SIZE,
          categoryId: categoryFilter,
          status: statusFilter,
          search: appliedSearch,
          publishedOnly: false,
        }),
      ]);
      setCategories(cats);
      setResult(articlesRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar artikel.');
    } finally {
      setLoading(false);
    }
  }, [page, categoryFilter, statusFilter, appliedSearch]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const openNewForm = useCallback(
    (cats: ArticleCategory[]) => {
      setEditingForm({
        title: '',
        slug: '',
        category_id: cats[0]?.id || '',
        author_label: profile?.full_name || '',
        excerpt: '',
        content_html: '<p></p>',
        cover_image_url: null,
        cover_image_path: null,
        cover_image_alt: '',
        cover_image_caption: '',
        status: 'draft',
        is_featured: false,
        published_at: new Date().toISOString().slice(0, 10),
      });
      setSlugManual(false);
      setIsDirty(false);
      setFormErrors({});
    },
    [profile?.full_name]
  );

  const openEditForm = useCallback((article: Article) => {
    setEditingForm({
      id: article.id,
      title: article.title,
      slug: article.slug,
      category_id: article.category_id,
      author_label: article.author_label,
      excerpt: article.excerpt,
      content_html: article.content_html,
      cover_image_url: article.cover_image_url,
      cover_image_path: article.cover_image_path,
      cover_image_alt: article.cover_image_alt || '',
      cover_image_caption: article.cover_image_caption || '',
      status: article.status,
      is_featured: article.is_featured,
      published_at: (article.published_at || article.created_at).slice(0, 10),
    });
    setSlugManual(true);
    setIsDirty(false);
    setFormErrors({});
  }, []);

  // Tangani shortcut query ?baru=1 atau ?edit=[id] dari Dashboard
  useEffect(() => {
    const isNew = searchParams.get('baru') === '1';
    const editId = searchParams.get('edit');
    if (isNew && categories.length > 0 && !editingForm) {
      openNewForm(categories);
      setSearchParams({}, { replace: true });
    } else if (editId && !editingForm) {
      const supabase = requireSupabase();
      void supabase
        .from('articles')
        .select('*, category:article_categories(*)')
        .eq('id', editId)
        .maybeSingle()
        .then(({ data }) => {
          if (data) {
            openEditForm(data as Article);
          }
          setSearchParams({}, { replace: true });
        });
    }
  }, [searchParams, categories, editingForm, openNewForm, openEditForm, setSearchParams]);

  const updateFormField = <K extends keyof ArticleFormState>(
    key: K,
    val: ArticleFormState[K]
  ) => {
    setEditingForm((prev) => (prev ? { ...prev, [key]: val } : prev));
    setIsDirty(true);
  };

  const validateForm = (form: ArticleFormState): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (form.title.trim().length < 3) errs.title = 'Judul artikel minimal 3 karakter.';
    if (!isValidSlug(form.slug.trim())) {
      errs.slug = 'Slug URL hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).';
    }
    if (!form.category_id) errs.category_id = 'Pilih kategori artikel.';
    if (form.author_label.trim().length < 2) errs.author_label = 'Nama penulis atau bidang wajib diisi.';
    if (form.excerpt.trim().length < 10) errs.excerpt = 'Ringkasan minimal 10 karakter.';
    if (stripHtmlToText(form.content_html).length < 10) {
      errs.content_html = 'Isi artikel wajib ditulis (minimal 10 karakter).';
    }
    if (form.cover_image_url && form.cover_image_alt.trim().length < 3) {
      errs.cover_image_alt = 'Alt Text gambar utama wajib diisi jika gambar diunggah.';
    }
    return errs;
  };

  const handleSave = async (targetStatus: ArticleStatus) => {
    if (!editingForm || !profile) return;
    const nextForm: ArticleFormState = { ...editingForm, status: targetStatus };
    const errs = validateForm(nextForm);
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      showToast('Periksa kembali kolom formulir yang belum valid.', 'error');
      return;
    }

    setSaving(true);
    try {
      await saveArticle(
        {
          id: nextForm.id,
          title: nextForm.title,
          slug: nextForm.slug,
          category_id: nextForm.category_id,
          author_label: nextForm.author_label,
          excerpt: nextForm.excerpt,
          content_html: nextForm.content_html,
          cover_image_url: nextForm.cover_image_url,
          cover_image_path: nextForm.cover_image_path,
          cover_image_alt: nextForm.cover_image_alt || null,
          cover_image_caption: nextForm.cover_image_caption || null,
          status: targetStatus,
          is_featured: nextForm.is_featured,
          published_at: nextForm.published_at
            ? new Date(`${nextForm.published_at}T08:00:00`).toISOString()
            : null,
        },
        profile
      );

      showToast(
        targetStatus === 'published'
          ? 'Artikel berhasil diterbitkan.'
          : 'Draf artikel berhasil disimpan.',
        'success'
      );
      setEditingForm(null);
      setIsDirty(false);
      await loadList();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan artikel.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (article: Article) => {
    if (!profile) return;
    const nextStatus: ArticleStatus = article.status === 'published' ? 'draft' : 'published';
    try {
      await toggleArticleStatus(article, nextStatus, profile);
      showToast(
        nextStatus === 'published' ? 'Artikel berhasil diterbitkan.' : 'Artikel ditarik ke draf.',
        'success'
      );
      await loadList();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah status artikel.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !profile) return;
    setDeleting(true);
    try {
      await deleteArticle(deleteTarget, profile);
      showToast('Artikel berhasil dihapus.', 'success');
      setDeleteTarget(null);
      await loadList();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus artikel.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const isFiltered =
    appliedSearch.trim().length > 0 || categoryFilter !== 'all' || statusFilter !== 'all';

  const handleResetFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  if (editingForm) {
    const selectedCategoryName =
      categories.find((c) => c.id === editingForm.category_id)?.name || 'Publikasi';

    return (
      <AdminLayout title={editingForm.id ? 'Sunting Artikel' : 'Tulis Artikel Baru'}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              if (isDirty) setConfirmDiscard(true);
              else setEditingForm(null);
            }}
          >
            Kembali ke Daftar Artikel
          </Button>
          <Button variant="secondary" onClick={() => setShowPreview(true)}>
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>Pratinjau Artikel</span>
          </Button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSave(editingForm.status);
          }}
          noValidate
          className="space-y-6 bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[4px] p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FormField id="art-title" label="Judul Artikel" required error={formErrors.title}>
              <TextInput
                id="art-title"
                value={editingForm.title}
                hasError={Boolean(formErrors.title)}
                placeholder="Judul artikel yang jelas dan informatif"
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setEditingForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          title: nextTitle,
                          slug: slugManual ? prev.slug : generateSlug(nextTitle),
                        }
                      : prev
                  );
                  setIsDirty(true);
                }}
              />
            </FormField>

            <FormField
              id="art-slug"
              label="Slug URL"
              required
              error={formErrors.slug}
              helperText="Digunakan sebagai alamat tautan (/berita/slug-anda)."
            >
              <TextInput
                id="art-slug"
                value={editingForm.slug}
                hasError={Boolean(formErrors.slug)}
                placeholder="judul-artikel-singkat"
                onChange={(e) => {
                  setSlugManual(true);
                  updateFormField('slug', generateSlug(e.target.value));
                }}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <FormField
              id="art-category"
              label="Kategori"
              required
              error={formErrors.category_id}
            >
              <SelectInput
                id="art-category"
                value={editingForm.category_id}
                hasError={Boolean(formErrors.category_id)}
                onChange={(e) => updateFormField('category_id', e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </SelectInput>
            </FormField>

            <FormField
              id="art-author"
              label="Penulis / Bidang"
              required
              error={formErrors.author_label}
            >
              <TextInput
                id="art-author"
                value={editingForm.author_label}
                hasError={Boolean(formErrors.author_label)}
                placeholder="Nama penulis atau Bidang PTKP"
                onChange={(e) => updateFormField('author_label', e.target.value)}
              />
            </FormField>

            <FormField id="art-published-at" label="Tanggal Terbit">
              <TextInput
                id="art-published-at"
                type="date"
                value={editingForm.published_at}
                onChange={(e) => updateFormField('published_at', e.target.value)}
              />
            </FormField>
          </div>

          <FormField
            id="art-excerpt"
            label="Ringkasan / Excerpt"
            required
            error={formErrors.excerpt}
            helperText="Ditampilkan pada daftar berita dan cuplikan halaman utama (2-3 kalimat)."
          >
            <TextArea
              id="art-excerpt"
              rows={3}
              value={editingForm.excerpt}
              hasError={Boolean(formErrors.excerpt)}
              placeholder="Ringkasan singkat isi artikel..."
              onChange={(e) => updateFormField('excerpt', e.target.value)}
            />
          </FormField>

          <MediaImageField
            id="art-cover-image"
            label="Gambar Utama (Rasio disarankan 16:9)"
            folder="articles"
            aspectRatio="16/9"
            imageUrl={editingForm.cover_image_url}
            imagePath={editingForm.cover_image_path}
            altText={editingForm.cover_image_alt}
            caption={editingForm.cover_image_caption}
            requireAlt={Boolean(editingForm.cover_image_url)}
            showAlt
            showCaption
            altError={formErrors.cover_image_alt}
            onChangeImage={({ url, path }) => {
              setEditingForm((prev) =>
                prev ? { ...prev, cover_image_url: url, cover_image_path: path } : prev
              );
              setIsDirty(true);
            }}
            onChangeAlt={(alt) => updateFormField('cover_image_alt', alt)}
            onChangeCaption={(caption) => updateFormField('cover_image_caption', caption)}
          />

          <RichTextEditor
            id="art-content"
            label="Isi Artikel"
            value={editingForm.content_html}
            onChange={(html) => updateFormField('content_html', html)}
            error={formErrors.content_html}
          />

          <div className="flex items-center gap-2.5">
            <input
              id="art-featured"
              type="checkbox"
              checked={editingForm.is_featured}
              onChange={(e) => updateFormField('is_featured', e.target.checked)}
              className="w-5 h-5 accent-[var(--color-brand-primary)] cursor-pointer"
            />
            <label
              htmlFor="art-featured"
              className="text-sm font-medium text-[var(--color-ink-primary)] cursor-pointer"
            >
              Tampilkan sebagai sorotan utama di halaman Beranda
            </label>
          </div>

          <div className="pt-4 border-t border-[var(--color-border-hairline)] flex flex-wrap gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => void handleSave('draft')}
            >
              {saving ? 'Menyimpan...' : 'Simpan Draf'}
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={saving}
              onClick={() => void handleSave('published')}
            >
              {saving ? 'Menyimpan...' : 'Terbitkan'}
            </Button>
          </div>
        </form>

        {/* Modal Pratinjau Source Serif 4 */}
        {showPreview && (
          <div
            className="fixed inset-0 flex items-center justify-center p-4"
            style={{ zIndex: 'var(--z-modal-backdrop)', backgroundColor: 'rgba(24, 26, 24, 0.55)' }}
            onClick={() => setShowPreview(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Pratinjau artikel"
              style={{ zIndex: 'var(--z-modal)' }}
              className="w-full max-w-3xl max-h-[85vh] overflow-y-auto bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[6px] p-6 sm:p-8 shadow-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-[var(--color-border-hairline)]">
                <span className="text-sm font-semibold text-[var(--color-ink-muted)]">
                  Pratinjau Tampilan Pembaca
                </span>
                <Button variant="secondary" size="sm" onClick={() => setShowPreview(false)}>
                  Tutup Pratinjau
                </Button>
              </div>
              <p className="text-xs font-semibold text-[var(--color-brand-primary)] mb-2">
                {selectedCategoryName}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-ink-primary)] leading-tight">
                {editingForm.title || 'Judul Artikel'}
              </h2>
              <p className="mt-2 text-sm text-[var(--color-ink-muted)] tabular-nums mb-6">
                {editingForm.author_label || 'Penulis'} · {formatDateId(editingForm.published_at)}
              </p>
              {editingForm.cover_image_url && (
                <figure className="mb-6">
                  <img
                    src={editingForm.cover_image_url}
                    alt={editingForm.cover_image_alt || editingForm.title}
                    className="w-full aspect-[16/9] object-cover rounded-[2px]"
                  />
                  {editingForm.cover_image_caption && (
                    <figcaption className="mt-2 text-xs text-[var(--color-ink-muted)]">
                      {editingForm.cover_image_caption}
                    </figcaption>
                  )}
                </figure>
              )}
              <div
                className="editorial-prose"
                dangerouslySetInnerHTML={{
                  __html: sanitizeEditorialHtml(editingForm.content_html),
                }}
              />
            </div>
          </div>
        )}

        <ConfirmDialog
          open={confirmDiscard}
          title="Perubahan Belum Disimpan"
          description="Anda memiliki perubahan pada naskah artikel yang belum disimpan. Yakin ingin keluar dari formulir?"
          confirmLabel="Keluar Tanpa Menyimpan"
          cancelLabel="Lanjutkan Menyunting"
          destructive
          onConfirm={() => {
            setConfirmDiscard(false);
            setEditingForm(null);
            setIsDirty(false);
          }}
          onCancel={() => setConfirmDiscard(false)}
        />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Pengelolaan Artikel">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--color-ink-muted)] m-0">
          Kelola berita kegiatan, tulisan kajian/opini kader, serta pernyataan sikap resmi.
        </p>
        <Button variant="primary" onClick={() => openNewForm(categories)}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tulis Artikel</span>
        </Button>
      </div>

      <FilterToolbar
        searchLabel="Cari Judul Artikel"
        searchPlaceholder="Masukkan judul atau ringkasan..."
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        onSearchSubmit={() => {
          setAppliedSearch(searchInput);
          setPage(1);
        }}
        filters={[
          {
            id: 'admin-art-cat',
            label: 'Kategori',
            value: categoryFilter,
            options: [
              { value: 'all', label: 'Semua Kategori' },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ],
            onChange: (val) => {
              setCategoryFilter(val);
              setPage(1);
            },
          },
          {
            id: 'admin-art-status',
            label: 'Status',
            value: statusFilter,
            options: [
              { value: 'all', label: 'Semua Status' },
              { value: 'published', label: 'Terbit' },
              { value: 'draft', label: 'Draf' },
            ],
            onChange: (val) => {
              setStatusFilter(val as ArticleStatus | 'all');
              setPage(1);
            },
          },
        ]}
        isFiltered={isFiltered}
        resultCount={result.total}
        onReset={handleResetFilters}
      />

      {loading ? (
        <LoadingState message="Memuat daftar artikel..." rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadList} />
      ) : result.items.length === 0 ? (
        <EmptyState
          title={isFiltered ? 'Artikel Tidak Ditemukan' : 'Belum Ada Artikel'}
          description={
            isFiltered
              ? 'Tidak ada artikel yang cocok dengan filter atau kata kunci pencarian.'
              : 'Belum ada artikel yang tercatat. Mulai tulis artikel pertama untuk situs publik.'
          }
          isFilteredEmpty={isFiltered}
          onResetFilter={handleResetFilters}
          action={
            <Button variant="primary" onClick={() => openNewForm(categories)}>
              Tulis Artikel Pertama
            </Button>
          }
        />
      ) : (
        <>
          <ResponsiveDataView
            items={result.items}
            keyExtractor={(item) => item.id}
            tableLabel="Daftar artikel komisariat"
            columns={[
              {
                key: 'title',
                header: 'Judul',
                render: (item) => (
                  <div>
                    <p className="font-semibold text-[var(--color-ink-primary)] m-0">
                      {item.title}
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)] m-0 mt-0.5">
                      {item.author_label}
                    </p>
                  </div>
                ),
              },
              {
                key: 'category',
                header: 'Kategori',
                render: (item) => item.category?.name || '-',
              },
              {
                key: 'status',
                header: 'Status',
                render: (item) => (
                  <StatusBadge
                    label={item.status === 'published' ? 'Terbit' : 'Draf'}
                    tone={item.status === 'published' ? 'success' : 'warning'}
                  />
                ),
              },
              {
                key: 'updated_at',
                header: 'Diperbarui',
                className: 'tabular-nums whitespace-nowrap',
                render: (item) => formatDateTimeId(item.updated_at),
              },
            ]}
            mobilePrimaryTitle={(item) => item.title}
            mobileStatus={(item) => (
              <StatusBadge
                label={item.status === 'published' ? 'Terbit' : 'Draf'}
                tone={item.status === 'published' ? 'success' : 'warning'}
              />
            )}
            mobileMetadata={(item) => [
              { label: 'Kategori', value: item.category?.name || '-' },
              { label: 'Diperbarui', value: formatDateTimeId(item.updated_at) },
            ]}
            actions={{
              primary: {
                label: 'Sunting',
                onClick: openEditForm,
              },
              secondary: (item) => [
                {
                  label: item.status === 'published' ? 'Tarik ke Draf' : 'Terbitkan',
                  onClick: () => void handleToggleStatus(item),
                },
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
            ariaLabel="Navigasi halaman daftar artikel admin"
          />
        </>
      )}

      {!isFiltered && result.total > 0 && (
        <AlertBanner
          tone="info"
          className="mt-6"
          message="Hanya artikel berstatus Terbit yang ditampilkan pada halaman publik."
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Artikel"
        description={`Yakin ingin menghapus artikel "${deleteTarget?.title || ''}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus Artikel"
        destructive
        isSubmitting={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
