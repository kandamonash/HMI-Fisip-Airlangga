// Supabase Edge Function: submit-contact
// Menerima formulir kontak publik dengan validasi server-side, pembatasan ukuran payload,
// optional Cloudflare Turnstile verification, dan rate limiting atomik di PostgreSQL.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const MAX_PAYLOAD_BYTES = 16_384; // 16 KB
const LOCAL_DEV_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CONTROL_CHARS_REGEX = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/;
const CRLF_REGEX = /[\r\n]/;

interface ContactPayload {
  sender_name?: unknown;
  sender_email?: unknown;
  subject?: unknown;
  message_body?: unknown;
  website?: unknown; // honeypot
  captcha_token?: unknown;
}

function parseAllowedOrigins(): string[] {
  const configured = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const siteUrl = (Deno.env.get('SITE_URL') ?? '').trim().replace(/\/+$/, '');
  if (siteUrl && !configured.includes(siteUrl)) {
    configured.push(siteUrl);
  }

  if (configured.length > 0) {
    return configured;
  }

  // Fallback hanya ke origin pengembangan lokal bila ALLOWED_ORIGINS belum diisi; jangan pernah '*'
  return LOCAL_DEV_ORIGINS;
}

function resolveCorsHeaders(req: Request): { headers: Record<string, string>; allowed: boolean } {
  const origin = req.headers.get('Origin')?.trim().replace(/\/+$/, '') ?? '';
  const allowlist = parseAllowedOrigins();

  const baseHeaders: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };

  if (!origin) {
    return { headers: baseHeaders, allowed: true };
  }

  if (allowlist.includes(origin)) {
    return {
      headers: {
        ...baseHeaders,
        'Access-Control-Allow-Origin': origin,
      },
      allowed: true,
    };
  }

  return { headers: baseHeaders, allowed: false };
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>,
  extraHeaders: Record<string, string> = {}
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      ...extraHeaders,
      'Content-Type': 'application/json',
    },
  });
}

function getClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }

  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  return 'unknown-client';
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  const { headers: corsHeaders, allowed: originAllowed } = resolveCorsHeaders(req);

  if (!originAllowed) {
    return jsonResponse(
      { error: 'Origin permintaan tidak diizinkan oleh kebijakan CORS.' },
      403,
      corsHeaders
    );
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Metode permintaan tidak diizinkan.' }, 405, corsHeaders);
  }

  const contentType = req.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(
      { error: 'Tipe konten harus application/json.' },
      415,
      corsHeaders
    );
  }

  const declaredLength = Number(req.headers.get('Content-Length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_PAYLOAD_BYTES) {
    return jsonResponse(
      { error: 'Ukuran data pengiriman pesan melebihi batas maksimal 16 KB.' },
      413,
      corsHeaders
    );
  }

  let rawBody = '';
  try {
    rawBody = await req.text();
  } catch {
    return jsonResponse({ error: 'Gagal membaca isi permintaan.' }, 400, corsHeaders);
  }

  if (new TextEncoder().encode(rawBody).length > MAX_PAYLOAD_BYTES) {
    return jsonResponse(
      { error: 'Ukuran data pengiriman pesan melebihi batas maksimal 16 KB.' },
      413,
      corsHeaders
    );
  }

  let payload: ContactPayload;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse({ error: 'Format data formulir tidak valid.' }, 400, corsHeaders);
    }
    payload = parsed as ContactPayload;
  } catch {
    return jsonResponse({ error: 'Format JSON formulir tidak valid.' }, 400, corsHeaders);
  }

  // Cek honeypot di server
  if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
    return jsonResponse({ error: 'Permintaan tidak dapat diproses.' }, 400, corsHeaders);
  }

  // Validasi dan normalisasi seluruh kolom di server
  const senderName = typeof payload.sender_name === 'string' ? payload.sender_name.trim() : '';
  const senderEmail =
    typeof payload.sender_email === 'string' ? payload.sender_email.trim().toLowerCase() : '';
  const subject = typeof payload.subject === 'string' ? payload.subject.trim() : '';
  const messageBody = typeof payload.message_body === 'string' ? payload.message_body.trim() : '';

  if (
    senderName.length < 2 ||
    senderName.length > 120 ||
    CRLF_REGEX.test(senderName) ||
    CONTROL_CHARS_REGEX.test(senderName)
  ) {
    return jsonResponse(
      { error: 'Nama pengirim wajib diisi (2-120 karakter) tanpa karakter kontrol.' },
      400,
      corsHeaders
    );
  }

  if (
    senderEmail.length < 5 ||
    senderEmail.length > 160 ||
    CRLF_REGEX.test(senderEmail) ||
    CONTROL_CHARS_REGEX.test(senderEmail) ||
    !EMAIL_REGEX.test(senderEmail)
  ) {
    return jsonResponse(
      { error: 'Alamat surel pengirim tidak valid atau melebihi 160 karakter.' },
      400,
      corsHeaders
    );
  }

  if (
    subject.length < 2 ||
    subject.length > 200 ||
    CRLF_REGEX.test(subject) ||
    CONTROL_CHARS_REGEX.test(subject)
  ) {
    return jsonResponse(
      { error: 'Subjek pesan wajib diisi (2-200 karakter) tanpa karakter baris baru.' },
      400,
      corsHeaders
    );
  }

  if (
    messageBody.length < 10 ||
    messageBody.length > 5000 ||
    CONTROL_CHARS_REGEX.test(messageBody)
  ) {
    return jsonResponse(
      { error: 'Isi pesan wajib diisi (10-5000 karakter) dengan format teks yang sah.' },
      400,
      corsHeaders
    );
  }

  const clientIp = getClientIp(req);

  // Integrasi CAPTCHA opsional (Cloudflare Turnstile aktif otomatis bila TURNSTILE_SECRET_KEY diset)
  const turnstileSecret = (Deno.env.get('TURNSTILE_SECRET_KEY') ?? '').trim();
  if (turnstileSecret) {
    const captchaToken =
      typeof payload.captcha_token === 'string' ? payload.captcha_token.trim() : '';
    if (!captchaToken) {
      return jsonResponse(
        { error: 'Verifikasi keamanan (CAPTCHA) diperlukan sebelum mengirim pesan.' },
        400,
        corsHeaders
      );
    }

    try {
      const formData = new URLSearchParams();
      formData.append('secret', turnstileSecret);
      formData.append('response', captchaToken);
      if (clientIp !== 'unknown-client') {
        formData.append('remoteip', clientIp);
      }

      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: formData,
      });
      const verifyJson = (await verifyRes.json()) as { success?: boolean };
      if (!verifyRes.ok || !verifyJson.success) {
        return jsonResponse(
          { error: 'Verifikasi keamanan (CAPTCHA) tidak valid atau kedaluwarsa. Silakan coba lagi.' },
          400,
          corsHeaders
        );
      }
    } catch {
      return jsonResponse(
        { error: 'Layanan verifikasi keamanan sedang tidak tersedia. Silakan coba sesaat lagi.' },
        503,
        corsHeaders
      );
    }
  }

  const supabaseUrl = (Deno.env.get('SUPABASE_URL') ?? '').trim();
  const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '').trim();
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { error: 'Layanan pengiriman pesan sedang belum terkonfigurasi.' },
      500,
      corsHeaders
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Hitung hash IP dan email dengan salt server-side
  const rateLimitSalt =
    (Deno.env.get('CONTACT_RATE_LIMIT_SALT') ?? '').trim() || serviceRoleKey.slice(-24);
  const [ipHash, emailHash] = await Promise.all([
    sha256Hex(`ip:${clientIp}:${rateLimitSalt}`),
    sha256Hex(`email:${senderEmail}:${rateLimitSalt}`),
  ]);

  // Penegakan rate limiting atomik di PostgreSQL
  const { data: rlRows, error: rlError } = await supabaseAdmin.rpc(
    'check_and_consume_contact_rate_limit',
    {
      p_ip_hash: ipHash,
      p_email_hash: emailHash,
      p_cooldown_seconds: 60,
      p_ip_window_minutes: 10,
      p_ip_max_requests: 3,
      p_email_window_minutes: 60,
      p_email_max_requests: 5,
    }
  );

  if (rlError) {
    console.error('Rate limit check error code:', rlError.code);
    return jsonResponse(
      { error: 'Gagal memproses pengiriman pesan saat ini. Silakan coba beberapa saat lagi.' },
      500,
      corsHeaders
    );
  }

  const rlResult = Array.isArray(rlRows) ? rlRows[0] : rlRows;
  if (!rlResult || !rlResult.allowed) {
    const retryAfter = Math.max(1, Number(rlResult?.retry_after_seconds ?? 60));
    return jsonResponse(
      {
        error:
          rlResult?.reason ||
          'Terlalu banyak pengiriman pesan dalam waktu singkat. Mohon tunggu sebentar.',
        retry_after: retryAfter,
      },
      429,
      corsHeaders,
      { 'Retry-After': String(retryAfter) }
    );
  }

  // Simpan pesan ke database dengan status awal 'unread'
  const { error: insertError } = await supabaseAdmin.from('contact_messages').insert({
    sender_name: senderName,
    sender_email: senderEmail,
    subject,
    message_body: messageBody,
    status: 'unread',
  });

  if (insertError) {
    console.error('Contact insert error code:', insertError.code);
    return jsonResponse(
      { error: 'Pesan belum dapat disimpan. Periksa kembali isian formulir Anda.' },
      500,
      corsHeaders
    );
  }

  return jsonResponse(
    {
      ok: true,
      message: 'Pesan Anda telah terkirim kepada pengurus HMI Komisariat FISIP Unair.',
    },
    201,
    corsHeaders
  );
});
