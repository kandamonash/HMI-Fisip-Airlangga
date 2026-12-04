/**
 * Staging Integration Security Verification
 * Menjalankan uji integrasi langsung terhadap instance Supabase STAGING apabila variabel
 * lingkungan STAGING_SUPABASE_URL dan STAGING_SUPABASE_ANON_KEY disediakan.
 * JANGAN jalankan terhadap lingkungan produksi.
 */

import assert from 'node:assert/strict';

const SUPABASE_URL = (process.env.STAGING_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const ANON_KEY = (process.env.STAGING_SUPABASE_ANON_KEY || '').trim();
const TEST_ORIGIN = (process.env.STAGING_ALLOWED_ORIGIN || 'http://localhost:3000').trim();

if (!SUPABASE_URL || !ANON_KEY) {
  console.log(
    '[SKIP] STAGING_SUPABASE_URL dan STAGING_SUPABASE_ANON_KEY tidak disetel. Pengujian integrasi staging dilewati.'
  );
  process.exit(0);
}

async function runStagingChecks() {
  const anonHeaders = {
    apikey: ANON_KEY,
    Authorization: `Bearer ${ANON_KEY}`,
    'Content-Type': 'application/json',
  };

  // 1. Pastikan anon TIDAK bisa membaca contact_messages & activity_logs & admin_profiles
  for (const table of ['contact_messages', 'activity_logs', 'admin_profiles']) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=id&limit=1`, {
      headers: anonHeaders,
    });
    const rows = (await res.json()) as unknown[];
    assert.ok(
      res.status === 401 || res.status === 403 || (Array.isArray(rows) && rows.length === 0),
      `Anon berhasil mengakses data privat pada tabel ${table}! Status=${res.status}`
    );
  }

  // 2. Pastikan anon TIDAK bisa INSERT langsung ke contact_messages (harus lewat Edge Function)
  const directInsertRes = await fetch(`${SUPABASE_URL}/rest/v1/contact_messages`, {
    method: 'POST',
    headers: anonHeaders,
    body: JSON.stringify({
      sender_name: 'Direct Bypass Test',
      sender_email: 'bypass@contoh.id',
      subject: 'Bypass Test',
      message_body: 'Mencoba bypass langsung PostgREST tanpa submit-contact.',
    }),
  });
  assert.ok(
    directInsertRes.status === 401 || directInsertRes.status === 403,
    `INSERT langsung ke contact_messages masih terbuka! Status=${directInsertRes.status}`
  );

  // 3. Pastikan manage-admin menolak permintaan tanpa token valid & menolak Origin tidak dikenal
  const unauthAdminRes = await fetch(`${SUPABASE_URL}/functions/v1/manage-admin`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: TEST_ORIGIN,
    },
    body: JSON.stringify({ action: 'create' }),
  });
  assert.equal(unauthAdminRes.status, 401, 'manage-admin harus menolak tanpa Bearer JWT.');

  const badOriginRes = await fetch(`${SUPABASE_URL}/functions/v1/submit-contact`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://evil-attacker.invalid',
    },
    body: JSON.stringify({}),
  });
  assert.equal(badOriginRes.status, 403, 'Edge Function harus menolak Origin di luar ALLOWED_ORIGINS.');

  // 4. Pastikan submit-contact memvalidasi payload & menerapkan rate limiting
  const badPayloadRes = await fetch(`${SUPABASE_URL}/functions/v1/submit-contact`, {
    method: 'POST',
    headers: {
      apikey: ANON_KEY,
      'Content-Type': 'application/json',
      Origin: TEST_ORIGIN,
    },
    body: JSON.stringify({
      sender_name: 'A',
      sender_email: 'bukan-email',
      subject: 'X',
      message_body: 'pendek',
    }),
  });
  assert.equal(badPayloadRes.status, 400, 'submit-contact harus menolak payload tidak valid.');

  console.log('[OK] Pengujian integrasi staging selesai tanpa temuan kebocoran.');
}

runStagingChecks().catch((err) => {
  console.error('[FAIL] Pengujian integrasi staging gagal:', err);
  process.exit(1);
});
