import { Button, ButtonLink } from '@/src/components/ui/Button';
import { OFFICIAL_ORG_NAME } from '@/src/constants/branding';
import { PublicLayout } from '@/src/layouts/PublicLayout';

export function ServerErrorPage() {
  return (
    <PublicLayout settings={{ organization_name: OFFICIAL_ORG_NAME }}>
      <section className="py-16 sm:py-24">
        <div className="site-container">
          <div className="max-w-[40rem]">
            <p className="text-sm font-semibold text-[var(--color-ink-muted)] tabular-nums mb-2">
              500
            </p>
            <h1 className="text-[2rem] lg:text-[2.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)]">
              Terjadi Gangguan pada Sistem
            </h1>
            <p className="mt-4 text-base text-[var(--color-ink-muted)] leading-relaxed">
              Sistem sedang mengalami gangguan sementara sehingga halaman ini belum dapat dimuat.
              Silakan muat ulang halaman atau coba kembali beberapa saat lagi.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                type="button"
                variant="primary"
                onClick={() => window.location.reload()}
              >
                Muat Ulang Halaman
              </Button>
              <ButtonLink to="/" variant="secondary">
                Kembali ke Beranda
              </ButtonLink>
              <ButtonLink to="/kontak" variant="secondary">
                Hubungi Pengurus
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
