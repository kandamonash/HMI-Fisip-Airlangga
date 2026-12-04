import { requireSupabase } from '@/src/lib/supabase';
import { sanitizeSearchTerm } from '@/src/lib/validation';
import type { AdminProfile, AdminRole } from '@/src/types/models';

export interface ListAdminsParams {
  search?: string;
  status?: 'all' | 'active' | 'inactive';
}

export async function listAdminProfiles(params: ListAdminsParams = {}): Promise<AdminProfile[]> {
  const supabase = requireSupabase();
  let query = supabase
    .from('admin_profiles')
    .select('*')
    .order('role', { ascending: false }) // super_admin before editor ('s' > 'e')
    .order('full_name', { ascending: true });

  if (params.status === 'active') {
    query = query.eq('is_active', true);
  } else if (params.status === 'inactive') {
    query = query.eq('is_active', false);
  }

  if (params.search?.trim()) {
    const term = sanitizeSearchTerm(params.search);
    if (term) {
      query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%`);
    }
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []) as AdminProfile[];
}

export interface CreateAdminInput {
  full_name: string;
  email: string;
  password: string;
  role: AdminRole;
  is_active: boolean;
}

export interface UpdateAdminInput {
  target_id: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  password?: string;
}

async function invokeManageAdmin(payload: Record<string, unknown>): Promise<void> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.functions.invoke('manage-admin', {
    body: payload,
  });

  if (error) {
    if (error && typeof error === 'object' && 'context' in error) {
      const ctx = (error as { context?: unknown }).context;
      if (ctx instanceof Response) {
        try {
          const json = (await ctx.clone().json()) as { error?: unknown };
          if (typeof json?.error === 'string' && json.error.trim().length > 0) {
            throw new Error(json.error);
          }
        } catch (parsedErr) {
          if (parsedErr instanceof Error && parsedErr.message) {
            throw parsedErr;
          }
        }
      }
    }
    throw new Error(
      error.message ||
        'Gagal terhubung ke fungsi manage-admin. Pastikan Edge Function manage-admin sudah di-deploy di Supabase.'
    );
  }

  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error));
  }
}

export async function createAdministrator(input: CreateAdminInput): Promise<void> {
  await invokeManageAdmin({
    action: 'create',
    full_name: input.full_name.trim(),
    email: input.email.trim().toLowerCase(),
    password: input.password,
    role: input.role,
    is_active: input.is_active,
  });
}

export async function updateAdministrator(input: UpdateAdminInput): Promise<void> {
  await invokeManageAdmin({
    action: 'update',
    target_id: input.target_id,
    full_name: input.full_name.trim(),
    role: input.role,
    is_active: input.is_active,
    password: input.password || undefined,
  });
}
