import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Plus } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { FilterToolbar } from '@/src/components/ui/FilterToolbar';
import { FormField, SelectInput, TextInput } from '@/src/components/ui/FormControls';
import { ResponsiveDataView } from '@/src/components/ui/ResponsiveDataView';
import { AlertBanner, EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { AdminLayout } from '@/src/layouts/AdminLayout';
import { formatDateTimeId } from '@/src/lib/format';
import { isValidEmail, validatePasswordStrength } from '@/src/lib/validation';
import {
  createAdministrator,
  listAdminProfiles,
  updateAdministrator,
} from '@/src/services/adminService';
import type { AdminProfile, AdminRole } from '@/src/types/models';

interface AdminFormState {
  target_id?: string;
  full_name: string;
  email: string;
  password: string;
  role: AdminRole;
  is_active: boolean;
}

export function AdministratorsAdminPage() {
  const { profile: currentUser, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [admins, setAdmins] = useState<AdminProfile[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<AdminFormState | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAdminProfiles({
        search: appliedSearch,
        status: statusFilter,
      });
      setAdmins(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar administrator.');
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, statusFilter]);

  useEffect(() => {
    void loadAdmins();
  }, [loadAdmins]);

  const activeSuperAdminCount = admins.filter(
    (a) => a.role === 'super_admin' && a.is_active
  ).length;

  const isLastActiveSuperAdmin = (target: AdminProfile) =>
    target.role === 'super_admin' && target.is_active && activeSuperAdminCount <= 1;

  const openCreateForm = () => {
    setForm({
      full_name: '',
      email: '',
      password: '',
      role: 'editor',
      is_active: true,
    });
    setShowPassword(false);
    setFormErrors({});
  };

  const openEditForm = (admin: AdminProfile) => {
    setForm({
      target_id: admin.id,
      full_name: admin.full_name,
      email: admin.email,
      password: '',
      role: admin.role,
      is_active: admin.is_active,
    });
    setShowPassword(false);
    setFormErrors({});
  };

  const validateForm = (state: AdminFormState): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (state.full_name.trim().length < 2) {
      errs.full_name = 'Nama lengkap minimal 2 karakter.';
    }
    if (!state.target_id && !isValidEmail(state.email)) {
      errs.email = 'Masukkan alamat surel yang valid.';
    }
    if (!state.target_id) {
      const pwError = validatePasswordStrength(state.password);
      if (pwError) errs.password = pwError;
    } else if (state.password.length > 0) {
      const pwError = validatePasswordStrength(state.password);
      if (pwError) errs.password = pwError;
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    const errs = validateForm(form);
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      showToast('Periksa kembali isian akun administrator yang belum valid.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (form.target_id) {
        await updateAdministrator({
          target_id: form.target_id,
          full_name: form.full_name,
          role: form.role,
          is_active: form.is_active,
          password: form.password || undefined,
        });
        showToast('Data akun administrator berhasil diperbarui.', 'success');
        if (form.target_id === currentUser?.id) {
          await refreshProfile();
        }
      } else {
        await createAdministrator({
          full_name: form.full_name,
          email: form.email,
          password: form.password,
          role: form.role,
          is_active: form.is_active,
        });
        showToast('Akun administrator baru berhasil ditambahkan.', 'success');
      }
      setForm(null);
      await loadAdmins();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan akun administrator.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (target: AdminProfile) => {
    if (target.id === currentUser?.id) {
      showToast('Anda tidak dapat menonaktifkan akun yang sedang digunakan sendiri.', 'error');
      return;
    }
    if (target.is_active && isLastActiveSuperAdmin(target)) {
      showToast('Sistem harus memiliki minimal satu Super Admin aktif.', 'error');
      return;
    }

    try {
      await updateAdministrator({
        target_id: target.id,
        full_name: target.full_name,
        role: target.role,
        is_active: !target.is_active,
      });
      showToast(
        !target.is_active
          ? `Akun ${target.full_name} diaktifkan kembali.`
          : `Akun ${target.full_name} dinonaktifkan.`,
        'success'
      );
      await loadAdmins();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah status akun.', 'error');
    }
  };

  const isFiltered = appliedSearch.trim().length > 0 || statusFilter !== 'all';

  const handleResetFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('all');
  };

  if (form) {
    const isEditingSelf = Boolean(form.target_id && form.target_id === currentUser?.id);
    const editingTarget = form.target_id
      ? admins.find((a) => a.id === form.target_id)
      : undefined;
    const lockRoleOrStatus =
      isEditingSelf || (editingTarget ? isLastActiveSuperAdmin(editingTarget) : false);

    return (
      <AdminLayout title={form.target_id ? 'Sunting Akun Administrator' : 'Tambah Administrator Baru'}>
        <div className="mb-6">
          <Button variant="secondary" onClick={() => setForm(null)}>
            Kembali ke Daftar Administrator
          </Button>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="max-w-2xl space-y-5 bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[4px] p-5 sm:p-6"
        >
          {lockRoleOrStatus && (
            <AlertBanner
              tone="info"
              message={
                isEditingSelf
                  ? 'Peran dan status keaktifan akun Anda sendiri dikunci untuk mencegah terkuncinya akses portal.'
                  : 'Peran dan status Super Admin aktif terakhir dikunci demi menjaga keberlangsungan otoritas sistem.'
              }
            />
          )}

          <FormField id="adm-name" label="Nama Lengkap" required error={formErrors.full_name}>
            <TextInput
              id="adm-name"
              value={form.full_name}
              hasError={Boolean(formErrors.full_name)}
              placeholder="Nama lengkap pengurus"
              onChange={(e) => setForm((p) => (p ? { ...p, full_name: e.target.value } : p))}
            />
          </FormField>

          <FormField
            id="adm-email"
            label="Alamat Surel"
            required={!form.target_id}
            error={formErrors.email}
            helperText={
              form.target_id
                ? 'Alamat surel login tidak dapat diubah dari formulir ini.'
                : 'Digunakan untuk masuk ke portal administrator.'
            }
          >
            <TextInput
              id="adm-email"
              type="email"
              disabled={Boolean(form.target_id)}
              value={form.email}
              hasError={Boolean(formErrors.email)}
              placeholder="nama@email.com"
              onChange={(e) => setForm((p) => (p ? { ...p, email: e.target.value } : p))}
            />
          </FormField>

          <FormField
            id="adm-password"
            label={form.target_id ? 'Kata Sandi Baru (Opsional)' : 'Kata Sandi'}
            required={!form.target_id}
            error={formErrors.password}
            helperText={
              form.target_id
                ? 'Kosongkan jika tidak ingin mengubah kata sandi. Minimal 8 karakter kombinasi huruf dan angka.'
                : 'Minimal 8 karakter dengan kombinasi huruf dan angka.'
            }
          >
            <div className="relative">
              <TextInput
                id="adm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                hasError={Boolean(formErrors.password)}
                placeholder={form.target_id ? 'Kosongkan bila tetap' : 'Masukkan kata sandi'}
                className="pr-12"
                onChange={(e) => setForm((p) => (p ? { ...p, password: e.target.value } : p))}
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-0 top-0 bottom-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink-primary)] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField
              id="adm-role"
              label="Peran"
              helperText="Super Admin dapat mengelola akun administrator dan pengaturan situs."
            >
              <SelectInput
                id="adm-role"
                value={form.role}
                disabled={lockRoleOrStatus}
                onChange={(e) =>
                  setForm((p) => (p ? { ...p, role: e.target.value as AdminRole } : p))
                }
              >
                <option value="editor">Editor</option>
                <option value="super_admin">Super Admin</option>
              </SelectInput>
            </FormField>

            <FormField id="adm-status" label="Status Akun">
              <SelectInput
                id="adm-status"
                value={form.is_active ? 'active' : 'inactive'}
                disabled={lockRoleOrStatus}
                onChange={(e) =>
                  setForm((p) => (p ? { ...p, is_active: e.target.value === 'active' } : p))
                }
              >
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </SelectInput>
            </FormField>
          </div>

          <div className="pt-4 border-t border-[var(--color-border-hairline)] flex flex-wrap gap-3">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving
                ? 'Menyimpan...'
                : form.target_id
                  ? 'Simpan Perubahan'
                  : 'Buat Akun Administrator'}
            </Button>
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setForm(null)}>
              Batal
            </Button>
          </div>
        </form>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Pengelolaan Akun Administrator">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--color-ink-muted)] m-0">
          Kelola akses akun pengelola website dengan pembagian peran Super Admin dan Editor.
        </p>
        <Button variant="primary" onClick={openCreateForm}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Administrator</span>
        </Button>
      </div>

      <AlertBanner
        tone="info"
        className="mb-6"
        message="Pembuatan dan pembaruan kata sandi administrator diproses aman melalui Supabase Edge Function manage-admin agar kunci layanan tidak pernah dikirim ke browser."
      />

      <FilterToolbar
        searchLabel="Cari Nama atau Surel"
        searchPlaceholder="Nama lengkap atau alamat surel..."
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        onSearchSubmit={() => setAppliedSearch(searchInput)}
        filters={[
          {
            id: 'adm-status-filter',
            label: 'Status',
            value: statusFilter,
            options: [
              { value: 'all', label: 'Semua Status' },
              { value: 'active', label: 'Aktif' },
              { value: 'inactive', label: 'Nonaktif' },
            ],
            onChange: (val) => setStatusFilter(val as 'all' | 'active' | 'inactive'),
          },
        ]}
        isFiltered={isFiltered}
        resultCount={admins.length}
        onReset={handleResetFilters}
      />

      {loading ? (
        <LoadingState message="Memuat daftar akun administrator..." rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAdmins} />
      ) : admins.length === 0 ? (
        <EmptyState
          title={isFiltered ? 'Akun Tidak Ditemukan' : 'Belum Ada Akun Administrator'}
          description={
            isFiltered
              ? 'Tidak ada akun administrator yang cocok dengan filter pencarian.'
              : 'Belum ada profil administrator terdaftar di basis data.'
          }
          isFilteredEmpty={isFiltered}
          onResetFilter={handleResetFilters}
        />
      ) : (
        <ResponsiveDataView
          items={admins}
          keyExtractor={(item) => item.id}
          tableLabel="Daftar akun administrator"
          columns={[
            {
              key: 'name',
              header: 'Nama Lengkap',
              render: (item) => (
                <div>
                  <p className="font-semibold text-[var(--color-ink-primary)] m-0">
                    {item.full_name}
                    {item.id === currentUser?.id ? ' (Anda)' : ''}
                  </p>
                </div>
              ),
            },
            {
              key: 'email',
              header: 'Surel',
              render: (item) => <span className="break-all">{item.email}</span>,
            },
            {
              key: 'role',
              header: 'Peran',
              render: (item) => (item.role === 'super_admin' ? 'Super Admin' : 'Editor'),
            },
            {
              key: 'status',
              header: 'Status',
              render: (item) => (
                <StatusBadge
                  label={item.is_active ? 'Aktif' : 'Nonaktif'}
                  tone={item.is_active ? 'success' : 'neutral'}
                />
              ),
            },
            {
              key: 'last_login',
              header: 'Terakhir Masuk',
              className: 'tabular-nums whitespace-nowrap',
              render: (item) => (item.last_login_at ? formatDateTimeId(item.last_login_at) : '-'),
            },
          ]}
          mobilePrimaryTitle={(item) =>
            `${item.full_name}${item.id === currentUser?.id ? ' (Anda)' : ''}`
          }
          mobileStatus={(item) => (
            <StatusBadge
              label={item.is_active ? 'Aktif' : 'Nonaktif'}
              tone={item.is_active ? 'success' : 'neutral'}
            />
          )}
          mobileMetadata={(item) => [
            { label: 'Surel', value: item.email },
            { label: 'Peran', value: item.role === 'super_admin' ? 'Super Admin' : 'Editor' },
            {
              label: 'Terakhir Masuk',
              value: item.last_login_at ? formatDateTimeId(item.last_login_at) : '-',
            },
          ]}
          actions={{
            primary: {
              label: 'Sunting',
              onClick: openEditForm,
            },
            secondary: (item) => {
              const cannotToggle =
                item.id === currentUser?.id || (item.is_active && isLastActiveSuperAdmin(item));
              return [
                {
                  label: item.is_active ? 'Nonaktifkan Akun' : 'Aktifkan Akun',
                  destructive: item.is_active,
                  disabled: cannotToggle,
                  onClick: () => void handleToggleActive(item),
                },
              ];
            },
          }}
        />
      )}
    </AdminLayout>
  );
}
