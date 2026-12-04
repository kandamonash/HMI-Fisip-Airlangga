import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { SelectInput } from '@/src/components/ui/FormControls';
import { ResponsiveDataView } from '@/src/components/ui/ResponsiveDataView';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useSiteSettings } from '@/src/contexts/SiteSettingsContext';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { getInitials } from '@/src/lib/format';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { listManagementPeriods, listMembersByPeriod } from '@/src/services/managementService';
import type { ManagementMember, ManagementPeriod } from '@/src/types/models';

export function ManagementPage() {
  const { settings } = useSiteSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedPeriodParam = searchParams.get('periode');

  const [periods, setPeriods] = useState<ManagementPeriod[]>([]);
  const [members, setMembers] = useState<ManagementMember[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [loadingPeriods, setLoadingPeriods] = useState<boolean>(isSupabaseConfigured);
  const [loadingMembers, setLoadingMembers] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string>('');

  const loadPeriods = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoadingPeriods(false);
      return;
    }
    setLoadingPeriods(true);
    setError(null);
    try {
      const list = await listManagementPeriods();
      setPeriods(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar periode kepengurusan.');
    } finally {
      setLoadingPeriods(false);
    }
  }, []);

  useEffect(() => {
    void loadPeriods();
  }, [loadPeriods]);

  const activePeriod = useMemo(
    () => periods.find((p) => p.is_active) || periods[0] || null,
    [periods]
  );

  const selectedPeriod = useMemo(() => {
    if (periods.length === 0) return null;
    if (!requestedPeriodParam) return activePeriod;
    return periods.find((p) => p.period_range === requestedPeriodParam) || null;
  }, [periods, requestedPeriodParam, activePeriod]);

  const loadMembers = useCallback(async (period: ManagementPeriod | null) => {
    if (!period) {
      setMembers([]);
      return;
    }
    setLoadingMembers(true);
    setError(null);
    try {
      const list = await listMembersByPeriod(period.id);
      setMembers(list);
      setSelectedDept('all');
      setAnnouncement(`Menampilkan struktur kepengurusan periode ${period.period_range}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar pengurus.');
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  useEffect(() => {
    void loadMembers(selectedPeriod);
  }, [selectedPeriod, loadMembers]);

  const handleSelectPeriod = (periodRange: string) => {
    setSearchParams({ periode: periodRange });
  };

  const departments = useMemo(() => {
    const names = new Set<string>();
    members.forEach((m) => {
      if (m.group_type === 'bidang' && m.department_name) {
        names.add(m.department_name);
      }
    });
    return Array.from(names);
  }, [members]);

  const harianMembers = useMemo(
    () => members.filter((m) => m.group_type === 'harian'),
    [members]
  );

  const bidangGroups = useMemo(() => {
    const map = new Map<string, ManagementMember[]>();
    members
      .filter((m) => m.group_type === 'bidang')
      .forEach((m) => {
        const dept = m.department_name || 'Bidang';
        if (selectedDept !== 'all' && dept !== selectedDept) return;
        const arr = map.get(dept) || [];
        arr.push(m);
        map.set(dept, arr);
      });
    return Array.from(map.entries());
  }, [members, selectedDept]);

  const filteredArchiveMembers = useMemo(() => {
    if (selectedDept === 'all') return members;
    return members.filter(
      (m) => m.group_type === 'bidang' && m.department_name === selectedDept
    );
  }, [members, selectedDept]);

  return (
    <PublicLayout settings={settings}>
      <section className="py-10 sm:py-14 border-b border-[var(--color-border-hairline)] bg-[var(--color-surface-paper)]">
        <div className="site-container">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            {selectedPeriod && (
              <StatusBadge
                label={selectedPeriod.is_active ? 'Periode Aktif' : 'Arsip Periode'}
                tone={selectedPeriod.is_active ? 'success' : 'neutral'}
              />
            )}
          </div>
          <h1 className="text-[2rem] lg:text-[2.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink-primary)]">
            Struktur Kepengurusan
          </h1>
          <p className="mt-3 text-base text-[var(--color-ink-muted)] max-w-[65ch] tabular-nums">
            {selectedPeriod
              ? `Susunan pengurus periode ${selectedPeriod.period_range}${
                  selectedPeriod.cabinet_name ? ` (${selectedPeriod.cabinet_name})` : ''
                }.`
              : 'Direktori pengurus aktif dan arsip kepengurusan lintas periode.'}
          </p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="site-container">
          <div aria-live="polite" className="sr-only">
            {announcement}
          </div>

          {loadingPeriods ? (
            <LoadingState message="Memuat daftar periode kepengurusan..." rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadPeriods} />
          ) : periods.length === 0 ? (
            <EmptyState
              title="Belum Ada Data Kepengurusan"
              description="Data periode dan susunan kepengurusan belum diterbitkan melalui portal administrator."
            />
          ) : (
            <>
              {/* Kontrol Pemilih Periode & Filter Bidang */}
              <div className="mb-8 pb-6 border-b border-[var(--color-border-hairline)] flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="period-select-mobile"
                    className="text-sm font-semibold text-[var(--color-ink-primary)]"
                  >
                    Pilih Periode
                  </label>

                  {/* Mobile (< 640px) atau saat periode > 5: Native Select */}
                  <div className={periods.length <= 5 ? 'sm:hidden' : ''}>
                    <SelectInput
                      id="period-select-mobile"
                      value={selectedPeriod?.period_range || ''}
                      onChange={(e) => handleSelectPeriod(e.target.value)}
                      className="min-w-[14rem]"
                    >
                      {requestedPeriodParam && !selectedPeriod && (
                        <option value="">Pilih periode tersedia...</option>
                      )}
                      {periods.map((period) => (
                        <option key={period.id} value={period.period_range}>
                          {period.period_range} {period.is_active ? '(Aktif)' : '(Arsip)'}
                        </option>
                      ))}
                    </SelectInput>
                  </div>

                  {/* Desktop & Tablet (<= 5 periode): Tab non-kapsul */}
                  {periods.length <= 5 && (
                    <div
                      role="group"
                      aria-label="Pilih periode kepengurusan"
                      className="hidden sm:flex flex-wrap gap-2"
                    >
                      {periods.map((period) => {
                        const isSelected = selectedPeriod?.id === period.id;
                        return (
                          <button
                            key={period.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleSelectPeriod(period.period_range)}
                            className={`min-h-[44px] px-4 py-2 text-sm font-medium rounded-[4px] border tabular-nums transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[var(--color-brand-primary)] text-white border-[var(--color-brand-primary)]'
                                : 'bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] border-[var(--color-border-control)] hover:bg-[var(--color-surface-interactive-hover)]'
                            }`}
                          >
                            {period.period_range}
                            {period.is_active ? ' · Aktif' : ''}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {departments.length > 1 && selectedPeriod && (
                  <div className="flex flex-col gap-1.5 sm:min-w-[15rem]">
                    <label
                      htmlFor="filter-bidang"
                      className="text-sm font-semibold text-[var(--color-ink-primary)]"
                    >
                      Bidang / Departemen
                    </label>
                    <SelectInput
                      id="filter-bidang"
                      value={selectedDept}
                      onChange={(e) => setSelectedDept(e.target.value)}
                    >
                      <option value="all">Semua Bidang / Pengurus Harian</option>
                      {departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </SelectInput>
                  </div>
                )}
              </div>

              {/* Konten Periode Terpilih */}
              {!selectedPeriod ? (
                <EmptyState
                  title="Periode Tidak Ditemukan"
                  description="Data pengurus untuk periode yang diminta tidak tersedia dalam arsip."
                  action={
                    activePeriod ? (
                      <Button
                        variant="secondary"
                        onClick={() => handleSelectPeriod(activePeriod.period_range)}
                      >
                        Kembali ke Periode Aktif ({activePeriod.period_range})
                      </Button>
                    ) : undefined
                  }
                />
              ) : loadingMembers ? (
                <LoadingState message="Memuat struktur kepengurusan..." rows={4} />
              ) : members.length === 0 ? (
                <EmptyState
                  title="Data Pengurus Belum Tersedia"
                  description={`Daftar pengurus untuk periode ${selectedPeriod.period_range} belum dicatat.`}
                  action={
                    activePeriod && activePeriod.id !== selectedPeriod.id ? (
                      <Button
                        variant="secondary"
                        onClick={() => handleSelectPeriod(activePeriod.period_range)}
                      >
                        Lihat Periode Aktif ({activePeriod.period_range})
                      </Button>
                    ) : undefined
                  }
                />
              ) : !selectedPeriod.use_photo_layout ? (
                /* Arsip Periode Tanpa Foto: Tabel Semantik (>=640px) & Stacked Editorial Row (<640px) */
                <div className="space-y-4">
                  <ResponsiveDataView
                    items={filteredArchiveMembers}
                    keyExtractor={(m) => m.id}
                    tableLabel={`Daftar pengurus periode ${selectedPeriod.period_range}`}
                    columns={[
                      {
                        key: 'name',
                        header: 'Nama Lengkap',
                        render: (m) => <span className="font-semibold">{m.full_name}</span>,
                      },
                      {
                        key: 'position',
                        header: 'Jabatan',
                        render: (m) => m.position_title,
                      },
                      {
                        key: 'group',
                        header: 'Kelompok / Bidang',
                        render: (m) =>
                          m.group_type === 'harian'
                            ? 'Pengurus Harian'
                            : m.department_name || 'Bidang / Departemen',
                      },
                    ]}
                    mobilePrimaryTitle={(m) => m.full_name}
                    mobileMetadata={(m) => [
                      { label: 'Jabatan', value: m.position_title },
                      {
                        label: 'Kelompok',
                        value:
                          m.group_type === 'harian'
                            ? 'Pengurus Harian'
                            : m.department_name || 'Bidang / Departemen',
                      },
                    ]}
                  />
                </div>
              ) : (
                /* Periode dengan Layout Foto 3:4 (1 col mobile, 2 col tablet, 3 col desktop) */
                <div className="space-y-12">
                  {selectedDept === 'all' && harianMembers.length > 0 && (
                    <section aria-labelledby="heading-pengurus-harian">
                      <h2
                        id="heading-pengurus-harian"
                        className="text-[1.375rem] lg:text-[1.75rem] font-bold text-[var(--color-ink-primary)] pb-3 border-b border-[var(--color-border-hairline)] mb-6"
                      >
                        Pengurus Harian
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                        {harianMembers.map((member) => (
                          <MemberCard key={member.id} member={member} />
                        ))}
                      </div>
                    </section>
                  )}

                  {bidangGroups.length > 0 && (
                    <section aria-labelledby="heading-bidang-departemen" className="space-y-10">
                      <h2
                        id="heading-bidang-departemen"
                        className="text-[1.375rem] lg:text-[1.75rem] font-bold text-[var(--color-ink-primary)] pb-3 border-b border-[var(--color-border-hairline)]"
                      >
                        Bidang / Departemen
                      </h2>
                      {bidangGroups.map(([deptName, deptMembers]) => (
                        <div key={deptName} className="space-y-4">
                          <h3 className="text-lg font-semibold text-[var(--color-brand-primary)]">
                            {deptName}
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                            {deptMembers.map((member) => (
                              <MemberCard key={member.id} member={member} />
                            ))}
                          </div>
                        </div>
                      ))}
                    </section>
                  )}
                </div>
              )}

              {/* Tautan keluar bagian bawah */}
              <div className="mt-12 pt-8 border-t border-[var(--color-border-hairline)] flex flex-wrap gap-3">
                <ButtonLink to="/profil" variant="secondary">
                  Profil & Sejarah Organisasi
                </ButtonLink>
                <ButtonLink to="/kontak" variant="secondary">
                  Hubungi Komisariat
                </ButtonLink>
              </div>
            </>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}

function MemberCard({ member }: { member: ManagementMember }) {
  return (
    <article className="border border-[var(--color-border-hairline)] rounded-[4px] bg-[var(--color-surface-canvas)] overflow-hidden flex flex-col">
      <div className="aspect-[3/4] w-full bg-[var(--color-surface-paper)] border-b border-[var(--color-border-hairline)] overflow-hidden flex items-center justify-center">
        {member.photo_url ? (
          <img
            src={member.photo_url}
            alt={`Foto ${member.full_name}, ${member.position_title}`}
            width={360}
            height={480}
            loading="lazy"
            className="w-full h-full object-cover rounded-[2px]"
          />
        ) : (
          <span
            aria-hidden="true"
            className="font-display text-3xl font-bold text-[var(--color-brand-primary)] select-none"
          >
            {getInitials(member.full_name)}
          </span>
        )}
      </div>
      <div className="p-4">
        <h4 className="font-display text-base font-semibold text-[var(--color-ink-primary)] leading-snug">
          {member.full_name}
        </h4>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)] leading-snug">
          {member.position_title}
        </p>
      </div>
    </article>
  );
}
