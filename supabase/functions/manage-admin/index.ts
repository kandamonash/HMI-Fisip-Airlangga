// Supabase Edge Function: manage-admin
// Menangani pembuatan dan pembaruan akun administrator secara aman di sisi server
// menggunakan SUPABASE_SERVICE_ROLE_KEY (tidak pernah dikirim ke browser).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface CreateAdminPayload {
  action: 'create';
  full_name: string;
  email: string;
  password: string;
  role: 'super_admin' | 'editor';
  is_active: boolean;
}

interface UpdateAdminPayload {
  action: 'update';
  target_id: string;
  full_name: string;
  role: 'super_admin' | 'editor';
  is_active: boolean;
  password?: string;
}

type Payload = CreateAdminPayload | UpdateAdminPayload;

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Metode tidak diizinkan.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Konfigurasi server Supabase belum lengkap.' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Token autentikasi tidak ditemukan.' }, 401);
  }
  const token = authHeader.replace('Bearer ', '').trim();

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Verifikasi JWT pemanggil
  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData?.user) {
    return jsonResponse({ error: 'Sesi tidak valid atau telah berakhir.' }, 401);
  }

  // Verifikasi peran super_admin aktif dari database
  const { data: callerProfile, error: callerError } = await supabaseAdmin
    .from('admin_profiles')
    .select('id, full_name, role, is_active')
    .eq('id', userData.user.id)
    .single();

  if (callerError || !callerProfile || !callerProfile.is_active || callerProfile.role !== 'super_admin') {
    return jsonResponse({ error: 'Akses ditolak. Hanya Super Admin aktif yang berwenang.' }, 403);
  }

  let payload: Payload;
  try {
    payload = (await req.json()) as Payload;
  } catch {
    return jsonResponse({ error: 'Format data permintaan tidak valid.' }, 400);
  }

  if (payload.action === 'create') {
    const fullName = (payload.full_name || '').trim();
    const email = (payload.email || '').trim().toLowerCase();
    const password = payload.password || '';
    const role = payload.role === 'super_admin' ? 'super_admin' : 'editor';
    const isActive = Boolean(payload.is_active);

    if (fullName.length < 2 || !email.includes('@') || password.length < 8) {
      return jsonResponse({ error: 'Nama, surel, atau kata sandi (minimal 8 karakter) tidak valid.' }, 400);
    }

    const { data: createdAuth, error: createAuthError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (createAuthError || !createdAuth.user) {
      return jsonResponse({ error: createAuthError?.message || 'Gagal membuat akun autentikasi.' }, 400);
    }

    const { error: profileError } = await supabaseAdmin.from('admin_profiles').insert({
      id: createdAuth.user.id,
      full_name: fullName,
      email,
      role,
      is_active: isActive,
    });

    if (profileError) {
      await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id);
      return jsonResponse({ error: profileError.message }, 400);
    }

    await supabaseAdmin.from('activity_logs').insert({
      actor_id: callerProfile.id,
      actor_name: callerProfile.full_name,
      action_type: 'CREATE',
      module_name: 'administrator',
      target_id: createdAuth.user.id,
      target_label: email,
      summary: `Menambahkan akun administrator: "${fullName}" (${role})`,
    });

    return jsonResponse({ ok: true, id: createdAuth.user.id });
  }

  if (payload.action === 'update') {
    const targetId = payload.target_id;
    const fullName = (payload.full_name || '').trim();
    const role = payload.role === 'super_admin' ? 'super_admin' : 'editor';
    const isActive = Boolean(payload.is_active);

    if (!targetId || fullName.length < 2) {
      return jsonResponse({ error: 'Data administrator tidak lengkap.' }, 400);
    }

    if (targetId === callerProfile.id && (!isActive || role !== callerProfile.role)) {
      return jsonResponse(
        { error: 'Anda tidak dapat menonaktifkan atau mengubah peran akun Anda sendiri.' },
        400
      );
    }

    // Pastikan tidak menonaktifkan/menurunkan satu-satunya super_admin aktif
    if (!isActive || role !== 'super_admin') {
      const { count } = await supabaseAdmin
        .from('admin_profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'super_admin')
        .eq('is_active', true)
        .neq('id', targetId);

      if ((count ?? 0) < 1) {
        return jsonResponse(
          { error: 'Sistem harus memiliki minimal satu Super Admin aktif.' },
          400
        );
      }
    }

    if (payload.password && payload.password.length > 0) {
      if (payload.password.length < 8) {
        return jsonResponse({ error: 'Kata sandi baru minimal 8 karakter.' }, 400);
      }
      const { error: pwErr } = await supabaseAdmin.auth.admin.updateUserById(targetId, {
        password: payload.password,
      });
      if (pwErr) {
        return jsonResponse({ error: pwErr.message }, 400);
      }
    }

    const { error: updateErr } = await supabaseAdmin
      .from('admin_profiles')
      .update({ full_name: fullName, role, is_active: isActive })
      .eq('id', targetId);

    if (updateErr) {
      return jsonResponse({ error: updateErr.message }, 400);
    }

    await supabaseAdmin.from('activity_logs').insert({
      actor_id: callerProfile.id,
      actor_name: callerProfile.full_name,
      action_type: 'UPDATE',
      module_name: 'administrator',
      target_id: targetId,
      target_label: fullName,
      summary: `Memperbarui akun administrator: "${fullName}"`,
    });

    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: 'Aksi tidak dikenali.' }, 400);
});
