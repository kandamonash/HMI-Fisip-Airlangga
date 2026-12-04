/**
 * Unit & Static Security Tests (dijalankan dengan `npm run test:security`)
 * Memverifikasi helper validasi, sanitasi pencarian, inspeksi magic bytes berkas,
 * ketiadaan CORS wildcard di Edge Functions, serta pemindaian rahasia pada kode & hasil build.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  detectImageMimeFromBytes,
  isValidEmail,
  isValidHttpsUrl,
  sanitizeSearchTerm,
  validatePasswordStrength,
} from '../src/lib/validation';
import { isSafeUrl } from '../src/lib/sanitize';

const ROOT_DIR = process.cwd();

function runUnitTests() {
  // 1. Validasi magic bytes berkas gambar (anti-MIME/extension spoofing)
  const validJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const validWebp = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
  ]);
  const spoofedSvg = new TextEncoder().encode('<svg onload="alert(1)"></svg>');
  const spoofedHtml = new TextEncoder().encode('<!DOCTYPE html><script>alert(1)</script>');
  const tooShort = new Uint8Array([0xff, 0xd8, 0xff]);

  assert.equal(detectImageMimeFromBytes(validJpeg), 'image/jpeg');
  assert.equal(detectImageMimeFromBytes(validPng), 'image/png');
  assert.equal(detectImageMimeFromBytes(validWebp), 'image/webp');
  assert.equal(detectImageMimeFromBytes(spoofedSvg), null);
  assert.equal(detectImageMimeFromBytes(spoofedHtml), null);
  assert.equal(detectImageMimeFromBytes(tooShort), null);

  // 2. Sanitasi filter PostgREST (.or/.ilike)
  assert.equal(
    sanitizeSearchTerm('  kajian, (fisip)* %2025_unair\\test;  '),
    'kajian fisip 2025 unair test'
  );
  assert.equal(sanitizeSearchTerm('a'.repeat(150)).length, 100);

  // 3. Validasi surel & anti-CRLF header injection
  assert.equal(isValidEmail('kader@fisip.unair.ac.id'), true);
  assert.equal(isValidEmail("evil@test.com\r\nBcc: victim@test.com"), false);
  assert.equal(isValidEmail('tidak-valid'), false);

  // 4. Validasi URL & proteksi skema berbahaya
  assert.equal(isValidHttpsUrl('https://hmi.unair.ac.id/daftar'), true);
  assert.equal(isValidHttpsUrl('http://tidak-aman.test'), false);
  assert.equal(isValidHttpsUrl('javascript:alert(1)'), false);

  assert.equal(isSafeUrl('https://hmi.unair.ac.id'), true);
  assert.equal(isSafeUrl('/assets/aistudio/logo.png'), true);
  assert.equal(isSafeUrl('//evil.example.com'), false);
  assert.equal(isSafeUrl('javascript:alert(document.cookie)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);

  // 5. Validasi kekuatan kata sandi admin
  assert.equal(validatePasswordStrength('pendek1'), 'Kata sandi minimal 8 karakter.');
  assert.equal(
    validatePasswordStrength('tanpaangka'),
    'Kata sandi harus mengandung kombinasi huruf dan angka.'
  );
  assert.equal(validatePasswordStrength('KuatSekali2026'), null);

  console.log('[OK] Unit tests validasi, sanitasi, dan magic bytes lulus.');
}

function runStaticSecurityChecks() {
  // Pastikan Edge Function tidak menggunakan wildcard CORS '*'
  const edgeFiles = [
    path.join(ROOT_DIR, 'supabase/functions/submit-contact/index.ts'),
    path.join(ROOT_DIR, 'supabase/functions/manage-admin/index.ts'),
  ];

  for (const file of edgeFiles) {
    assert.ok(fs.existsSync(file), `Edge Function hilang: ${file}`);
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(
      !content.includes("'Access-Control-Allow-Origin': '*'") &&
        !content.includes('"Access-Control-Allow-Origin": "*"'),
      `Wildcard CORS terdeteksi di ${file}`
    );
    assert.ok(content.includes('ALLOWED_ORIGINS'), `ALLOWED_ORIGINS belum dipakai di ${file}`);
  }

  // Pastikan contactService tidak melakukan direct INSERT ke tabel contact_messages
  const contactService = fs.readFileSync(
    path.join(ROOT_DIR, 'src/services/contactService.ts'),
    'utf8'
  );
  assert.ok(
    !contactService.includes(".from('contact_messages').insert"),
    'contactService.ts tidak boleh melakukan INSERT langsung ke contact_messages.'
  );
  assert.ok(
    contactService.includes("functions.invoke('submit-contact'"),
    'contactService.ts wajib memanggil Edge Function submit-contact.'
  );

  // Pastikan frontend tidak memanggil service role key
  const srcFiles = collectFiles(path.join(ROOT_DIR, 'src'), ['.ts', '.tsx']);
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(
      !content.includes('SUPABASE_SERVICE_ROLE_KEY'),
      `Referensi SUPABASE_SERVICE_ROLE_KEY ditemukan di klien: ${file}`
    );
    assert.ok(
      !content.includes('recordActivityLog'),
      `Panggilan client-side recordActivityLog masih tersisa di: ${file}`
    );
  }

  // Pastikan skrip verifikasi RLS SQL tidak menelan FAIL lewat WHEN OTHERS dan menguji service_role
  const rlsTestSql = fs.readFileSync(
    path.join(ROOT_DIR, 'supabase/tests/rls_security_verification.sql'),
    'utf8'
  );
  assert.ok(
    !/WHEN\s+OTHERS/i.test(rlsTestSql),
    'rls_security_verification.sql tidak boleh memakai EXCEPTION WHEN OTHERS.'
  );
  assert.ok(
    rlsTestSql.includes('SET LOCAL ROLE service_role;'),
    'rls_security_verification.sql harus menguji perlindungan Super Admin terakhir dengan SET LOCAL ROLE service_role.'
  );
  assert.ok(
    /\bROLLBACK;\s*$/.test(rlsTestSql),
    'rls_security_verification.sql harus diakhiri ROLLBACK;.'
  );

  // Jika hasil build dist/ sudah tersedia, pindai agar tidak ada secret yang terbawa ke bundle
  const distAssetsDir = path.join(ROOT_DIR, 'dist/assets');
  if (fs.existsSync(distAssetsDir)) {
    const bundleFiles = collectFiles(distAssetsDir, ['.js', '.css']);
    assert.ok(bundleFiles.length > 0, 'dist/assets kosong.');
    for (const file of bundleFiles) {
      const content = fs.readFileSync(file, 'utf8');
      assert.ok(
        !content.includes('SUPABASE_SERVICE_ROLE_KEY') &&
          !content.includes('TURNSTILE_SECRET_KEY') &&
          !content.includes('GEMINI_API_KEY') &&
          !/AIza[0-9A-Za-z_-]{35}/.test(content),
        `Potensi secret key terbawa ke bundle produksi: ${file}`
      );
    }
    console.log(`[OK] Pemindaian rahasia pada ${bundleFiles.length} berkas dist/assets lulus.`);
  } else {
    console.log('[INFO] Folder dist/assets belum ada; jalankan npm run build lalu uji ulang.');
  }

  console.log('[OK] Seluruh pemeriksaan statis keamanan lulus.');
}

function collectFiles(dir: string, extensions: string[]): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, extensions));
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

runUnitTests();
runStaticSecurityChecks();
