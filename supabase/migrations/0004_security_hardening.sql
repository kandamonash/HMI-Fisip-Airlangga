-- Migration 0004: Security Hardening & Production Readiness
-- Aman dijalankan pada basis data yang sudah menjalankan 0001, 0002, dan 0003.
-- Tidak menghapus data yang sudah ada dan tidak memutus relasi foreign key.

-- ============================================================================
-- 1. PERBAIKAN PRIORITAS A: KEAMANAN FORMULIR KONTAK & RATE LIMITING ATOMIK
-- ============================================================================

-- Tabel pencatatan rate limit di sisi server (tidak dapat diakses dari browser)
CREATE TABLE IF NOT EXISTS public.contact_rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash text NOT NULL,
  email_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_rate_limits_ip_created
  ON public.contact_rate_limits (ip_hash, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_contact_rate_limits_email_created
  ON public.contact_rate_limits (email_hash, created_at DESC);

ALTER TABLE public.contact_rate_limits ENABLE ROW LEVEL SECURITY;

-- Tidak ada policy SELECT/INSERT/UPDATE/DELETE untuk anon/authenticated.
REVOKE ALL ON TABLE public.contact_rate_limits FROM PUBLIC, anon, authenticated;

-- Hapus policy INSERT publik langsung pada contact_messages:
-- Pengiriman pesan wajib melewati Edge Function submit-contact (validasi + rate limit server).
DROP POLICY IF EXISTS "Pengunjung dapat mengirim pesan kontak baru" ON public.contact_messages;
REVOKE INSERT ON public.contact_messages FROM anon, authenticated;

-- Validasi tambahan pada contact_messages saat insert/update (anti CRLF header injection & format email)
CREATE OR REPLACE FUNCTION public.guard_contact_message_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.sender_name ~ E'[\\r\\n]' OR NEW.sender_email ~ E'[\\r\\n]' OR NEW.subject ~ E'[\\r\\n]' THEN
    RAISE EXCEPTION 'Karakter baris baru tidak diizinkan pada kolom nama, surel, atau subjek.';
  END IF;

  IF NEW.sender_email !~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' THEN
    RAISE EXCEPTION 'Format alamat surel pengirim tidak valid.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_contact_message_mutation ON public.contact_messages;
CREATE TRIGGER trg_guard_contact_message_mutation
  BEFORE INSERT OR UPDATE ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.guard_contact_message_mutation();

REVOKE ALL ON FUNCTION public.guard_contact_message_mutation() FROM PUBLIC, anon, authenticated;

-- Fungsi rate limiting atomik berbasis advisory lock per kombinasi IP & email hash
CREATE OR REPLACE FUNCTION public.check_and_consume_contact_rate_limit(
  p_ip_hash text,
  p_email_hash text,
  p_cooldown_seconds integer DEFAULT 60,
  p_ip_window_minutes integer DEFAULT 10,
  p_ip_max_requests integer DEFAULT 3,
  p_email_window_minutes integer DEFAULT 60,
  p_email_max_requests integer DEFAULT 5
)
RETURNS TABLE (
  allowed boolean,
  retry_after_seconds integer,
  reason text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now timestamptz := now();
  v_last_ip_at timestamptz;
  v_ip_count integer;
  v_email_count integer;
  v_wait integer;
BEGIN
  IF length(trim(coalesce(p_ip_hash, ''))) < 16 OR length(trim(coalesce(p_email_hash, ''))) < 16 THEN
    RETURN QUERY SELECT false, 60, 'Identitas permintaan tidak valid.'::text;
    RETURN;
  END IF;

  -- Kunci atomik untuk mencegah race condition dari permintaan paralel
  PERFORM pg_advisory_xact_lock(hashtext('contact_rl_ip:' || p_ip_hash));
  PERFORM pg_advisory_xact_lock(hashtext('contact_rl_em:' || p_email_hash));

  -- Bersihkan catatan kedaluwarsa (> 24 jam)
  DELETE FROM public.contact_rate_limits
  WHERE created_at < v_now - interval '24 hours';

  -- Cek cooldown minimum antar pengiriman dari IP yang sama
  SELECT max(created_at) INTO v_last_ip_at
  FROM public.contact_rate_limits
  WHERE ip_hash = p_ip_hash
    AND created_at > v_now - make_interval(secs => p_cooldown_seconds);

  IF v_last_ip_at IS NOT NULL THEN
    v_wait := GREATEST(1, p_cooldown_seconds - floor(extract(epoch FROM (v_now - v_last_ip_at)))::integer);
    RETURN QUERY SELECT false, v_wait, 'Pengiriman terlalu cepat. Mohon tunggu sebentar sebelum mengirim ulang.'::text;
    RETURN;
  END IF;

  -- Cek batas jendela per IP
  SELECT count(*) INTO v_ip_count
  FROM public.contact_rate_limits
  WHERE ip_hash = p_ip_hash
    AND created_at > v_now - make_interval(mins => p_ip_window_minutes);

  IF v_ip_count >= p_ip_max_requests THEN
    RETURN QUERY SELECT false, p_ip_window_minutes * 60, 'Batas pengiriman pesan sementara tercapai. Silakan coba beberapa menit lagi.'::text;
    RETURN;
  END IF;

  -- Cek batas jendela per alamat surel pengirim
  SELECT count(*) INTO v_email_count
  FROM public.contact_rate_limits
  WHERE email_hash = p_email_hash
    AND created_at > v_now - make_interval(mins => p_email_window_minutes);

  IF v_email_count >= p_email_max_requests THEN
    RETURN QUERY SELECT false, p_email_window_minutes * 60, 'Batas pengiriman untuk alamat surel ini telah tercapai. Silakan coba lagi nanti.'::text;
    RETURN;
  END IF;

  INSERT INTO public.contact_rate_limits (ip_hash, email_hash, created_at)
  VALUES (p_ip_hash, p_email_hash, v_now);

  RETURN QUERY SELECT true, 0, 'OK'::text;
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_consume_contact_rate_limit(text, text, integer, integer, integer, integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_consume_contact_rate_limit(text, text, integer, integer, integer, integer, integer)
  TO service_role;

-- ============================================================================
-- 2. AUDIT TAMBAHAN: VISIBILITAS DRAFT AGENDA & VALIDASI URL/SETTINGS
-- ============================================================================

-- Tambahkan dukungan status 'draft' untuk agenda yang belum dipublikasikan
ALTER TABLE public.agendas DROP CONSTRAINT IF EXISTS agendas_status_check;
ALTER TABLE public.agendas
  ADD CONSTRAINT agendas_status_check
  CHECK (status IN ('draft', 'scheduled', 'completed', 'cancelled'));

-- Pengunjung publik hanya boleh melihat agenda non-draft; administrator aktif melihat semua
DROP POLICY IF EXISTS "Publik dapat membaca agenda kegiatan" ON public.agendas;
CREATE POLICY "Publik membaca agenda terpublikasi dan admin membaca semua agenda"
  ON public.agendas FOR SELECT
  USING (status <> 'draft' OR public.is_active_admin());

-- Kunci tabel singleton site_settings agar tidak bisa di-INSERT atau di-DELETE dari klien
REVOKE INSERT, DELETE ON public.site_settings FROM anon, authenticated;

-- Validasi tautan aman pada agendas & site_settings
CREATE OR REPLACE FUNCTION public.guard_safe_urls_trigger()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_TABLE_NAME = 'agendas' THEN
    IF NEW.registration_url IS NOT NULL AND length(trim(NEW.registration_url)) > 0 THEN
      IF NEW.registration_url !~* '^https://' THEN
        RAISE EXCEPTION 'Tautan pendaftaran harus diawali dengan https://';
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME = 'site_settings' THEN
    IF NEW.maps_url IS NOT NULL AND length(trim(NEW.maps_url)) > 0 THEN
      IF NEW.maps_url !~* '^https://' THEN
        RAISE EXCEPTION 'Tautan peta harus diawali dengan https://';
      END IF;
    END IF;
    IF NEW.official_logo_url IS NOT NULL AND length(trim(NEW.official_logo_url)) > 0 THEN
      IF NEW.official_logo_url !~* '^(https://|/assets/)' THEN
        RAISE EXCEPTION 'URL logo harus berupa jalur relatif /assets/ atau https://';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_agendas_urls ON public.agendas;
CREATE TRIGGER trg_guard_agendas_urls
  BEFORE INSERT OR UPDATE ON public.agendas
  FOR EACH ROW EXECUTE FUNCTION public.guard_safe_urls_trigger();

DROP TRIGGER IF EXISTS trg_guard_site_settings_urls ON public.site_settings;
CREATE TRIGGER trg_guard_site_settings_urls
  BEFORE INSERT OR UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.guard_safe_urls_trigger();

REVOKE ALL ON FUNCTION public.guard_safe_urls_trigger() FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 3. PERBAIKAN PRIORITAS D: PENGAMANAN ATOMIK ADMIN_PROFILES
-- ============================================================================

-- Perkuat trigger guard_admin_profile_mutation dengan advisory lock anti-race condition
-- dan jaga invarian minimal 1 super_admin aktif bahkan saat dijalankan oleh service_role
CREATE OR REPLACE FUNCTION public.guard_admin_profile_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  remaining_super_admins integer;
BEGIN
  IF (NEW.role IS DISTINCT FROM OLD.role) OR (NEW.is_active IS DISTINCT FROM OLD.is_active) THEN
    PERFORM pg_advisory_xact_lock(hashtext('admin_profiles_super_admin_guard'));
  END IF;

  -- Jika dipanggil pengguna terautentikasi (bukan service_role), periksa hak akses ketat
  IF auth.uid() IS NOT NULL THEN
    IF NOT public.is_super_admin() THEN
      IF OLD.id <> auth.uid() THEN
        RAISE EXCEPTION 'Anda tidak memiliki izin mengubah profil administrator lain.';
      END IF;
      IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
        RAISE EXCEPTION 'Anda tidak memiliki izin mengubah peran atau status keaktifan sendiri.';
      END IF;
      RETURN NEW;
    END IF;

    IF OLD.id = auth.uid() AND (NEW.is_active = false OR NEW.role <> OLD.role) THEN
      RAISE EXCEPTION 'Anda tidak dapat menonaktifkan atau mengubah peran akun yang sedang digunakan.';
    END IF;
  END IF;

  -- Berlaku universal (termasuk service_role): minimal 1 Super Admin aktif harus selalu tersisa
  IF OLD.role = 'super_admin' AND OLD.is_active = true AND (NEW.role <> 'super_admin' OR NEW.is_active = false) THEN
    SELECT count(*) INTO remaining_super_admins
    FROM public.admin_profiles
    WHERE role = 'super_admin' AND is_active = true AND id <> OLD.id;

    IF remaining_super_admins < 1 THEN
      RAISE EXCEPTION 'Sistem harus memiliki minimal satu Super Admin aktif.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Trigger pengaman penghapusan akun admin
CREATE OR REPLACE FUNCTION public.guard_admin_profile_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  remaining_super_admins integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('admin_profiles_super_admin_guard'));

  IF auth.uid() IS NOT NULL AND OLD.id = auth.uid() THEN
    RAISE EXCEPTION 'Anda tidak dapat menghapus akun Anda sendiri.';
  END IF;

  IF OLD.role = 'super_admin' AND OLD.is_active = true THEN
    SELECT count(*) INTO remaining_super_admins
    FROM public.admin_profiles
    WHERE role = 'super_admin' AND is_active = true AND id <> OLD.id;

    IF remaining_super_admins < 1 THEN
      RAISE EXCEPTION 'Sistem harus memiliki minimal satu Super Admin aktif.';
    END IF;
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_admin_profile_delete ON public.admin_profiles;
CREATE TRIGGER trg_guard_admin_profile_delete
  BEFORE DELETE ON public.admin_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_admin_profile_delete();

REVOKE ALL ON FUNCTION public.guard_admin_profile_mutation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_admin_profile_delete() FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 4. PERBAIKAN PRIORITAS B: INTEGRITAS ACTIVITY LOG BERBASIS DATABASE TRIGGER
-- ============================================================================

-- Blokir seluruh INSERT/UPDATE/DELETE langsung pada activity_logs dari browser
DROP POLICY IF EXISTS "Admin aktif dapat mencatat log aktivitas sendiri" ON public.activity_logs;
REVOKE INSERT, UPDATE, DELETE ON public.activity_logs FROM anon, authenticated;

-- Helper aman: mengambil identitas aktor langsung dari auth.uid() + admin_profiles
CREATE OR REPLACE FUNCTION public.insert_verified_audit_log(
  p_action_type text,
  p_module_name text,
  p_target_id text,
  p_target_label text,
  p_summary text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_actor_name text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  SELECT full_name INTO v_actor_name
  FROM public.admin_profiles
  WHERE id = v_uid AND is_active = true;

  IF v_actor_name IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.activity_logs (
    actor_id,
    actor_name,
    action_type,
    module_name,
    target_id,
    target_label,
    summary
  ) VALUES (
    v_uid,
    v_actor_name,
    p_action_type,
    p_module_name,
    p_target_id,
    left(coalesce(p_target_label, ''), 200),
    left(p_summary, 400)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.insert_verified_audit_log(text, text, text, text, text)
  FROM PUBLIC, anon, authenticated;

-- RPC khusus autentikasi (LOGIN / LOGOUT) yang hanya menerima dua nilai sah dan memverifikasi aktor server-side
CREATE OR REPLACE FUNCTION public.record_auth_activity(p_action text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_name text;
  v_email text;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_admin() THEN
    RAISE EXCEPTION 'Akses ditolak.';
  END IF;

  IF p_action NOT IN ('LOGIN', 'LOGOUT') THEN
    RAISE EXCEPTION 'Aksi autentikasi tidak valid.';
  END IF;

  SELECT full_name, email INTO v_name, v_email
  FROM public.admin_profiles
  WHERE id = v_uid AND is_active = true;

  IF p_action = 'LOGIN' THEN
    UPDATE public.admin_profiles
    SET last_login_at = now()
    WHERE id = v_uid;
  END IF;

  INSERT INTO public.activity_logs (
    actor_id,
    actor_name,
    action_type,
    module_name,
    target_id,
    target_label,
    summary
  ) VALUES (
    v_uid,
    v_name,
    p_action,
    'auth',
    v_uid::text,
    v_email,
    CASE
      WHEN p_action = 'LOGIN' THEN 'Masuk ke portal administrator: "' || v_name || '"'
      ELSE 'Keluar dari portal administrator: "' || v_name || '"'
    END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_auth_activity(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_auth_activity(text) TO authenticated;

-- Trigger audit untuk modul Artikel
CREATE OR REPLACE FUNCTION public.audit_articles_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_action text;
  v_summary text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := CASE WHEN NEW.status = 'published' THEN 'PUBLISH' ELSE 'CREATE' END;
    v_summary := CASE
      WHEN NEW.status = 'published' THEN 'Menerbitkan artikel: "' || NEW.title || '"'
      ELSE 'Membuat draf artikel: "' || NEW.title || '"'
    END;
    PERFORM public.insert_verified_audit_log(v_action, 'artikel', NEW.id::text, NEW.title, v_summary);
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'draft' AND NEW.status = 'published' THEN
      v_action := 'PUBLISH';
      v_summary := 'Menerbitkan artikel: "' || NEW.title || '"';
    ELSIF OLD.status = 'published' AND NEW.status = 'draft' THEN
      v_action := 'UNPUBLISH';
      v_summary := 'Menarik artikel ke draf: "' || NEW.title || '"';
    ELSE
      v_action := 'UPDATE';
      v_summary := 'Memperbarui artikel: "' || NEW.title || '"';
    END IF;
    PERFORM public.insert_verified_audit_log(v_action, 'artikel', NEW.id::text, NEW.title, v_summary);
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.insert_verified_audit_log('DELETE', 'artikel', OLD.id::text, OLD.title, 'Menghapus artikel: "' || OLD.title || '"');
  END IF;
  RETURN NULL;
END;
$$;

-- Trigger audit untuk modul Agenda
CREATE OR REPLACE FUNCTION public.audit_agendas_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_status_label text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.insert_verified_audit_log('CREATE', 'agenda', NEW.id::text, NEW.title, 'Menambahkan agenda baru: "' || NEW.title || '"');
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
      v_status_label := CASE NEW.status
        WHEN 'draft' THEN 'Draf'
        WHEN 'scheduled' THEN 'Terjadwal'
        WHEN 'completed' THEN 'Selesai'
        ELSE 'Dibatalkan'
      END;
      PERFORM public.insert_verified_audit_log('STATUS_UPDATE', 'agenda', NEW.id::text, NEW.title, 'Mengubah status agenda "' || NEW.title || '" menjadi ' || v_status_label);
    ELSE
      PERFORM public.insert_verified_audit_log('UPDATE', 'agenda', NEW.id::text, NEW.title, 'Memperbarui agenda: "' || NEW.title || '"');
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.insert_verified_audit_log('DELETE', 'agenda', OLD.id::text, OLD.title, 'Menghapus agenda: "' || OLD.title || '"');
  END IF;
  RETURN NULL;
END;
$$;

-- Trigger audit untuk modul Periode Kepengurusan
CREATE OR REPLACE FUNCTION public.audit_management_periods_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.insert_verified_audit_log('CREATE', 'kepengurusan', NEW.id::text, NEW.period_range, 'Menambahkan periode kepengurusan: "' || NEW.period_range || '"');
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.is_active = false AND NEW.is_active = true THEN
      PERFORM public.insert_verified_audit_log('ACTIVATE_PERIOD', 'kepengurusan', NEW.id::text, NEW.period_range, 'Menetapkan periode kepengurusan aktif: "' || NEW.period_range || '"');
    ELSIF OLD.is_active = true AND NEW.is_active = false THEN
      -- Arsip otomatis saat periode lain diaktifkan dicatat oleh periode baru
      NULL;
    ELSE
      PERFORM public.insert_verified_audit_log('UPDATE', 'kepengurusan', NEW.id::text, NEW.period_range, 'Memperbarui periode kepengurusan: "' || NEW.period_range || '"');
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.insert_verified_audit_log('DELETE', 'kepengurusan', OLD.id::text, OLD.period_range, 'Menghapus periode kepengurusan: "' || OLD.period_range || '"');
  END IF;
  RETURN NULL;
END;
$$;

-- Trigger audit untuk modul Anggota Pengurus
CREATE OR REPLACE FUNCTION public.audit_management_members_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.insert_verified_audit_log('CREATE', 'kepengurusan', NEW.id::text, NEW.full_name, 'Menambahkan pengurus: "' || NEW.full_name || '" (' || NEW.position_title || ')');
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.display_order IS DISTINCT FROM NEW.display_order
       AND OLD.full_name = NEW.full_name
       AND OLD.position_title = NEW.position_title
       AND OLD.photo_url IS NOT DISTINCT FROM NEW.photo_url THEN
      PERFORM public.insert_verified_audit_log('REORDER', 'kepengurusan', NEW.id::text, NEW.full_name, 'Mengubah urutan tampil pengurus: "' || NEW.full_name || '" ke posisi ' || NEW.display_order);
    ELSE
      PERFORM public.insert_verified_audit_log('UPDATE', 'kepengurusan', NEW.id::text, NEW.full_name, 'Memperbarui data pengurus: "' || NEW.full_name || '" (' || NEW.position_title || ')');
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.insert_verified_audit_log('DELETE', 'kepengurusan', OLD.id::text, OLD.full_name, 'Menghapus pengurus: "' || OLD.full_name || '"');
  END IF;
  RETURN NULL;
END;
$$;

-- Trigger audit untuk modul Album Galeri
CREATE OR REPLACE FUNCTION public.audit_gallery_albums_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.insert_verified_audit_log('CREATE', 'galeri', NEW.id::text, NEW.title, 'Membuat album galeri baru: "' || NEW.title || '"');
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.cover_photo_url IS DISTINCT FROM NEW.cover_photo_url AND OLD.title = NEW.title AND OLD.status = NEW.status THEN
      PERFORM public.insert_verified_audit_log('SET_COVER', 'galeri', NEW.id::text, NEW.title, 'Memperbarui sampul album galeri: "' || NEW.title || '"');
    ELSE
      PERFORM public.insert_verified_audit_log('UPDATE', 'galeri', NEW.id::text, NEW.title, 'Memperbarui album galeri: "' || NEW.title || '"');
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.insert_verified_audit_log('DELETE', 'galeri', OLD.id::text, OLD.title, 'Menghapus album galeri: "' || OLD.title || '"');
  END IF;
  RETURN NULL;
END;
$$;

-- Trigger audit untuk modul Foto Galeri
CREATE OR REPLACE FUNCTION public.audit_gallery_photos_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.insert_verified_audit_log('UPLOAD_PHOTO', 'galeri', NEW.album_id::text, NEW.alt_text, 'Mengunggah foto galeri: "' || NEW.alt_text || '"');
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.is_cover IS DISTINCT FROM NEW.is_cover
       AND OLD.alt_text = NEW.alt_text
       AND OLD.caption IS NOT DISTINCT FROM NEW.caption
       AND OLD.display_order = NEW.display_order THEN
      -- Perubahan flag sampul sudah dicatat oleh trigger album
      NULL;
    ELSE
      PERFORM public.insert_verified_audit_log('UPDATE_PHOTO', 'galeri', NEW.id::text, NEW.alt_text, 'Memperbarui keterangan foto galeri: "' || NEW.alt_text || '"');
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.insert_verified_audit_log('DELETE_PHOTO', 'galeri', OLD.id::text, OLD.alt_text, 'Menghapus foto galeri: "' || OLD.alt_text || '"');
  END IF;
  RETURN NULL;
END;
$$;

-- Trigger audit untuk modul Pesan Kontak (hanya aksi administrator)
CREATE OR REPLACE FUNCTION public.audit_contact_messages_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_status_label text;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    v_status_label := CASE NEW.status
      WHEN 'unread' THEN 'Belum Dibaca'
      WHEN 'read' THEN 'Sudah Dibaca'
      ELSE 'Selesai'
    END;
    PERFORM public.insert_verified_audit_log('STATUS_UPDATE', 'pesan', NEW.id::text, NEW.subject, 'Mengubah status pesan "' || NEW.subject || '" menjadi ' || v_status_label);
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.insert_verified_audit_log('DELETE', 'pesan', OLD.id::text, OLD.subject, 'Menghapus pesan kontak: "' || OLD.subject || '"');
  END IF;
  RETURN NULL;
END;
$$;

-- Trigger audit untuk modul Pengaturan Situs
CREATE OR REPLACE FUNCTION public.audit_site_settings_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.profile_updated_at IS DISTINCT FROM NEW.profile_updated_at THEN
      PERFORM public.insert_verified_audit_log('UPDATE_PROFILE_CONTENT', 'pengaturan', '1', 'Konten Halaman /profil', 'Memperbarui naskah Profil, Sejarah, dan Visi-Misi organisasi');
    ELSE
      PERFORM public.insert_verified_audit_log('UPDATE_SITE_SETTINGS', 'pengaturan', '1', 'Identitas & Kontak Situs', 'Memperbarui pengaturan identitas, kontak, dan media sosial situs');
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

-- Trigger audit untuk admin_profiles (jika dimutasi lewat konteks authenticated; service_role dicatat Edge Function)
CREATE OR REPLACE FUNCTION public.audit_admin_profiles_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.insert_verified_audit_log('CREATE', 'administrator', NEW.id::text, NEW.email, 'Menambahkan akun administrator: "' || NEW.full_name || '" (' || NEW.role || ')');
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.last_login_at IS DISTINCT FROM NEW.last_login_at
       AND OLD.full_name = NEW.full_name
       AND OLD.role = NEW.role
       AND OLD.is_active = NEW.is_active THEN
      NULL;
    ELSE
      PERFORM public.insert_verified_audit_log('UPDATE', 'administrator', NEW.id::text, NEW.full_name, 'Memperbarui akun administrator: "' || NEW.full_name || '"');
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.insert_verified_audit_log('DELETE', 'administrator', OLD.id::text, OLD.email, 'Menghapus akun administrator: "' || OLD.full_name || '"');
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_articles ON public.articles;
CREATE TRIGGER trg_audit_articles
  AFTER INSERT OR UPDATE OR DELETE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.audit_articles_trigger();

DROP TRIGGER IF EXISTS trg_audit_agendas ON public.agendas;
CREATE TRIGGER trg_audit_agendas
  AFTER INSERT OR UPDATE OR DELETE ON public.agendas
  FOR EACH ROW EXECUTE FUNCTION public.audit_agendas_trigger();

DROP TRIGGER IF EXISTS trg_audit_management_periods ON public.management_periods;
CREATE TRIGGER trg_audit_management_periods
  AFTER INSERT OR UPDATE OR DELETE ON public.management_periods
  FOR EACH ROW EXECUTE FUNCTION public.audit_management_periods_trigger();

DROP TRIGGER IF EXISTS trg_audit_management_members ON public.management_members;
CREATE TRIGGER trg_audit_management_members
  AFTER INSERT OR UPDATE OR DELETE ON public.management_members
  FOR EACH ROW EXECUTE FUNCTION public.audit_management_members_trigger();

DROP TRIGGER IF EXISTS trg_audit_gallery_albums ON public.gallery_albums;
CREATE TRIGGER trg_audit_gallery_albums
  AFTER INSERT OR UPDATE OR DELETE ON public.gallery_albums
  FOR EACH ROW EXECUTE FUNCTION public.audit_gallery_albums_trigger();

DROP TRIGGER IF EXISTS trg_audit_gallery_photos ON public.gallery_photos;
CREATE TRIGGER trg_audit_gallery_photos
  AFTER INSERT OR UPDATE OR DELETE ON public.gallery_photos
  FOR EACH ROW EXECUTE FUNCTION public.audit_gallery_photos_trigger();

DROP TRIGGER IF EXISTS trg_audit_contact_messages ON public.contact_messages;
CREATE TRIGGER trg_audit_contact_messages
  AFTER UPDATE OR DELETE ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.audit_contact_messages_trigger();

DROP TRIGGER IF EXISTS trg_audit_site_settings ON public.site_settings;
CREATE TRIGGER trg_audit_site_settings
  AFTER UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.audit_site_settings_trigger();

DROP TRIGGER IF EXISTS trg_audit_admin_profiles ON public.admin_profiles;
CREATE TRIGGER trg_audit_admin_profiles
  AFTER INSERT OR UPDATE OR DELETE ON public.admin_profiles
  FOR EACH ROW EXECUTE FUNCTION public.audit_admin_profiles_trigger();

-- Cabut hak eksekusi langsung pada fungsi trigger dari publik & klien
REVOKE ALL ON FUNCTION public.audit_articles_trigger() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_agendas_trigger() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_management_periods_trigger() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_management_members_trigger() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_gallery_albums_trigger() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_gallery_photos_trigger() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_contact_messages_trigger() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_site_settings_trigger() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_admin_profiles_trigger() FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 5. LOCKDOWN HAK EKSEKUSI FUNGSI RPC YANG SUDAH ADA
-- ============================================================================

REVOKE ALL ON FUNCTION public.activate_management_period(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_management_period(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.set_album_cover_photo(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_album_cover_photo(uuid, uuid) TO authenticated;

ALTER FUNCTION public.is_active_admin() SET search_path = public, pg_temp;
ALTER FUNCTION public.is_super_admin() SET search_path = public, pg_temp;
ALTER FUNCTION public.activate_management_period(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.set_album_cover_photo(uuid, uuid) SET search_path = public, pg_temp;

-- ============================================================================
-- 6. PERBAIKAN PRIORITAS C: KEAMANAN STORAGE & PEMISAHAN BUCKET PRIVAT
-- ============================================================================

-- Bucket privat untuk aset draf / internal yang memerlukan Signed URL
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media-private',
  'media-private',
  false,
  3145728,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Perketat folder bucket publik 'media' (hanya folder terverifikasi yang boleh ditulis admin)
DROP POLICY IF EXISTS "Admin aktif dapat mengunggah media" ON storage.objects;
CREATE POLICY "Admin aktif dapat mengunggah media terkurasi"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'media'
    AND public.is_active_admin()
    AND (storage.foldername(name))[1] IN ('articles', 'management', 'gallery', 'site')
  );

DROP POLICY IF EXISTS "Admin aktif dapat memperbarui media" ON storage.objects;
CREATE POLICY "Admin aktif dapat memperbarui media terkurasi"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'media'
    AND public.is_active_admin()
    AND (storage.foldername(name))[1] IN ('articles', 'management', 'gallery', 'site')
  )
  WITH CHECK (
    bucket_id = 'media'
    AND public.is_active_admin()
    AND (storage.foldername(name))[1] IN ('articles', 'management', 'gallery', 'site')
  );

DROP POLICY IF EXISTS "Admin aktif dapat menghapus media" ON storage.objects;
CREATE POLICY "Admin aktif dapat menghapus media terkurasi"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'media'
    AND public.is_active_admin()
    AND (storage.foldername(name))[1] IN ('articles', 'management', 'gallery', 'site')
  );

-- Kebijakan bucket privat 'media-private': HANYA administrator aktif (tidak ada akses publik/anon)
CREATE POLICY "Admin aktif dapat melihat media privat"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'media-private'
    AND public.is_active_admin()
  );

CREATE POLICY "Admin aktif dapat mengunggah media privat"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'media-private'
    AND public.is_active_admin()
    AND (storage.foldername(name))[1] IN ('drafts', 'internal')
  );

CREATE POLICY "Admin aktif dapat memperbarui media privat"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'media-private'
    AND public.is_active_admin()
  )
  WITH CHECK (
    bucket_id = 'media-private'
    AND public.is_active_admin()
    AND (storage.foldername(name))[1] IN ('drafts', 'internal')
  );

CREATE POLICY "Admin aktif dapat menghapus media privat"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'media-private'
    AND public.is_active_admin()
  );
