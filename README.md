# Portal Resmi HMI Komisariat FISIP Universitas Airlangga

Website profil, publikasi redaksional, agenda kegiatan, struktur kepengurusan lintas periode, galeri dokumentasi, serta Portal Administrator (CMS) resmi untuk **Himpunan Mahasiswa Islam (HMI) Komisariat FISIP Universitas Airlangga**.

## Arsitektur & Teknologi

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4
- **Backend & Database:** Supabase PostgreSQL dengan Row Level Security (RLS) dan Database Audit Triggers
- **Autentikasi:** Supabase Auth (role-based access control: `super_admin` dan `editor`)
- **Penyimpanan Media:** Supabase Storage (bucket publik `media` & bucket privat `media-private` berbasis Signed URL)
- **Serverless Functions:** Supabase Edge Functions (`submit-contact`, `manage-admin`)
- **Hosting:** Netlify (terhubung repository Git dengan `netlify.toml` dan `public/_redirects`)

---

## 1. Persyaratan Sistem Lokal

Pastikan lingkungan lokal Anda memiliki perangkat berikut:

- **Node.js** versi `20.x` atau `22.x` LTS (diverifikasi pada Node `v22.23.5`)
- **npm** versi `10.x` atau lebih baru (`npm` digunakan sebagai satu-satunya package manager agar konsisten dengan Netlify build)
- **Git**
- **Supabase CLI** (diperlukan saat melakukan deployment Edge Functions dan pengelolaan secrets)

---

## 2. Instalasi Dependensi

Gunakan `npm ci` untuk memasang versi dependensi yang persis sesuai `package-lock.json`:

```bash
npm ci
```

---

## 3. Konfigurasi Environment

1. Salin berkas contoh ke `.env`:

```bash
cp .env.example .env
```

2. Isi variabel frontend berikut di `.env` (nilai diambil dari **Supabase Dashboard -> Project Settings -> API**):

```env
VITE_SUPABASE_URL="https://<project-ref>.supabase.co"
VITE_SUPABASE_ANON_KEY="<supabase-anon-key>"
VITE_TURNSTILE_SITE_KEY=""
```

> **Peringatan Keamanan:** Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY`, `CONTACT_RATE_LIMIT_SALT`, atau `TURNSTILE_SECRET_KEY` di `.env` frontend ataupun environment variable `VITE_*` Netlify. Seluruh kunci rahasia server hanya boleh disetel sebagai **Supabase Edge Function Secrets**.

---

## 4. Menjalankan & Menguji Secara Lokal

```bash
# Menjalankan server pengembangan Vite pada port 3000
npm run dev

# Pemeriksaan tipe TypeScript
npm run lint

# Build produksi ke folder dist/
npm run build

# Pengujian unit keamanan, magic-bytes, CORS & pemindaian bundle dist/
npm run test:security
```

---

## 5. Struktur Direktori Utama

- `src/pages/public/`: Halaman publik (`/`, `/profil`, `/kepengurusan`, `/berita`, `/berita/:slug`, `/agenda`, `/agenda/:slug`, `/galeri`, `/galeri/:slug`, `/kontak`).
- `src/pages/admin/`: Portal administrator terlindungi (`/admin/login`, `/admin`, `/admin/artikel`, `/admin/agenda`, `/admin/kepengurusan`, `/admin/galeri`, `/admin/pesan`, `/admin/pengaturan`, `/admin/administrator`, `/admin/log-aktivitas`).
- `src/services/`: Lapisan akses data Supabase, Edge Function invocation, dan validasi media.
- `supabase/migrations/`: Skrip migrasi SQL (`0001` hingga `0004`).
- `supabase/functions/`: Edge Functions (`submit-contact` dan `manage-admin`).
- `supabase/tests/`: Skrip verifikasi keamanan RLS & trigger database (`rls_security_verification.sql`).
- `scripts/`: Skrip pengujian unit keamanan & integrasi staging.

---

## 6. Panduan Deployment & Operasional

Untuk panduan lengkap konfigurasi migrasi database, deployment Edge Functions, pembuatan Super Admin pertama, deployment Netlify, prosedur **Backup & Recovery**, serta prosedur **Rotasi & Serah Terima Administrator**, lihat [DEPLOYMENT.md](./DEPLOYMENT.md).
