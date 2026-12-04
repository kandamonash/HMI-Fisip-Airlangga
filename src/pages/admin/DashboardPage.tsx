import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '@/src/components/ui/Button';
import { ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { AdminLayout } from '@/src/layouts/AdminLayout';
import { formatDateTimeId } from '@/src/lib/format';
import { listArticles } from '@/src/services/articleService';
import { getUnreadMessagesCount } from '@/src/services/contactService';
import type { Article } from '@/src/types/models';

export function DashboardPage() {
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [recentArticles, setRecentArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [unread, articlesRes] = await Promise.all([
        getUnreadMessagesCount(),
        listArticles({ page: 1, pageSize: 8, publishedOnly: false }),
      ]);
      setUnreadCount(unread);
      setRecentArticles(articlesRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat ringkasan dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <AdminLayout title="Dashboard">
      <div className="space-y-8">
        {/* 1. Pintasan Kerja Utama */}
        <section aria-labelledby="heading-pintasan">
          <h2
            id="heading-pintasan"
            className="text-base font-bold text-[var(--color-ink-primary)] mb-3"
          >
            Pintasan Kerja Utama
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <ButtonLink to="/admin/artikel?baru=1" variant="primary" fullWidth>
              Tulis Artikel Baru
            </ButtonLink>
            <ButtonLink to="/admin/agenda?baru=1" variant="secondary" fullWidth>
              Tambah Agenda
            </ButtonLink>
            <ButtonLink to="/admin/kepengurusan" variant="secondary" fullWidth>
              Kelola Pengurus & Periode
            </ButtonLink>
            <ButtonLink to="/admin/galeri?baru=1" variant="secondary" fullWidth>
              Tambah Album Galeri
            </ButtonLink>
          </div>
        </section>

        {loading ? (
          <LoadingState message="Memuat ringkasan pesan dan draf artikel..." rows={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadDashboard} />
        ) : (
          <>
            {/* 2. Status Pesan Kontak Terbaru */}
            <section
              aria-labelledby="heading-pesan-ringkasan"
              className="p-5 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div>
                <h2
                  id="heading-pesan-ringkasan"
                  className="text-base font-bold text-[var(--color-ink-primary)] m-0"
                >
                  Status Pesan Kontak
                </h2>
                <p className="mt-1 text-sm text-[var(--color-ink-muted)] m-0 tabular-nums">
                  {unreadCount === 0
                    ? 'Tidak ada pesan baru yang menunggu ditinjau.'
                    : `Terdapat ${unreadCount} pesan berstatus Belum Dibaca di kotak masuk.`}
                </p>
              </div>
              <ButtonLink to="/admin/pesan" variant="secondary" size="sm">
                Buka Kotak Pesan
              </ButtonLink>
            </section>

            {/* 3. Daftar Draf & Konten Terbaru */}
            <section aria-labelledby="heading-draf-terbaru">
              <div className="flex items-baseline justify-between gap-3 mb-3">
                <h2
                  id="heading-draf-terbaru"
                  className="text-base font-bold text-[var(--color-ink-primary)] m-0"
                >
                  Draf & Artikel Terbaru Diperbarui
                </h2>
                <Link
                  to="/admin/artikel"
                  className="text-sm font-medium text-[var(--color-link-default)] hover:underline underline-offset-4"
                >
                  Lihat Semua Artikel
                </Link>
              </div>

              {recentArticles.length === 0 ? (
                <div className="p-5 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]">
                  <p className="text-sm text-[var(--color-ink-muted)] m-0">
                    Belum ada artikel atau draf yang tercatat.
                  </p>
                </div>
              ) : (
                <ul className="list-none p-0 m-0 divide-y divide-[var(--color-border-hairline)] border border-[var(--color-border-hairline)] rounded-[4px] bg-[var(--color-surface-canvas)]">
                  {recentArticles.map((article) => (
                    <li
                      key={article.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <StatusBadge
                            label={article.status === 'published' ? 'Terbit' : 'Draf'}
                            tone={article.status === 'published' ? 'success' : 'warning'}
                          />
                          <span className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                            Diperbarui: {formatDateTimeId(article.updated_at)}
                          </span>
                        </div>
                        <p className="text-base font-semibold text-[var(--color-ink-primary)] m-0 truncate">
                          {article.title}
                        </p>
                      </div>
                      <ButtonLink
                        to={`/admin/artikel?edit=${article.id}`}
                        variant="secondary"
                        size="sm"
                      >
                        Sunting
                      </ButtonLink>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
