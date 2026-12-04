-- Migration 0001: Initial Schema for HMI Komisariat FISIP Universitas Airlangga
-- PostgreSQL (Supabase)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Trigger helper untuk memperbarui kolom updated_at secara otomatis
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. Profil Administrator (terhubung ke Supabase Auth auth.users)
CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (length(trim(full_name)) >= 2),
  email text NOT NULL UNIQUE,
  role text NOT NULL DEFAULT 'editor' CHECK (role IN ('super_admin', 'editor')),
  is_active boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_profiles_role_active
  ON public.admin_profiles (role, is_active);

CREATE TRIGGER trg_admin_profiles_updated_at
  BEFORE UPDATE ON public.admin_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Kategori Artikel
CREATE TABLE IF NOT EXISTS public.article_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.article_categories (name, slug, sort_order)
VALUES
  ('Berita Kegiatan', 'berita-kegiatan', 1),
  ('Kajian & Opini', 'kajian-opini', 2),
  ('Pernyataan Sikap', 'pernyataan-sikap', 3)
ON CONFLICT (slug) DO NOTHING;

-- 3. Artikel / Berita / Kajian
CREATE TABLE IF NOT EXISTS public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.article_categories(id) ON DELETE RESTRICT,
  author_id uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  author_label text NOT NULL CHECK (length(trim(author_label)) >= 2),
  title text NOT NULL CHECK (length(trim(title)) >= 3),
  slug text NOT NULL UNIQUE,
  excerpt text NOT NULL CHECK (length(trim(excerpt)) >= 10),
  content_html text NOT NULL,
  cover_image_url text,
  cover_image_path text,
  cover_image_alt text,
  cover_image_caption text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  is_featured boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT articles_cover_alt_required CHECK (
    cover_image_url IS NULL OR length(trim(coalesce(cover_image_alt, ''))) > 0
  )
);

CREATE INDEX IF NOT EXISTS idx_articles_status_published
  ON public.articles (status, published_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_articles_category
  ON public.articles (category_id);

CREATE TRIGGER trg_articles_updated_at
  BEFORE UPDATE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Agenda Kegiatan
CREATE TABLE IF NOT EXISTS public.agendas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(trim(title)) >= 3),
  slug text NOT NULL UNIQUE,
  start_date date NOT NULL,
  end_date date,
  time_label text NOT NULL CHECK (length(trim(time_label)) >= 2),
  location_or_platform text NOT NULL CHECK (length(trim(location_or_platform)) >= 2),
  organizer_unit text NOT NULL CHECK (length(trim(organizer_unit)) >= 2),
  target_audience text,
  description text NOT NULL CHECK (length(trim(description)) >= 10),
  registration_url text,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  status_note text,
  created_by uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agendas_end_after_start CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_agendas_status_start_date
  ON public.agendas (status, start_date ASC);

CREATE TRIGGER trg_agendas_updated_at
  BEFORE UPDATE ON public.agendas
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Periode Kepengurusan
CREATE TABLE IF NOT EXISTS public.management_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_range text NOT NULL UNIQUE,
  cabinet_name text,
  is_active boolean NOT NULL DEFAULT false,
  use_photo_layout boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Hanya boleh ada maksimal satu periode aktif pada satu waktu
CREATE UNIQUE INDEX IF NOT EXISTS idx_management_periods_single_active
  ON public.management_periods (is_active)
  WHERE is_active = true;

CREATE TRIGGER trg_management_periods_updated_at
  BEFORE UPDATE ON public.management_periods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Anggota Pengurus
CREATE TABLE IF NOT EXISTS public.management_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL REFERENCES public.management_periods(id) ON DELETE RESTRICT,
  full_name text NOT NULL CHECK (length(trim(full_name)) >= 2),
  position_title text NOT NULL CHECK (length(trim(position_title)) >= 2),
  group_type text NOT NULL CHECK (group_type IN ('harian', 'bidang')),
  department_name text,
  display_order integer NOT NULL DEFAULT 1 CHECK (display_order >= 1),
  photo_url text,
  photo_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT management_members_department_required CHECK (
    group_type = 'harian' OR length(trim(coalesce(department_name, ''))) > 0
  )
);

CREATE INDEX IF NOT EXISTS idx_management_members_period_order
  ON public.management_members (period_id, group_type, display_order ASC);

CREATE TRIGGER trg_management_members_updated_at
  BEFORE UPDATE ON public.management_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Album Galeri
CREATE TABLE IF NOT EXISTS public.gallery_albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(trim(title)) >= 3),
  slug text NOT NULL UNIQUE,
  event_date date NOT NULL,
  period_label text NOT NULL CHECK (length(trim(period_label)) >= 4),
  description text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('published', 'draft')),
  cover_photo_url text,
  created_by uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_albums_status_date
  ON public.gallery_albums (status, event_date DESC);

CREATE TRIGGER trg_gallery_albums_updated_at
  BEFORE UPDATE ON public.gallery_albums
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. Foto Galeri
CREATE TABLE IF NOT EXISTS public.gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id uuid NOT NULL REFERENCES public.gallery_albums(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  image_path text NOT NULL,
  alt_text text NOT NULL CHECK (length(trim(alt_text)) >= 3),
  caption text,
  display_order integer NOT NULL DEFAULT 1 CHECK (display_order >= 1),
  is_cover boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_photos_album_order
  ON public.gallery_photos (album_id, display_order ASC);

-- 9. Pesan Kontak
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name text NOT NULL CHECK (length(trim(sender_name)) BETWEEN 2 AND 120),
  sender_email text NOT NULL CHECK (length(trim(sender_email)) BETWEEN 5 AND 160),
  subject text NOT NULL CHECK (length(trim(subject)) BETWEEN 2 AND 200),
  message_body text NOT NULL CHECK (length(trim(message_body)) BETWEEN 10 AND 5000),
  status text NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_status_created
  ON public.contact_messages (status, created_at DESC);

CREATE TRIGGER trg_contact_messages_updated_at
  BEFORE UPDATE ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. Log Aktivitas (Read-Only Append Log)
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  actor_name text NOT NULL,
  action_type text NOT NULL,
  module_name text NOT NULL CHECK (
    module_name IN (
      'auth',
      'artikel',
      'agenda',
      'kepengurusan',
      'galeri',
      'pesan',
      'administrator',
      'pengaturan'
    )
  ),
  target_id text,
  target_label text,
  summary text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at
  ON public.activity_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_module_created
  ON public.activity_logs (module_name, created_at DESC);

-- 11. Pengaturan Situs & Konten Halaman /profil (Singleton Row id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  organization_name text NOT NULL DEFAULT 'HMI Komisariat FISIP Universitas Airlangga',
  official_logo_url text,
  home_statement text,
  home_hero_image_url text,
  home_hero_image_path text,
  home_hero_image_alt text,
  secretariat_address text,
  service_hours text,
  official_email text,
  maps_url text,
  social_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  profile_about_html text,
  profile_history_html text,
  profile_vision text,
  profile_missions jsonb NOT NULL DEFAULT '[]'::jsonb,
  profile_updated_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.site_settings (id, organization_name)
VALUES (1, 'HMI Komisariat FISIP Universitas Airlangga')
ON CONFLICT (id) DO NOTHING;
