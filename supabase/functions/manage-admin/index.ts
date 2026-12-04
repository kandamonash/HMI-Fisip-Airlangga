// Supabase Edge Function: manage-admin
// Menangani pembuatan dan pembaruan akun administrator secara aman di sisi server
// dengan allowlist CORS ketat, validasi payload, pencatatan log terverifikasi,
// dan rollback kompensasi bila sinkronisasi Auth & admin_profiles gagal.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const MAX_PAYLOAD_BYTES = 8_192; // 8 KB
const LOCAL_DEV_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CRLF_REGEX = /[\r\n]/;

interface CreateAdminPayload {
  action: 'create';
  full_name: unknown;
  email: unknown;
  password: unknown;
  role: unknown;
  is_active: unknown;
}

interface UpdateAdminPayload {
  action: 'update';
  target_id: unknown;
  full_name: unknown;
  role: unknown;
  is_active: unknown;
  password?: unknown;
}

type Payload = CreateAdminPayload | UpdateAdminPayload;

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
  corsHeaders: Record<string, string>
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function isValidRole(value: unknown): value is 'super_admin' | 'editor' {
  return value === 'super_admin' || value === 'editor';
}

function validatePassword(password: unknown): string | null {
  if (typeof password !== 'string') {
    return 'Kata sandi wajib berupa teks yang valid.';
  }
  if (password.length < 8 || password.length > 128) {
    return 'Kata sandi harus terdiri dari 8 hingga 128 karakter.';
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Kata sandi harus mengandung kombinasi huruf dan angka.';
  }
  return null;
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
    return jsonResponse({ error: 'Metode tidak diizinkan.' }, 405, corsHeaders);
  }

  const contentType = req.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'Tipe konten harus application/json.' }, 415, corsHeaders);
  }

  const declaredLength = Number(req.headers.get('Content-Length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_PAYLOAD_BYTES) {
    return jsonResponse({ error: 'Ukuran payload permintaan terlalu besar.' }, 413, corsHeaders);
  }

  const supabaseUrl = (Deno.env.get('SUPABASE_URL') ?? '').trim();
  const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '').trim();
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Konfigurasi server belum lengkap.' }, 500, corsHeaders);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Token autentikasi tidak ditemukan.' }, 401, corsHeaders);
  }
  const token = authHeader.replace('Bearer ', '').trim();
  if (!token) {
    return jsonResponse({ error: 'Token autentikasi tidak valid.' }, 401, corsHeaders);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Verifikasi JWT pemanggil secara server-side
  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData?.user) {
    return jsonResponse({ error: 'Sesi tidak valid atau telah berakhir.' }, 401, corsHeaders);
  }

  // Verifikasi peran super_admin aktif langsung dari basis data
  const { data: callerProfile, error: callerError } = await supabaseAdmin
    .from('admin_profiles')
    .select('id, full_name, role, is_active')
    .eq('id', userData.user.id)
    .single();

  if (callerError || !callerProfile || !callerProfile.is_active || callerProfile.role !== 'super_admin') {
    return jsonResponse(
      { error: 'Akses ditolak. Hanya Super Admin aktif yang berwenang.' },
      403,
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
    return jsonResponse({ error: 'Ukuran payload permintaan terlalu besar.' }, 413, corsHeaders);
  }

  let payload: Payload;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse({ error: 'Format data permintaan tidak valid.' }, 400, corsHeaders);
    }
    payload = parsed as Payload;
  } catch {
    return jsonResponse({ error: 'Format JSON permintaan tidak valid.' }, 400, corsHeaders);
  }

  if (payload.action === 'create') {
    const fullName = typeof payload.full_name === 'string' ? payload.full_name.trim() : '';
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';

    if (fullName.length < 2 || fullName.length > 120 || CRLF_REGEX.test(fullName)) {
      return jsonResponse(
        { error: 'Nama lengkap wajib diisi (2-120 karakter) tanpa karakter baris baru.' },
        400,
        corsHeaders
      );
    }

    if (
      email.length < 5 ||
      email.length > 160 ||
      CRLF_REGEX.test(email) ||
      !EMAIL_REGEX.test(email)
    ) {
      return jsonResponse({ error: 'Format alamat surel administrator tidak valid.' }, 400, corsHeaders);
    }

    if (!isValidRole(payload.role)) {
      return jsonResponse(
        { error: 'Peran administrator harus berupa super_admin atau editor.' },
        400,
        corsHeaders
      );
    }

    if (typeof payload.is_active !== 'boolean') {
      return jsonResponse({ error: 'Status keaktifan harus berupa nilai boolean.' }, 400, corsHeaders);
    }

    const pwError = validatePassword(payload.password);
    if (pwError) {
      return jsonResponse({ error: pwError }, 400, corsHeaders);
    }

    const { data: createdAuth, error: createAuthError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: payload.password as string,
      email_confirm: true,
      ban_duration: payload.is_active ? 'none' : '876000h',
    });

    if (createAuthError || !createdAuth.user) {
      const msg = createAuthError?.message?.toLowerCase() ?? '';
      if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
        return jsonResponse(
          { error: 'Alamat surel tersebut sudah terdaftar pada sistem.' },
          409,
          corsHeaders
        );
      }
      return jsonResponse({ error: 'Gagal membuat akun autentikasi administrator.' }, 400, corsHeaders);
    }

    const { error: profileError } = await supabaseAdmin.from('admin_profiles').insert({
      id: createdAuth.user.id,
      full_name: fullName,
      email,
      role: payload.role,
      is_active: payload.is_active,
    });

    if (profileError) {
      await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id);
      return jsonResponse(
        { error: 'Gagal menyimpan profil administrator. Perubahan akun telah dibatalkan.' },
        400,
        corsHeaders
      );
    }

    await supabaseAdmin.from('activity_logs').insert({
      actor_id: callerProfile.id,
      actor_name: callerProfile.full_name,
      action_type: 'CREATE',
      module_name: 'administrator',
      target_id: createdAuth.user.id,
      target_label: email,
      summary: `Menambahkan akun administrator: "${fullName}" (${payload.role})`,
    });

    return jsonResponse({ ok: true, id: createdAuth.user.id }, 201, corsHeaders);
  }

  if (payload.action === 'update') {
    const targetId = typeof payload.target_id === 'string' ? payload.target_id.trim() : '';
    const fullName = typeof payload.full_name === 'string' ? payload.full_name.trim() : '';

    if (!UUID_REGEX.test(targetId)) {
      return jsonResponse({ error: 'ID akun administrator tidak valid.' }, 400, corsHeaders);
    }

    if (fullName.length < 2 || fullName.length > 120 || CRLF_REGEX.test(fullName)) {
      return jsonResponse(
        { error: 'Nama lengkap wajib diisi (2-120 karakter) tanpa karakter baris baru.' },
        400,
        corsHeaders
      );
    }

    if (!isValidRole(payload.role)) {
      return jsonResponse(
        { error: 'Peran administrator harus berupa super_admin atau editor.' },
        400,
        corsHeaders
      );
    }

    if (typeof payload.is_active !== 'boolean') {
      return jsonResponse({ error: 'Status keaktifan harus berupa nilai boolean.' }, 400, corsHeaders);
    }

    let nextPassword: string | undefined;
    if (payload.password !== undefined && payload.password !== null && payload.password !== '') {
      const pwError = validatePassword(payload.password);
      if (pwError) {
        return jsonResponse({ error: pwError }, 400, corsHeaders);
      }
      nextPassword = payload.password as string;
    }

    const { data: existingTarget, error: targetErr } = await supabaseAdmin
      .from('admin_profiles')
      .select('id, full_name, email, role, is_active')
      .eq('id', targetId)
      .maybeSingle();

    if (targetErr || !existingTarget) {
      return jsonResponse({ error: 'Akun administrator tujuan tidak ditemukan.' }, 404, corsHeaders);
    }

    if (
      targetId === callerProfile.id &&
      (!payload.is_active || payload.role !== callerProfile.role)
    ) {
      return jsonResponse(
        { error: 'Anda tidak dapat menonaktifkan atau mengubah peran akun Anda sendiri.' },
        400,
        corsHeaders
      );
    }

    // Perbarui admin_profiles terlebih dahulu agar trigger database (dengan advisory lock)
    // memvalidasi invarian minimal 1 Super Admin aktif secara atomik.
    const { error: updateErr } = await supabaseAdmin
      .from('admin_profiles')
      .update({
        full_name: fullName,
        role: payload.role,
        is_active: payload.is_active,
      })
      .eq('id', targetId);

    if (updateErr) {
      const msg = updateErr.message || '';
      if (msg.includes('minimal satu Super Admin')) {
        return jsonResponse(
          { error: 'Sistem harus memiliki minimal satu Super Admin aktif.' },
          400,
          corsHeaders
        );
      }
      return jsonResponse({ error: 'Gagal memperbarui profil administrator.' }, 400, corsHeaders);
    }

    // Sinkronkan status ban / kata sandi di Supabase Auth dengan rollback kompensasi bila gagal
    const statusChanged = existingTarget.is_active !== payload.is_active;
    if (nextPassword || statusChanged) {
      const authUpdates: { password?: string; ban_duration?: string } = {};
      if (nextPassword) authUpdates.password = nextPassword;
      if (statusChanged) {
        authUpdates.ban_duration = payload.is_active ? 'none' : '876000h';
      }

      const { error: authUpdateErr } = await supabaseAdmin.auth.admin.updateUserById(
        targetId,
        authUpdates
      );

      if (authUpdateErr) {
        // Kompensasi rollback agar admin_profiles & auth.users tetap konsisten
        await supabaseAdmin
          .from('admin_profiles')
          .update({
            full_name: existingTarget.full_name,
            role: existingTarget.role,
            is_active: existingTarget.is_active,
          })
          .eq('id', targetId);

        return jsonResponse(
          {
            error:
              'Gagal menyinkronkan kredensial autentikasi administrator. Perubahan telah dibatalkan.',
          },
          500,
          corsHeaders
        );
      }
    }

    // Catat log aktivitas terverifikasi menggunakan identitas caller dari database (tanpa kata sandi)
    const roleChanged = existingTarget.role !== payload.role;
    const actionType = roleChanged
      ? 'ROLE_UPDATE'
      : statusChanged
        ? 'STATUS_UPDATE'
        : 'UPDATE';

    const changes: string[] = [];
    if (roleChanged) changes.push(`peran: ${payload.role}`);
    if (statusChanged) changes.push(payload.is_active ? 'diaktifkan' : 'dinonaktifkan');
    if (nextPassword) changes.push('kata sandi diperbarui');

    const summarySuffix = changes.length > 0 ? ` (${changes.join(', ')})` : '';
    await supabaseAdmin.from('activity_logs').insert({
      actor_id: callerProfile.id,
      actor_name: callerProfile.full_name,
      action_type: actionType,
      module_name: 'administrator',
      target_id: targetId,
      target_label: existingTarget.email,
      summary: `Memperbarui akun administrator: "${fullName}"${summarySuffix}`,
    });

    return jsonResponse({ ok: true }, 200, corsHeaders);
  }

  return jsonResponse({ error: 'Aksi tidak dikenali.' }, 400, corsHeaders);
});
