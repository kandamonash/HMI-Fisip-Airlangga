import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FilterToolbar } from '@/src/components/ui/FilterToolbar';
import { Pagination } from '@/src/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { formatDateId } from '@/src/lib/format';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { listArticleCategories, listArticles } from '@/src/services/articleService';
import type { Article, ArticleCategory, PaginatedResult } from '@/src/types/models';

const PAGE_SIZE = 7;

export function NewsListPage() {
  const { settings } = useSiteSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const currentPage = Math.max(1, Number(searchParams.get('page') || '1') || 1);
  const activeCategory = searchParams.get('kategori') || 'all';
  const activeQuery = searchParams.get('q') || '';

  const [searchInput, setSearchInput] = useState(activeQuery);
  const [categories, setCategories] = useState<ArticleCategory[]>([]);
  const [result, setResult] = useState<PaginatedResult<Article>>({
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

  const loadData = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [cats, articlesRes] = await Promise.all([
        listArticleCategories(),
        listArticles({
          page: currentPage,
          pageSize: PAGE_SIZE,
          categorySlug: activeCategory,
          search: activeQuery,
          publishedOnly: true,
        }),
      ]);
      setCategories(cats);
      setResult(articlesRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar berita.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, activeCategory, activeQuery]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const isFiltered = activeCategory !== 'all' || activeQuery.trim().length > 0;

  const updateParams = (next: { q?: string; kategori?: string; page?: number }) => {
    const params = new URLSearchParams();
    const qVal = next.q !== undefined ? next.q.trim() : activeQuery.trim();
    const catVal = next.kategori !== undefined ? next.kategori : activeCategory;
    const pageVal = next.page ?? 1;

    if (qVal) params.set('q', qVal);
    if (catVal && catVal !== 'all') params.set('kategori', catVal);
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
    if (activeCategory !== 'all') params.set('kategori', activeCategory);
    if (page > 1) params.set('page', String(page));
    const qs = params.toString();
    return qs ? `/berita?${qs}` : '/berita';
  };

  const showFeatured = !isFiltered && currentPage === 1 && result.items.length > 0;
  const featuredArticle = showFeatured ? result.items[0] : null;
  const listArticlesItems = showFeatured ? result.items.slice(1) : result.items;

  return (
    <PublicLayout settings={settings}>
      <section className="py-10 sm:py-14 border-b border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)]">
        <div className="site-container">
          <h1 className="text-[2rem] lg:text-[2.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)]">
            Berita & Kajian
          </h1>
          <p className="mt-3 text-base text-[var(--color-ink-muted)] max-w-[65ch]">
            Indeks publikasi kegiatan, tulisan kajian dan opini kader, serta pernyataan sikap resmi
            HMI Komisariat FISIP Universitas Airlangga.
          </p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="site-container">
          <FilterToolbar
            searchLabel="Cari Berita atau Topik"
            searchPlaceholder="Kata kunci judul atau ringkasan..."
            searchValue={searchInput}
            onSearchChange={setSearchInput}
            onSearchSubmit={() => updateParams({ q: searchInput, page: 1 })}
            filters={[
              {
                id: 'filter-kategori-berita',
                label: 'Kategori',
                value: activeCategory,
                options: [
                  { value: 'all', label: 'Semua Kategori' },
                  ...categories.map((cat) => ({ value: cat.slug, label: cat.name })),
                ],
                onChange: (val) => updateParams({ kategori: val, page: 1 }),
              },
            ]}
            isFiltered={isFiltered}
            resultCount={result.total}
            onReset={handleReset}
          />

          <div aria-live="polite" className="sr-only">
            {!loading && `Menampilkan ${result.items.length} dari ${result.total} artikel.`}
          </div>

          {loading ? (
            <LoadingState message="Memuat daftar berita..." rows={4} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadData} />
          ) : result.items.length === 0 ? (
            <EmptyState
              title={
                isFiltered
                  ? 'Artikel Tidak Ditemukan'
                  : 'Belum Ada Berita atau Kajian'
              }
              description={
                isFiltered
                  ? 'Tidak ada artikel yang cocok dengan kata kunci atau kategori yang dipilih.'
                  : 'Belum ada berita atau kajian yang diterbitkan.'
              }
              isFilteredEmpty={isFiltered}
              onResetFilter={handleReset}
            />
          ) : (
            <div className="space-y-10">
              {/* Artikel Unggulan (hanya halaman 1 & tanpa filter aktif) */}
              {featuredArticle && (
                <article className="pb-10 border-b border-[var(--color-border-hairline)] grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
                  {featuredArticle.cover_image_url && (
                    <div className="lg:col-span-7 aspect-[16/9] overflow-hidden rounded-[2px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)]">
                      <img
                        src={featuredArticle.cover_image_url}
                        alt={featuredArticle.cover_image_alt || featuredArticle.title}
                        width={800}
                        height={450}
                        fetchPriority="high"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className={featuredArticle.cover_image_url ? 'lg:col-span-5' : 'lg:col-span-9'}>
                    <div className="flex flex-wrap items-center gap-x-2 text-[0.8125rem] font-medium text-[var(--color-ink-muted)] mb-2">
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
                    <h2 className="text-[1.5rem] lg:text-[1.875rem] font-bold leading-snug text-[var(--color-ink-primary)]">
                      <Link
                        to={`/berita/${featuredArticle.slug}`}
                        className="text-[var(--color-ink-primary)] hover:text-[var(--color-link-hover)] hover:underline underline-offset-4 no-underline"
                      >
                        {featuredArticle.title}
                      </Link>
                    </h2>
                    <p className="mt-3 text-base text-[var(--color-ink-muted)] leading-relaxed">
                      {featuredArticle.excerpt}
                    </p>
                  </div>
                </article>
              )}

              {/* Daftar Artikel (Grid 2 kolom tablet & desktop, 1 kolom mobile) */}
              {listArticlesItems.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8">
                  {listArticlesItems.map((article) => (
                    <article
                      key={article.id}
                      className="pb-6 border-b border-[var(--color-border-hairline)] flex flex-col"
                    >
                      {article.cover_image_url && (
                        <div className="mb-4 aspect-[16/9] overflow-hidden rounded-[2px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)]">
                          <img
                            src={article.cover_image_url}
                            alt={article.cover_image_alt || article.title}
                            width={640}
                            height={360}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-x-2 text-[0.8125rem] font-medium text-[var(--color-ink-muted)] mb-1.5">
                        <span className="text-[var(--color-brand-primary)] font-semibold">
                          {article.category?.name || 'Publikasi'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <time
                          dateTime={article.published_at || article.created_at}
                          className="tabular-nums"
                        >
                          {formatDateId(article.published_at || article.created_at)}
                        </time>
                        <span aria-hidden="true">·</span>
                        <span>{article.author_label}</span>
                      </div>
                      <h3 className="text-[1.25rem] font-semibold leading-snug text-[var(--color-ink-primary)]">
                        <Link
                          to={`/berita/${article.slug}`}
                          className="text-[var(--color-ink-primary)] hover:text-[var(--color-link-hover)] hover:underline underline-offset-4 no-underline"
                        >
                          {article.title}
                        </Link>
                      </h3>
                      <p className="mt-2 text-sm text-[var(--color-ink-muted)] leading-relaxed line-clamp-3">
                        {article.excerpt}
                      </p>
                    </article>
                  ))}
                </div>
              )}

              <Pagination
                currentPage={result.page}
                totalPages={result.totalPages}
                buildHref={buildPageHref}
                ariaLabel="Navigasi halaman berita"
              />
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
