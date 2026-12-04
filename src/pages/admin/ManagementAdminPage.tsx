import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { MediaImageField } from '@/src/components/admin/MediaImageField';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FilterToolbar } from '@/src/components/ui/FilterToolbar';
import { FormField, SelectInput, TextInput } from '@/src/components/ui/FormControls';
import { ResponsiveDataView } from '@/src/components/ui/ResponsiveDataView';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { AdminLayout } from '@/src/layouts/AdminLayout';
import {
  activateManagementPeriod,
  deleteManagementMember,
  deleteManagementPeriod,
  listManagementPeriods,
  listMembersByPeriod,
  saveManagementMember,
  saveManagementPeriod,
  updateMemberOrder,
} from '@/src/services/managementService';
import type {
  ManagementGroupType,
  ManagementMember,
  ManagementPeriod,
} from '@/src/types/models';

type SubTab = 'periods' | 'members';

interface PeriodFormState {
  id?: string;
  period_range: string;
  cabinet_name: string;
  use_photo_layout: boolean;
  set_active: boolean;
}

interface MemberFormState {
  id?: string;
  period_id: string;
  full_name: string;
  position_title: string;
  group_type: ManagementGroupType;
  department_name: string;
  display_order: number;
  photo_url: string | null;
  photo_path: string | null;
}

export function ManagementAdminPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [subTab, setSubTab] = useState<SubTab>('periods');
  const [periods, setPeriods] = useState<ManagementPeriod[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('');
  const [members, setMembers] = useState<ManagementMember[]>([]);

  const [loadingPeriods, setLoadingPeriods] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter pengurus
  const [memberSearchInput, setMemberSearchInput] = useState('');
  const [memberSearchApplied, setMemberSearchApplied] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');

  // Forms
  const [periodForm, setPeriodForm] = useState<PeriodFormState | null>(null);
  const [memberForm, setMemberForm] = useState<MemberFormState | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Confirm dialogs
  const [activateTarget, setActivateTarget] = useState<ManagementPeriod | null>(null);
  const [deletePeriodTarget, setDeletePeriodTarget] = useState<ManagementPeriod | null>(null);
  const [deleteMemberTarget, setDeleteMemberTarget] = useState<ManagementMember | null>(null);
  const [processingDialog, setProcessingDialog] = useState(false);

  const loadPeriods = useCallback(async () => {
    setLoadingPeriods(true);
    setError(null);
    try {
      const list = await listManagementPeriods();
      setPeriods(list);
      setSelectedPeriodId((prev) => {
        if (prev && list.some((p) => p.id === prev)) return prev;
        return list.find((p) => p.is_active)?.id || list[0]?.id || '';
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar periode.');
    } finally {
      setLoadingPeriods(false);
    }
  }, []);

  useEffect(() => {
    void loadPeriods();
  }, [loadPeriods]);

  const loadMembers = useCallback(async (periodId: string) => {
    if (!periodId) {
      setMembers([]);
      return;
    }
    setLoadingMembers(true);
    try {
      const list = await listMembersByPeriod(periodId);
      setMembers(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat daftar pengurus.', 'error');
    } finally {
      setLoadingMembers(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (subTab === 'members' && selectedPeriodId) {
      void loadMembers(selectedPeriodId);
    }
  }, [subTab, selectedPeriodId, loadMembers]);

  const departments = useMemo(() => {
    const set = new Set<string>();
    members.forEach((m) => {
      if (m.group_type === 'bidang' && m.department_name) {
        set.add(m.department_name);
      }
    });
    return Array.from(set);
  }, [members]);

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (deptFilter === '__harian__' && m.group_type !== 'harian') return false;
      if (
        deptFilter !== 'all' &&
        deptFilter !== '__harian__' &&
        m.department_name !== deptFilter
      ) {
        return false;
      }
      if (memberSearchApplied.trim()) {
        const q = memberSearchApplied.trim().toLowerCase();
        return (
          m.full_name.toLowerCase().includes(q) ||
          m.position_title.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [members, deptFilter, memberSearchApplied]);

  const selectedPeriodObj = periods.find((p) => p.id === selectedPeriodId) || null;
  const isMemberFiltered = memberSearchApplied.trim().length > 0 || deptFilter !== 'all';

  const handleSavePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!periodForm || !profile) return;
    const errs: Record<string, string> = {};
    if (periodForm.period_range.trim().length < 4) {
      errs.period_range = 'Rentang tahun periode wajib diisi (contoh: 2024-2025).';
    }
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      await saveManagementPeriod(
        {
          id: periodForm.id,
          period_range: periodForm.period_range,
          cabinet_name: periodForm.cabinet_name || null,
          use_photo_layout: periodForm.use_photo_layout,
          set_active: periodForm.set_active,
        },
        profile
      );
      showToast('Periode kepengurusan berhasil disimpan.', 'success');
      setPeriodForm(null);
      await loadPeriods();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan periode.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberForm || !profile) return;

    const errs: Record<string, string> = {};
    if (!memberForm.period_id) errs.period_id = 'Pilih periode kepengurusan.';
    if (memberForm.full_name.trim().length < 2) errs.full_name = 'Nama lengkap wajib diisi.';
    if (memberForm.position_title.trim().length < 2) errs.position_title = 'Jabatan wajib diisi.';
    if (memberForm.group_type === 'bidang' && memberForm.department_name.trim().length < 2) {
      errs.department_name = 'Nama bidang / departemen wajib diisi.';
    }
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      await saveManagementMember(
        {
          id: memberForm.id,
          period_id: memberForm.period_id,
          full_name: memberForm.full_name,
          position_title: memberForm.position_title,
          group_type: memberForm.group_type,
          department_name:
            memberForm.group_type === 'bidang' ? memberForm.department_name : null,
          display_order: Number(memberForm.display_order) || 1,
          photo_url: memberForm.photo_url,
          photo_path: memberForm.photo_path,
        },
        profile
      );
      showToast('Data pengurus berhasil disimpan.', 'success');
      setMemberForm(null);
      await Promise.all([loadPeriods(), loadMembers(memberForm.period_id)]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengurus.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmActivate = async () => {
    if (!activateTarget || !profile) return;
    setProcessingDialog(true);
    try {
      await activateManagementPeriod(activateTarget, profile);
      showToast(`Periode ${activateTarget.period_range} kini menjadi Periode Aktif.`, 'success');
      setActivateTarget(null);
      await loadPeriods();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengaktifkan periode.', 'error');
    } finally {
      setProcessingDialog(false);
    }
  };

  const handleConfirmDeletePeriod = async () => {
    if (!deletePeriodTarget || !profile) return;
    setProcessingDialog(true);
    try {
      await deleteManagementPeriod(deletePeriodTarget, profile);
      showToast('Periode berhasil dihapus.', 'success');
      setDeletePeriodTarget(null);
      await loadPeriods();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus periode.', 'error');
    } finally {
      setProcessingDialog(false);
    }
  };

  const handleConfirmDeleteMember = async () => {
    if (!deleteMemberTarget || !profile) return;
    setProcessingDialog(true);
    try {
      await deleteManagementMember(deleteMemberTarget, profile);
      showToast('Data pengurus berhasil dihapus.', 'success');
      setDeleteMemberTarget(null);
      await Promise.all([loadPeriods(), loadMembers(selectedPeriodId)]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus pengurus.', 'error');
    } finally {
      setProcessingDialog(false);
    }
  };

  const handleAdjustOrder = async (member: ManagementMember, delta: number) => {
    if (!profile) return;
    const nextOrder = Math.max(1, member.display_order + delta);
    try {
      await updateMemberOrder(member, nextOrder, profile);
      showToast('Urutan tampil pengurus diperbarui.', 'success');
      await loadMembers(selectedPeriodId);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah urutan.', 'error');
    }
  };

  // Sub-form Periode
  if (periodForm) {
    return (
      <AdminLayout title={periodForm.id ? 'Sunting Periode' : 'Tambah Periode Kepengurusan'}>
        <div className="mb-6">
          <Button variant="secondary" onClick={() => setPeriodForm(null)}>
            Kembali ke Daftar Periode
          </Button>
        </div>
        <form
          onSubmit={handleSavePeriod}
          noValidate
          className="max-w-xl space-y-5 bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[4px] p-5 sm:p-6"
        >
          <FormField
            id="per-range"
            label="Rentang Tahun Periode"
            required
            error={formErrors.period_range}
            helperText="Gunakan format ringkas tanpa spasi untuk URL (contoh: 2024-2025)."
          >
            <TextInput
              id="per-range"
              value={periodForm.period_range}
              hasError={Boolean(formErrors.period_range)}
              placeholder="2024-2025"
              onChange={(e) =>
                setPeriodForm((p) => (p ? { ...p, period_range: e.target.value } : p))
              }
            />
          </FormField>

          <FormField id="per-cabinet" label="Nama Kabinet (Opsional)">
            <TextInput
              id="per-cabinet"
              value={periodForm.cabinet_name}
              placeholder="Nama resmi kabinet bila ada"
              onChange={(e) =>
                setPeriodForm((p) => (p ? { ...p, cabinet_name: e.target.value } : p))
              }
            />
          </FormField>

          <div className="space-y-3 pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer text-sm">
              <input
                type="checkbox"
                checked={periodForm.use_photo_layout}
                onChange={(e) =>
                  setPeriodForm((p) => (p ? { ...p, use_photo_layout: e.target.checked } : p))
                }
                className="w-5 h-5 mt-0.5 accent-[var(--color-brand-primary)]"
              />
              <span>
                <strong>Tampilkan tata letak kartu foto (3:4)</strong> di halaman publik (nonaktifkan
                untuk arsip historis berbasis tabel teks).
              </span>
            </label>

            {!periodForm.id && (
              <label className="flex items-start gap-2.5 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={periodForm.set_active}
                  onChange={(e) =>
                    setPeriodForm((p) => (p ? { ...p, set_active: e.target.checked } : p))
                  }
                  className="w-5 h-5 mt-0.5 accent-[var(--color-brand-primary)]"
                />
                <span>Jadikan sebagai Periode Aktif setelah disimpan</span>
              </label>
            )}
          </div>

          <div className="pt-4 border-t border-[var(--color-border-hairline)] flex gap-3">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Periode'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setPeriodForm(null)}>
              Batal
            </Button>
          </div>
        </form>
      </AdminLayout>
    );
  }

  // Sub-form Pengurus
  if (memberForm) {
    return (
      <AdminLayout title={memberForm.id ? 'Sunting Pengurus' : 'Tambah Pengurus'}>
        <div className="mb-6">
          <Button variant="secondary" onClick={() => setMemberForm(null)}>
            Kembali ke Daftar Pengurus
          </Button>
        </div>

        <form
          onSubmit={handleSaveMember}
          noValidate
          className="max-w-2xl space-y-5 bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[4px] p-5 sm:p-6"
        >
          <FormField id="mem-period" label="Periode" required error={formErrors.period_id}>
            <SelectInput
              id="mem-period"
              value={memberForm.period_id}
              hasError={Boolean(formErrors.period_id)}
              onChange={(e) =>
                setMemberForm((m) => (m ? { ...m, period_id: e.target.value } : m))
              }
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.period_range} {p.is_active ? '(Aktif)' : '(Arsip)'}
                </option>
              ))}
            </SelectInput>
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField id="mem-name" label="Nama Lengkap" required error={formErrors.full_name}>
              <TextInput
                id="mem-name"
                value={memberForm.full_name}
                hasError={Boolean(formErrors.full_name)}
                placeholder="Nama lengkap pengurus"
                onChange={(e) =>
                  setMemberForm((m) => (m ? { ...m, full_name: e.target.value } : m))
                }
              />
            </FormField>

            <FormField id="mem-pos" label="Jabatan" required error={formErrors.position_title}>
              <TextInput
                id="mem-pos"
                value={memberForm.position_title}
                hasError={Boolean(formErrors.position_title)}
                placeholder="Contoh: Ketua Umum / Ketua Bidang"
                onChange={(e) =>
                  setMemberForm((m) => (m ? { ...m, position_title: e.target.value } : m))
                }
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <FormField id="mem-group" label="Kelompok" required>
              <SelectInput
                id="mem-group"
                value={memberForm.group_type}
                onChange={(e) =>
                  setMemberForm((m) =>
                    m ? { ...m, group_type: e.target.value as ManagementGroupType } : m
                  )
                }
              >
                <option value="harian">Pengurus Harian</option>
                <option value="bidang">Bidang / Departemen</option>
              </SelectInput>
            </FormField>

            {memberForm.group_type === 'bidang' && (
              <FormField
                id="mem-dept"
                label="Nama Bidang"
                required
                error={formErrors.department_name}
              >
                <TextInput
                  id="mem-dept"
                  value={memberForm.department_name}
                  hasError={Boolean(formErrors.department_name)}
                  placeholder="Contoh: Bidang PA"
                  onChange={(e) =>
                    setMemberForm((m) => (m ? { ...m, department_name: e.target.value } : m))
                  }
                />
              </FormField>
            )}

            <FormField id="mem-order" label="Urutan Tampil" required>
              <TextInput
                id="mem-order"
                type="number"
                min={1}
                value={memberForm.display_order}
                onChange={(e) =>
                  setMemberForm((m) =>
                    m ? { ...m, display_order: Math.max(1, Number(e.target.value) || 1) } : m
                  )
                }
              />
            </FormField>
          </div>

          <MediaImageField
            id="mem-photo"
            label="Foto Pengurus (Opsional, Rasio disarankan 3:4)"
            folder="management"
            aspectRatio="3/4"
            imageUrl={memberForm.photo_url}
            imagePath={memberForm.photo_path}
            showAlt={false}
            helperText="Jika kosong, tampilan publik menggunakan inisial nama secara otomatis."
            onChangeImage={({ url, path }) =>
              setMemberForm((m) => (m ? { ...m, photo_url: url, photo_path: path } : m))
            }
          />

          <div className="pt-4 border-t border-[var(--color-border-hairline)] flex gap-3">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Pengurus'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setMemberForm(null)}>
              Batal
            </Button>
          </div>
        </form>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Pengelolaan Pengurus & Periode">
      {/* Sub-tab Navigation */}
      <div
        role="tablist"
        aria-label="Bagian kepengurusan"
        className="mb-6 flex flex-wrap gap-2 border-b border-[var(--color-border-hairline)] pb-4"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'periods'}
          onClick={() => setSubTab('periods')}
          className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-[4px] border cursor-pointer transition-colors ${
            subTab === 'periods'
              ? 'bg-[var(--color-brand-primary)] text-white border-[var(--color-brand-primary)] on-brand'
              : 'bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] border-[var(--color-border-control)] hover:bg-[var(--color-surface-interactive-hover)]'
          }`}
        >
          Daftar Periode
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'members'}
          onClick={() => setSubTab('members')}
          className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-[4px] border cursor-pointer transition-colors ${
            subTab === 'members'
              ? 'bg-[var(--color-brand-primary)] text-white border-[var(--color-brand-primary)] on-brand'
              : 'bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] border-[var(--color-border-control)] hover:bg-[var(--color-surface-interactive-hover)]'
          }`}
        >
          Susunan Pengurus
        </button>
      </div>

      {loadingPeriods ? (
        <LoadingState message="Memuat data periode kepengurusan..." rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadPeriods} />
      ) : subTab === 'periods' ? (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--color-ink-muted)] m-0">
              Tetapkan satu periode sebagai Periode Aktif dan simpan periode sebelumnya sebagai arsip.
            </p>
            <Button
              variant="primary"
              onClick={() => {
                setFormErrors({});
                setPeriodForm({
                  period_range: '',
                  cabinet_name: '',
                  use_photo_layout: true,
                  set_active: periods.length === 0,
                });
              }}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Tambah Periode</span>
            </Button>
          </div>

          {periods.length === 0 ? (
            <EmptyState
              title="Belum Ada Periode Kepengurusan"
              description="Tambahkan periode kepengurusan pertama untuk mulai mencatat struktur pengurus."
              action={
                <Button
                  variant="primary"
                  onClick={() => {
                    setFormErrors({});
                    setPeriodForm({
                      period_range: '',
                      cabinet_name: '',
                      use_photo_layout: true,
                      set_active: true,
                    });
                  }}
                >
                  Tambah Periode Pertama
                </Button>
              }
            />
          ) : (
            <ResponsiveDataView
              items={periods}
              keyExtractor={(p) => p.id}
              tableLabel="Daftar periode kepengurusan"
              columns={[
                {
                  key: 'period',
                  header: 'Rentang Tahun Periode',
                  className: 'tabular-nums',
                  render: (p) => (
                    <div>
                      <span className="font-semibold text-[var(--color-ink-primary)]">
                        {p.period_range}
                      </span>
                      {p.cabinet_name && (
                        <p className="text-xs text-[var(--color-ink-muted)] m-0 mt-0.5">
                          {p.cabinet_name}
                        </p>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (p) => (
                    <StatusBadge
                      label={p.is_active ? 'Aktif' : 'Arsip'}
                      tone={p.is_active ? 'success' : 'neutral'}
                    />
                  ),
                },
                {
                  key: 'count',
                  header: 'Jumlah Pengurus',
                  className: 'tabular-nums',
                  render: (p) => `${p.member_count ?? 0} orang`,
                },
              ]}
              mobilePrimaryTitle={(p) => p.period_range}
              mobileStatus={(p) => (
                <StatusBadge
                  label={p.is_active ? 'Aktif' : 'Arsip'}
                  tone={p.is_active ? 'success' : 'neutral'}
                />
              )}
              mobileMetadata={(p) => [
                ...(p.cabinet_name ? [{ label: 'Kabinet', value: p.cabinet_name }] : []),
                { label: 'Jumlah Pengurus', value: `${p.member_count ?? 0} orang` },
              ]}
              actions={{
                primary: {
                  label: 'Kelola Pengurus',
                  onClick: (p) => {
                    setSelectedPeriodId(p.id);
                    setSubTab('members');
                  },
                },
                secondary: (p) => [
                  ...(!p.is_active
                    ? [
                        {
                          label: 'Jadikan Aktif',
                          onClick: () => setActivateTarget(p),
                        },
                      ]
                    : []),
                  {
                    label: 'Sunting',
                    onClick: () => {
                      setFormErrors({});
                      setPeriodForm({
                        id: p.id,
                        period_range: p.period_range,
                        cabinet_name: p.cabinet_name || '',
                        use_photo_layout: p.use_photo_layout,
                        set_active: p.is_active,
                      });
                    },
                  },
                  {
                    label: 'Hapus',
                    destructive: true,
                    onClick: () => setDeletePeriodTarget(p),
                  },
                ],
              }}
            />
          )}
        </>
      ) : (
        /* Sub-tab Susunan Pengurus */
        <>
          {periods.length === 0 ? (
            <EmptyState
              title="Belum Ada Periode"
              description="Buat periode kepengurusan terlebih dahulu di tab Daftar Periode."
              action={
                <Button variant="primary" onClick={() => setSubTab('periods')}>
                  Buka Daftar Periode
                </Button>
              }
            />
          ) : (
            <>
              <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex flex-col gap-1.5 sm:min-w-[16rem]">
                  <label
                    htmlFor="admin-mem-period-select"
                    className="text-sm font-semibold text-[var(--color-ink-primary)]"
                  >
                    Periode Terpilih
                  </label>
                  <SelectInput
                    id="admin-mem-period-select"
                    value={selectedPeriodId}
                    onChange={(e) => {
                      setSelectedPeriodId(e.target.value);
                      setDeptFilter('all');
                    }}
                  >
                    {periods.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.period_range} {p.is_active ? '(Aktif)' : '(Arsip)'}
                      </option>
                    ))}
                  </SelectInput>
                </div>

                <Button
                  variant="primary"
                  onClick={() => {
                    setFormErrors({});
                    setMemberForm({
                      period_id: selectedPeriodId,
                      full_name: '',
                      position_title: '',
                      group_type: 'harian',
                      department_name: '',
                      display_order: members.length + 1,
                      photo_url: null,
                      photo_path: null,
                    });
                  }}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Tambah Pengurus</span>
                </Button>
              </div>

              <FilterToolbar
                searchLabel="Cari Nama Pengurus"
                searchPlaceholder="Nama atau jabatan..."
                searchValue={memberSearchInput}
                onSearchChange={setMemberSearchInput}
                onSearchSubmit={() => setMemberSearchApplied(memberSearchInput)}
                filters={[
                  {
                    id: 'admin-mem-dept-filter',
                    label: 'Kelompok / Bidang',
                    value: deptFilter,
                    options: [
                      { value: 'all', label: 'Semua Kelompok' },
                      { value: '__harian__', label: 'Pengurus Harian' },
                      ...departments.map((d) => ({ value: d, label: d })),
                    ],
                    onChange: setDeptFilter,
                  },
                ]}
                isFiltered={isMemberFiltered}
                resultCount={filteredMembers.length}
                onReset={() => {
                  setMemberSearchInput('');
                  setMemberSearchApplied('');
                  setDeptFilter('all');
                }}
              />

              {loadingMembers ? (
                <LoadingState message="Memuat susunan pengurus..." rows={4} />
              ) : filteredMembers.length === 0 ? (
                <EmptyState
                  title={
                    isMemberFiltered
                      ? 'Pengurus Tidak Ditemukan'
                      : 'Belum Ada Pengurus di Periode Ini'
                  }
                  description={
                    isMemberFiltered
                      ? 'Tidak ada pengurus yang cocok dengan kata kunci atau filter bidang.'
                      : `Tambahkan data pengurus untuk periode ${selectedPeriodObj?.period_range || ''}.`
                  }
                  isFilteredEmpty={isMemberFiltered}
                  onResetFilter={() => {
                    setMemberSearchInput('');
                    setMemberSearchApplied('');
                    setDeptFilter('all');
                  }}
                  action={
                    <Button
                      variant="primary"
                      onClick={() => {
                        setFormErrors({});
                        setMemberForm({
                          period_id: selectedPeriodId,
                          full_name: '',
                          position_title: '',
                          group_type: 'harian',
                          department_name: '',
                          display_order: 1,
                          photo_url: null,
                          photo_path: null,
                        });
                      }}
                    >
                      Tambah Pengurus
                    </Button>
                  }
                />
              ) : (
                <ResponsiveDataView
                  items={filteredMembers}
                  keyExtractor={(m) => m.id}
                  tableLabel="Daftar pengurus"
                  columns={[
                    {
                      key: 'order',
                      header: 'Urutan',
                      className: 'tabular-nums w-20',
                      render: (m) => m.display_order,
                    },
                    {
                      key: 'name',
                      header: 'Nama & Jabatan',
                      render: (m) => (
                        <div>
                          <p className="font-semibold text-[var(--color-ink-primary)] m-0">
                            {m.full_name}
                          </p>
                          <p className="text-xs text-[var(--color-ink-muted)] m-0 mt-0.5">
                            {m.position_title}
                          </p>
                        </div>
                      ),
                    },
                    {
                      key: 'dept',
                      header: 'Bidang / Departemen',
                      render: (m) =>
                        m.group_type === 'harian'
                          ? 'Pengurus Harian'
                          : m.department_name || 'Bidang',
                    },
                  ]}
                  mobilePrimaryTitle={(m) => `${m.full_name} (${m.position_title})`}
                  mobileStatus={(m) => (
                    <StatusBadge label={`Urutan ${m.display_order}`} tone="neutral" />
                  )}
                  mobileMetadata={(m) => [
                    {
                      label: 'Kelompok',
                      value:
                        m.group_type === 'harian'
                          ? 'Pengurus Harian'
                          : m.department_name || 'Bidang',
                    },
                    { label: 'Periode', value: selectedPeriodObj?.period_range || '-' },
                  ]}
                  actions={{
                    primary: {
                      label: 'Sunting',
                      onClick: (m) => {
                        setFormErrors({});
                        setMemberForm({
                          id: m.id,
                          period_id: m.period_id,
                          full_name: m.full_name,
                          position_title: m.position_title,
                          group_type: m.group_type,
                          department_name: m.department_name || '',
                          display_order: m.display_order,
                          photo_url: m.photo_url,
                          photo_path: m.photo_path,
                        });
                      },
                    },
                    secondary: (m) => [
                      {
                        label: 'Naikkan Urutan',
                        disabled: m.display_order <= 1,
                        onClick: () => void handleAdjustOrder(m, -1),
                      },
                      {
                        label: 'Turunkan Urutan',
                        onClick: () => void handleAdjustOrder(m, 1),
                      },
                      {
                        label: 'Hapus',
                        destructive: true,
                        onClick: () => setDeleteMemberTarget(m),
                      },
                    ],
                  }}
                />
              )}
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(activateTarget)}
        title="Aktifkan Periode Kepengurusan"
        description={`Menetapkan periode ${activateTarget?.period_range || ''} sebagai Periode Aktif akan otomatis mengarsipkan periode aktif sebelumnya. Lanjutkan?`}
        confirmLabel="Jadikan Periode Aktif"
        destructive={false}
        isSubmitting={processingDialog}
        onConfirm={() => void handleConfirmActivate()}
        onCancel={() => setActivateTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deletePeriodTarget)}
        title="Hapus Periode Kepengurusan"
        description={`Yakin ingin menghapus periode "${deletePeriodTarget?.period_range || ''}"? Periode yang masih memiliki data pengurus tidak dapat dihapus sebelum pengurusnya dikosongkan.`}
        confirmLabel="Hapus Periode"
        destructive
        isSubmitting={processingDialog}
        onConfirm={() => void handleConfirmDeletePeriod()}
        onCancel={() => setDeletePeriodTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteMemberTarget)}
        title="Hapus Data Pengurus"
        description={`Yakin ingin menghapus "${deleteMemberTarget?.full_name || ''}" dari struktur kepengurusan?`}
        confirmLabel="Hapus Pengurus"
        destructive
        isSubmitting={processingDialog}
        onConfirm={() => void handleConfirmDeleteMember()}
        onCancel={() => setDeleteMemberTarget(null)}
      />
    </AdminLayout>
  );
}
