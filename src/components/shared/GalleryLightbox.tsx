import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryPhoto } from '@/src/types/models';

interface GalleryLightboxProps {
  photos: GalleryPhoto[];
  currentIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  returnFocusElement: HTMLElement | null;
}

export function GalleryLightbox({
  photos,
  currentIndex,
  onClose,
  onChangeIndex,
  returnFocusElement,
}: GalleryLightboxProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);

  const isOpen = currentIndex !== null && photos[currentIndex] !== undefined;
  const activePhoto = isOpen && currentIndex !== null ? photos[currentIndex] : null;

  useEffect(() => {
    if (!isOpen || currentIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'ArrowLeft' && photos.length > 1) {
        event.preventDefault();
        onChangeIndex((currentIndex - 1 + photos.length) % photos.length);
        return;
      }

      if (event.key === 'ArrowRight' && photos.length > 1) {
        event.preventDefault();
        onChangeIndex((currentIndex + 1) % photos.length);
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      returnFocusElement?.focus();
    };
  }, [isOpen, currentIndex, photos.length, onClose, onChangeIndex, returnFocusElement]);

  if (!isOpen || currentIndex === null || !activePhoto) return null;

  const handlePrev = () => {
    onChangeIndex((currentIndex - 1 + photos.length) % photos.length);
  };

  const handleNext = () => {
    onChangeIndex((currentIndex + 1) % photos.length);
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Penampil foto dokumentasi"
      style={{ zIndex: 'var(--z-lightbox)', backgroundColor: 'rgba(24, 26, 24, 0.92)' }}
      className="fixed inset-0 flex flex-col justify-between p-4 sm:p-6"
      onClick={onClose}
      onTouchStart={(e) => {
        touchStartX.current = e.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || photos.length <= 1) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const diff = endX - touchStartX.current;
        if (Math.abs(diff) > 48) {
          if (diff > 0) handlePrev();
          else handleNext();
        }
        touchStartX.current = null;
      }}
    >
      {/* Top Bar */}
      <div
        className="on-brand flex items-center justify-between gap-4 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-sm font-medium tabular-nums m-0">
          Foto {currentIndex + 1} / {photos.length}
        </p>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Tutup penampil foto"
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-[4px] bg-[#181A18] border border-white/40 text-white hover:bg-white/15 cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
          <span className="text-sm font-medium">Tutup</span>
        </button>
      </div>

      {/* Main Image Area */}
      <div
        className="flex-1 min-h-0 flex items-center justify-center gap-4 my-4"
        onClick={(e) => e.stopPropagation()}
      >
        {photos.length > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Foto sebelumnya"
            className="on-brand hidden sm:inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[4px] bg-[#181A18] border border-white/40 text-white hover:bg-white/15 cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-6 h-6" aria-hidden="true" />
          </button>
        )}

        <figure className="max-h-full max-w-5xl flex flex-col items-center justify-center min-w-0">
          <img
            src={activePhoto.image_url}
            alt={activePhoto.alt_text}
            className="max-h-[68vh] w-auto max-w-full object-contain rounded-[2px]"
          />
          {(activePhoto.caption || activePhoto.alt_text) && (
            <figcaption className="mt-3 px-4 py-2 bg-[#181A18] text-white text-sm text-center rounded-[4px] max-w-2xl">
              {activePhoto.caption || activePhoto.alt_text}
            </figcaption>
          )}
        </figure>

        {photos.length > 1 && (
          <button
            type="button"
            onClick={handleNext}
            aria-label="Foto berikutnya"
            className="on-brand hidden sm:inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[4px] bg-[#181A18] border border-white/40 text-white hover:bg-white/15 cursor-pointer shrink-0"
          >
            <ChevronRight className="w-6 h-6" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Mobile Navigation Bar (44x44px touch targets outside image) */}
      {photos.length > 1 && (
        <div
          className="on-brand flex sm:hidden items-center justify-between gap-3"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={handlePrev}
            className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-[4px] bg-[#181A18] border border-white/40 text-white text-sm font-medium cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            <span>Sebelumnya</span>
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-[4px] bg-[#181A18] border border-white/40 text-white text-sm font-medium cursor-pointer"
          >
            <span>Berikutnya</span>
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
