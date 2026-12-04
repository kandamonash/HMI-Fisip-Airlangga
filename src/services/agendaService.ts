import { requireSupabase } from '@/src/lib/supabase';
import { recordActivityLog } from '@/src/services/activityLogService';
import type { AdminProfile, Agenda, AgendaStatus, PaginatedResult } from '@/src/types/models';

export interface ListAgendasParams {
  page?: number;
  pageSize?: number;
  status?: AgendaStatus | 'all';
  search?: string;
  month?: string; // YYYY-MM
  sortAsc?: boolean;
}

export async function listAgendas(
  params: ListAgendasParams = {}
): Promise<PaginatedResult<Agenda>> {
  const supabase = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = params.pageSize ?? 12;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('agendas')
    .select('*', { count: 'exact' })
    .order('start_date', { ascending: params.sortAsc ?? true });

  if (params.status && params.status !== 'all') {
    query = query.eq('status', params.status);
  }
  if (params.search?.trim()) {
    const term = params.search.trim();
    query = query.or(
      `title.ilike.%${term}%,organizer_unit.ilike.%${term}%,location_or_platform.ilike.%${term}%`
    );
  }
  if (params.month) {
    const [y, m] = params.month.split('-').map(Number);
    if (y && m) {
      const start = `${y}-${String(m).padStart(2, '0')}-01`;
      const lastDay = new Date(y, m, 0).getDate();
      const end = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      query = query.gte('start_date', start).lte('start_date', end);
    }
  }

  const { data, count, error } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  return {
    items: (data || []) as Agenda[],
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function listUpcomingAgendas(limit = 4): Promise<Agenda[]> {
  const supabase = requireSupabase();
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from('agendas')
    .select('*')
    .eq('status', 'scheduled')
    .gte('start_date', today)
    .order('start_date', { ascending: true })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data || []) as Agenda[];
}

export async function getAgendaBySlug(slug: string): Promise<Agenda | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('agendas')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as Agenda) || null;
}

export interface UpsertAgendaInput {
  id?: string;
  title: string;
  slug: string;
  start_date: string;
  end_date: string | null;
  time_label: string;
  location_or_platform: string;
  organizer_unit: string;
  target_audience: string | null;
  description: string;
  registration_url: string | null;
  status: AgendaStatus;
  status_note: string | null;
}

export async function saveAgenda(
  input: UpsertAgendaInput,
  actor: AdminProfile
): Promise<Agenda> {
  const supabase = requireSupabase();
  const payload = {
    title: input.title.trim(),
    slug: input.slug.trim(),
    start_date: input.start_date,
    end_date: input.end_date || null,
    time_label: input.time_label.trim(),
    location_or_platform: input.location_or_platform.trim(),
    organizer_unit: input.organizer_unit.trim(),
    target_audience: input.target_audience?.trim() || null,
    description: input.description.trim(),
    registration_url: input.registration_url?.trim() || null,
    status: input.status,
    status_note: input.status_note?.trim() || null,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('agendas')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Slug URL agenda sudah digunakan.');
      }
      throw new Error(error.message);
    }

    await recordActivityLog({
      actorId: actor.id,
      actorName: actor.full_name,
      actionType: 'UPDATE',
      moduleName: 'agenda',
      targetId: data.id,
      targetLabel: data.title,
      summary: `Memperbarui agenda: "${data.title}"`,
    });

    return data as Agenda;
  }

  const { data, error } = await supabase
    .from('agendas')
    .insert({ ...payload, created_by: actor.id })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Slug URL agenda sudah digunakan.');
    }
    throw new Error(error.message);
  }

  await recordActivityLog({
    actorId: actor.id,
    actorName: actor.full_name,
    actionType: 'CREATE',
    moduleName: 'agenda',
    targetId: data.id,
    targetLabel: data.title,
    summary: `Menambahkan agenda baru: "${data.title}"`,
  });

  return data as Agenda;
}

export async function updateAgendaStatus(
  agenda: Agenda,
  status: AgendaStatus,
  actor: AdminProfile
): Promise<Agenda> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('agendas')
    .update({ status })
    .eq('id', agenda.id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);

  const label =
    status === 'scheduled' ? 'Terjadwal' : status === 'completed' ? 'Selesai' : 'Dibatalkan';
  await recordActivityLog({
    actorId: actor.id,
    actorName: actor.full_name,
    actionType: 'STATUS_UPDATE',
    moduleName: 'agenda',
    targetId: agenda.id,
    targetLabel: agenda.title,
    summary: `Mengubah status agenda "${agenda.title}" menjadi ${label}`,
  });

  return data as Agenda;
}

export async function deleteAgenda(agenda: Agenda, actor: AdminProfile): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('agendas').delete().eq('id', agenda.id);
  if (error) throw new Error(error.message);

  await recordActivityLog({
    actorId: actor.id,
    actorName: actor.full_name,
    actionType: 'DELETE',
    moduleName: 'agenda',
    targetId: agenda.id,
    targetLabel: agenda.title,
    summary: `Menghapus agenda: "${agenda.title}"`,
  });
}
