# Panduan Deployment & Operasional Keamanan
## Website HMI Komisariat FISIP Universitas Airlangga

Dokumen ini menjadi panduan lengkap dari persiapan basis data staging hingga operasional produksi menggunakan **Supabase (PostgreSQL, Auth, Storage, Edge Functions)**, **Git**, dan **Netlify**.

---

## 1. Persiapan Lingkungan Lokal & Dependensi

- **Persyaratan:** Node.js `>= 20` (disarankan `22.x LTS`), npm `>= 10`, Git, dan Supabase CLI (`npm install -g supabase` atau `npx supabase`).
- **Instalasi konsisten:** Selalu gunakan `npm ci` pada CI/Netlify maupun lokal agar sesuai dengan `package-lock.json`.

---

## 2. Konfigurasi Database & Migrasi SQL (Berurutan)

Buat proyek Supabase terpisah untuk **Staging** sebelum menyentuh **Produksi**. Buka **Supabase Dashboard -> SQL Editor** (atau gunakan Supabase CLI) dan jalankan seluruh migrasi secara berurutan:

1. `supabase/migrations/0001_initial_schema.sql` — Membuat 11 tabel utama, constraint, index, trigger `updated_at`, dan 3 kategori artikel awal.
2. `supabase/migrations/0002_rls_and_security.sql` — Mengaktifkan RLS pada seluruh tabel, helper `is_active_admin()` / `is_super_admin()`, proteksi anti-eskalasi peran, dan RPC atomik.
3. `supabase/migrations/0003_storage_media_bucket.sql` — Membuat bucket publik `media` (batas 3 MB; JPG, PNG, WebP) serta kebijakan tulis khusus admin aktif.
4. `supabase/migrations/0004_security_hardening.sql` — Menerapkan:
   - Penghapusan `INSERT` anon langsung pada `contact_messages` dan penambahan tabel rate limiting atomik `contact_rate_limits`.
   - Dukungan status `draft` pada `agendas` serta pembatasan `SELECT` publik hanya untuk agenda non-draft.
   - Pencatatan `activity_logs` berbasis **database trigger** terverifikasi (`auth.uid()`) & RPC `record_auth_activity` (`LOGIN`/`LOGOUT`), serta pencabutan `INSERT`/`UPDATE`/`DELETE` langsung dari browser.
   - Validasi tautan `https://` pada trigger `agendas` dan `site_settings`.
   - Advisory lock atomik pada `admin_profiles` untuk mencegah penghapusan/penonaktifan Super Admin aktif terakhir bahkan di level server.
   - Pembuatan bucket privat `media-private` (Signed URL admin-only) dan pembatasan folder pada bucket `media`.

### Verifikasi RLS & Trigger Database (Wajib di Staging)

Jalankan berkas pengujian berikut pada **SQL Editor Staging** atau `psql`:

```bash
psql "$STAGING_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_security_verification.sql
```

Seluruh pengujian di dalamnya berjalan di dalam transaksi `BEGIN ... ROLLBACK;` sehingga tidak menyisakan data uji apa pun.

---

## 3. Konfigurasi & Deploy Edge Functions

Aplikasi menggunakan dua Edge Function:
1. `submit-contact` — Memvalidasi formulir kontak, membatasi payload (maks. 16 KB), memverifikasi Turnstile CAPTCHA (bila diaktifkan), dan menegakkan rate limiting atomik di PostgreSQL.
2. `manage-admin` — Membuat/mengelola akun administrator secara aman dengan `SUPABASE_SERVICE_ROLE_KEY`, rollback kompensasi antara `admin_profiles` dan `auth.users`, serta pencabutan sesi (ban) saat admin dinonaktifkan.

### Menyetel Secrets Edge Function

Setel secret berikut melalui Supabase CLI (**JANGAN** gunakan `*` untuk `ALLOWED_ORIGINS` pada staging/produksi):

```bash
supabase login
supabase link --project-ref <PROJECT_REF_ANDA>

# Daftar origin yang diizinkan (pisahkan dengan koma, tanpa garis miring di akhir)
supabase secrets set ALLOWED_ORIGINS="https://<domain-netlify-anda>.netlify.app,https://<domain-resmi-jika-ada>"

# Salt acak panjang untuk hashing IP/email pada rate limiter formulir kontak
supabase secrets set CONTACT_RATE_LIMIT_SALT="<acak-minimal-32-karakter>"

# Opsional: aktifkan hanya jika menggunakan Cloudflare Turnstile di /kontak
# supabase secrets set TURNSTILE_SECRET_KEY="<turnstile-secret-key>"
```

### Deploy Kedua Edge Function

```bash
supabase functions deploy submit-contact
supabase functions deploy manage-admin
```

> Catatan: `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` otomatis tersedia pada runtime Supabase Edge Functions.

---

## 4. Membuat Akun Super Admin Pertama Secara Aman

Tidak ada akun administrator bawaan atau kata sandi yang ditanam di kode sumber.

1. Buka **Supabase Dashboard -> Authentication -> Users -> Add user -> Create new user**.
2. Masukkan alamat surel resmi pengurus penanggung jawab pertama dan kata sandi kuat (minimal 8 karakter kombinasi huruf dan angka, disarankan >= 14 karakter).
3. Centang **Auto Confirm User**, lalu simpan dan salin **User UID**.
4. Buka **SQL Editor** dan jalankan:

```sql
INSERT INTO public.admin_profiles (id, full_name, email, role, is_active)
VALUES (
  'PASTE-UUID-PENGGUNA-DI-SINI',
  'Nama Lengkap Super Admin Pertama',
  'admin-resmi@contoh.ac.id',
  'super_admin',
  true
);
```

---

## 5. Konfigurasi Supabase Auth URL

Pada **Supabase Dashboard -> Authentication -> URL Configuration**:

1. Setel **Site URL** ke URL produksi/staging Netlify Anda (misalnya `https://hmi-fisip-unair.netlify.app`).
2. Tambahkan URL yang sama (beserta `http://localhost:3000` khusus proyek staging jika perlu pengujian lokal) ke daftar **Redirect URLs**.
3. Pastikan pendaftaran mandiri publik (**Enable email signups** untuk umum jika tidak dipakai) tetap dikelola hati-hati; pada aplikasi ini akun admin hanya dibuat melalui Dashboard atau Edge Function `manage-admin` karena `admin_profiles` mengunci otorisasi akses CMS.

---

## 6. Konfigurasi Environment & Deployment Netlify

1. Hubungkan repository Git ke Netlify (**Add new site -> Import an existing project**).
2. Pastikan pengaturan build terbaca dari `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. Pada **Netlify -> Site configuration -> Environment variables**, tambahkan:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_TURNSTILE_SITE_KEY` *(opsional, kosongkan bila Turnstile tidak dipakai)*
4. Pastikan file `public/_redirects` terpasang agar routing SPA (`/admin`, `/berita/:slug`, dll.) berjalan mulus tanpa 404.
5. Jalankan verifikasi build & pengujian staging (jika tersedia variabel env staging):

```bash
npm ci
npm run lint
npm run build
npm run test:security
```

Untuk pengujian HTTP otomatis terhadap proyek **staging** (opsional):

```bash
STAGING_SUPABASE_URL="https://<staging-ref>.supabase.co" \
STAGING_SUPABASE_ANON_KEY="<staging-anon-key>" \
STAGING_ALLOWED_ORIGIN="http://localhost:3000" \
npm run test:staging
```

---

## 7. Prosedur Backup & Recovery

1. **Backup Database Terjadwal:**
   - Aktifkan **Supabase Daily Backups** (atau **Point-in-Time Recovery / PITR** bila paket mendukung) di Dashboard proyek produksi.
   - Lakukan cadangan logis berkala sebelum perubahan skema atau pergantian periode kepengurusan menggunakan `pg_dump`:
     ```bash
     pg_dump "$DATABASE_URL" --format=custom --no-owner --file="backup-hmi-fisip-$(date +%F).dump"
     ```
   - Simpan file `.dump` di penyimpanan terenkripsi milik pengurus resmi, **bukan** di repository Git.
2. **Backup Media Storage:**
   - Lakukan sinkronisasi atau pengunduhan berkala isi bucket `media` dan `media-private` melalui Supabase Storage API / skrip administrasi internal sebelum penghapusan album besar atau pergantian kepengurusan.
3. **Prosedur Pemulihan (Recovery):**
   - Selalu uji pemulihan cadangan ke proyek **staging** terlebih dahulu menggunakan `pg_restore` sebelum memulihkan proyek produksi.
   - Setelah pemulihan database, verifikasi integritas jumlah baris pada `admin_profiles`, `articles`, `agendas`, `management_periods`, dan `site_settings`, serta pastikan trigger & RLS tetap aktif.

---

## 8. Prosedur Rotasi & Serah Terima Administrator (Pergantian Periode)

Saat terjadi serah terima jabatan kepengurusan HMI Komisariat FISIP Universitas Airlangga:

1. **Siapkan Super Admin Penerus:**
   - Super Admin aktif saat ini masuk ke `/admin/administrator` dan membuat akun `super_admin` baru atas nama Ketua Umum / Sekretaris Umum / pengelola resmi periode baru.
   - Pastikan pemilik akun baru berhasil login di `/admin/login`, mengganti kata sandi secara mandiri jika diperlukan, dan dapat mengakses `/admin/administrator` serta `/admin/pengaturan`.
2. **Audit & Nonaktifkan Akses Pengurus Demisioner:**
   - Setelah serah terima terverifikasi, Super Admin baru menonaktifkan (`is_active = false`) akun pengurus demisioner melalui `/admin/administrator`.
   - Penonaktifan otomatis memblokir profil di database dan menerapkan status *ban* pada akun di Supabase Auth sehingga sesi lama tidak lagi berlaku untuk mutasi data.
3. **Rotasi Secrets & Kunci:**
   - Rotasi `CONTACT_RATE_LIMIT_SALT` dan `TURNSTILE_SECRET_KEY` (bila digunakan) melalui `supabase secrets set`.
   - Jika terjadi dugaan kebocoran `SUPABASE_SERVICE_ROLE_KEY` atau kredensial akun Supabase Dashboard/Netlify, segera lakukan rotasi kunci di **Supabase Dashboard -> Project Settings -> API** dan perbarui kepemilikan tim di GitHub, Netlify, serta Supabase Dashboard.
4. **Verifikasi Log Aktivitas:**
   - Periksa `/admin/log-aktivitas` untuk memastikan seluruh proses pembuatan akun baru dan penonaktifan akun lama tercatat rapi oleh sistem.
