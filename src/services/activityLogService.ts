import { requireSupabase } from '@/src/lib/supabase';
import { sanitizeSearchTerm } from '@/src/lib/validation';
import type { ActivityLog, PaginatedResult } from '@/src/types/models';

export interface ListLogsParams {
  page?: number;
  pageSize?: number;
  moduleName?: string;
  actorId?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

/**
 * Membaca log aktivitas yang tercatat secara atomik melalui trigger database & Edge Function.
 * Pencatatan langsung dari klien dinonaktifkan demi integritas audit.
 */
export async function listActivityLogs(
  params: ListLogsParams = {}
): Promise<PaginatedResult<ActivityLog>> {
  const supabase = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = params.pageSize ?? 15;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('activity_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (params.moduleName && params.moduleName !== 'all') {
    query = query.eq('module_name', params.moduleName);
  }
  if (params.actorId && params.actorId !== 'all') {
    query = query.eq('actor_id', params.actorId);
  }
  if (params.search?.trim()) {
    const term = sanitizeSearchTerm(params.search);
    if (term) {
      query = query.or(`summary.ilike.%${term}%,target_label.ilike.%${term}%`);
    }
  }
  if (params.dateFrom) {
    query = query.gte('created_at', `${params.dateFrom}T00:00:00`);
  }
  if (params.dateTo) {
    query = query.lte('created_at', `${params.dateTo}T23:59:59`);
  }

  const { data, count, error } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  return {
    items: (data || []) as ActivityLog[],
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
