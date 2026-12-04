import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { GalleryLightbox } from '@/src/components/shared/GalleryLightbox';
import { Breadcrumb } from '@/src/components/ui/Breadcrumb';
import { ButtonLink } from '@/src/components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { formatDateId } from '@/src/lib/format';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { NotFoundPage } from '@/src/pages/errors/NotFoundPage';
import { getPublishedAlbumWithPhotos } from '@/src/services/galleryService';
import type { GalleryAlbum, GalleryPhoto } from '@/src/types/models';

export function GalleryDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSiteSettings();

  const [album, setAlbum] = useState<GalleryAlbum | null>(null);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [triggerElement, setTriggerElement] = useState<HTMLElement | null>(null);

  const loadAlbum = useCallback(async () => {
    if (!slug || !isSupabaseConfigured) {
      setLoading(false);
      setNotFound(!slug);
      return;
    }

    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await getPublishedAlbumWithPhotos(slug);
      if (!res) {
        setNotFound(true);
        return;
      }
      setAlbum(res.album);
      setPhotos(res.photos);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat foto album.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadAlbum();
  }, [loadAlbum]);

  if (notFound) {
    return <NotFoundPage />;
  }

  return (
    <PublicLayout settings={settings}>
      <div className="site-container py-10 sm:py-14">
        {loading ? (
          <LoadingState message="Memuat foto album..." rows={4} />
        ) : error ? (
          <div className="space-y-4">
            <ErrorState message={error} onRetry={loadAlbum} />
            <ButtonLink to="/galeri" variant="secondary">
              Kembali ke Daftar Album
            </ButtonLink>
          </div>
        ) : album ? (
          <>
            <Breadcrumb
              items={[
                { label: 'Beranda', to: '/' },
                { label: 'Galeri', to: '/galeri' },
                { label: album.title },
              ]}
            />

            <header className="mb-8 pb-6 border-b border-[var(--color-border-hairline)]">
              <div className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-[var(--color-ink-muted)] tabular-nums mb-2">
                <time dateTime={album.event_date}>{formatDateId(album.event_date)}</time>
                <span aria-hidden="true">·</span>
                <span>Periode {album.period_label}</span>
                <span aria-hidden="true">·</span>
                <span>{photos.length} foto</span>
              </div>
              <h1 className="text-[1.875rem] sm:text-[2.375rem] lg:text-[2.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)] max-w-4xl">
                {album.title}
              </h1>
              {album.description && (
                <p className="mt-3 text-base text-[var(--color-ink-muted)] max-w-[65ch]">
                  {album.description}
                </p>
              )}
            </header>

            {photos.length === 0 ? (
              <EmptyState
                title="Belum Ada Foto"
                description="Album ini belum memiliki foto yang diunggah."
                action={
                  <ButtonLink to="/galeri" variant="secondary">
                    Kembali ke Daftar Album
                  </ButtonLink>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {photos.map((photo, index) => (
                  <figure key={photo.id} className="m-0 flex flex-col">
                    <button
                      type="button"
                      aria-label={`Perbesar foto: ${photo.caption || photo.alt_text}`}
                      onClick={(e) => {
                        setTriggerElement(e.currentTarget);
                        setLightboxIndex(index);
                      }}
                      className="group block w-full aspect-[4/3] overflow-hidden rounded-[2px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)] cursor-pointer p-0 text-left"
                    >
                      <img
                        src={photo.image_url}
                        alt={photo.alt_text}
                        width={600}
                        height={450}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </button>
                    {photo.caption && (
                      <figcaption className="mt-2 text-sm text-[var(--color-ink-muted)] leading-snug">
                        {photo.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            )}

            <div className="mt-10 pt-6 border-t border-[var(--color-border-hairline)]">
              <ButtonLink to="/galeri" variant="secondary">
                Kembali ke Daftar Album
              </ButtonLink>
            </div>

            <GalleryLightbox
              photos={photos}
              currentIndex={lightboxIndex}
              onClose={() => setLightboxIndex(null)}
              onChangeIndex={setLightboxIndex}
              returnFocusElement={triggerElement}
            />
          </>
        ) : null}
      </div>
    </PublicLayout>
  );
}
