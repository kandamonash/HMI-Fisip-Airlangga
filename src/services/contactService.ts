import { requireSupabase } from '@/src/lib/supabase';
import { recordActivityLog } from '@/src/services/activityLogService';
import type {
  AdminProfile,
  ContactMessage,
  ContactMessageStatus,
  PaginatedResult,
} from '@/src/types/models';

const COOLDOWN_KEY = 'hmi_contact_last_sent_at';
const COOLDOWN_MS = 60_000;

export interface SubmitContactInput {
  sender_name: string;
  sender_email: string;
  subject: string;
  message_body: string;
  honeypot?: string;
}

export async function submitContactMessage(input: SubmitContactInput): Promise<void> {
  // Perlindungan anti-spam honeypot
  if (input.honeypot && input.honeypot.trim().length > 0) {
    throw new Error('Permintaan tidak dapat diproses.');
  }

  // Cooldown anti-spam pengiriman berulang
  if (typeof window !== 'undefined') {
    const lastSent = Number(window.sessionStorage.getItem(COOLDOWN_KEY) || '0');
    if (lastSent > 0 && Date.now() - lastSent < COOLDOWN_MS) {
      throw new Error(
        'Anda baru saja mengirim pesan. Mohon tunggu 1 menit sebelum mengirim pesan berikutnya.'
      );
    }
  }

  const supabase = requireSupabase();
  const { error } = await supabase.from('contact_messages').insert({
    sender_name: input.sender_name.trim(),
    sender_email: input.sender_email.trim(),
    subject: input.subject.trim(),
    message_body: input.message_body.trim(),
    status: 'unread',
  });

  if (error) {
    throw new Error('Gagal mengirim pesan. Periksa kembali isian formulir dan coba lagi.');
  }

  if (typeof window !== 'undefined') {
    window.sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
  }
}

export interface ListMessagesParams {
  page?: number;
  pageSize?: number;
  status?: ContactMessageStatus | 'all';
  search?: string;
}

export async function listContactMessages(
  params: ListMessagesParams = {}
): Promise<PaginatedResult<ContactMessage>> {
  const supabase = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = params.pageSize ?? 12;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('contact_messages')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (params.status && params.status !== 'all') {
    query = query.eq('status', params.status);
  }
  if (params.search?.trim()) {
    const term = params.search.trim();
    query = query.or(
      `sender_name.ilike.%${term}%,subject.ilike.%${term}%,sender_email.ilike.%${term}%`
    );
  }

  const { data, count, error } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  return {
    items: (data || []) as ContactMessage[],
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getUnreadMessagesCount(): Promise<number> {
  const supabase = requireSupabase();
  const { count, error } = await supabase
    .from('contact_messages')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'unread');

  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function updateContactMessageStatus(
  message: ContactMessage,
  status: ContactMessageStatus,
  actor: AdminProfile
): Promise<ContactMessage> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('contact_messages')
    .update({ status })
    .eq('id', message.id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);

  const statusLabel =
    status === 'unread' ? 'Belum Dibaca' : status === 'read' ? 'Sudah Dibaca' : 'Selesai';
  await recordActivityLog({
    actorId: actor.id,
    actorName: actor.full_name,
    actionType: 'STATUS_UPDATE',
    moduleName: 'pesan',
    targetId: message.id,
    targetLabel: message.subject,
    summary: `Mengubah status pesan "${message.subject}" menjadi ${statusLabel}`,
  });

  return data as ContactMessage;
}

export async function deleteContactMessage(
  message: ContactMessage,
  actor: AdminProfile
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('contact_messages').delete().eq('id', message.id);
  if (error) throw new Error(error.message);

  await recordActivityLog({
    actorId: actor.id,
    actorName: actor.full_name,
    actionType: 'DELETE',
    moduleName: 'pesan',
    targetId: message.id,
    targetLabel: message.subject,
    summary: `Menghapus pesan kontak: "${message.subject}" (${message.sender_name})`,
  });
}
