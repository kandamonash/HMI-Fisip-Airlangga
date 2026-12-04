import { ButtonLink } from '@/src/components/ui/Button';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { PublicLayout } from '@/src/layouts/PublicLayout';

export function NotFoundPage() {
  const { settings } = useSiteSettings();

  return (
    <PublicLayout settings={settings}>
      <section className="py-16 sm:py-24">
        <div className="site-container">
          <div className="max-w-[40rem]">
            <p className="text-sm font-semibold text-[var(--color-ink-muted)] tabular-nums mb-2">
              404
            </p>
            <h1 className="text-[2rem] lg:text-[2.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)]">
              Halaman Tidak Ditemukan
            </h1>
            <p className="mt-4 text-base text-[var(--color-ink-muted)] leading-relaxed">
              Halaman atau publikasi yang Anda tuju tidak tersedia, masih berstatus draf, atau
              alamat tautannya telah berubah.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/" variant="primary">
                Kembali ke Beranda
              </ButtonLink>
              <ButtonLink to="/berita" variant="secondary">
                Lihat Berita
              </ButtonLink>
              <ButtonLink to="/agenda" variant="secondary">
                Lihat Agenda
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
