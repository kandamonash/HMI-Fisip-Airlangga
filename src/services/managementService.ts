import { requireSupabase } from '@/src/lib/supabase';
import { deleteMediaFile } from '@/src/services/storageService';
import type {
  AdminProfile,
  ManagementGroupType,
  ManagementMember,
  ManagementPeriod,
} from '@/src/types/models';

export async function listManagementPeriods(): Promise<ManagementPeriod[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('management_periods')
    .select('*, management_members(count)')
    .order('is_active', { ascending: false })
    .order('period_range', { ascending: false });

  if (error) throw new Error(error.message);

  return (data || []).map((row) => {
    const countData = (row as { management_members?: Array<{ count: number }> }).management_members;
    const memberCount = Array.isArray(countData) && countData[0] ? countData[0].count : 0;
    return {
      id: row.id,
      period_range: row.period_range,
      cabinet_name: row.cabinet_name,
      is_active: row.is_active,
      use_photo_layout: row.use_photo_layout,
      created_at: row.created_at,
      updated_at: row.updated_at,
      member_count: memberCount,
    };
  });
}

export async function listMembersByPeriod(periodId: string): Promise<ManagementMember[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('management_members')
    .select('*')
    .eq('period_id', periodId)
    .order('group_type', { ascending: false }) // 'harian' before 'bidang' alphabetically ('h' > 'b')
    .order('display_order', { ascending: true })
    .order('full_name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data || []) as ManagementMember[];
}

export interface UpsertPeriodInput {
  id?: string;
  period_range: string;
  cabinet_name: string | null;
  use_photo_layout: boolean;
  set_active?: boolean;
}

export async function saveManagementPeriod(
  input: UpsertPeriodInput,
  _actor?: AdminProfile
): Promise<ManagementPeriod> {
  const supabase = requireSupabase();
  const payload = {
    period_range: input.period_range.trim(),
    cabinet_name: input.cabinet_name?.trim() || null,
    use_photo_layout: input.use_photo_layout,
  };

  let saved: ManagementPeriod;

  if (input.id) {
    const { data, error } = await supabase
      .from('management_periods')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Rentang tahun periode sudah terdaftar.');
      }
      throw new Error(error.message);
    }
    saved = data as ManagementPeriod;
  } else {
    const { data, error } = await supabase
      .from('management_periods')
      .insert({ ...payload, is_active: false })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Rentang tahun periode sudah terdaftar.');
      }
      throw new Error(error.message);
    }
    saved = data as ManagementPeriod;
  }

  if (input.set_active) {
    await activateManagementPeriod(saved);
    saved.is_active = true;
  }

  return saved;
}

export async function activateManagementPeriod(
  period: ManagementPeriod,
  _actor?: AdminProfile
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.rpc('activate_management_period', {
    target_period_id: period.id,
  });

  if (error) throw new Error(error.message);
}

export async function deleteManagementPeriod(
  period: ManagementPeriod,
  _actor?: AdminProfile
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('management_periods').delete().eq('id', period.id);
  if (error) {
    if (error.code === '23503') {
      throw new Error(
        'Periode tidak dapat dihapus karena masih memiliki daftar pengurus. Kosongkan pengurus pada periode ini terlebih dahulu.'
      );
    }
    throw new Error(error.message);
  }
}

export interface UpsertMemberInput {
  id?: string;
  period_id: string;
  full_name: string;
  position_title: string;
  group_type: ManagementGroupType;
  department_name: string | null;
  display_order: number;
  photo_url: string | null;
  photo_path: string | null;
}

export async function saveManagementMember(
  input: UpsertMemberInput,
  _actor?: AdminProfile
): Promise<ManagementMember> {
  const supabase = requireSupabase();
  const payload = {
    period_id: input.period_id,
    full_name: input.full_name.trim(),
    position_title: input.position_title.trim(),
    group_type: input.group_type,
    department_name: input.group_type === 'bidang' ? input.department_name?.trim() || null : null,
    display_order: Math.max(1, input.display_order),
    photo_url: input.photo_url,
    photo_path: input.photo_path,
  };

  if (input.id) {
    const { data: previousRow } = await supabase
      .from('management_members')
      .select('photo_path')
      .eq('id', input.id)
      .maybeSingle();

    const { data, error } = await supabase
      .from('management_members')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();

    if (error) throw new Error(error.message);

    const oldPhotoPath = previousRow?.photo_path as string | null | undefined;
    if (oldPhotoPath && oldPhotoPath !== payload.photo_path) {
      await deleteMediaFile(oldPhotoPath);
    }

    return data as ManagementMember;
  }

  const { data, error } = await supabase
    .from('management_members')
    .insert(payload)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as ManagementMember;
}

export async function updateMemberOrder(
  member: ManagementMember,
  newOrder: number,
  _actor?: AdminProfile
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('management_members')
    .update({ display_order: Math.max(1, newOrder) })
    .eq('id', member.id);

  if (error) throw new Error(error.message);
}

export async function deleteManagementMember(
  member: ManagementMember,
  _actor?: AdminProfile
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('management_members').delete().eq('id', member.id);
  if (error) throw new Error(error.message);

  await deleteMediaFile(member.photo_path);
}
