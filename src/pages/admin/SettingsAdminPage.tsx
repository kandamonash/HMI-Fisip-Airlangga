import React, { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { MediaImageField } from '@/src/components/admin/MediaImageField';
import { RichTextEditor } from '@/src/components/admin/RichTextEditor';
import { Button } from '@/src/components/ui/Button';
import { FormField, TextArea, TextInput } from '@/src/components/ui/FormControls';
import { OfficialLogo } from '@/src/components/ui/OfficialLogo';
import { AlertBanner, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { OFFICIAL_LOGO_URL, OFFICIAL_ORG_NAME } from '@/src/constants/branding';
import { useAuth } from '@/src/contexts/AuthContext';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { useToast } from '@/src/contexts/ToastContext';
import { AdminLayout } from '@/src/layouts/AdminLayout';
import { isValidEmail, isValidHttpsUrl } from '@/src/lib/validation';
import {
  updateProfilePageContent,
  updateSiteIdentitySettings,
} from '@/src/services/settingsService';
import type { SocialLinkItem } from '@/src/types/models';

type SettingsTab = 'identity' | 'profile';

export function SettingsAdminPage() {
  const { profile } = useAuth();
  const { settings, loading, error, reloadSettings } = useSiteSettings();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<SettingsTab>('identity');
  const tabIdentityId = useId();
  const tabProfileId = useId();
  const panelIdentityId = useId();
  const panelProfileId = useId();

  // State Tab 1: Identitas, Kontak, & Media Sosial
  const [organizationName, setOrganizationName] = useState(OFFICIAL_ORG_NAME);
  const [officialLogoUrl, setOfficialLogoUrl] = useState<string | null>(null);
  const [homeStatement, setHomeStatement] = useState('');
  const [heroUrl, setHeroUrl] = useState<string | null>(null);
  const [heroPath, setHeroPath] = useState<string | null>(null);
  const [heroAlt, setHeroAlt] = useState('');
  const [secretariatAddress, setSecretariatAddress] = useState('');
  const [serviceHours, setServiceHours] = useState('');
  const [officialEmail, setOfficialEmail] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>([]);
  const [identityErrors, setIdentityErrors] = useState<Record<string, string>>({});
  const [savingIdentity, setSavingIdentity] = useState(false);

  // State Tab 2: Konten Halaman /profil
  const [profileAboutHtml, setProfileAboutHtml] = useState('<p></p>');
  const [profileHistoryHtml, setProfileHistoryHtml] = useState('<p></p>');
  const [profileVision, setProfileVision] = useState('');
  const [profileMissions, setProfileMissions] = useState<string[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setOrganizationName(settings.organization_name || OFFICIAL_ORG_NAME);
    setOfficialLogoUrl(settings.official_logo_url);
    setHomeStatement(settings.home_statement || '');
    setHeroUrl(settings.home_hero_image_url);
    setHeroPath(settings.home_hero_image_path);
    setHeroAlt(settings.home_hero_image_alt || '');
    setSecretariatAddress(settings.secretariat_address || '');
    setServiceHours(settings.service_hours || '');
    setOfficialEmail(settings.official_email || '');
    setMapsUrl(settings.maps_url || '');
    setSocialLinks(settings.social_links || []);

    setProfileAboutHtml(settings.profile_about_html || '<p></p>');
    setProfileHistoryHtml(settings.profile_history_html || '<p></p>');
    setProfileVision(settings.profile_vision || '');
    setProfileMissions(settings.profile_missions || []);
  }, [settings]);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab((prev) => (prev === 'identity' ? 'profile' : 'identity'));
    }
  };

  const validateIdentity = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (organizationName.trim().length < 3) {
      errs.organization_name = 'Nama resmi organisasi minimal 3 karakter.';
    }
    if (officialEmail.trim() && !isValidEmail(officialEmail)) {
      errs.official_email = 'Format alamat surel tidak valid.';
    }
    if (mapsUrl.trim() && !isValidHttpsUrl(mapsUrl)) {
      errs.maps_url = 'Tautan peta harus menggunakan awalan https:// yang valid.';
    }
    if (heroUrl && heroAlt.trim().length < 3) {
      errs.hero_alt = 'Alt Text foto utama beranda wajib diisi.';
    }
    const invalidSocial = socialLinks.some(
      (item) => (item.platform.trim() || item.url.trim()) && !isValidHttpsUrl(item.url)
    );
    if (invalidSocial) {
      errs.social_links = 'Semua tautan media sosial harus diawali https://.';
    }
    return errs;
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    const errs = validateIdentity();
    setIdentityErrors(errs);
    if (Object.keys(errs).length > 0) {
      showToast('Periksa kembali pengaturan identitas yang belum valid.', 'error');
      return;
    }

    setSavingIdentity(true);
    try {
      await updateSiteIdentitySettings(
        {
          organization_name: organizationName,
          official_logo_url: officialLogoUrl,
          home_statement: homeStatement || null,
          home_hero_image_url: heroUrl,
          home_hero_image_path: heroPath,
          home_hero_image_alt: heroAlt || null,
          secretariat_address: secretariatAddress || null,
          service_hours: serviceHours || null,
          official_email: officialEmail || null,
          maps_url: mapsUrl || null,
          social_links: socialLinks,
        },
        profile
      );
      await reloadSettings();
      showToast('Pengaturan identitas, kontak, dan media sosial berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan situs.', 'error');
    } finally {
      setSavingIdentity(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setSavingProfile(true);
    try {
      await updateProfilePageContent(
        {
          profile_about_html: profileAboutHtml,
          profile_history_html: profileHistoryHtml,
          profile_vision: profileVision || null,
          profile_missions: profileMissions,
        },
        profile
      );
      await reloadSettings();
      showToast('Konten halaman Profil (/profil) berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan konten profil.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const moveMission = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= profileMissions.length) return;
    setProfileMissions((prev) => {
      const copy = [...prev];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return copy;
    });
  };

  return (
    <AdminLayout title="Pengaturan Situs & Konten Profil">
      {loading ? (
        <LoadingState message="Memuat pengaturan situs..." rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={reloadSettings} />
      ) : (
        <>
          {/* Tablist sesuai DESIGN.md 6.8.3 poin 10 */}
          <div
            role="tablist"
            aria-label="Kategori pengaturan situs"
            className="flex flex-wrap gap-2 border-b border-[var(--color-border-hairline)] mb-6"
          >
            <button
              id={tabIdentityId}
              role="tab"
              type="button"
              aria-selected={activeTab === 'identity'}
              aria-controls={panelIdentityId}
              tabIndex={activeTab === 'identity' ? 0 : -1}
              onClick={() => setActiveTab('identity')}
              onKeyDown={handleTabKeyDown}
              className={`min-h-[44px] px-4 py-2 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'identity'
                  ? 'border-[var(--color-brand-primary)] text-[var(--color-brand-primary)] bg-[var(--color-surface-paper)]'
                  : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink-primary)]'
              }`}
            >
              Identitas, Kontak, &amp; Media Sosial Situs
            </button>
            <button
              id={tabProfileId}
              role="tab"
              type="button"
              aria-selected={activeTab === 'profile'}
              aria-controls={panelProfileId}
              tabIndex={activeTab === 'profile' ? 0 : -1}
              onClick={() => setActiveTab('profile')}
              onKeyDown={handleTabKeyDown}
              className={`min-h-[44px] px-4 py-2 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'profile'
                  ? 'border-[var(--color-brand-primary)] text-[var(--color-brand-primary)] bg-[var(--color-surface-paper)]'
                  : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink-primary)]'
              }`}
            >
              Konten Halaman Profil (/profil)
            </button>
          </div>

          {/* Panel Tab 1: Identitas & Kontak */}
          {activeTab === 'identity' && (
            <form
              id={panelIdentityId}
              role="tabpanel"
              aria-labelledby={tabIdentityId}
              onSubmit={handleSaveIdentity}
              noValidate
              className="space-y-6 bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[4px] p-5 sm:p-6"
            >
              <FormField
                id="set-org-name"
                label="Nama Resmi Komisariat"
                required
                error={identityErrors.organization_name}
              >
                <TextInput
                  id="set-org-name"
                  value={organizationName}
                  hasError={Boolean(identityErrors.organization_name)}
                  onChange={(e) => setOrganizationName(e.target.value)}
                />
              </FormField>

              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]">
                  <OfficialLogo src={officialLogoUrl} size={44} decorative />
                  <div className="text-xs text-[var(--color-ink-muted)]">
                    <p className="font-semibold text-[var(--color-ink-primary)] m-0">
                      Logo Bawaan Resmi Tersedia
                    </p>
                    <p className="m-0 mt-0.5">
                      Jika logo kustom dikosongkan, sistem otomatis memakai aset logo PNG transparan
                      resmi ({OFFICIAL_LOGO_URL}).
                    </p>
                  </div>
                </div>

                <MediaImageField
                  id="set-logo-image"
                  label="Logo / Lambang Resmi Kustom (Opsional)"
                  folder="site"
                  aspectRatio="1/1"
                  imageUrl={officialLogoUrl}
                  imagePath={null}
                  showAlt={false}
                  helperText="Kosongkan untuk tetap memakai logo resmi bawaan. Format PNG transparan disarankan (maks. 3 MB)."
                  onChangeImage={({ url }) => setOfficialLogoUrl(url)}
                />
              </div>

              <FormField
                id="set-home-statement"
                label="Pernyataan Ringkas Beranda (Editorial Lead)"
                helperText="Maksimal 1-2 kalimat resmi komisariat yang ditampilkan di bagian pembuka Beranda."
              >
                <TextArea
                  id="set-home-statement"
                  rows={3}
                  value={homeStatement}
                  placeholder="Tuliskan pernyataan resmi komisariat..."
                  onChange={(e) => setHomeStatement(e.target.value)}
                />
              </FormField>

              <MediaImageField
                id="set-hero-image"
                label="Foto Utama Beranda (Opsional, Rasio 16:9)"
                folder="site"
                aspectRatio="16/9"
                imageUrl={heroUrl}
                imagePath={heroPath}
                altText={heroAlt}
                requireAlt={Boolean(heroUrl)}
                showAlt
                altError={identityErrors.hero_alt}
                helperText="Bila diunggah, foto ditampilkan mendampingi Pernyataan Ringkas di halaman Beranda."
                onChangeImage={({ url, path }) => {
                  setHeroUrl(url);
                  setHeroPath(path);
                }}
                onChangeAlt={setHeroAlt}
              />

              <div className="pt-4 border-t border-[var(--color-border-hairline)] space-y-5">
                <h2 className="text-lg font-bold text-[var(--color-ink-primary)]">
                  Informasi Sekretariat &amp; Kontak
                </h2>

                <FormField id="set-address" label="Alamat Sekretariat Resmi">
                  <TextArea
                    id="set-address"
                    rows={2}
                    value={secretariatAddress}
                    placeholder="Alamat lengkap sekretariat resmi komisariat..."
                    onChange={(e) => setSecretariatAddress(e.target.value)}
                  />
                </FormField>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <FormField id="set-hours" label="Jam Layanan Pengurus (Opsional)">
                    <TextInput
                      id="set-hours"
                      value={serviceHours}
                      placeholder="Contoh: Senin-Jumat, 09.00-16.00 WIB"
                      onChange={(e) => setServiceHours(e.target.value)}
                    />
                  </FormField>

                  <FormField
                    id="set-email"
                    label="Alamat Surel Resmi"
                    error={identityErrors.official_email}
                  >
                    <TextInput
                      id="set-email"
                      type="email"
                      value={officialEmail}
                      hasError={Boolean(identityErrors.official_email)}
                      placeholder="nama@email.com"
                      onChange={(e) => setOfficialEmail(e.target.value)}
                    />
                  </FormField>
                </div>

                <FormField
                  id="set-maps-url"
                  label="Tautan Peta Eksternal (Opsional)"
                  error={identityErrors.maps_url}
                  helperText="Tautan eksternal ke Google Maps / OpenStreetMap (harus diawali https://)."
                >
                  <TextInput
                    id="set-maps-url"
                    type="url"
                    value={mapsUrl}
                    hasError={Boolean(identityErrors.maps_url)}
                    placeholder="https://maps.app.goo.gl/..."
                    onChange={(e) => setMapsUrl(e.target.value)}
                  />
                </FormField>
              </div>

              {/* Daftar Media Sosial Resmi */}
              <div className="pt-4 border-t border-[var(--color-border-hairline)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-[var(--color-ink-primary)]">
                      Tautan Media Sosial Resmi
                    </h2>
                    <p className="text-xs text-[var(--color-ink-muted)] m-0">
                      Ditampilkan di Footer situs dan halaman Kontak.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setSocialLinks((prev) => [...prev, { platform: '', url: 'https://' }])
                    }
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Tambah Media Sosial</span>
                  </Button>
                </div>

                {identityErrors.social_links && (
                  <p role="alert" className="text-xs font-medium text-[var(--color-status-error-text)]">
                    {identityErrors.social_links}
                  </p>
                )}

                {socialLinks.length === 0 ? (
                  <p className="text-sm text-[var(--color-ink-muted)] py-2">
                    Belum ada tautan media sosial yang ditambahkan.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {socialLinks.map((item, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end p-3 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]"
                      >
                        <div className="sm:col-span-4">
                          <FormField id={`soc-plat-${idx}`} label="Nama Platform">
                            <TextInput
                              id={`soc-plat-${idx}`}
                              value={item.platform}
                              placeholder="Contoh: Instagram"
                              onChange={(e) => {
                                const val = e.target.value;
                                setSocialLinks((prev) =>
                                  prev.map((s, i) => (i === idx ? { ...s, platform: val } : s))
                                );
                              }}
                            />
                          </FormField>
                        </div>
                        <div className="sm:col-span-7">
                          <FormField id={`soc-url-${idx}`} label="Alamat URL (https://)">
                            <TextInput
                              id={`soc-url-${idx}`}
                              type="url"
                              value={item.url}
                              placeholder="https://instagram.com/..."
                              onChange={(e) => {
                                const val = e.target.value;
                                setSocialLinks((prev) =>
                                  prev.map((s, i) => (i === idx ? { ...s, url: val } : s))
                                );
                              }}
                            />
                          </FormField>
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <Button
                            type="button"
                            variant="secondary"
                            aria-label={`Hapus tautan media sosial ${idx + 1}`}
                            onClick={() =>
                              setSocialLinks((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-[var(--color-status-error-text)] px-3"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[var(--color-border-hairline)] flex flex-wrap gap-3">
                <Button type="submit" variant="primary" disabled={savingIdentity}>
                  {savingIdentity ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </div>
            </form>
          )}

          {/* Panel Tab 2: Konten Halaman Profil (/profil) */}
          {activeTab === 'profile' && (
            <form
              id={panelProfileId}
              role="tabpanel"
              aria-labelledby={tabProfileId}
              onSubmit={handleSaveProfile}
              noValidate
              className="space-y-6 bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[4px] p-5 sm:p-6"
            >
              <AlertBanner
                tone="warning"
                title="Ketentuan Integritas Data Organisasi"
                message="Hanya fakta sejarah, profil resmi, visi, dan misi yang telah terverifikasi pengurus HMI Komisariat FISIP Unair yang boleh diterbitkan. Jangan mengisi data perkiraan atau fiktif."
              />

              <RichTextEditor
                id="prof-about-html"
                label="Naskah Profil Organisasi"
                value={profileAboutHtml}
                onChange={setProfileAboutHtml}
                helperText="Menjelaskan profil kelembagaan dan ruang lingkup HMI Komisariat FISIP Universitas Airlangga."
              />

              <RichTextEditor
                id="prof-history-html"
                label="Naskah Sejarah Organisasi"
                value={profileHistoryHtml}
                onChange={setProfileHistoryHtml}
                helperText="Cantumkan hanya catatan sejarah dan tahun berdiri yang terverifikasi secara resmi."
              />

              <FormField
                id="prof-vision"
                label="Visi Organisasi"
                helperText="Tuliskan rumusan visi resmi komisariat."
              >
                <TextArea
                  id="prof-vision"
                  rows={3}
                  value={profileVision}
                  placeholder="Rumusan visi resmi komisariat..."
                  onChange={(e) => setProfileVision(e.target.value)}
                />
              </FormField>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--color-ink-primary)]">
                      Daftar Poin Misi
                    </h2>
                    <p className="text-xs text-[var(--color-ink-muted)] m-0">
                      Ditampilkan berurutan sebagai daftar bernomor di halaman /profil.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setProfileMissions((prev) => [...prev, ''])}
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Tambah Poin Misi</span>
                  </Button>
                </div>

                {profileMissions.length === 0 ? (
                  <p className="text-sm text-[var(--color-ink-muted)] py-2">
                    Belum ada poin misi yang diisi.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {profileMissions.map((mission, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap sm:flex-nowrap items-start gap-2 p-3 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]"
                      >
                        <span className="min-w-[2rem] pt-2.5 text-sm font-semibold tabular-nums text-[var(--color-ink-muted)]">
                          {idx + 1}.
                        </span>
                        <div className="flex-1 min-w-[12rem]">
                          <label htmlFor={`mission-item-${idx}`} className="sr-only">
                            Poin misi ke-{idx + 1}
                          </label>
                          <TextInput
                            id={`mission-item-${idx}`}
                            value={mission}
                            placeholder={`Tuliskan poin misi ke-${idx + 1}...`}
                            onChange={(e) => {
                              const val = e.target.value;
                              setProfileMissions((prev) =>
                                prev.map((m, i) => (i === idx ? val : m))
                              );
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={idx === 0}
                            aria-label={`Naikkan poin misi ${idx + 1}`}
                            onClick={() => moveMission(idx, -1)}
                          >
                            <ArrowUp className="w-4 h-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={idx === profileMissions.length - 1}
                            aria-label={`Turunkan poin misi ${idx + 1}`}
                            onClick={() => moveMission(idx, 1)}
                          >
                            <ArrowDown className="w-4 h-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            aria-label={`Hapus poin misi ${idx + 1}`}
                            onClick={() =>
                              setProfileMissions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-[var(--color-status-error-text)]"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[var(--color-border-hairline)] flex flex-wrap items-center justify-between gap-3">
                <Button type="submit" variant="primary" disabled={savingProfile}>
                  {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
                <Link
                  to="/profil"
                  className="inline-flex items-center min-h-[44px] text-sm font-semibold text-[var(--color-link-default)] hover:text-[var(--color-link-hover)] underline underline-offset-4"
                >
                  Lihat Halaman /profil
                </Link>
              </div>
            </form>
          )}
        </>
      )}
    </AdminLayout>
  );
}
