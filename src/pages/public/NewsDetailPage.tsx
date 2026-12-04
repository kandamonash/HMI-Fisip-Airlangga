import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Copy } from 'lucide-react';
import { Breadcrumb } from '@/src/components/ui/Breadcrumb';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { formatDateId } from '@/src/lib/format';
import { sanitizeEditorialHtml } from '@/src/lib/sanitize';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { NotFoundPage } from '@/src/pages/errors/NotFoundPage';
import { getPublishedArticleBySlug, listRelatedArticles } from '@/src/services/articleService';
import type { Article } from '@/src/types/models';

export function NewsDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSiteSettings();

  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  const loadArticle = useCallback(async () => {
    if (!slug || !isSupabaseConfigured) {
      setLoading(false);
      setNotFound(!slug);
      return;
    }

    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const found = await getPublishedArticleBySlug(slug);
      if (!found) {
        setNotFound(true);
        return;
      }
      setArticle(found);
      if (found.category_id) {
        const rel = await listRelatedArticles(found.category_id, found.id, 3);
        setRelated(rel);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat artikel.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadArticle();
  }, [loadArticle]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 3000);
    } catch {
      setCopiedNotice(false);
    }
  };

  if (notFound) {
    return <NotFoundPage />;
  }

  return (
    <PublicLayout settings={settings}>
      <div className="site-container py-10 sm:py-14">
        {loading ? (
          <LoadingState message="Memuat artikel..." rows={4} />
        ) : error ? (
          <div className="space-y-4">
            <ErrorState message={error} onRetry={loadArticle} />
            <ButtonLink to="/berita" variant="secondary">
              Kembali ke Daftar Berita
            </ButtonLink>
          </div>
        ) : article ? (
          <div className="max-w-[52.5rem] mx-auto">
            <Breadcrumb
              items={[
                { label: 'Beranda', to: '/' },
                { label: 'Berita', to: '/berita' },
                { label: article.category?.name || article.title },
              ]}
            />

            <header className="mb-8">
              <p className="text-[0.8125rem] font-semibold text-[var(--color-brand-primary)] mb-2">
                {article.category?.name || 'Publikasi'}
              </p>
              <h1 className="text-[1.875rem] sm:text-[2.375rem] lg:text-[2.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)] text-balance">
                {article.title}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--color-ink-muted)]">
                <span>Ditulis oleh {article.author_label}</span>
                <span aria-hidden="true">·</span>
                <time
                  dateTime={article.published_at || article.created_at}
                  className="tabular-nums"
                >
                  {formatDateId(article.published_at || article.created_at)}
                </time>
              </div>
            </header>

            {article.cover_image_url && (
              <figure className="mb-8">
                <div className="aspect-[16/9] w-full overflow-hidden rounded-[2px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)]">
                  <img
                    src={article.cover_image_url}
                    alt={article.cover_image_alt || article.title}
                    width={960}
                    height={540}
                    fetchPriority="high"
                    className="w-full h-full object-cover"
                  />
                </div>
                {article.cover_image_caption && (
                  <figcaption className="mt-2 text-sm text-[var(--color-ink-muted)]">
                    {article.cover_image_caption}
                  </figcaption>
                )}
              </figure>
            )}

            <article
              className="editorial-prose"
              dangerouslySetInnerHTML={{
                __html: sanitizeEditorialHtml(article.content_html),
              }}
            />

            {/* Footer Artikel */}
            <div className="mt-12 pt-6 border-t border-[var(--color-border-hairline)] flex flex-wrap items-center justify-between gap-4">
              <ButtonLink to="/berita" variant="secondary">
                Kembali ke Daftar Berita
              </ButtonLink>

              <div className="flex items-center gap-3">
                <Button variant="secondary" size="sm" onClick={handleCopyLink}>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Salin Tautan Artikel</span>
                </Button>
                <span role="status" aria-live="polite" className="text-sm text-[var(--color-status-success-text)] font-medium">
                  {copiedNotice ? 'Tautan disalin' : ''}
                </span>
              </div>
            </div>

            {/* Artikel Terkait */}
            {related.length > 0 && (
              <section
                aria-labelledby="heading-artikel-terkait"
                className="mt-12 pt-8 border-t border-[var(--color-border-hairline)]"
              >
                <h2
                  id="heading-artikel-terkait"
                  className="text-xl font-bold text-[var(--color-ink-primary)] mb-4"
                >
                  Artikel Terkait
                </h2>
                <ul className="list-none p-0 m-0 divide-y divide-[var(--color-border-hairline)] border-t border-b border-[var(--color-border-hairline)]">
                  {related.map((item) => (
                    <li key={item.id} className="py-3.5">
                      <p className="text-xs font-medium text-[var(--color-ink-muted)] tabular-nums mb-1">
                        {formatDateId(item.published_at || item.created_at)} · {item.author_label}
                      </p>
                      <Link
                        to={`/berita/${item.slug}`}
                        className="font-display text-base font-semibold text-[var(--color-ink-primary)] hover:text-[var(--color-link-hover)] hover:underline underline-offset-4 no-underline"
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        ) : null}
      </div>
    </PublicLayout>
  );
}
