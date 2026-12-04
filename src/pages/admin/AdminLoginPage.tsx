import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { FormField, TextInput } from '@/src/components/ui/FormControls';
import { OfficialLogo } from '@/src/components/ui/OfficialLogo';
import { AlertBanner } from '@/src/components/ui/StateBlocks';
import { OFFICIAL_ORG_NAME } from '@/src/constants/branding';
import { useAuth } from '@/src/contexts/AuthContext';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { isValidEmail } from '@/src/lib/validation';

export function AdminLoginPage() {
  const { isAuthenticated, loading, signIn } = useAuth();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/admin';

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate(fromPath.startsWith('/admin') ? fromPath : '/admin', { replace: true });
    }
  }, [loading, isAuthenticated, fromPath, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured) {
      setError(
        'Koneksi Supabase belum dikonfigurasi pada environment variables (VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY).'
      );
      return;
    }

    if (!isValidEmail(email) || !password) {
      setError('Surel atau kata sandi tidak sesuai.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate(fromPath.startsWith('/admin') ? fromPath : '/admin', { replace: true });
    } catch {
      // Pesan generik sesuai pedoman keamanan DESIGN.md 6.8.3
      setError('Surel atau kata sandi tidak sesuai.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-surface-paper)] flex flex-col justify-center px-4 py-12">
      <main className="w-full max-w-[26rem] mx-auto bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[4px] p-6 sm:p-8">
        <div className="flex flex-col items-start gap-3 mb-6 pb-5 border-b border-[var(--color-border-hairline)]">
          <OfficialLogo src={settings.official_logo_url} size={48} decorative />
          <div>
            <p className="text-xs font-semibold text-[var(--color-ink-muted)] m-0">
              {settings.organization_name || OFFICIAL_ORG_NAME}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[var(--color-ink-primary)] leading-tight">
              Masuk Portal Pengurus
            </h1>
          </div>
        </div>

        {!isSupabaseConfigured && (
          <AlertBanner
            tone="info"
            className="mb-5"
            title="Konfigurasi Supabase Diperlukan"
            message="Atur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY pada environment variables Netlify atau file .env lokal untuk mengaktifkan login administrator."
          />
        )}

        {error && <AlertBanner tone="error" className="mb-5" message={error} />}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField id="login-email" label="Alamat Surel" required>
            <TextInput
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>

          <FormField id="login-password" label="Kata Sandi" required>
            <div className="flex items-stretch gap-2">
              <TextInput
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="flex-1"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-2.5 rounded-[4px] border border-[var(--color-border-control)] bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] cursor-pointer shrink-0"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </FormField>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              fullWidth
              disabled={submitting || !isSupabaseConfigured}
            >
              {submitting ? 'Memverifikasi...' : 'Masuk'}
            </Button>
          </div>
        </form>

        <p className="mt-5 text-xs text-[var(--color-ink-muted)] leading-relaxed">
          Lupa kata sandi? Hubungi Super Admin atau administrator komisariat lainnya untuk
          pengaturan ulang akses akun Anda.
        </p>

        <div className="mt-6 pt-4 border-t border-[var(--color-border-hairline)]">
          <Link
            to="/"
            className="inline-flex items-center min-h-[44px] text-sm font-medium text-[var(--color-link-default)] hover:text-[var(--color-link-hover)] underline underline-offset-4"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </main>
    </div>
  );
}
