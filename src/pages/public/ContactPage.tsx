import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/src/components/ui/Button';
import { FormField, TextArea, TextInput } from '@/src/components/ui/FormControls';
import { AlertBanner } from '@/src/components/ui/StateBlocks';
import { DATA_PLACEHOLDER } from '@/src/constants/branding';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { isSafeUrl } from '@/src/lib/sanitize';
import { isValidEmail } from '@/src/lib/validation';
import { submitContactMessage } from '@/src/services/contactService';

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
      theme?: 'light' | 'dark' | 'auto';
    }
  ) => string;
  reset: (widgetId?: string) => void;
  remove?: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();

interface ContactErrors {
  sender_name?: string;
  sender_email?: string;
  subject?: string;
  message_body?: string;
}

export function ContactPage() {
  const { settings } = useSiteSettings();

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || typeof window === 'undefined') return;

    let active = true;
    const renderWidget = () => {
      if (!active || !turnstileRef.current || !window.turnstile) return;
      if (turnstileWidgetIdRef.current) return;
      turnstileWidgetIdRef.current = window.turnstile.render(turnstileRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'light',
        callback: (token: string) => setCaptchaToken(token),
        'expired-callback': () => setCaptchaToken(''),
        'error-callback': () => setCaptchaToken(''),
      });
    };

    if (window.turnstile) {
      renderWidget();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-turnstile-script="true"]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', renderWidget);
      return () => {
        active = false;
        existingScript.removeEventListener('load', renderWidget);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.dataset.turnstileScript = 'true';
    script.addEventListener('load', renderWidget);
    document.head.appendChild(script);

    return () => {
      active = false;
      script.removeEventListener('load', renderWidget);
      if (turnstileWidgetIdRef.current && window.turnstile?.remove) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
    };
  }, []);

  const validateAll = (values = { senderName, senderEmail, subject, messageBody }): ContactErrors => {
    const next: ContactErrors = {};
    if (values.senderName.trim().length < 2) {
      next.sender_name = 'Nama lengkap wajib diisi (minimal 2 karakter).';
    }
    if (!isValidEmail(values.senderEmail)) {
      next.sender_email = 'Masukkan alamat surel yang valid (contoh: nama@email.com).';
    }
    if (values.subject.trim().length < 2) {
      next.subject = 'Subjek pesan wajib diisi.';
    }
    if (values.messageBody.trim().length < 10) {
      next.message_body = 'Isi pesan minimal 10 karakter agar dapat ditindaklanjuti pengurus.';
    }
    return next;
  };

  const handleBlur = (field: keyof ContactErrors) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateAll());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitSuccess(false);
    setSubmitError(null);
    setTouched({ sender_name: true, sender_email: true, subject: true, message_body: true });

    const validationErrors = validateAll();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      if (validationErrors.sender_name) nameRef.current?.focus();
      else if (validationErrors.sender_email) emailRef.current?.focus();
      else if (validationErrors.subject) subjectRef.current?.focus();
      else if (validationErrors.message_body) messageRef.current?.focus();
      return;
    }

    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setSubmitError('Mohon selesaikan verifikasi keamanan terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        sender_name: senderName,
        sender_email: senderEmail,
        subject,
        message_body: messageBody,
        honeypot,
        captcha_token: captchaToken || undefined,
      });
      setSubmitSuccess(true);
      setSenderName('');
      setSenderEmail('');
      setSubject('');
      setMessageBody('');
      setCaptchaToken('');
      setTouched({});
      setErrors({});
    } catch (err) {
      // Pertahankan seluruh teks yang sudah diketik pengguna bila gagal
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Gagal mengirim pesan. Silakan periksa koneksi Anda dan coba kembali.'
      );
      setCaptchaToken('');
    } finally {
      if (TURNSTILE_SITE_KEY && turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
      }
      setSubmitting(false);
    }
  };

  const socialLinks = (settings.social_links || []).filter((s) => isSafeUrl(s.url));
  const hasMapsUrl = isSafeUrl(settings.maps_url);

  return (
    <PublicLayout settings={settings}>
      <section className="py-10 sm:py-14 border-b border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)]">
        <div className="site-container">
          <h1 className="text-[2rem] lg:text-[2.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)]">
            Kontak & Sekretariat
          </h1>
          <p className="mt-3 text-base text-[var(--color-ink-muted)] max-w-[65ch]">
            Saluran komunikasi resmi untuk mahasiswa, kader, alumni, mitra kampus, dan masyarakat
            dengan pengurus {settings.organization_name}.
          </p>
        </div>
      </section>

      <section className="py-10 sm:py-14 lg:py-16">
        <div className="site-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Blok Informasi Resmi Komisariat (5 cols) */}
            <aside className="lg:col-span-5 p-6 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]">
              <h2 className="text-xl font-bold text-[var(--color-ink-primary)] pb-3 border-b border-[var(--color-border-hairline)] mb-5">
                Informasi Resmi Komisariat
              </h2>

              <dl className="m-0 space-y-4 text-sm">
                <div>
                  <dt className="font-semibold text-[var(--color-ink-primary)]">
                    Alamat Sekretariat
                  </dt>
                  <dd className="m-0 mt-1 text-[var(--color-ink-muted)] leading-relaxed">
                    {settings.secretariat_address?.trim() || DATA_PLACEHOLDER}
                  </dd>
                  {hasMapsUrl && settings.maps_url && (
                    <dd className="m-0 mt-2">
                      <a
                        href={settings.maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center font-medium text-[var(--color-link-default)] hover:text-[var(--color-link-hover)] underline underline-offset-4 py-1"
                      >
                        Buka Lokasi di Peta
                      </a>
                    </dd>
                  )}
                </div>

                {settings.service_hours?.trim() && (
                  <div>
                    <dt className="font-semibold text-[var(--color-ink-primary)]">Jam Layanan</dt>
                    <dd className="m-0 mt-1 text-[var(--color-ink-muted)]">
                      {settings.service_hours}
                    </dd>
                  </div>
                )}

                <div>
                  <dt className="font-semibold text-[var(--color-ink-primary)]">Surel Resmi</dt>
                  <dd className="m-0 mt-1 text-[var(--color-ink-muted)]">
                    {settings.official_email?.trim() ? (
                      <a
                        href={`mailto:${settings.official_email.trim()}`}
                        className="text-[var(--color-link-default)] hover:text-[var(--color-link-hover)] underline underline-offset-4 py-1 inline-block"
                      >
                        {settings.official_email.trim()}
                      </a>
                    ) : (
                      <span>{DATA_PLACEHOLDER}</span>
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="font-semibold text-[var(--color-ink-primary)]">
                    Media Sosial Resmi
                  </dt>
                  <dd className="m-0 mt-1 text-[var(--color-ink-muted)]">
                    {socialLinks.length > 0 ? (
                      <ul className="list-none p-0 m-0 space-y-1.5">
                        {socialLinks.map((social) => (
                          <li key={`${social.platform}-${social.url}`}>
                            <a
                              href={social.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[var(--color-link-default)] hover:text-[var(--color-link-hover)] underline underline-offset-4 inline-block py-1"
                            >
                              {social.platform}
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span>{DATA_PLACEHOLDER}</span>
                    )}
                  </dd>
                </div>
              </dl>
            </aside>

            {/* Blok Formulir Kontak Wajib (7 cols) */}
            <div className="lg:col-span-7">
              <h2 className="text-2xl font-bold text-[var(--color-ink-primary)] mb-2">
                Kirim Pesan kepada Pengurus
              </h2>
              <p className="text-sm text-[var(--color-ink-muted)] mb-6">
                Kolom bertanda <span className="text-[var(--color-status-error-text)]">*</span> wajib
                diisi. Pesan Anda akan diteruskan ke kotak masuk resmi pengurus.
              </p>

              {submitSuccess && (
                <AlertBanner
                  tone="success"
                  className="mb-6"
                  message="Pesan Anda telah terkirim kepada pengurus HMI Komisariat FISIP Unair."
                />
              )}

              {submitError && (
                <AlertBanner tone="error" className="mb-6" message={submitError} />
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* Honeypot anti-spam (tersembunyi dari pengguna manusia) */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="contact-website-field">Biarkan kolom ini kosong</label>
                  <input
                    id="contact-website-field"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <FormField
                  id="contact-name"
                  label="Nama Lengkap"
                  required
                  error={touched.sender_name ? errors.sender_name : null}
                >
                  <TextInput
                    ref={nameRef}
                    id="contact-name"
                    type="text"
                    required
                    maxLength={120}
                    autoComplete="name"
                    placeholder="Nama lengkap pengirim"
                    value={senderName}
                    hasError={Boolean(touched.sender_name && errors.sender_name)}
                    aria-describedby={
                      touched.sender_name && errors.sender_name ? 'contact-name-error' : undefined
                    }
                    onChange={(e) => {
                      setSenderName(e.target.value);
                      if (touched.sender_name) {
                        setErrors(validateAll({ senderName: e.target.value, senderEmail, subject, messageBody }));
                      }
                    }}
                    onBlur={() => handleBlur('sender_name')}
                  />
                </FormField>

                <FormField
                  id="contact-email"
                  label="Alamat Surel"
                  required
                  error={touched.sender_email ? errors.sender_email : null}
                >
                  <TextInput
                    ref={emailRef}
                    id="contact-email"
                    type="email"
                    required
                    maxLength={160}
                    autoComplete="email"
                    placeholder="nama@email.com"
                    value={senderEmail}
                    hasError={Boolean(touched.sender_email && errors.sender_email)}
                    aria-describedby={
                      touched.sender_email && errors.sender_email ? 'contact-email-error' : undefined
                    }
                    onChange={(e) => {
                      setSenderEmail(e.target.value);
                      if (touched.sender_email) {
                        setErrors(validateAll({ senderName, senderEmail: e.target.value, subject, messageBody }));
                      }
                    }}
                    onBlur={() => handleBlur('sender_email')}
                  />
                </FormField>

                <FormField
                  id="contact-subject"
                  label="Subjek"
                  required
                  error={touched.subject ? errors.subject : null}
                >
                  <TextInput
                    ref={subjectRef}
                    id="contact-subject"
                    type="text"
                    required
                    maxLength={200}
                    placeholder="Perihal pesan atau keperluan komunikasi"
                    value={subject}
                    hasError={Boolean(touched.subject && errors.subject)}
                    aria-describedby={
                      touched.subject && errors.subject ? 'contact-subject-error' : undefined
                    }
                    onChange={(e) => {
                      setSubject(e.target.value);
                      if (touched.subject) {
                        setErrors(validateAll({ senderName, senderEmail, subject: e.target.value, messageBody }));
                      }
                    }}
                    onBlur={() => handleBlur('subject')}
                  />
                </FormField>

                <FormField
                  id="contact-message"
                  label="Isi Pesan"
                  required
                  error={touched.message_body ? errors.message_body : null}
                >
                  <TextArea
                    ref={messageRef}
                    id="contact-message"
                    required
                    rows={5}
                    maxLength={5000}
                    placeholder="Tuliskan pesan Anda secara jelas..."
                    value={messageBody}
                    hasError={Boolean(touched.message_body && errors.message_body)}
                    aria-describedby={
                      touched.message_body && errors.message_body ? 'contact-message-error' : undefined
                    }
                    onChange={(e) => {
                      setMessageBody(e.target.value);
                      if (touched.message_body) {
                        setErrors(validateAll({ senderName, senderEmail, subject, messageBody: e.target.value }));
                      }
                    }}
                    onBlur={() => handleBlur('message_body')}
                  />
                </FormField>

                {TURNSTILE_SITE_KEY && (
                  <div className="pt-1">
                    <div ref={turnstileRef} aria-label="Verifikasi keamanan formulir" />
                  </div>
                )}

                <div className="pt-2">
                  <Button type="submit" variant="primary" disabled={submitting}>
                    {submitting ? 'Mengirim pesan...' : 'Kirim Pesan'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
