import { requireSupabase } from '@/src/lib/supabase';
import type { ActivityLog, ActivityModule, PaginatedResult } from '@/src/types/models';

export interface RecordLogInput {
  actorId: string;
  actorName: string;
  actionType: string;
  moduleName: ActivityModule;
  targetId?: string | null;
  targetLabel?: string | null;
  summary: string;
}

export async function recordActivityLog(input: RecordLogInput): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('activity_logs').insert({
    actor_id: input.actorId,
    actor_name: input.actorName,
    action_type: input.actionType,
    module_name: input.moduleName,
    target_id: input.targetId ?? null,
    target_label: input.targetLabel ?? null,
    summary: input.summary,
  });

  if (error) {
    console.warn('Gagal mencatat log aktivitas:', error.message);
  }
}

export interface ListLogsParams {
  page?: number;
  pageSize?: number;
  moduleName?: string;
  actorId?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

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
    const term = params.search.trim();
    query = query.or(`summary.ilike.%${term}%,target_label.ilike.%${term}%`);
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
