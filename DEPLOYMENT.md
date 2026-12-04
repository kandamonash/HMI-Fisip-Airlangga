# Panduan Deployment Produksi
## HMI Komisariat FISIP Universitas Airlangga

Dokumen ini menjelaskan langkah persiapan infrastruktur nyata (Supabase + Netlify + Git) hingga website siap digunakan di lingkungan produksi.

---

## 1. Persiapan Proyek Supabase

1. Buat proyek baru di [Supabase Dashboard](https://supabase.com/dashboard).
2. Buka **SQL Editor** dan jalankan ketiga berkas migrasi di folder `supabase/migrations/` secara berurutan:
   1. `supabase/migrations/0001_initial_schema.sql` (membuat 11 tabel utama, indeks, relasi, trigger `updated_at`, dan 3 kategori artikel resmi).
   2. `supabase/migrations/0002_rls_and_security.sql` (mengaktifkan Row Level Security pada seluruh tabel, fungsi pembantu `is_active_admin()` / `is_super_admin()`, proteksi eskalasi peran, dan RPC atomik).
   3. `supabase/migrations/0003_storage_media_bucket.sql` (membuat bucket publik `media` dengan batas ukuran 3 MB, pembatasan format JPG/PNG/WebP, dan kebijakan unggah/hapus khusus administrator aktif).

---

## 2. Membuat Akun Super Admin Pertama Secara Aman

Demi keamanan produksi, tidak ada kata sandi bawaan yang ditanam di dalam kode aplikasi. Akun **Super Admin** pertama dibuat langsung melalui Supabase Dashboard:

1. Buka **Authentication -> Users -> Add user -> Create new user**.
2. Masukkan surel resmi administrator pertama dan kata sandi yang kuat, lalu centang **Auto Confirm User**.
3. Salin `User UID` yang baru terbentuk.
4. Buka **SQL Editor** dan jalankan query berikut (ganti nilai sesuai data asli):

```sql
INSERT INTO public.admin_profiles (id, full_name, email, role, is_active)
VALUES (
  'PASTE-UUID-PENGGUNA-DI-SINI',
  'Nama Lengkap Super Admin',
  'surel-super-admin@contoh.ac.id',
  'super_admin',
  true
);
```

Setelah langkah ini selesai, Super Admin dapat masuk melalui rute `/admin/login`.

---

## 3. Deploy Edge Function `manage-admin`

Modul `/admin/administrator` menggunakan Edge Function `supabase/functions/manage-admin/index.ts` agar pembuatan pengguna dan pembaruan kata sandi dilakukan di sisi server menggunakan `SUPABASE_SERVICE_ROLE_KEY` (tidak pernah dikirim ke browser).

Jalankan melalui Supabase CLI:

```bash
supabase login
supabase link --project-ref <PROJECT_REF_ANDA>
supabase functions deploy manage-admin
```

> Catatan: Variabel `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` disuntikkan secara otomatis oleh runtime Supabase Edge Functions.

---

## 4. Pengembangan Lokal

1. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
2. Isi variabel berikut dari **Supabase Dashboard -> Project Settings -> API**:
   ```env
   VITE_SUPABASE_URL="https://<project-ref>.supabase.co"
   VITE_SUPABASE_ANON_KEY="<anon-or-publishable-key>"
   ```
   **Peringatan:** Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` pada variabel `VITE_*`.
3. Pasang dependensi dan jalankan server pengembangan:
   ```bash
   npm install
   npm run dev
   ```

---

## 5. Deployment ke Netlify (Terhubung Git)

1. Unggah kode repository ke GitHub / GitLab / Bitbucket.
2. Di [Netlify](https://app.netlify.com/), pilih **Add new site -> Import an existing project** lalu hubungkan repository Git tersebut.
3. Konfigurasi build otomatis terbaca dari `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. Masuk ke **Site configuration -> Environment variables** dan tambahkan:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Pada Supabase Dashboard (**Authentication -> URL Configuration**), tambahkan domain produksi Netlify Anda ke **Site URL** dan **Redirect URLs**.
6. Picu deploy produksi di Netlify.

---

## 6. Verifikasi Pasca-Deploy

1. Buka seluruh halaman publik (`/`, `/profil`, `/kepengurusan`, `/berita`, `/agenda`, `/galeri`, `/kontak`) dan pastikan tidak ada error pada konsol.
2. Uji kirim pesan di `/kontak` dan pastikan pengunjung publik tidak dapat membaca tabel `contact_messages`, sementara pesan muncul di `/admin/pesan`.
3. Masuk ke `/admin/login` dengan akun Super Admin pertama, lalu lengkapi:
   - **Pengaturan Situs & Konten `/profil`** (`/admin/pengaturan`) untuk mengisi profil resmi, sejarah terverifikasi, visi-misi, alamat sekretariat, surel resmi, dan media sosial.
   - **Periode & Pengurus** (`/admin/kepengurusan`) untuk mengaktifkan periode berjalan.
   - **Artikel, Agenda, dan Album Galeri** sesuai publikasi resmi komisariat.
4. Uji coba membuat akun **Editor** melalui `/admin/administrator` dan pastikan Editor tidak dapat mengakses `/admin/administrator` maupun `/admin/pengaturan` (baik di UI maupun pada tingkat RLS database).
