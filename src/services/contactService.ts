import { requireSupabase } from '@/src/lib/supabase';
import { sanitizeSearchTerm } from '@/src/lib/validation';
import type {
  AdminProfile,
  ContactMessage,
  ContactMessageStatus,
  PaginatedResult,
} from '@/src/types/models';

export interface SubmitContactInput {
  sender_name: string;
  sender_email: string;
  subject: string;
  message_body: string;
  honeypot?: string;
  captcha_token?: string;
}

async function extractEdgeFunctionError(
  error: unknown,
  data: unknown,
  fallbackMessage: string
): Promise<string> {
  if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') {
    return data.error;
  }

  if (error && typeof error === 'object' && 'context' in error) {
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      try {
        const cloned = ctx.clone();
        const json = (await cloned.json()) as { error?: unknown };
        if (typeof json?.error === 'string' && json.error.trim().length > 0) {
          return json.error;
        }
      } catch {
        // Abaikan bila respons bukan JSON valid
      }
    }
  }

  return fallbackMessage;
}

export async function submitContactMessage(input: SubmitContactInput): Promise<void> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.functions.invoke('submit-contact', {
    body: {
      sender_name: input.sender_name.trim(),
      sender_email: input.sender_email.trim().toLowerCase(),
      subject: input.subject.trim(),
      message_body: input.message_body.trim(),
      website: input.honeypot ?? '',
      captcha_token: input.captcha_token ?? '',
    },
  });

  if (error) {
    const serverMessage = await extractEdgeFunctionError(
      error,
      data,
      'Gagal mengirim pesan. Periksa kembali isian formulir dan coba beberapa saat lagi.'
    );
    throw new Error(serverMessage);
  }

  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error));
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
    const term = sanitizeSearchTerm(params.search);
    if (term) {
      query = query.or(
        `sender_name.ilike.%${term}%,subject.ilike.%${term}%,sender_email.ilike.%${term}%`
      );
    }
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
  _actor?: AdminProfile
): Promise<ContactMessage> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('contact_messages')
    .update({ status })
    .eq('id', message.id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as ContactMessage;
}

export async function deleteContactMessage(
  message: ContactMessage,
  _actor?: AdminProfile
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('contact_messages').delete().eq('id', message.id);
  if (error) throw new Error(error.message);
}
