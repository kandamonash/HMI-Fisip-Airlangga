# DESIGN.md: Pedoman Desain Website Resmi HMI Komisariat FISIP Universitas Airlangga

Dokumen ini merupakan acuan utama desain visual, pengalaman pengguna (UX), aksesibilitas, dan integritas konten untuk pengembangan website resmi **Himpunan Mahasiswa Islam (HMI) Komisariat FISIP Airlangga**. Seluruh keputusan antarmuka pada halaman publik maupun dashboard admin wajib mengikuti pedoman ini.

---

## 1. Identitas & Arah Desain

### 1.1 Karakter Institusi
Website ini merepresentasikan organisasi mahasiswa yang berakar pada tradisi intelektual keislaman, keindonesiaan, dan kajian sosial-politik di lingkungan Fakultas Ilmu Sosial dan Ilmu Politik (FISIP) Universitas Airlangga.

- **Nada Visual:** Editorial institusional, intelektual, humanis, tegas, dan dapat dipercaya.
- **Bukan Template SaaS:** Antarmuka harus terasa seperti publikasi dan portal resmi organisasi pergerakan mahasiswa, bukan halaman produk teknologi, aplikasi startup, atau hasil generator AI.
- **Prioritas Utama:** Kejelasan hierarki informasi, keterbacaan tipografi panjang, komposisi ruang kosong (*whitespace*) yang terstruktur, serta kemudahan pengelolaan oleh pengurus.

### 1.2 Design Read & Dials
Setiap perancangan halaman dan komponen mengacu pada konfigurasi dial berikut:

> **Reading this as:** Portal institusional dan media publikasi editorial untuk kader HMI, mahasiswa FISIP Unair, alumni, dan publik akademik, dalam gaya editorial institusional yang tenang dan berwibawa, **Dial: ENERGY 2 / RHYTHM 3 / MOTION 1**.

- **ENERGY 2 (Seimbang & Berwibawa):** Memiliki kehadiran visual yang kuat melalui kontras blok Deep HMI Green dan tipografi editorial, tanpa efek mencolok atau ornamen berlebihan.
- **RHYTHM 3 (Bervariasi & Terstruktur):** Komposisi antar-bagian tidak boleh seragam. Halaman memadukan blok narasi kolom tunggal, pemisahan asimetris (berita utama dan daftar pendamping), daftar kronologis agenda, serta direktori kepengurusan terstruktur.
- **MOTION 1 (Tenang & Fungsional):** Gerak dibatasi pada state interaktif (hover, focus, active) dan transisi mikro pembuka/penutup panel (seperti menu mobile atau lightbox). Tidak ada animasi scroll dekoratif, floating, atau loop tanpa henti.

### 1.3 Motif Identitas
Ciri khas visual yang diulang secara konsisten di seluruh situs:
1. **Garis Pembatas Editorial (`1px solid`):** Pemisahan konten berbasis garis tipis ala media cetak dan jurnal akademik, bukan kotak berbayang.
2. **Penomoran & Metadata Tabular:** Penggunaan angka tabular untuk tahun periode kepengurusan, tanggal agenda, dan indeks arsip.
3. **Jangkar Deep HMI Green dengan Penanda Gold Terbatas:** Penggunaan blok `#023020` sebagai penanda bagian penting organisasi, dengan garis atau penanda kecil `#FFD700` hanya pada momen kunci.

---

## 2. Sistem Warna & Aksesibilitas Kontras (WCAG 2.2 AA)

Palet dibatasi secara ketat pada warna inti organisasi dan netral kertas/tinta untuk menjaga wibawa visual dan keterbacaan.

### 2.1 Palet Utama & Token Warna

| Peran Token | Nama Warna | Kode Hex | Penggunaan Utama |
|---|---|---|---|
| `--color-brand-primary` | Deep HMI Green | `#023020` | Identitas utama: header/masthead aksen, tombol aksi primer di latar terang, blok editorial gelap, sidebar aktif. |
| `--color-brand-secondary` | Standard Green | `#008000` | Warna interaktif sekunder: tautan teks, status aktif/terjadwal, state hover pada elemen sekunder. |
| `--color-accent-gold` | Gold | `#FFD700` | **Aksen sangat terbatas:** hanya penanda garis/indikator kecil atau teks/ikon kunci di atas `#023020` atau `#181A18`. |
| `--color-surface-canvas` | White | `#FFFFFF` | Latar belakang utama halaman baca, artikel, dan area kerja utama. |
| `--color-surface-paper` | Soft Gray | `#F2F3F0` | Permukaan sekunder: pengelompokan bagian, latar header tabel, blok kutipan/info, panel sidebar. |
| `--color-ink-primary` | Charcoal | `#181A18` | Teks isi utama, judul pada latar terang, ikon utama. |
| `--color-ink-muted` | Muted Charcoal | `#4A4F4A` | Metadata (tanggal, penulis, kategori), keterangan foto (*caption*), label sekunder. |
| `--color-border-hairline` | Stone Hairline | `#D6D9D2` | Garis pemisah antar-bagian, pemisah daftar berita/agenda (non-interaktif). |
| `--color-border-control` | Slate Border | `#757A75` | Batas komponen interaktif (input form, select, checkbox, tombol outline) untuk memenuhi kontras non-teks >= 3:1. |

### 2.2 Warna Status Semantik
Setiap status **wajib** disertai label teks atau ikon deskriptif (tidak pernah mengandalkan warna saja). Seluruh status menggunakan pasangan warna teks, latar (*background*), dan garis batas (*border*) berikut:

| Status | Token Text | Token Background | Token Border | Contoh Konteks Pemakaian |
|---|---|---|---|---|
| **Success** | `--color-status-success-text`: `#006600` | `--color-status-success-bg`: `#EDF5ED` | `--color-status-success-border`: `#008000` | Berita terbit, pesan kontak terkirim, agenda berlangsung. |
| **Warning** | `--color-status-warning-text`: `#92400E` | `--color-status-warning-bg`: `#FEF6E7` | `--color-status-warning-border`: `#B45309` | Artikel berstatus Draf, peringatan sesi admin. |
| **Error** | `--color-status-error-text`: `#991B1B` | `--color-status-error-bg`: `#FDF2F2` | `--color-status-error-border`: `#B91C1C` | Validasi input gagal, error sistem, agenda dibatalkan. |
| **Informational** | `--color-status-info-text`: `#1E405E` | `--color-status-info-bg`: `#EEF3F7` | `--color-status-info-border`: `#33658A` | Catatan editorial, petunjuk ukuran gambar di admin, info jadwal netral. |

### 2.3 Matriks Verifikasi Kontras (Terhitung WCAG 2.2 AA)
Standar minimum WCAG 2.2 AA: **4.5:1** untuk teks normal, **3.0:1** untuk teks besar (`>= 18px` bold atau `>= 24px` regular) serta batas komponen UI/fokus.

| Pasangan Warna (Teks/Elemen di atas Latar) | Rasio Kontras | Status | Aturan Pemakaian |
|---|---|---|---|
| `#181A18` di atas `#FFFFFF` | `17.50:1` | Lulus AAA | Teks utama & judul di halaman putih. |
| `#181A18` di atas `#F2F3F0` | `15.71:1` | Lulus AAA | Teks utama & judul di permukaan Soft Gray. |
| `#023020` di atas `#FFFFFF` | `14.52:1` | Lulus AAA | Judul aksen, label periode, tombol sekunder. |
| `#FFFFFF` di atas `#023020` | `14.52:1` | Lulus AAA | Teks tombol primer, teks di blok gelap/footer. |
| `#F2F3F0` di atas `#023020` | `13.04:1` | Lulus AAA | Teks sekunder di atas blok Deep HMI Green. |
| `#FFD700` di atas `#023020` | `10.35:1` | Lulus AAA | Aksen teks/ikon/indikator fokus di atas hijau tua. |
| `#181A18` di atas `#FFD700` | `12.48:1` | Lulus AAA | Teks jika berada di atas penanda Gold solid. |
| `#4A4F4A` di atas `#FFFFFF` / `#F2F3F0` | `8.37:1` / `7.52:1` | Lulus AAA | Metadata, tanggal, caption foto. |
| `#FFFFFF` di atas `#008000` | `5.14:1` | Lulus AA | Label status/badge fungsional hijau standar. |
| `#008000` di atas `#FFFFFF` / `#F2F3F0` | `5.14:1` / `4.61:1` | Lulus AA | Tautan teks dan penanda aktif pada latar terang. |
| `#757A75` di atas `#FFFFFF` / `#F2F3F0` | `4.38:1` / `3.93:1` | Lulus >= 3:1 | Batas input form & kontrol UI (bukan untuk teks kecil). |
| `#FFD700` di atas `#FFFFFF` / `#F2F3F0` | `1.40:1` / `1.26:1` | **GAGAL** | **DILARANG KERAS** memakai Gold untuk teks, ikon fungsional, atau batas tipis di latar terang. |
| `#FFFFFF` di atas `#034630` (Primary Hover) | `10.92:1` | Lulus AAA | Teks tombol primer saat hover. |
| `#FFFFFF` di atas `#012015` (Primary Active) | `17.23:1` | Lulus AAA | Teks tombol primer saat ditekan (*active*). |
| `#012015` di atas `#E5E7E1` / `#DCDFD7` (Secondary Hover/Active) | `13.83:1` / `12.78:1` | Lulus AAA | Teks tombol sekunder saat hover dan ditekan. |
| `#FFFFFF` di atas `#B91C1C` / `#991B1B` / `#7F1D1D` (Destructive) | `6.47:1` / `8.31:1` / `10.02:1` | Lulus AA/AAA | Teks tombol destruktif pada state default, hover, dan active. |
| `#5C615C` di atas `#E4E6E0` (Disabled Text/Bg) | `5.03:1` | Dikecualikan WCAG* | Teks tombol nonaktif tetap terbaca jelas. |
| `#B0B4AC` di atas `#FFFFFF` (Disabled Border) | `2.11:1` | Dikecualikan WCAG* | Membedakan tombol nonaktif dari kontrol aktif (`#757A75`). |
| `#006600` / `#004D00` di atas `#FFFFFF` (Link Hover/Active) | `7.24:1` / `10.19:1` | Lulus AAA | Tautan teks saat hover dan active di latar terang. |
| `#006600` di atas `#EDF5ED` (Status Success Text) | `6.51:1` | Lulus AA | Teks pesan dan label status sukses. |
| `#008000` di atas `#EDF5ED` / `#FFFFFF` (Status Success Border) | `4.62:1` / `5.14:1` | Lulus >= 3:1 | Garis batas kotak status sukses. |
| `#92400E` di atas `#FEF6E7` (Status Warning Text) | `6.60:1` | Lulus AA | Teks pesan dan label status peringatan/draf. |
| `#B45309` di atas `#FEF6E7` / `#FFFFFF` (Status Warning Border) | `4.67:1` / `5.02:1` | Lulus >= 3:1 | Garis batas kotak status peringatan. |
| `#991B1B` di atas `#FDF2F2` (Status Error Text) | `7.58:1` | Lulus AAA | Teks pesan validasi gagal dan status error. |
| `#B91C1C` di atas `#FDF2F2` / `#FFFFFF` (Status Error Border) | `5.90:1` / `6.47:1` | Lulus >= 3:1 | Garis batas kotak status error. |
| `#1E405E` di atas `#EEF3F7` (Status Info Text) | `9.64:1` | Lulus AAA | Teks catatan editorial dan info netral. |
| `#33658A` di atas `#EEF3F7` / `#FFFFFF` (Status Info Border) | `5.58:1` / `6.23:1` | Lulus >= 3:1 | Garis batas kotak status informasional. |

*\*Catatan WCAG: Elemen dengan status `disabled` dikecualikan dari persyaratan kontras minimal WCAG 2.2 AA 1.4.3 dan 1.4.11, namun pasangan teks `#5C615C` di atas `#E4E6E0` tetap dijaga pada `5.03:1` agar label tombol nonaktif tetap mudah dibaca oleh pengurus.*

### 2.4 Mode Tampilan
- Website menggunakan **Light Mode Only** secara konsisten pada seluruh halaman publik maupun dashboard admin.
- **Jangan menyediakan toggle dark mode** agar konsistensi karakter editorial dan keterbacaan kontras tetap terjaga.
- Warna **Deep HMI Green (`#023020`)** tetap dapat digunakan sebagai blok aksen gelap (misalnya untuk bagian penekanan kelembagaan, tombol primer, atau blok footer), bukan sebagai tema mode gelap menyeluruh.

### 2.5 Token Warna Interaktif
Seluruh state interaksi tombol, tautan, permukaan interaktif, dan indikator fokus diturunkan dari palet utama dan wajib mengikuti token berikut:

```css
:root {
  /* Primary Button */
  --color-btn-primary-bg: #023020;
  --color-btn-primary-bg-hover: #034630;
  --color-btn-primary-bg-active: #012015;
  --color-btn-primary-text: #FFFFFF;
  --color-btn-primary-text-hover: #FFFFFF;
  --color-btn-primary-text-active: #FFFFFF;

  /* Secondary Button (Editorial Outline / Surface di atas #FFFFFF atau #F2F3F0) */
  --color-btn-secondary-bg: #FFFFFF;
  --color-btn-secondary-bg-hover: #E5E7E1;
  --color-btn-secondary-bg-active: #DCDFD7;
  --color-btn-secondary-border: #757A75;
  --color-btn-secondary-border-hover: #023020;
  --color-btn-secondary-text: #023020;
  --color-btn-secondary-text-hover: #012015;
  --color-btn-secondary-text-active: #012015;

  /* Destructive Button (Aksi hapus pada Dashboard Admin) */
  --color-btn-destructive-bg: #B91C1C;
  --color-btn-destructive-bg-hover: #991B1B;
  --color-btn-destructive-bg-active: #7F1D1D;
  --color-btn-destructive-text: #FFFFFF;
  --color-btn-destructive-text-hover: #FFFFFF;
  --color-btn-destructive-text-active: #FFFFFF;

  /* Disabled Button */
  --color-btn-disabled-bg: #E4E6E0;
  --color-btn-disabled-border: #B0B4AC;
  --color-btn-disabled-text: #5C615C;

  /* Tautan Teks & Permukaan Interaktif Umum */
  --color-link-default: #008000;
  --color-link-hover: #006600;
  --color-link-active: #004D00;
  --color-surface-interactive-hover: #E5E7E1;
  --color-surface-interactive-active: #DCDFD7;
  --color-dark-accent-hover: #E5C200;

  /* Focus Rings (:focus-visible, 2px solid, outline-offset: 2px) */
  --color-focus-ring-on-light: #008000;  /* Digunakan di atas latar terang (#FFFFFF / #F2F3F0) */
  --color-focus-ring-on-brand: #FFD700;  /* Digunakan ketika focus ring berada di atas blok Deep HMI Green (#023020), bukan untuk Dark Mode */
}
```

---

## 3. Sistem Tipografi

### 3.1 Pemilihan Font & Alasan Karakter
1. **Heading & Display (`Plus Jakarta Sans`):**
   - Dipilih sebagai satu-satunya font heading dan display karena proporsi geometris-humanisnya memiliki keterbukaan huruf yang jelas untuk kata-kata panjang dalam bahasa Indonesia, memadukan ketegasan institusional dengan kehangatan organisasi kemahasiswaan.
2. **Body, Navigasi, UI & Dashboard Admin (`Inter`):**
   - Dipilih untuk kejernihan tinggi pada ukuran teks antarmuka (`14px` hingga `16px`), konsistensi formulir admin, tabel data, serta dukungan angka tabular (`font-variant-numeric: tabular-nums`) untuk tahun periode dan penanggalan agenda.
3. **Artikel Panjang, Opini, & Sejarah Organisasi (`Source Serif 4`):**
   - Digunakan **khusus dan terbatas** pada badan teks artikel berita panjang, tulisan kajian/opini kader, dan narasi sejarah organisasi untuk menghadirkan pengalaman baca ala jurnal intelektual.
   - Tidak digunakan pada tombol, menu navigasi, label formulir, atau antarmuka dashboard admin.

### 3.2 Skala Tipografi & Ukuran Keterbacaan

| Peran | Font Family | Ukuran (Mobile -> Desktop) | Bobot | Line Height | Letter Spacing |
|---|---|---|---|---|---|
| Display / Hero H1 | `Plus Jakarta Sans` | `2rem (32px)` -> `3rem (48px)` | `700` | `1.15` | `-0.02em` |
| Section H2 | `Plus Jakarta Sans` | `1.5rem (24px)` -> `2.125rem (34px)` | `700` | `1.22` | `-0.015em` |
| Subsection / Card H3 | `Plus Jakarta Sans` | `1.25rem (20px)` -> `1.375rem (22px)` | `600` | `1.30` | `-0.01em` |
| Body UI / Paragraf Umum | `Inter` | `1rem (16px)` | `400` | `1.60` | `0` |
| Body Artikel Panjang | `Source Serif 4` | `1.0625rem (17px)` -> `1.125rem (18px)` | `400` | `1.70` | `0` |
| Metadata / Caption / Label | `Inter` | `0.8125rem (13px)` -> `0.875rem (14px)` | `500` | `1.45` | `0.01em` |

- **Panjang Baris (*Measure*):** Teks naratif dan isi artikel dibatasi maksimal `65ch` hingga `70ch` agar mata tidak lelah saat membaca.
- **Skala Teks Relatif:** Gunakan unit `rem` untuk seluruh ukuran font agar tetap responsif saat pengguna melakukan zoom hingga `200%` (WCAG 1.4.4).

### 3.3 Aturan Penulisan Tipografi (Copy & Voice)
- **Dilarang menggunakan karakter em dash** dalam seluruh copywriting antarmuka, judul, dan teks baku sistem. Gunakan koma, titik, titik dua, atau tanda kurung.
- **Dilarang menggunakan emoji dekoratif** pada judul, tombol, daftar fitur, atau label menu.
- **Dilarang memakai huruf kapital penuh dengan spasi huruf lebar (`letter-spacing > 0.1em`)** ala label template AI/terminal. Jika memakai huruf kapital untuk label kategori atau periode, jaga ukuran `12px-13px` dengan `letter-spacing` maksimal `0.06em`.

---

## 4. Tata Letak, Ruang, & Elevasi

### 4.1 Breakpoints & Grid Responsif (Mobile-First)
Perancangan dimulai dari layar ponsel sempit (`320px-639px`, dengan lebar konten efektif `288px` pada `320px`) terlebih dahulu sebelum diperluas ke tablet dan desktop:
- **Mobile (`320px - 639px`):** 1 kolom utama, padding horizontal `var(--container-padding-x)` (`1rem` / `16px`). Tidak boleh ada *horizontal overflow*, teks terpotong, atau elemen bertabrakan.
- **Tablet (`640px - 1023px`):** Grid 2 kolom untuk daftar konten, padding horizontal `var(--container-padding-x)` (`1.5rem` / `24px`).
- **Desktop (`>= 1024px`):** Container utama maksimum `var(--container-max-width)` (`75rem` / `1200px`) terpusat (`margin-inline: auto`), grid 12 kolom dengan gap `var(--layout-grid-gap)` (`2rem` / `32px`), padding horizontal `var(--container-padding-x)` (`2rem` / `32px`).

### 4.2 Skala Spasi, Token Semantik, & Ritme
Skala spasi menggunakan satuan `rem` (basis `16px = 1rem`) agar konsisten saat pengguna mengubah ukuran font atau melakukan zoom:

```css
:root {
  /* Skala Dasar Spacing */
  --space-1: 0.25rem;   /* 4px */
  --space-2: 0.5rem;    /* 8px */
  --space-3: 0.75rem;   /* 12px */
  --space-4: 1rem;      /* 16px */
  --space-6: 1.5rem;    /* 24px */
  --space-8: 2rem;      /* 32px */
  --space-12: 3rem;     /* 48px */
  --space-16: 4rem;     /* 64px */
  --space-24: 6rem;     /* 96px */

  /* Token Semantik Layout & Breakpoint Mobile (< 640px) */
  --space-section-y: var(--space-12);          /* 3rem (48px) */
  --space-section-y-large: var(--space-16);    /* 4rem (64px) */
  --container-max-width: 75rem;                /* 1200px */
  --container-padding-x: var(--space-4);       /* 1rem (16px) */
  --layout-grid-gap: var(--space-6);           /* 1.5rem (24px) */
  --layout-prose-max-width: 68ch;              /* Panjang baris artikel 65ch-70ch */
  --touch-target-min: 2.75rem;                 /* 44px target ergonomis mobile */
}

@media (min-width: 640px) {
  :root {
    --space-section-y: var(--space-16);        /* 4rem (64px) di tablet (640px-1023px) */
    --space-section-y-large: var(--space-16);  /* 4rem (64px) di tablet */
    --container-padding-x: var(--space-6);     /* 1.5rem (24px) di tablet */
  }
}

@media (min-width: 1024px) {
  :root {
    --space-section-y: var(--space-16);        /* 4rem (64px) di desktop (>= 1024px) */
    --space-section-y-large: var(--space-24);  /* 6rem (96px) untuk seksi editorial besar di desktop */
    --container-padding-x: var(--space-8);     /* 2rem (32px) di desktop */
    --layout-grid-gap: var(--space-8);         /* 2rem (32px) di desktop */
  }
}
```

- Jangan memakai jarak dan susunan yang identik di setiap bagian. Variasikan ritme antar-seksi (misalnya: bagian pertama 2 kolom asimetris `7:5`, bagian berikutnya daftar horizontal bergaris tipis, bagian berikutnya blok fokus penuh `#023020`).

### 4.3 Elevasi, Garis, & Border Radius
Website ini menganut pendekatan **Flat Editorial**:
- **Tanpa Drop Shadow Mengambang:** Kartu berita, profil pengurus, dan kotak konten **tidak menggunakan** `box-shadow` besar atau lembut. Pemisahan dibentuk oleh perubahan warna permukaan (`#FFFFFF` vs `#F2F3F0`), garis `1px solid #D6D9D2`, dan spasi.
- **Shadow Terbatas:** Bayangan tipis hanya diizinkan pada elemen yang secara fungsional melayang di atas halaman (dropdown navigasi, popover pemilih tanggal, dialog/lightbox modal) untuk menunjukkan lapisan tumpukan (*z-index*).
- **Token Border Radius Terkendali:**
  ```css
  :root {
    --radius-none: 0px;          /* Garis pembatas editorial, blok seksi penuh, foto artikel utama */
    --radius-media: 0.125rem;    /* 2px: foto pengurus (3:4), foto galeri (4:3), thumbnail berita */
    --radius-control: 0.25rem;   /* 4px: button, input, select, textarea, badge status, panel tabel */
    --radius-overlay: 0.375rem;  /* 6px: dropdown, popover, modal konfirmasi, drawer */
  }
  ```
- **Dilarang** membuat seluruh tombol, kartu, input, dan badge berbentuk kapsul/pill (`9999px`).

### 4.4 Lapisan Z-Index
Urutan tumpukan lapisan (*stacking order*) diatur secara eksplisit agar komponen overlay tidak saling bertabrakan:

```css
:root {
  --z-base: 0;                 /* Konten dokumen normal */
  --z-sticky: 100;             /* Header navigasi sticky, daftar isi artikel/profil sticky */
  --z-dropdown: 200;           /* Menu dropdown filter & popover aksi tabel */
  --z-drawer-backdrop: 300;    /* Lapisan redup di belakang mobile drawer */
  --z-drawer: 310;             /* Drawer navigasi mobile publik & sidebar mobile admin */
  --z-modal-backdrop: 400;     /* Lapisan redup di belakang modal konfirmasi */
  --z-modal: 410;              /* Dialog konfirmasi hapus/publikasi & modal form */
  --z-lightbox: 500;           /* Lightbox foto galeri dokumentasi */
  --z-toast: 600;              /* Notifikasi status sementara (simpan/kirim pesan) */
  --z-skip-link: 700;          /* Tautan skip-to-content saat fokus keyboard */
}
```

---

## 5. Prinsip UX, State Interaktif, & Aksesibilitas

### 5.1 Navigasi, Sitemap Resmi, & Arsitektur URL
- Menu navigasi utama (header) hanya memuat tautan ke halaman publik yang **benar-benar tersedia dan aktif** sesuai sitemap resmi: **Beranda** (`/`), **Profil** (`/profil`), **Kepengurusan** (`/kepengurusan`), **Berita** (`/berita`), **Agenda** (`/agenda`), **Galeri** (`/galeri`), dan **Kontak** (`/kontak`).
- Dilarang memasang tautan mati (`href="#"`), halaman kosong, atau menu yang belum dibangun tanpa penanda jelas.
- Pada layar mobile, navigasi menggunakan tombol hamburger/menu dengan target sentuh minimal `44x44px`, membuka drawer penuh atau panel samping yang dapat ditutup dengan tombol tutup maupun tombol `Escape`, serta mengembalikan fokus ke tombol pemicu saat ditutup.

#### A. Sitemap Website Publik
| Rute URL | Halaman | Cakupan Utama |
|---|---|---|
| `/` | Beranda | Editorial lead, sorotan berita utama + daftar berita terbaru, agenda mendatang, tautan ke profil dan kepengurusan. |
| `/profil` | Profil Organisasi, Sejarah, Visi dan Misi | Satu halaman terpadu dengan tiga bagian utama yang terhubung melalui daftar isi *anchor links*. |
| `/kepengurusan` | Kepengurusan & Arsip Periode | Struktur kepengurusan aktif (default) serta arsip periode lampau melalui parameter query (`?periode=`). |
| `/berita` | Daftar Berita | Indeks berita, kajian/opini, dan pernyataan sikap beserta filter kategori dan pencarian. |
| `/berita/[slug]` | Detail Artikel | Halaman baca penuh artikel berdasarkan slug unik. |
| `/agenda` | Daftar Agenda | Jadwal kronologis *Agenda Mendatang* dan *Arsip Agenda Selesai*. |
| `/agenda/[slug]` | Detail Agenda | Halaman rincian satu kegiatan agenda berdasarkan slug unik. |
| `/galeri` | Daftar Album Kegiatan | Indeks album dokumentasi kegiatan komisariat. |
| `/galeri/[slug]` | Detail Album | Halaman berisi grid foto dokumentasi (`4:3`) milik satu album beserta *lightbox*. |
| `/kontak` | Kontak & Media Sosial | Alamat sekretariat, jam layanan (jika ada), surel, tautan media sosial resmi, dan formulir kontak wajib. |

#### B. Sitemap Portal Administrator
| Rute URL | Halaman | Kelompok Navigasi Admin |
|---|---|---|
| `/admin/login` | Login Administrator | Halaman autentikasi terpisah (di luar shell sidebar admin). |
| `/admin` | Dashboard | Ringkasan kerja admin (pintasan tugas + daftar draf terbaru). |
| `/admin/artikel` | Pengelolaan Artikel | Kelompok *Publikasi* |
| `/admin/agenda` | Pengelolaan Agenda | Kelompok *Publikasi* |
| `/admin/galeri` | Pengelolaan Album dan Foto | Kelompok *Publikasi* |
| `/admin/kepengurusan` | Pengelolaan Pengurus dan Periode | Kelompok *Kelembagaan* |
| `/admin/pesan` | Pesan Kontak | Kelompok *Operasional & Sistem* |
| `/admin/administrator` | Akun Administrator | Kelompok *Operasional & Sistem* |
| `/admin/log-aktivitas` | Log Aktivitas (*Read-Only*) | Kelompok *Operasional & Sistem* |
| `/admin/pengaturan` | Pengaturan Situs | Kelompok *Operasional & Sistem* |

#### C. Aturan Arsitektur URL & Keamanan Akses
1. **Slug Unik:** Halaman detail artikel (`/berita/[slug]`), detail agenda (`/agenda/[slug]`), dan detail album galeri (`/galeri/[slug]`) wajib menggunakan slug URL yang unik, deskriptif, dan terbaca manusia.
2. **Parameter Periode Kepengurusan:** Arsip kepengurusan lintas periode menggunakan parameter query pada rute yang sama, misalnya `/kepengurusan?periode=2024-2025` (contoh format parameter URL).
3. **Hierarki Wajib Galeri:** Struktur galeri publik wajib mengikuti alur **Album Kegiatan (`/galeri`) -> Detail Album (`/galeri/[slug]`) -> Foto (Grid + Lightbox)**.
4. **Tanpa Halaman Profil Individu Pengurus:** Dilarang membuat halaman detail profil individu pengurus yang tidak memiliki kebutuhan fungsional yang jelas.
5. **Perlindungan Server-Side Admin:** Seluruh halaman portal administrator (`/admin` dan seluruh sub-rutenya selain `/admin/login`) wajib dilindungi autentikasi dan otorisasi di sisi server.

#### D. Halaman Error Sistem (`404` dan `500`)
Ringkasan aturan halaman error sistem (`404` dan `500`) merujuk pada spesifikasi lengkap di **Bagian 6.9**: menggunakan *Light Mode Only*, token palet utama, satu `<h1>` jelas, bahasa Indonesia yang tenang tanpa jargon teknis mentah, serta tautan pemulihan ke Beranda (`/`).

#### E. Struktur Global Header & Footer Publik (Konsisten di Seluruh Halaman Publik)
- **Header Publik (`<header>`):**
  - Memuat identitas resmi organisasi (`HMI Komisariat FISIP Airlangga` berupa lambang resmi bila tersedia atau *wordmark* tipografis `Plus Jakarta Sans`, tertaut ke `/`) dan `<nav aria-label="Navigasi utama">` berisi 7 tautan sitemap publik (`Beranda`, `Profil`, `Kepengurusan`, `Berita`, `Agenda`, `Galeri`, `Kontak`).
  - Halaman aktif ditandai dengan `aria-current="page"`, bobot font `600`, dan garis bawah penanda `2px solid var(--color-brand-primary)`.
  - Pada viewport `< 1024px` (`320px-1023px`, termasuk tablet sempit agar 7 label navigasi bahasa Indonesia tidak berdesakan), menu navigasi diringkas ke tombol pemicu `"Menu"` (`min-height: 44px`, `min-width: 44px`, `aria-expanded`, `aria-controls`) yang membuka drawer di lapisan `--z-drawer` (`310`) dengan latar `--z-drawer-backdrop` (`300`), dapat ditutup dengan tombol tutup maupun `Escape`, dan mengembalikan fokus ke tombol pemicu.
- **Footer Publik (`<footer>`):**
  - Konsisten di seluruh 12 halaman publik, menggunakan blok gelap `--color-brand-primary` (`#023020`), teks `#FFFFFF` dan `#F2F3F0`, serta indikator fokus `--color-focus-ring-on-brand` (`#FFD700`), tanpa pola 4-kolom template kosong.
  - Terdiri atas 3 bagian fungsional:
    1. *Identitas & Kontak Ringkas:* Nama resmi HMI Komisariat FISIP Airlangga, alamat sekretariat resmi (`[DATA RESMI DIPERLUKAN]` bila belum terisi), surel resmi, dan daftar tautan media sosial resmi.
    2. *Navigasi Cepat:* Tautan langsung ke `/profil`, `/kepengurusan`, `/berita`, `/agenda`, `/galeri`, dan `/kontak`.
    3. *Baris Bawah (terpisah garis `1px solid` halus):* Keterangan hak cipta institusi dan satu tautan teks diskrit `"Portal Pengurus"` menuju `/admin/login`.

### 5.2 Semantik & Aksesibilitas Keyboard (WCAG 2.2 AA)
- Struktur dokumen menggunakan landmark semantik HTML5 (`<header>`, `<nav>`, `<main>`, `<article>`, `<footer>`) dengan tepat satu `<h1>` per halaman dan urutan heading berjenjang (`h1` -> `h2` -> `h3` tanpa melompati level).
- Seluruh aksi menggunakan `<button type="button|submit">` dan seluruh perpindahan halaman menggunakan `<a href="...">`. Dilarang memakai `<div onClick>` atau `<span onClick>`.
- Elemen interaktif yang aktif wajib memiliki `cursor: pointer`, sedangkan tombol nonaktif memiliki `cursor: not-allowed` dan atribut `disabled`.
- **Indikator Fokus Wajib Jelas:** Tidak boleh ada `outline: none` tanpa pengganti. Gunakan `:focus-visible` dengan ring tegas `2px solid var(--color-focus-ring-on-light)` (`#008000` di latar terang `#FFFFFF` / `#F2F3F0`) atau `2px solid var(--color-focus-ring-on-brand)` (`#FFD700` ketika focus ring berada di atas blok Deep HMI Green `#023020`, bukan untuk Dark Mode) dengan `outline-offset: 2px`.
- **Target Sentuh & Kepatuhan WCAG 2.2 AA (2.5.8):**
  - Seluruh tombol aksi, tautan navigasi, dan kontrol form di mobile wajib memenuhi standar internal `--touch-target-min` (`2.75rem` / `44 × 44px`, setara WCAG 2.2 AAA 2.5.5) demi kenyamanan sentuhan.
  - Standar minimum regulasi WCAG 2.2 AA kriteria **2.5.8 (Target Size - Minimum)** mensyaratkan target minimal `24 × 24` CSS pixel. Elemen kontekstual berukuran lebih kecil (seperti tautan *inline* dalam paragraf atau kontrol ringkas desktop) hanya diperbolehkan jika memenuhi **pengecualian spasi (*spacing*)**: lingkaran berdiameter `24` CSS pixel yang berpusat pada kotak batas target tidak beririsan dengan target lain maupun dengan lingkaran berdiameter `24` CSS pixel milik target lain yang berukuran di bawah minimum.
- Setiap `<input>`, `<select>`, dan `<textarea>` wajib memiliki `<label>` yang terlihat (bukan mengandalkan placeholder semata).
- Hormati preferensi sistem `prefers-reduced-motion: reduce` dengan menonaktifkan transisi dan animasi non-esensial.

### 5.3 Lima State Wajib Setiap Komponen & Tampilan Data
1. **Hover:** Perubahan warna latar atau garis batas yang jelas menggunakan token interaktif (mis. `--color-btn-primary-bg-hover: #034630`, `--color-link-hover: #006600` disertai garis bawah).
2. **Focus:** Ring `:focus-visible` kontras tinggi `>= 3:1` menggunakan `--color-focus-ring-on-light` atau `--color-focus-ring-on-brand`.
3. **Active / Selected:** Penanda tegas melalui bobot font, garis bawah/samping `2px-3px`, dan warna yang berbeda.
4. **Loading:** Menampilkan keterangan teks yang jelas tentang proses yang berjalan (contoh: `"Memuat daftar agenda..."` atau `"Menyimpan perubahan berita..."`) beserta skeleton terstruktur bila memuat daftar, bukan sekadar ikon berputar tanpa keterangan.
5. **Empty & Error:**
   Wajib membedakan dua kondisi kosong dengan pengumuman `aria-live="polite"` dan tanpa duplikasi kontrol:
   - *Empty State Data Awal:* Menjelaskan mengapa data belum ada dan menyediakan satu tindakan relevan (contoh: `"Belum ada agenda kegiatan yang tercatat. Tambahkan agenda pertama untuk menampilkannya di situs publik."` + tombol `"Tambah Agenda"`). Untuk modul *read-only* atau kotak masuk (**Log Aktivitas**, **Pesan Kontak**), tampilkan keterangan jujur tanpa tombol tambah fiktif.
   - *Hasil Pencarian / Filter Kosong:* Ketika data ada tetapi tidak cocok dengan filter aktif, sebutkan bahwa hasil tidak ditemukan dan tampilkan **satu-satunya** tombol `"Atur Ulang Filter"` (`min-height: var(--touch-target-min)`) di dalam blok *empty state* tersebut (tombol reset di toolbar disembunyikan selama kondisi ini agar tidak terjadi duplikasi kontrol).
   - *Error State:* Menjelaskan kegagalan secara ringkas dan menyediakan tombol coba lagi atau panduan tindakan lanjutan.

### 5.4 Performa & Media
- Setiap `<img>` dan embed media wajib menyertakan dimensi eksplisit (`width` dan `height` atau `aspect-ratio` CSS) agar tata letak tidak bergeser (*Cumulative Layout Shift*) saat halaman dimuat.
- Gambar utama di atas lipatan (*above-the-fold* / hero) dimuat langsung melalui elemen `<img>` dengan `fetchpriority="high"` dan **tidak boleh** diberi `loading="lazy"`. Gunakan `loading="lazy"` hanya untuk gambar galeri atau arsip di bawah lipatan.
- Setiap gambar non-dekoratif wajib memiliki `alt` yang menjelaskan isi dan konteks foto dokumentasi.

### 5.5 Strategi Responsif Tabel, Filter, Pencarian, & Aksi

#### A. Strategi Tabel Lintas Breakpoint & Aksesibilitas Semantik
1. **Desktop (`>= 1024px`):** Menggunakan elemen `<table>` semantik penuh (`<thead>`, `<tbody>`, `<th scope="col">`) di atas `--color-surface-canvas` (`#FFFFFF`) dengan header `--color-surface-paper` (`#F2F3F0`), garis pemisah `1px solid var(--color-border-hairline)`, serta `font-variant-numeric: tabular-nums` untuk angka tanggal, waktu, periode, dan jumlah.
2. **Tablet (`640px - 1023px`):** Menggunakan `<table>` semantik dengan meringkas kolom sekunder agar muat dalam container. Pada tablet sempit (`640px-767px`), *horizontal scrolling* hanya diperbolehkan pada wrapper tabel lokal (`overflow-x: auto`, `tabindex="0"`, `aria-label` deskriptif) disertai batas tepi `1px solid`, tanpa pernah memicu *horizontal overflow* pada halaman (`<body>`).
3. **Mobile (`320px - 639px`) dengan Stacked Editorial Row:**
   - Setiap baris bertransformasi menjadi **Stacked Editorial Row** (daftar bertumpuk berbatas `1px solid var(--color-border-hairline)`, tanpa `box-shadow`, tanpa kartu berulang, dan tanpa *horizontal scrolling*).
   - **Aturan Semantik & Anti-Duplikasi:** Dilarang menggunakan `display: block` pada elemen `<table>`/`<tr>`/`<td>` tanpa verifikasi aksesibilitas karena merusak peran tabel pada *screen reader*. Gunakan struktur daftar alternatif yang semantik (`<ul>`/`<li>` dengan `<dl>`/`<dt>`/`<dd>` atau label teks eksplisit seperti `Status:`, `Kategori:`, `Diperbarui:`). Hanya satu representasi DOM (desktop tabel atau daftar mobile) yang aktif pada satu waktu (representasi nonaktif disembunyikan dengan `display: none` atau `hidden`) agar *screen reader* tidak membaca konten ganda.
   - **Prioritas 3 Lapis Informasi pada Stacked Editorial Row:**
     - *Lapis 1 (Primer, Baris Atas):* **Judul / Nama Utama** (`font-weight: 600`, `--color-ink-primary`) + **Status** (badge `--radius-control` `4px` menggunakan token `--color-status-*`).
     - *Lapis 2 (Sekunder, Baris Tengah):* Maksimal 2 hingga 3 metadata ringkas (`0.875rem`, `--color-ink-muted`, `tabular-nums`) dengan pasangan label dan nilai yang jelas.
     - *Lapis 3 (Zona Aksi, Baris Bawah):* Tombol aksi utama yang terlihat langsung + tombol menu aksi tambahan bila tersedia lebih dari satu aksi sekunder.

#### B. Pola Filter, Pencarian, & Tombol Reset Tunggal
1. **Desktop (`>= 1024px`) & Tablet (`640px - 1023px`):**
   - Toolbar filter disusun di atas tabel/daftar dengan celah `var(--space-3)` (`<input type="search">` berlabel jelas + tombol `"Cari"` + maksimal 2-3 filter `<select>` + tombol `"Atur Ulang Filter"`).
   - Pada rentang tablet sempit (`640px-767px`), toolbar filter **boleh menggunakan `flex-wrap` atau susunan beberapa baris** apabila seluruh kontrol tidak muat dalam satu baris, dengan syarat **tidak menyebabkan *horizontal overflow* dan tidak memperkecil target sentuh** di bawah batas minimum.
2. **Mobile (`320px - 639px`):**
   - Baris 1: Input pencarian (`flex: 1`, `min-height: var(--touch-target-min)`) berdampingan dengan tombol `"Cari"`. **Tombol `"Cari"` wajib memiliki `min-height: 44px` (`var(--touch-target-min)`) serta lebar yang cukup untuk menampilkan teks `"Cari"` secara utuh dengan padding horizontal nyaman** (`padding-inline: var(--space-4)`, bukan `min-width: 44px` yang memotong teks).
   - Baris 2: Filter menggunakan `<select>` native (1-2 filter) atau panel filter lipat ber-`aria-expanded` dengan tombol `"Filter"` (`min-height: 44px`) bila filter berjumlah `>= 3`.
3. **Aturan Tunggal Tombol Reset:**
   - Tampilkan **hanya satu tombol `"Atur Ulang Filter"` yang relevan pada satu waktu**: muncul di toolbar saat filter/pencarian aktif dan hasil `> 0`; berpindah ke dalam blok *empty state* hasil pencarian saat hasil `= 0` (tombol reset toolbar disembunyikan); tidak ditampilkan saat tidak ada filter aktif.

#### C. Adaptasi Aksi Tabel & Pola Keyboard Disclosure Popover
- **Desktop (`>= 1024px`):** Tombol aksi ringkas berjarak aman sesuai WCAG 2.2 AA `2.5.8`, atau diringkas ke popover bila aksi berjumlah `>= 4`.
- **Mobile (`320px - 639px`):** Maksimal **1 tombol aksi utama** terlihat langsung (`min-height: 44px`) + **1 tombol `"Aksi Lainnya"`** (`min-height: 44px`) untuk aksi tambahan. Modul *read-only* (**Log Aktivitas**) tidak memiliki tombol aksi.
- **Pola Navigasi Keyboard Menu `"Aksi Lainnya"` (Pilihan Tunggal: Disclosure Popover dengan Navigasi `Tab`):**
  - Menggunakan pola **Disclosure Popover** berisi daftar elemen `<button type="button">` biasa (bukan custom ARIA `role="menu"`), sehingga konsisten dengan preferensi komponen HTML native.
  - Tombol pemicu `"Aksi Lainnya"` wajib memiliki `aria-expanded` (`true`/`false`) dan `aria-controls` yang menunjuk ke kontainer popover di lapisan `--z-dropdown` (`200`).
  - Saat popover terbuka, tiap tombol aksi di dalamnya memiliki `min-height: 44px`, dinavigasi secara berurutan dengan **`Tab` / `Shift+Tab`**, dan diaktifkan dengan **`Enter` / `Space`**.
  - Menekan **`Escape`** (atau mengklik di luar popover) menutup popover dan **mengembalikan fokus langsung ke tombol pemicu `"Aksi Lainnya"`**.
  - Aksi destruktif (`"Hapus"`) memakai `--color-status-error-text` (`#991B1B`) dan membuka dialog konfirmasi di lapisan `--z-modal` (`410`).

#### D. Pengujian Wajib Viewport `320px–639px`, Keyboard, & Screen Reader
- **Visual & Responsivitas (`320px`, `375px`, `480px`, `639px`):** Memastikan `scrollWidth <= clientWidth` (`0` *horizontal overflow*), judul tidak terjepit menjadi 1-2 kata per baris, seluruh kontrol sentuh mobile memenuhi `min-height: 44px`, tombol `"Cari"` menampilkan label utuh, dan tidak ada duplikasi tombol `"Atur Ulang Filter"`.
- **Aksesibilitas Keyboard & Screen Reader:**
  1. *Tabel Mobile:* Urutan `Tab` logis, hubungan label dan nilai metadata terbaca jelas oleh *screen reader*, serta nol pembacaan ganda antara representasi desktop dan mobile.
  2. *Filter & Pencarian:* Label `<input>` dan `<select>` terbaca, fokus tetap terjaga saat daftar diperbarui, dan perubahan jumlah hasil diumumkan melalui `aria-live="polite"`.
  3. *Menu `"Aksi Lainnya"`:* Status `aria-expanded` terbaca, navigasi `Tab`/`Shift+Tab` dan aktivasi `Enter`/`Space` berjalan lancar, `Escape` menutup popover dan mengembalikan fokus ke tombol pemicu, serta popover tidak terpotong di tepi layar `320px`.
  4. *Empty State:* Pesan kosong data awal dan hasil pencarian kosong diumumkan oleh `aria-live="polite"`, dan tombol tindakan lanjutan dapat dijangkau serta diaktifkan melalui keyboard.

---

## 6. Spesifikasi Halaman & Konteks Website

### 6.1 Beranda (`/`)
1. **Tujuan & Kebutuhan Pengunjung:** Memberikan gambaran menyeluruh dan berwibawa tentang aktivitas intelektual, sikap organisasi, agenda terdekat, serta identitas kelembagaan HMI Komisariat FISIP Universitas Airlangga bagi mahasiswa baru, kader, alumni, dan publik akademik.
2. **Urutan Hierarki Konten (Atas ke Bawah):**
   - *Blok 1: Editorial Lead* menggunakan pola **Tipografis Editorial Adaptif**: tampil sebagai blok tipografis editorial penuh (Judul `<h1>` identitas resmi, pernyataan ringkas karakter komisariat dari sumber resmi, dan dua tautan terarah ke `/profil` dan `/berita`) ketika foto dokumentasi utama belum tersedia, dan otomatis beralih menjadi komposisi asimetris 2 kolom (`7:5`) ketika foto dokumentasi resmi tersedia di CMS.
   - *Blok 2: Sorotan Berita & Dokumentasi* (1 berita utama/*featured* dengan ringkasan lebih panjang dan foto `16:9`, disandingkan dengan 3 hingga 4 judul berita/kajian terbaru berbasis daftar baris tipis berbatas `1px solid var(--color-border-hairline)`).
   - *Blok 3: Agenda Mendatang* (maksimal 3 hingga 4 kegiatan terdekat dengan blok tanggal tabular, judul agenda, waktu, lokasi, dan tautan ke `/agenda`).
   - *Blok 4: Pengantar Kelembagaan & Kepengurusan* (blok kontras `--color-brand-primary` `#023020` atau `--color-surface-paper` `#F2F3F0` yang memperkenalkan struktur periode aktif dan sejarah komisariat, dengan tautan ke `/kepengurusan` dan `/profil`).
   - *Yang Dihindari:* Deretan 4 kartu angka statistik tanpa sumber, bar logo mitra fiktif, bagian testimoni, maupun FAQ generik.
3. **Layout per Breakpoint:**
   - *Desktop (`>= 1024px`):* Editorial Lead tipografis lebar atau asimetris `7:5` (bila ada foto utama); Sorotan Berita 2 kolom asimetris (`7:5`, artikel utama kiri + daftar berita kanan); Agenda dalam daftar horizontal 1 kolom berbatas garis; Pengantar Kelembagaan dalam blok lebar kontainer.
   - *Tablet (`640px - 1023px`):* Editorial Lead 1 kolom penuh; Sorotan Berita artikel utama di atas + daftar berita di bawah; Agenda dan Pengantar Kelembagaan 1 kolom terstruktur.
   - *Mobile (`320px - 639px`):* Seluruh blok bertumpuk 1 kolom dengan jarak vertikal `--space-section-y` (`3rem`) dan `--space-section-y-large` (`4rem`), nol *horizontal overflow*.
4. **Komponen UI:** Tipografi `Plus Jakarta Sans` (`h1` 32px-48px), `Inter` (metadata & daftar), tombol primer (`--color-btn-primary-*`) dan sekunder (`--color-btn-secondary-*`), baris arsip berbatas `1px solid var(--color-border-hairline)`, blok tanggal tabular, gambar hero (`fetchpriority="high"`, tanpa `loading="lazy"`).
5. **Navigasi & CTA:**
   - CTA spesifik pada Editorial Lead: `"Baca Profil & Sejarah"` (`/profil`) dan `"Lihat Berita Terbaru"` (`/berita`).
   - Klik judul berita utama atau item daftar menuju `/berita/[slug]`; tautan `"Lihat Semua Berita"` menuju `/berita`; klik item agenda menuju `/agenda/[slug]`; `"Lihat Semua Agenda"` menuju `/agenda`; `"Struktur Kepengurusan"` menuju `/kepengurusan`.
6. **Interaksi Pengguna:** Hover pada tautan berita/agenda memunculkan garis bawah dan menggeser warna ke `--color-link-hover` (`#006600`); focus ring mengikuti `--color-focus-ring-on-light` atau `--color-focus-ring-on-brand`.
7. **State Data:**
   - *Loading:* Teks `"Memuat sorotan berita dan agenda..."` dengan skeleton proporsional untuk slot berita utama dan daftar agenda.
   - *Empty:* Bila belum ada berita atau agenda terbit, tampilkan pesan jujur di blok terkait (mis. `"Belum ada agenda terdekat yang dijadwalkan."` + tautan `"Lihat Arsip Agenda"` atau `"Hubungi Pengurus"`), tanpa menyisipkan berita/agenda fiktif.
   - *Error:* Blok pesan `--color-status-error-*` pada bagian yang gagal dimuat disertai tombol `"Muat Ulang"`, tanpa merusak bagian statis lainnya.
8. **Kebutuhan Data CMS:** Nama/pernyataan resmi pembuka (`[DATA RESMI DIPERLUKAN]` bila belum tersedia), daftar 4-5 berita terbaru berstatus `Terbit` (judul, slug, kategori, ringkasan, tanggal, foto opsional), 3-4 agenda berstatus `Terjadwal` terdekat, dan label periode kepengurusan aktif.
9. **Aksesibilitas & Responsivitas:** Tepat satu `<h1>`, heading berjenjang (`h1` -> `h2` -> `h3`), seluruh tautan judul menggunakan `<a href>` (bukan `<div onClick>`), setiap gambar memiliki `width`/`height` eksplisit dan `alt` deskriptif, target sentuh tombol CTA `>= 44px` di mobile.

### 6.2 Profil Organisasi, Sejarah, Visi dan Misi (`/profil`)
1. **Tujuan & Kebutuhan Pengunjung:** Menjadi rujukan resmi dan mendalam mengenai jati diri, latar sejarah, serta arah gerak (Visi dan Misi / Khittah) HMI Komisariat FISIP Universitas Airlangga bagi mahasiswa, kader, dan peneliti/alumni.
2. **Urutan Hierarki Konten (Atas ke Bawah):**
   - Header Halaman (`<h1>` `"Profil HMI Komisariat FISIP Universitas Airlangga"` + ringkasan pengantar singkat).
   - Navigasi Daftar Isi (*Anchor Links*): 3 tautan ke `#profil-organisasi`, `#sejarah-organisasi`, dan `#visi-misi`.
   - **Bagian 1 (`#profil-organisasi`):** Profil Organisasi (kedudukan di lingkungan FISIP Universitas Airlangga, karakter organisasi, peran kemahasiswaan).
   - **Bagian 2 (`#sejarah-organisasi`):** Sejarah Organisasi dalam format **esai naratif `Source Serif 4` ber-subjudul periode/tahun** berdasarkan sumber resmi; bila belum lengkap ditandai `[DATA SEJARAH RESMI DIPERLUKAN]`.
   - **Bagian 3 (`#visi-misi`):** Visi dan Misi (pernyataan Visi menonjol dalam blok `#F2F3F0` berbatas kiri/garis tipis + daftar Misi bernomor yang jelas).
   - Blok penutup bertautan ke `/kepengurusan` dan `/kontak`.
3. **Layout per Breakpoint:**
   - *Desktop (`>= 1024px`):* Layout 2 kolom asimetris (`3:9`): daftar isi anchor sticky (`--z-sticky: 100`) di sisi kiri, kolom baca tunggal `Source Serif 4` selebar `--layout-prose-max-width` (`68ch`) di kanan.
   - *Tablet (`640px - 1023px`):* Daftar isi di atas konten, diikuti kolom baca `68ch` terpusat.
   - *Mobile (`320px - 639px`):* 1 kolom penuh; daftar isi anchor tampil sebagai **daftar isi ringkas statis** di bawah judul `<h1>` sebelum Bagian 1 (bukan bar sticky horizontal, agar tidak mempersempit area baca `320px`).
4. **Komponen UI:** Daftar isi anchor dengan penanda aktif (`aria-current="location"`), tipografi baca `Source Serif 4` (`1.0625rem-1.125rem`, `line-height: 1.70`), blok kutipan/Visi `#F2F3F0`, daftar misi bernomor (`<ol>`), dan penanda placeholder resmi `[DATA SEJARAH RESMI DIPERLUKAN]`.
5. **Navigasi & CTA:** Anchor links internal (`#profil-organisasi`, `#sejarah-organisasi`, `#visi-misi`); CTA bawah halaman menuju `"Lihat Struktur Kepengurusan"` (`/kepengurusan`) dan `"Hubungi Komisariat"` (`/kontak`).
6. **Interaksi Pengguna:** Klik anchor menggulir halus (kecuali saat `prefers-reduced-motion: reduce`, langsung melompat) dengan `scroll-margin-top` agar judul bagian tidak tertutup header sticky.
7. **State Data:**
   - *Loading / Error / Empty:* Jika konten diambil dari CMS dan kosong, tampilkan `[DATA RESMI DIPERLUKAN]` secara jujur per bagian yang belum terisi; jika gagal memuat dari CMS, tampilkan `--color-status-error-*` dengan tombol coba lagi.
8. **Kebutuhan Data CMS:** Teks Profil Organisasi, naskah/tonggak Sejarah Organisasi yang terverifikasi, teks Visi, daftar poin Misi, dan tanggal pembaruan terakhir (jika dicatat).
9. **Aksesibilitas & Responsivitas:** Satu `<h1>`, tiap bagian memakai `<h2>` ber-`id` unik, fokus berpindah atau tetap terjaga saat klik anchor, `scroll-padding-top` mencegah *Focus Not Obscured* (WCAG 2.4.11), tautan anchor mobile memenuhi `min-height: 44px`.

### 6.3 Struktur Kepengurusan dan Arsip Periode (`/kepengurusan`)
1. **Tujuan & Kebutuhan Pengunjung:** Memungkinkan publik, kader, dan instansi mitra melihat susunan pengurus aktif saat ini sekaligus menelusuri arsip kepengurusan lintas periode secara transparan.
2. **Urutan Hierarki Konten (Atas ke Bawah):**
   - Header Halaman (`<h1>` `"Struktur Kepengurusan"` + keterangan periode aktif atau arsip yang sedang dilihat + indikator status periode: `Periode Aktif` atau `Arsip Periode`).
   - Kontrol Pemilih Periode (`"Pilih Periode"`) + filter opsional `Bidang/Departemen` bila daftar panjang.
   - **Kelompok 1: Pengurus Harian** (Ketua Umum, Sekretaris Umum, Bendahara Umum, dan unsur harian sesuai struktur resmi periode tersebut).
   - **Kelompok 2: Bidang / Departemen** (dikelompokkan per nama bidang/departemen, dengan Ketua Bidang di posisi pertama diikuti anggota bidang sesuai `urutan tampil`).
3. **Layout per Breakpoint:**
   - *Periode dengan Foto Resmi (`3:4`):* Grid pengurus menggunakan foto rasio tetap `3:4` (`--radius-media: 2px`), dengan hierarki Pengurus Harian terpisah di atas kelompok Bidang; jumlah kolom ditetapkan **`3` kolom pada desktop (`>= 1024px`)**, **`2` kolom pada tablet (`640px-1023px`)**, dan **`1` kolom pada mobile (`320px-639px`)** agar nama lengkap dan jabatan panjang tetap terbaca lega.
   - *Arsip Periode Tanpa Foto:* Mengikuti pola **Daftar Indeks Arsip Pengurus** (tabel semantik di `>= 640px`, *Stacked Editorial Row* di `320px-639px`) berisi kolom `Nama Lengkap`, `Jabatan`, `Kelompok/Bidang` sehingga periode historis tanpa foto tidak menampilkan puluhan kotak inisial kosong.
4. **Komponen UI:** Pemilih `"Pilih Periode"` (mobile `320px-639px`: `<select>`; desktop `>= 640px`: tab non-kapsul bila `<= 5` periode atau `<select>` bila `> 5`), badge status `Periode Aktif` / `Arsip` (`--radius-control: 4px`), kartu/item profil polos tanpa shadow (foto `3:4` + nama + jabatan, atau fallback inisial `#023020` di atas `#F2F3F0` bila hanya sebagian pengurus yang belum berfoto), serta daftar arsip teks.
5. **Navigasi & CTA:** Memilih periode memperbarui parameter URL `/kepengurusan?periode=<rentang-periode>` (contoh format: `/kepengurusan?periode=2024-2025`). **Tidak ada tautan ke halaman detail profil individu pengurus.** Tautan keluar di bawah halaman mengarah ke `/profil` dan `/kontak`.
6. **Interaksi Pengguna:** Mengganti periode memuat data periode terpilih tanpa berpindah ke halaman lain, mengumumkan perubahan periode melalui `aria-live="polite"` (mis. `"Menampilkan struktur kepengurusan periode 2024-2025"`).
7. **State Data:**
   - *Loading:* `"Memuat struktur kepengurusan..."` beserta skeleton sesuai jumlah baris/grid standar.
   - *Empty:* Jika periode belum memiliki data pengurus atau parameter `?periode=` tidak ditemukan, tampilkan pesan jujur (mis. `"Data pengurus untuk periode ini belum tersedia."` + tombol kembali ke periode aktif).
   - *Error:* Pesan galat dengan tombol `"Coba Lagi"`.
8. **Kebutuhan Data CMS:** Daftar `Periode` (rentang tahun, status aktif/arsip, mode foto/tanpa foto) dan daftar `Pengurus` (nama lengkap, jabatan, kategori Harian/Bidang, nama bidang, urutan tampil, foto `3:4` opsional).
9. **Aksesibilitas & Responsivitas:** `<label>` eksplisit pada `"Pilih Periode"`, `alt` foto berupa `"Foto [Nama Lengkap], [Jabatan]"` (atau `aria-hidden="true"` pada inisial dekoratif bila nama sudah tertulis di teks), kontrol pemilih memenuhi `min-height: 44px` di mobile.

### 6.4 Berita dan Detail Artikel (`/berita` & `/berita/[slug]`)

#### 6.4.1 Daftar Berita (`/berita`)
1. **Tujuan & Kebutuhan Pengunjung:** Menyediakan indeks publikasi kegiatan, kajian, opini kader, dan pernyataan sikap resmi komisariat yang mudah dicari dan dipilah berdasarkan kategori.
2. **Urutan Hierarki Konten (Atas ke Bawah):**
   - Header Halaman (`<h1>` `"Berita & Kajian"` + deskripsi singkat).
   - Toolbar Pencarian & Filter (sesuai Bagian 5.5.B: `<input type="search">`, tombol `"Cari"`, filter `Kategori`, dan aturan tunggal `"Atur Ulang Filter"`).
   - **Artikel Unggulan (*Featured*):** Artikel terbaru yang ditonjolkan (tampil di halaman 1 saat filter/pencarian tidak aktif) dengan foto `16:9` (bila tersedia), kategori, judul, ringkasan 2-3 baris, tanggal terbit, dan penulis/bidang.
   - **Daftar Artikel Lainnya:** Disusun berurutan kronologis terbaru sebagai **grid editorial 2 kolom pada desktop dan tablet** (berubah menjadi **1 kolom** pada mobile `320px-639px`), dengan batas garis tipis bawah (`1px solid var(--color-border-hairline)`), tanpa `box-shadow`, dan slot gambar `16:9` opsional.
   - **Navigasi Halaman (*Pagination*):** Menggunakan **pagination bernomor klasik berbasis URL `?page=`** di bawah daftar artikel.
3. **Layout per Breakpoint:**
   - *Desktop (`>= 1024px`):* Toolbar 1 baris; Artikel Unggulan 2 kolom asimetris (`7:5` foto + teks); Daftar Artikel grid editorial 2 kolom; Pagination bernomor terpusat/rata kiri.
   - *Tablet (`640px - 1023px`):* Toolbar dengan `flex-wrap` aman (`640px-767px`); Artikel Unggulan 1 kolom penuh; Daftar Artikel grid 2 kolom.
   - *Mobile (`320px - 639px`):* Toolbar bertumpuk (`5.5.B`), Artikel Unggulan 1 kolom, Daftar Artikel 1 kolom baris berbatas `1px solid var(--color-border-hairline)`.
4. **Komponen UI:** Toolbar pencarian + `<select>` kategori, blok artikel unggulan, item daftar artikel tanpa shadow, dan komponen **Pagination** bernomor (`<nav aria-label="Navigasi halaman berita">`).
5. **Navigasi & CTA:** Klik judul artikel menuju `/berita/[slug]`; tombol pagination berpindah ke `/berita?page=2` (serta mempertahankan query `?kategori=` dan `?q=`).
6. **Interaksi Pengguna:** Submit pencarian atau ganti kategori mengatur ulang ke halaman 1, mengumumkan jumlah hasil lewat `aria-live="polite"`, dan menampilkan satu tombol `"Atur Ulang Filter"` sesuai aturan tunggal `5.5.B`.
7. **State Data:**
   - *Loading:* `"Memuat daftar berita..."` dengan skeleton proporsional.
   - *Empty Data Awal:* `"Belum ada berita atau kajian yang diterbitkan."`
   - *Hasil Filter Kosong:* `"Tidak ada artikel yang cocok dengan kata kunci atau kategori yang dipilih."` + tombol tunggal `"Atur Ulang Filter"`.
   - *Error:* Pesan `--color-status-error-*` + tombol `"Muat Ulang"`.
8. **Kebutuhan Data CMS:** Daftar artikel berstatus `Terbit` (`judul`, `slug`, `kategori`, `ringkasan`, `tanggal_terbit`, `penulis/bidang`, `gambar_utama_url` opsional, `gambar_alt`, `is_featured` opsional), total item untuk pagination.
9. **Aksesibilitas & Responsivitas:** Seluruh item artikel ditautkan lewat `<a href>` pada judul (bukan pembungkus `div onClick`), tiap item pagination memiliki `aria-current="page"` pada halaman aktif dan ukuran aman di mobile (`min-height: 44px`).

#### 6.4.2 Detail Artikel (`/berita/[slug]`)
1. **Tujuan & Kebutuhan Pengunjung:** Memberikan pengalaman membaca artikel, esai kajian, dan rilis sikap yang nyaman, fokus, dan mudah diverifikasi sumber/tanggalnya.
2. **Urutan Hierarki Konten (Atas ke Bawah):**
   - **Breadcrumb:** `Beranda / Berita / [Kategori atau Judul Singkat]`.
   - **Header Artikel:** Label kategori (teks bermakna, bukan pill dekoratif), judul `<h1>` (`Plus Jakarta Sans`), metadata (`Penulis / Bidang` dan `Tanggal Terbit` tabular).
   - **Gambar Utama (bila ada):** Foto rasio `16:9` ber-dimensi eksplisit (`fetchpriority="high"`, tanpa `loading="lazy"`) disertai `<figcaption>` deskriptif.
   - **Badan Artikel (`<article>`):** Tipografi `Source Serif 4` (`1.0625rem-1.125rem`, `line-height: 1.70`, lebar `68ch`) mencakup styling terstandar untuk subjudul `<h2>`/`<h3>`, paragraf, tautan inline (`--color-link-default`), kutipan (`<blockquote>` berlatar `--color-surface-paper` dan garis kiri `3px solid --color-brand-primary`), daftar bernomor/poin (`<ol>`, `<ul>`), serta gambar sisipan + caption.
   - **Footer Artikel & Navigasi Kembali:** Tautan `"Kembali ke Daftar Berita"` (`/berita`), tombol opsional `"Salin Tautan Artikel"` (umpan balik teks `"Tautan disalin"` via `aria-live="polite"`), dan maksimal 2-3 tautan artikel terkait/terbaru lainnya di kategori sejenis (bila tersedia di CMS).
3. **Layout per Breakpoint:**
   - *Desktop & Tablet (`>= 640px`):* Kolom tunggal terukur `--layout-prose-max-width` (`68ch`) terpusat di dalam container (`gambar utama` dapat sedikit lebih lebar hingga `840px` atau sejajar `68ch`).
   - *Mobile (`320px - 639px`):* Kolom penuh dengan padding `--container-padding-x` (`16px`), gambar `100%` lebar konten, tabel/gambar sisipan tidak menyebabkan *horizontal overflow*.
4. **Komponen UI:** Breadcrumb `<ol>`, header editorial, `<figure>` + `<figcaption>`, prose tipografi `Source Serif 4`, `<blockquote>`, tombol salin tautan sekunder, daftar tautan artikel terkait berbasis baris tipis.
5. **Navigasi & CTA:** Breadcrumb ke `/` dan `/berita`; tautan kembali ke `/berita`; tautan ke artikel terkait (`/berita/[slug-lain]`).
6. **Interaksi Pengguna:** Klik `"Salin Tautan Artikel"` menyalin URL dan menampilkan status konfirmasi teks sementara (`role="status"`).
7. **State Data:**
   - *Loading:* `"Memuat artikel..."`.
   - *Not Found (`404`):* Jika `slug` tidak ada atau artikel masih berstatus `Draf`, arahkan ke halaman `404` (`Bagian 6.9`).
   - *Error:* Pesan galat dengan tombol `"Muat Ulang"` dan tautan kembali ke `/berita`.
8. **Kebutuhan Data CMS:** `judul`, `slug`, `kategori`, `penulis_atau_bidang`, `tanggal_terbit`, `isi_artikel` (terstruktur HTML/rich text aman), `gambar_utama`, `gambar_alt`, `gambar_caption`, daftar 2-3 artikel terkait opsional.
9. **Aksesibilitas & Responsivitas:** Menggunakan `<article>`, satu `<h1>`, heading internal artikel dimulai dari `<h2>` (tidak melompati level), tautan internal dalam teks memenuhi kontras `>= 4.5:1` (`#008000` dengan garis bawah agar tidak mengandalkan warna saja).

### 6.5 Agenda dan Detail Agenda (`/agenda` & `/agenda/[slug]`)

#### 6.5.1 Daftar Agenda (`/agenda`)
1. **Tujuan & Kebutuhan Pengunjung:** Menyajikan jadwal kegiatan komisariat secara kronologis agar kader dan mahasiswa FISIP Unair mudah mengetahui agenda yang akan datang serta melihat rekam kegiatan yang telah terlaksana.
2. **Urutan Hierarki Konten (Atas ke Bawah):**
   - Header Halaman (`<h1>` `"Agenda Kegiatan"` + deskripsi singkat).
   - Toolbar Filter & Pencarian (`5.5.B`): Pencarian nama kegiatan, filter `Status` (`Semua`, `Terjadwal`, `Selesai`, `Dibatalkan`) dan/atau `Bidang Penyelenggara`, serta aturan tunggal `"Atur Ulang Filter"`.
   - **Bagian 1: Agenda Mendatang** (diurutkan dari tanggal paling dekat; format baris kronologis berbatas `1px solid var(--color-border-hairline)`).
   - **Bagian 2: Arsip Agenda Selesai** (diurutkan dari yang paling baru selesai, dilengkapi pagination bila data banyak).
3. **Layout per Breakpoint:**
   - *Desktop & Tablet (`>= 640px`):* Setiap item berupa baris horizontal terstruktur 3 zona: blok tanggal menonjol di kiri (`tabular-nums`), informasi utama di tengah (`Nama Kegiatan` tertaut ke `/agenda/[slug]`, `Waktu`, `Tempat/Platform`, `Bidang Penyelenggara`), dan `Status` + tautan `"Lihat Detail"` di kanan.
   - *Mobile (`320px - 639px`):* Mengikuti pola *Stacked Editorial Row* (`5.5.A`) tanpa kartu ber-shadow: baris atas `Nama Kegiatan` + `Status`; baris tengah `Tanggal & Waktu` (`tabular-nums`), `Tempat/Platform`, `Bidang`; baris bawah tautan `"Lihat Detail"` (`min-height: 44px`).
4. **Komponen UI:** Toolbar pencarian/filter (`5.5.B`), baris agenda kronologis dengan blok tanggal tabular, badge status (`Terjadwal` / `Berlangsung`: `--color-status-success-*`; `Selesai`: netral `#F2F3F0` + `#181A18`; `Dibatalkan`: `--color-status-error-*`), pagination arsip.
5. **Navigasi & CTA:** Klik nama kegiatan atau `"Lihat Detail"` menuju `/agenda/[slug]`.
6. **Interaksi Pengguna:** Penyaringan memperbarui daftar dan mengumumkan jumlah agenda lewat `aria-live="polite"`.
7. **State Data:**
   - *Loading:* `"Memuat jadwal agenda..."`.
   - *Empty Agenda Mendatang:* `"Belum ada agenda mendatang yang dijadwalkan saat ini."` (tetap tampilkan Arsip Agenda Selesai bila ada).
   - *Hasil Filter Kosong:* `"Tidak ada agenda yang sesuai dengan filter yang dipilih."` + tombol tunggal `"Atur Ulang Filter"`.
   - *Error:* Pesan galat + tombol `"Muat Ulang"`.
8. **Kebutuhan Data CMS:** Daftar agenda (`nama_kegiatan`, `slug`, `tanggal_mulai`, `tanggal_selesai` opsional, `waktu`, `lokasi_atau_platform`, `bidang_penyelenggara`, `status`).
9. **Aksesibilitas & Responsivitas:** Setiap item memakai `<a href="/agenda/[slug]">` yang deskriptif, status memakai teks label eksplisit (bukan warna saja), nol *horizontal overflow* pada `320px-639px`.

#### 6.5.2 Detail Agenda (`/agenda/[slug]`)
1. **Tujuan & Kebutuhan Pengunjung:** Menyediakan informasi lengkap satu kegiatan agar calon peserta atau kader mengetahui detail acara, penyelenggara, waktu, lokasi/tautan pertemuan, serta prosedur pendaftaran apabila kegiatan terbuka untuk pendaftaran.
2. **Urutan Hierarki Konten (Atas ke Bawah):**
   - **Breadcrumb:** `Beranda / Agenda / [Nama Kegiatan]`.
   - **Header Kegiatan:** Badge `Status` (`Terjadwal` / `Selesai` / `Dibatalkan`), judul `<h1>` (`Plus Jakarta Sans`), dan nama `Bidang Penyelenggara`.
   - **Panel Ringkasan Informasi Kegiatan (Kotak Terstruktur `#F2F3F0`, tanpa shadow):**
     - `Tanggal` (`tabular-nums`)
     - `Waktu` (`tabular-nums`, mis. `WIB`)
     - `Lokasi / Platform` (alamat ruang fisik atau nama platform daring)
     - `Penyelenggara` (`Bidang / Departemen` terkait)
     - `Sasaran Peserta` (bila dicantumkan resmi)
   - **Deskripsi Lengkap Kegiatan:** Teks naratif (`Source Serif 4` atau `Inter`, maks `68ch`) menjelaskan latar/tujuan acara, susunan ringkas atau narasumber (hanya bila data resmi tersedia).
   - **Blok Pendaftaran / Aksi (Kondisional):** Hanya tampil apabila `tautan_pendaftaran` resmi atau `kontak_narahubung` resmi tersedia di CMS dan status agenda masih `Terjadwal`. Jika tidak ada pendaftaran (mis. rapat internal atau acara telah `Selesai`/`Dibatalkan`), blok ini **tidak ditampilkan** (atau menampilkan keterangan status `"Pendaftaran ditutup karena kegiatan telah selesai"` / `"Kegiatan dibatalkan"` bila relevan).
   - **Navigasi Kembali:** Tautan `"Kembali ke Daftar Agenda"` (`/agenda`).
3. **Layout per Breakpoint:**
   - *Desktop (`>= 1024px`):* Layout 2 kolom (`8:4`): Deskripsi kegiatan di kolom kiri (`68ch`), Panel Ringkasan Informasi + blok Pendaftaran di kolom kanan berlatar `#F2F3F0`.
   - *Tablet (`640px - 1023px`) & Mobile (`320px - 639px`):* Panel Ringkasan Informasi + Pendaftaran tampil lebih dulu di atas Deskripsi agar detail waktu dan tempat langsung terbaca tanpa scroll panjang.
4. **Komponen UI:** Breadcrumb, badge status (`--color-status-*`), panel metadata berlatar `--color-surface-paper` dengan `<dl>`/`<dt>`/`<dd>`, tombol primer eksternal/aksi pendaftaran (`min-height: 44px`), tautan sekunder kembali ke `/agenda`.
5. **Navigasi & CTA:** Breadcrumb ke `/` dan `/agenda`; tombol pendaftaran resmi (bila ada tautan eksternal resmi, beri keterangan aksesibel mis. `"Daftar Kegiatan (membuka tautan pendaftaran)"`); tautan kembali ke `/agenda`.
6. **Interaksi Pengguna:** Seluruh informasi dibaca langsung; tombol pendaftaran hanya aktif bila tautan pendaftaran resmi tersedia dan kegiatan berstatus `Terjadwal`.
7. **State Data:**
   - *Loading:* `"Memuat rincian agenda..."`.
   - *Not Found (`404`):* Bila `slug` tidak ditemukan, tampilkan halaman `404` (`Bagian 6.9`).
   - *Error:* Pesan galat + tombol `"Muat Ulang"` dan tautan kembali ke `/agenda`.
8. **Kebutuhan Data CMS:** `nama_kegiatan`, `slug`, `status`, `tanggal`, `waktu`, `lokasi_atau_platform`, `bidang_penyelenggara`, `deskripsi`, `sasaran_peserta` (opsional), `tautan_pendaftaran` (opsional), `catatan_perubahan` (opsional bila dibatalkan/diubah).
9. **Aksesibilitas & Responsivitas:** Daftar metadata memakai `<dl>`/`<dt>`/`<dd>` untuk kejelasan *screen reader*, satu `<h1>`, tidak ada tombol pendaftaran palsu jika data pendaftaran tidak ada.

### 6.6 Galeri Album dan Detail Foto (`/galeri` & `/galeri/[slug]`)

#### 6.6.1 Daftar Album Galeri (`/galeri`)
1. **Tujuan & Kebutuhan Pengunjung:** Menampilkan arsip dokumentasi visual kegiatan komisariat yang terkelompok rapi per kegiatan sehingga pengunjung mudah menelusuri dokumentasi berdasarkan acara atau periode.
2. **Urutan Hierarki Konten (Atas ke Bawah):**
   - Header Halaman (`<h1>` `"Galeri Dokumentasi"` + deskripsi singkat).
   - Toolbar Filter & Pencarian (`5.5.B`): Pencarian judul album + filter `Periode` (`<select>`) + aturan tunggal `"Atur Ulang Filter"`.
   - **Grid Album Kegiatan:** Setiap album menampilkan foto sampul (`aspect-ratio: 4:3`, `--radius-media: 2px`), judul album/kegiatan, tanggal atau periode kegiatan, serta jumlah foto riil di dalam album.
   - Pagination (bila jumlah album melampaui batas per halaman).
3. **Layout per Breakpoint:**
   - *Desktop (`>= 1024px`):* Grid 3 kolom (`gap: var(--layout-grid-gap)`).
   - *Tablet (`640px - 1023px`):* Grid 2 kolom.
   - *Mobile (`320px - 639px`):* 1 kolom penuh.
4. **Komponen UI:** Toolbar pencarian/filter, item album datar tanpa `box-shadow` (foto `4:3` + teks di bawahnya dengan garis pemisah tipis atau latar `#FFFFFF`), pagination.
5. **Navigasi & CTA:** Klik sampul atau judul album (`<a href="/galeri/[slug]">`) menuju ke Detail Album (`/galeri/[slug]`).
6. **Interaksi Pengguna:** Filter periode/pencarian memperbarui grid album dan mengumumkan jumlah hasil melalui `aria-live="polite"`.
7. **State Data:**
   - *Loading:* `"Memuat daftar album galeri..."` dengan placeholder kotak rasio `4:3`.
   - *Empty Data Awal:* `"Belum ada album dokumentasi kegiatan yang dipublikasikan."`
   - *Hasil Filter Kosong:* `"Tidak ada album yang cocok dengan pencarian atau periode yang dipilih."` + tombol tunggal `"Atur Ulang Filter"`.
   - *Error:* Pesan galat + tombol `"Muat Ulang"`.
8. **Kebutuhan Data CMS:** Daftar album berstatus `Tampil` (`judul_album`, `slug`, `tanggal_kegiatan`, `periode`, `foto_sampul_url`, `foto_sampul_alt`, `jumlah_foto` riil yang dihitung dari basis data).
9. **Aksesibilitas & Responsivitas:** Seluruh gambar sampul wajib memiliki `width`/`height` atau `aspect-ratio: 4 / 3` dan `loading="lazy"` di bawah lipatan, serta `alt` deskriptif.

#### 6.6.2 Detail Album dan Foto (`/galeri/[slug]`)
1. **Tujuan & Kebutuhan Pengunjung:** Menampilkan seluruh foto dokumentasi dari satu kegiatan tertentu dan menyediakan tampilan pembesaran (*lightbox*) yang nyaman di desktop maupun ponsel.
2. **Urutan Hierarki Konten (Atas ke Bawah):**
   - **Breadcrumb:** `Beranda / Galeri / [Nama Album]`.
   - **Header Album:** Judul `<h1>` (`Plus Jakarta Sans`), metadata (`Tanggal Kegiatan`, `Periode`, `Jumlah Foto` riil), dan deskripsi singkat album (bila ada).
   - **Grid Foto Dokumentasi:** Kumpulan foto rasio terkunci `4:3` (`--radius-media: 2px`), masing-masing disertai `<figcaption>` singkat.
   - **Navigasi Kembali:** Tautan `"Kembali ke Daftar Album"` (`/galeri`).
   - **Lightbox Foto (Overlay Modal di lapisan `--z-lightbox: 500`):** Terbuka saat salah satu foto diklik.
3. **Layout per Breakpoint:**
   - *Desktop (`>= 1024px`):* Grid 3 kolom; Lightbox menampilkan foto beresolusi penuh terpusat, tombol tutup di kanan atas, tombol `"Sebelumnya"` & `"Berikutnya"` di sisi kiri/kanan, serta caption & indeks foto (mis. `3 / 12`) di bawah foto.
   - *Tablet (`640px - 1023px`):* Grid 2 kolom.
   - *Mobile (`320px - 639px`):* Grid 1 kolom (atau 2 kolom untuk foto tanpa caption panjang hanya bila caption dipersingkat; rekomendasi default 1 kolom agar caption terbaca nyaman pada `320px`). Di dalam Lightbox mobile, tombol `"Sebelumnya"`, `"Berikutnya"`, dan `"Tutup"` berjajar rapi di bilah kontrol dengan ukuran minimal `44×44px` (`--touch-target-min`) agar tidak menutupi foto.
4. **Komponen UI:** Breadcrumb, header metadata, grid `<figure>` dengan pemicu `<button type="button">` (pembungkus gambar yang dapat difokuskan keyboard, bukan `<div onClick>`), dan dialog Lightbox.
5. **Navigasi & CTA:** Breadcrumb ke `/` dan `/galeri`; tombol buka lightbox per foto; tautan kembali ke `/galeri`.
6. **Interaksi, Keyboard, & Aksesibilitas Lightbox (Wajib):**
   - Pemicu tiap foto adalah `<button type="button" aria-label="Perbesar foto: [caption/alt]">`.
   - Lightbox menggunakan `role="dialog"`, `aria-modal="true"`, `aria-label="Penampil foto dokumentasi"`, dan menerapkan **focus trap** (`Tab` / `Shift+Tab` berputar di dalam tombol `"Tutup"`, `"Sebelumnya"`, dan `"Berikutnya"`).
   - Saat terbuka, fokus otomatis berpindah ke tombol `"Tutup"` atau wadah dialog.
   - Mendukung **`Escape`** untuk menutup, **`ArrowLeft`** untuk foto sebelumnya, **`ArrowRight`** untuk foto berikutnya, dan usap horizontal (*swipe*) opsional di layar sentuh tanpa mematikan tombol kontrol `44×44px`.
   - Saat Lightbox ditutup, **fokus wajib kembali ke tombol thumbnail foto yang terakhir dibuka**.
   - Gulir halaman di belakang Lightbox dikunci saat Lightbox terbuka.
7. **State Data:**
   - *Loading:* `"Memuat foto album..."` beserta placeholder `4:3`.
   - *Empty (Album Tanpa Foto):* `"Album ini belum memiliki foto yang diunggah."` + tautan kembali ke `/galeri`.
   - *Not Found (`404`):* Bila `slug` album tidak ditemukan, arahkan ke `404`.
   - *Error:* Pesan galat + tombol `"Muat Ulang"`.
8. **Kebutuhan Data CMS:** `judul_album`, `slug`, `tanggal_kegiatan`, `periode`, `deskripsi` (opsional), dan daftar foto (`url_thumbnail`, `url_penuh`, `alt`, `caption`, `urutan`).
9. **Aksesibilitas & Responsivitas:** Semua foto memiliki dimensi eksplisit `4:3`, caption di dalam Lightbox tetap terbaca kontras tinggi di atas latar gelap `#181A18` atau kotak terang di bawah foto, serta bebas *horizontal overflow* di `320px`.

### 6.7 Kontak (`/kontak`)
1. **Tujuan & Kebutuhan Pengunjung:** Memberikan akses informasi kontak resmi organisasi dan menyediakan jalur pengiriman pesan langsung kepada pengurus bagi mahasiswa, kader, alumni, mitra kampus, dan masyarakat.
2. **Urutan Hierarki Konten (Atas ke Bawah):**
   - Header Halaman (`<h1>` `"Kontak & Sekretariat"` + pengantar singkat).
   - **Blok Informasi Resmi Komisariat:** Alamat sekretariat resmi (`[DATA RESMI DIPERLUKAN]` bila belum diserahkan), jam operasional atau waktu layanan pengurus (jika ada), alamat surel resmi, tautan media sosial resmi HMI Komisariat FISIP Unair, serta alamat teks lengkap disertai tautan eksternal `"Buka Lokasi di Peta"` (tanpa embed iframe peta pihak ketiga).
   - **Blok Formulir Kontak Wajib:** Judul `<h2>` `"Kirim Pesan kepada Pengurus"`, keterangan singkat bidang bertanda wajib (`*`), kolom formulir (`Nama Lengkap`, `Alamat Surel`, `Subjek`, `Isi Pesan`), dan tombol primer `"Kirim Pesan"`.
3. **Layout per Breakpoint:**
   - *Desktop (`>= 1024px`):* Layout 2 kolom asimetris (`5:7`): Informasi Resmi Komisariat di kolom kiri (berlatar `--color-surface-paper` `#F2F3F0` dengan batas `1px solid var(--color-border-hairline)`), Formulir Kontak Wajib di kolom kanan (`#FFFFFF`).
   - *Tablet (`640px - 1023px`) & Mobile (`320px - 639px`):* Bertumpuk 1 kolom penuh: Informasi Resmi di atas, Formulir Kontak di bawah, input dan tombol memenuhi `min-height: 44px` (`--touch-target-min`) dengan ruang bawah yang cukup agar input tidak tertutup keyboard virtual ponsel.
4. **Komponen UI:** Daftar info kontak `<dl>`/`<dt>`/`<dd>`, tautan eksternal surel (`mailto:`), media sosial resmi, dan tautan peta eksternal, `<form>` semantik dengan `<label>` terlihat untuk setiap field, input berbatas `--color-border-control` (`#757A75`), blok status pesan `--color-status-success-*` / `--color-status-error-*`, tombol `"Kirim Pesan"` (`--color-btn-primary-*`).
5. **Navigasi & CTA:** Tautan keluar ke media sosial resmi, peta eksternal, dan `mailto:` surel resmi; tombol submit `"Kirim Pesan"` mengirim data ke endpoint CMS (tersimpan ke modul admin `/admin/pesan`).
6. **Interaksi & Validasi Per Kolom:**
   - Validasi dilakukan saat submit (dan saat *blur* setelah input tersentuh) untuk tiap kolom wajib (`Nama Lengkap`, `Alamat Surel` format valid, `Subjek`, `Isi Pesan`).
   - Kolom tidak valid diberi `aria-invalid="true"`, border `--color-status-error-border` (`#B91C1C`), dan pesan galat spesifik tepat di bawah field terkait yang ditautkan via `aria-describedby` (contoh format field tetap netral seperti `nama@email.com`, bukan nama fiktif).
7. **State Data:**
   - *Loading (Saat Mengirim):* Tombol submit berubah menjadi `"Mengirim pesan..."` dalam keadaan `disabled` agar mencegah kirim ganda.
   - *Success:* Menampilkan banner `--color-status-success-*` (`role="status"`, `aria-live="polite"`) berisi `"Pesan Anda telah terkirim kepada pengurus HMI Komisariat FISIP Unair."` dan mengosongkan formulir.
   - *Error Pengiriman:* Menampilkan banner `--color-status-error-*` (`role="alert"`) yang menjelaskan kegagalan pengiriman dan **mempertahankan seluruh teks yang sudah diketik pengguna** agar tidak perlu menulis ulang.
8. **Kebutuhan Data CMS:** `alamat_sekretariat`, `jam_layanan` (opsional), `surel_resmi`, `tautan_peta` (opsional), serta `daftar_media_sosial` (nama platform + URL resmi).
9. **Aksesibilitas & Responsivitas:** Setiap field wajib memiliki `<label for>` eksplisit, pesan error terhubung lewat `aria-describedby`, fokus diarahkan ke field galat pertama atau ringkasan error saat submit gagal, dan nol *horizontal overflow* di `320px`.

### 6.8 Portal Administrator (`/admin/*`): Spesifikasi Lengkap (P0.4.3)
Portal administrator dirancang khusus untuk pengurus Komisariat yang nonteknis agar pembaruan konten cepat, aman, dan konsisten dengan standar Light Mode editorial. Seluruh rute selain `/admin/login` wajib dilindungi autentikasi dan otorisasi di sisi server dengan **model peran tunggal (`Administrator`)**, yaitu setiap akun aktif memiliki hak akses penuh yang setara.

#### 6.8.1 Kerangka Global Admin (*Topbar*, *Sidebar*, & Proteksi Sesi)
- **Topbar Admin (`<header>`):** Menampilkan tombol pemicu sidebar drawer pada `< 1024px` (`44×44px`, `aria-expanded`, `aria-controls`, menutup dengan `Escape` dan mengembalikan fokus), judul modul aktif, tautan `"Lihat Situs Publik"` (`/`), nama administrator yang sedang masuk, dan tombol `"Keluar"` (*Logout* melalui permintaan aman ke server).
- **Navigasi Sidebar Terstruktur:** Dikelompokkan menjadi 4 bagian sesuai sitemap resmi P0.4.1:
  1. *Ringkasan:* Dashboard (`/admin`)
  2. *Publikasi:* Artikel (`/admin/artikel`), Agenda (`/admin/agenda`), Galeri (`/admin/galeri`)
  3. *Kelembagaan:* Pengurus & Periode (`/admin/kepengurusan`)
  4. *Operasional & Sistem:* Pesan Kontak (`/admin/pesan`), Akun Administrator (`/admin/administrator`), Log Aktivitas (`/admin/log-aktivitas`), Pengaturan Situs (`/admin/pengaturan`)
  - Item aktif ditandai `aria-current="page"`, latar `#F2F3F0` atau blok tegas `#023020` teks `#FFFFFF`, tombol collapse desktop ber-`aria-expanded`.
- **Penanganan Sesi Kedaluwarsa:** Apabila sesi berakhir saat pengurus menyunting formulir, aksi simpan mengembalikan notifikasi `--color-status-warning-*` / `--color-status-error-*` dan mempertahankan atau menyimpan sementara draf input lokal (jika memungkinkan) sebelum mengarahkan ulang ke `/admin/login`, agar naskah tidak hilang tiba-tiba.
- **Dialog Konfirmasi Destruktif (Bersama):** Seluruh aksi penghapusan (`Artikel`, `Agenda`, `Periode`, `Pengurus`, `Album`, `Foto`, `Pesan`) wajib membuka modal konfirmasi pada `--z-modal: 410` (`role="dialog"`, `aria-modal="true"`, *focus trap*, `Escape` menutup dan mengembalikan fokus) dengan tombol batal sekunder dan tombol hapus `--color-btn-destructive-*`.

#### 6.8.2 Matriks Tabel, Filter, & Aksi Ketujuh Modul
Seluruh halaman daftar pada modul pengelolaan mengikuti strategi tabel desktop/tablet dan *Stacked Editorial Row* mobile (`320px-639px`) pada Bagian 5.5:

| Modul Admin | Kolom Primer (`320px-639px` & Desktop) | Kolom Sekunder (Metadata) | Filter & Pencarian | Aksi Utama + Menu `"Aksi Lainnya"` |
|---|---|---|---|---|
| **Artikel** (`/admin/artikel`) | `Judul` + `Status` (Draf / Terbit) | `Kategori`, `Tanggal Diperbarui` | Cari `Judul`, filter `Kategori`, `Status` | Utama: `Sunting`; Lainnya: `Terbitkan/Tarik`, `Hapus` |
| **Agenda** (`/admin/agenda`) | `Nama Kegiatan` + `Status` (Terjadwal / Selesai / Dibatalkan) | `Tanggal & Waktu` (tabular), `Lokasi/Platform`, `Bidang` | Cari `Nama Kegiatan`, filter `Status`, `Periode/Bulan` | Utama: `Sunting`; Lainnya: `Ubah Status`, `Hapus` |
| **Pengurus & Periode** (`/admin/kepengurusan`) | *(Sub-tab Periode)*: `Rentang Tahun Periode` + `Status` (Aktif / Arsip)<br>*(Sub-tab Pengurus)*: `Nama & Jabatan` + `Urutan` | *(Periode)*: `Jumlah Pengurus Terdaftar` (riil)<br>*(Pengurus)*: `Bidang/Departemen`, `Periode` | Pemilih `Periode` wajib, filter `Bidang`, cari `Nama Pengurus` | *(Periode)*: Utama `Kelola Pengurus`, Lainnya `Jadikan Aktif/Arsip`, `Sunting`, `Hapus`<br>*(Pengurus)*: Utama `Sunting`, Lainnya `Ubah Urutan`, `Hapus` |
| **Galeri** (`/admin/galeri`) | `Nama Album / Kegiatan` + `Status` (Tampil / Draf) | `Tanggal Kegiatan`, `Periode`, `Jumlah Foto` (riil) | Cari `Nama Album`, filter `Periode` | Utama: `Kelola Foto`; Lainnya: `Sunting Info Album`, `Hapus` |
| **Pesan Kontak** (`/admin/pesan`) | `Subjek / Nama Pengirim` + `Status` (Belum Dibaca / Sudah Dibaca / Selesai) | `Alamat Surel`, `Tanggal Masuk` (tabular) | Cari `Pengirim / Subjek`, filter `Status` | Utama: `Buka Pesan`; Lainnya: `Tandai Dibaca/Selesai`, `Hapus` |
| **Akun Administrator** (`/admin/administrator`) | `Nama Lengkap` + `Status` (Aktif / Nonaktif) | `Surel`, `Peran` (`Administrator`), `Terakhir Masuk` *(opsional: hanya ditampilkan jika sistem mencatat datanya)* | Cari `Nama / Surel`, filter `Status` | Utama: `Sunting`; Lainnya: `Nonaktifkan/Aktifkan` (dilarang menonaktifkan akun sendiri atau admin aktif terakhir) |
| **Log Aktivitas** (`/admin/log-aktivitas`) | `Ringkasan Aksi & Target Konten` + `Modul` | `Waktu Kejadian` (tabular), `Aktor (Nama Admin)` | Filter `Modul`, `Aktor`, rentang `Tanggal` / cari target | **Tanpa aksi ubah/hapus** (murni *read-only* untuk peristiwa administratif nyata) |

#### 6.8.3 Spesifikasi Rinci Sepuluh Halaman Admin
1. **Login (`/admin/login`):**
   - *Layout & Komponen:* Terisolasi dari sidebar admin, 1 kolom terpusat (`max-width: 26rem`) di atas `--color-surface-canvas` (`#FFFFFF`) atau panel `--color-surface-paper` (`#F2F3F0`) tanpa shadow mengambang. Memuat identitas resmi HMI Komisariat FISIP Unair, `<h1>` `"Masuk Portal Pengurus"`, input `Alamat Surel` (`type="email"`) dan `Kata Sandi` (`type="password"` dengan tombol tampilkan/sembunyikan sandi ber-`aria-pressed` dan `44×44px`), tombol primer `"Masuk"` (`width: 100%`, `min-height: 44px`), serta tautan `"Kembali ke Beranda"` (`/`).
   - *State & Keamanan:* Saat submit tombol menjadi `"Memverifikasi..."` (`disabled`). Jika kredensial salah, tampilkan pesan error generik `--color-status-error-*` (`"Surel atau kata sandi tidak sesuai"`) tanpa membocorkan apakah surel terdaftar. Sertakan keterangan teks bila lupa kata sandi agar menghubungi administrator komisariat lainnya.
2. **Dashboard (`/admin`):**
   - *Hierarki (Tanpa Analitik Palsu):*
     1. *Pintasan Kerja Utama:* 4 tombol aksi cepat nyata (`"Tulis Artikel Baru"`, `"Tambah Agenda"`, `"Kelola Pengurus & Periode"`, `"Tambah Album Galeri"`).
     2. *Status Pesan Kontak Terbaru:* 1 ringkasan faktual jumlah pesan berstatus `Belum Dibaca` yang ada di basis data (bila `0`, tampilkan `"Tidak ada pesan baru"`), tertaut ke `/admin/pesan`.
     3. *Daftar Draf & Konten Terbaru:* Maksimal 5 hingga 8 item terbaru berstatus `Draf` atau baru diperbarui (bukan feed palsu), dengan tautan langsung `"Sunting"`.
3. **Pengelolaan Artikel (`/admin/artikel`):**
   - *Tombol Primer Atas:* `"+ Tulis Artikel"` membuka formulir buat/sunting artikel.
   - *Form Buat/Sunting Artikel:* Field wajib `Judul Artikel`, `Slug URL` (terisi otomatis dari judul, dapat disunting dengan validasi unik), `Kategori` (`Berita Kegiatan`, `Kajian & Opini`, `Pernyataan Sikap`), `Ringkasan / Excerpt`, `Status` (`Draf` / `Terbit`), `Tanggal Terbit`. Field opsional `Gambar Utama` (petunjuk rasio `16:9` dan batas ukuran berkas, pratinjau gambar, `Alt Text` wajib bila gambar diunggah, `Caption`).
   - *Editor Isi Artikel:* Menggunakan **Rich Text Editor** terstruktur (bukan kode mentah yang membingungkan pengurus nonteknis) dengan dukungan terbatas namun lengkap: `Heading H2/H3`, `Paragraf`, `Tebal`, `Miring`, `Tautan`, `Kutipan (Blockquote)`, `Daftar Bernomor/Poin`, dan `Sisip Gambar + Caption`.
   - *Pratinjau & Simpan:* Tombol `"Pratinjau Artikel"` membuka tampilan pratinjau `Source Serif 4` sebelum diterbitkan; tombol `"Simpan Draf"` dan `"Terbitkan"` memberikan feedback `--color-status-success-*`; peringatan konfirmasi muncul bila keluar dengan perubahan belum tersimpan.
4. **Pengelolaan Agenda (`/admin/agenda`):**
   - *Tombol Primer Atas:* `"+ Tambah Agenda"`.
   - *Form Buat/Sunting Agenda:* `Nama Kegiatan` (wajib), `Slug URL` (unik), `Tanggal Mulai` & `Tanggal Selesai` (opsional, validasi selesai >= mulai), `Waktu` (wajib), `Lokasi / Platform` (wajib), `Bidang Penyelenggara` (wajib), `Status` (`Terjadwal` / `Selesai` / `Dibatalkan`), `Sasaran Peserta` (opsional), `Deskripsi Kegiatan` (wajib), `Tautan Pendaftaran Resmi` (opsional, validasi URL `https://`), serta `Catatan Perubahan/Pembatalan` (opsional).
5. **Pengelolaan Pengurus dan Periode (`/admin/kepengurusan`):**
   - *Sub-tab Periode:* Form buat/sunting periode (`Rentang Tahun`, `Nama Kabinet` opsional, `Status`: `Aktif` atau `Arsip`). Menetapkan periode sebagai `Aktif` otomatis mengarsipkan periode aktif sebelumnya setelah konfirmasi pengguna. Periode yang masih memiliki data pengurus tidak dapat dihapus langsung sebelum dikosongkan atau dikonfirmasi.
   - *Sub-tab Pengurus:* Pemilih `Periode` wajib + tombol `"+ Tambah Pengurus"`. Form pengurus berisi `Periode`, `Nama Lengkap` (wajib), `Jabatan` (wajib), `Kelompok` (`Pengurus Harian` / `Bidang / Departemen`), `Nama Bidang` (wajib bila memilih Bidang), `Urutan Tampil` (angka urutan + tombol aksesibel keyboard `"Naik"` / `"Turun"`, tidak hanya drag-and-drop), dan `Foto Pengurus` (opsional, petunjuk rasio `3:4` dengan pratinjau; bila kosong memakai fallback inisial di publik).
6. **Pengelolaan Galeri (`/admin/galeri`):**
   - *Daftar Album:* Tombol `"+ Tambah Album"` membuka form `Nama Album / Kegiatan`, `Slug URL`, `Tanggal Kegiatan`, `Periode`, `Deskripsi Singkat` (opsional), `Status` (`Tampil` / `Draf`).
   - *Tampilan "Kelola Foto" (di dalam Album terpilih):* Area unggah foto (dukungan multi-unggah dengan validasi format JPG/PNG/WebP dan batas ukuran berkas), pratinjau rasio terkunci `4:3`, input `Alt Text` (wajib per foto), `Caption` (disarankan), `Urutan`, tombol `"Jadikan Sampul Album"`, dan tombol `"Hapus Foto"` dengan dialog konfirmasi.
7. **Pesan Kontak (`/admin/pesan`):**
   - *Tampilan Detail `"Buka Pesan"` (Modal `--z-modal: 410` atau halaman panel detail):* Menampilkan `Nama Pengirim`, `Alamat Surel`, `Tanggal & Waktu Masuk` (`tabular-nums`), `Subjek`, dan `Isi Pesan` utuh (`white-space: pre-wrap`, terproteksi sanitasi teks).
   - *Alur Status & Tindak Lanjut:* Membuka pesan berstatus `Belum Dibaca` dapat memperbarui status menjadi `Sudah Dibaca` secara eksplisit; menyediakan kontrol ubah status ke `Selesai` / `Belum Dibaca`, tautan `"Balas via Surel"` (`mailto:` terisi alamat & subjek pengirim), serta tombol `"Hapus Pesan"` dengan dialog konfirmasi.
8. **Akun Administrator (`/admin/administrator`):**
   - *Model Otorisasi:* **Peran Tunggal (`Administrator`)**. Seluruh akun aktif memiliki hak akses penuh yang setara pada portal admin.
   - *Form Tambah/Sunting Akun:* `Nama Lengkap` (wajib), `Alamat Surel` (wajib, unik), `Kata Sandi` (wajib saat buat akun atau ubah sandi, dengan petunjuk aturan kekuatan sandi yang jelas), `Status` (`Aktif` / `Nonaktif`).
   - *Aturan Keamanan:* Dilarang menonaktifkan atau menghapus akun yang sedang digunakan sendiri, dan dilarang menonaktifkan satu-satunya akun `Administrator` aktif yang tersisa di sistem.
9. **Log Aktivitas (`/admin/log-aktivitas`):**
   - *Sifat Modul:* Murni *read-only* (tanpa tombol tambah, sunting, atau hapus) dan hanya mencatat peristiwa administratif nyata.
   - *Peristiwa yang Dicatat:* `Login/Logout`, `Buat/Sunting/Terbitkan/Tarik/Hapus Artikel`, `Buat/Sunting/Ubah Status/Hapus Agenda`, `Kelola Periode & Pengurus`, `Kelola Album & Foto Galeri`, `Ubah Status/Hapus Pesan Kontak`, `Kelola Akun Administrator`, dan `Perubahan Pengaturan Situs / Konten Profil`.
   - *Format & Retensi:* Ringkasan teks konsisten (`[Kata Kerja Aksi] [Objek]: "[Target]"`) dengan waktu `tabular-nums`, filter `Modul`, `Aktor`, rentang `Tanggal`, pencarian target, dan pagination bernomor.
10. **Pengaturan Situs & Konten `/profil` (`/admin/pengaturan`):**
    - *Keputusan Arsitektur:* Untuk menjaga sitemap resmi tetap **10 rute admin** sesuai P0.4.1 sekaligus memisahkan pengaturan operasional situs dari penulisan naskah institusional panjang, `/admin/pengaturan` menggunakan **2 tab terstruktur** (`role="tablist"` yang dapat dinavigasi keyboard dengan tombol panah atau tab standar):
      - **Tab 1: Identitas, Kontak, & Media Sosial Situs:** Mengelola `Nama Resmi Komisariat`, `Logo / Lambang Resmi` (opsional, fallback wordmark bila kosong), `Pernyataan Ringkas Beranda`, `Foto Utama Beranda` (opsional, rasio `16:9` untuk Editorial Lead adaptif), `Alamat Sekretariat Resmi`, `Jam Layanan` (opsional), `Alamat Surel Resmi`, `Tautan Peta Eksternal` (opsional), dan `Daftar Tautan Media Sosial Resmi`.
      - **Tab 2: Konten Halaman Profil (`/profil`):** Mengelola tiga blok naskah secara terpisah dan ramah pengurus: (1) `Naskah Profil Organisasi`, (2) `Naskah Sejarah Organisasi` (dilengkapi pengingat bahwa hanya fakta terverifikasi yang boleh diterbitkan), dan (3) `Visi` serta `Daftar Poin Misi`. Tersedia tombol `"Simpan Perubahan"` dengan konfirmasi `--color-status-success-*` dan tautan `"Lihat Halaman /profil"`.

### 6.9 Halaman Error Sistem (`404` dan `500`)
1. **Halaman Tidak Ditemukan (`404`):**
   - *Tujuan:* Membantu pengunjung yang mengakses URL salah atau konten (artikel, agenda, album) yang telah dihapus/berstatus draf agar tetap berada dalam situs dan menemukan konten yang benar.
   - *Hierarki & Komponen:* Header dan Footer publik tetap tampil konsisten; konten utama terpusat (`max-width: 40rem`) di atas `#FFFFFF` memuat penanda kode `"404"` (teks sekunder `Inter` `--color-ink-muted`), judul `<h1>` `"Halaman Tidak Ditemukan"`, penjelasan singkat bahwa halaman yang dituju tidak tersedia atau tautan telah berubah, serta tombol CTA primer `"Kembali ke Beranda"` (`/`) dan tautan sekunder ke `/berita` dan `/agenda`.
   - *Aksesibilitas & Responsivitas:* Satu `<h1>`, target sentuh tombol `>= 44px`, tertata rapi 1 kolom pada `320px-639px` hingga desktop.
2. **Halaman Gangguan Server (`500`):**
   - *Tujuan:* Memberikan informasi yang tenang dan jelas saat terjadi gangguan server sementara tanpa mengekspos rincian teknis atau *stack trace*.
   - *Hierarki & Komponen:* Menggunakan tata letak *Light Mode Only* yang bersih, penanda `"500"`, judul `<h1>` `"Terjadi Gangguan pada Sistem"`, penjelasan singkat untuk mencoba beberapa saat lagi, tombol primer `"Muat Ulang Halaman"` (aksi `<button type="button">`), dan tautan sekunder `"Kembali ke Beranda"` (`/`) serta `"Hubungi Pengurus"` (`/kontak`).
   - *Aksesibilitas & Responsivitas:* Kontras WCAG 2.2 AA terjaga, fokus keyboard jelas, tetap terbaca pada layar `320px`.

---

## 7. Larangan Desain & Aturan Anti-Fabrikasi

### 7.1 Larangan Visual (Harus Dipatuhi Selama Pengembangan)
1. **Dilarang memakai gradient dekoratif** (latar biru-ungu, orb bercahaya, teks bergradient, atau overlay warna mencolok tanpa tujuan hierarki).
2. **Dilarang memakai glassmorphism (`backdrop-filter: blur`)** pada navbar, kartu, sidebar, maupun panel dashboard.
3. **Dilarang memakai shadow berlebihan** pada komponen standar.
4. **Dilarang memakai kartu berulang tanpa alasan hierarki.** Gunakan daftar bergaris, tabel jadwal, atau tata letak asimetris jika lebih sesuai untuk pemindaian informasi.
5. **Dilarang memakai ilustrasi AI generik** (karakter vektor stok, blob 3D, ikon robot/kilau bintang/petir sebagai pemanis). Gunakan fotografi dokumentasi nyata atau tanpa ilustrasi sama sekali.
6. **Dilarang memakai dekorasi semu:** kapsul bertuliskan `"New"`/`"Featured"` tanpa fungsi nyata, badge di atas `<h1>` yang mengulang isi judul, titik status berdenyut (*pulsing dot*), garis warna vertikal dekoratif di tepi kiri kartu, serta panah (`->`) di setiap tombol CTA.

### 7.2 Larangan Fabrikasi Konten
1. **Dilarang mengarang data organisasi:** Tidak boleh menulis jumlah kader, jumlah alumni, tahun berdirinya komisariat, riwayat sejarah, nama ketua/pengurus, kutipan tokoh, maupun jadwal kegiatan fiktif.
2. **Penanganan Data Belum Tersedia:** Jika saat pengembangan terdapat bagian yang data resminya belum diserahkan oleh pengurus, tampilkan placeholder yang jujur dan mudah dikenali, seperti `[DATA RESMI DIPERLUKAN]` atau empty state informatif, serta kolom form kosong dengan contoh format netral (mis. `nama@email.com`, bukan nama orang fiktif).

---

## 8. Daftar Periksa Kepatuhan Desain (Pra-Rilis)

Sebelum fitur atau halaman dinyatakan selesai selama pengembangan, pengembang wajib memverifikasi seluruh poin berikut:
- [ ] Seluruh warna berasal dari palet di Bagian 2, tanpa `Gold (#FFD700)` di atas latar terang (`#FFFFFF` atau `#F2F3F0`).
- [ ] Seluruh pasangan teks dan komponen memenuhi kontras WCAG 2.2 AA (`>= 4.5:1` teks normal, `>= 3.0:1` teks besar & batas UI/fokus).
- [ ] Tipografi konsisten (`Plus Jakarta Sans` untuk heading, `Inter` untuk UI/body, `Source Serif 4` hanya untuk artikel panjang), tanpa karakter em dash atau emoji dekoratif.
- [ ] Komposisi antar-seksi bervariasi (`RHYTHM 3`) dan tidak menyerupai template SaaS/AI.
- [ ] Tampilan mobile (`320px-639px`) bebas *horizontal overflow*, seluruh kontrol interaktif memenuhi `--touch-target-min` (`2.75rem` / `44 × 44px`), dan tabel mobile memakai *Stacked Editorial Row* yang aksesibel tanpa pembacaan ganda oleh *screen reader*.
- [ ] Seluruh kontrol dapat dioperasikan dengan keyboard (`Tab`, `Enter`, `Space`, `Escape`) dengan indikator `:focus-visible` yang terlihat jelas.
- [ ] Setiap halaman dan modul data memiliki state hover, focus, active, loading, empty, dan error yang berfungsi.
- [ ] Semua tautan navigasi mengarah ke halaman nyata; tidak ada tombol atau menu mati.
- [ ] Seluruh fakta, nama pengurus, periode, foto, dan angka organisasi bersumber dari data resmi atau ditandai secara jujur sebagai placeholder resmi.
