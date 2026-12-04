-- Migration 0002: Row Level Security (RLS), Role Guards, & Atomic RPC Functions

-- Fungsi verifikasi administrator aktif (SECURITY DEFINER agar tidak memicu rekursi RLS)
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles
    WHERE id = auth.uid()
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND role = 'super_admin'
  );
$$;

-- Trigger pengaman agar pengguna tidak dapat mengubah role / is_active dirinya sendiri
-- dan tidak menonaktifkan / menurunkan super_admin aktif terakhir
CREATE OR REPLACE FUNCTION public.guard_admin_profile_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  remaining_super_admins integer;
BEGIN
  -- Jika dilakukan dari service_role (auth.uid() IS NULL), izinkan
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- Pengguna non-super_admin hanya boleh memperbarui nama / last_login_at miliknya sendiri
  IF NOT public.is_super_admin() THEN
    IF OLD.id <> auth.uid() THEN
      RAISE EXCEPTION 'Anda tidak memiliki izin mengubah profil administrator lain.';
    END IF;
    IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Anda tidak memiliki izin mengubah peran atau status keaktifan sendiri.';
    END IF;
    RETURN NEW;
  END IF;

  -- Super admin tidak boleh menonaktifkan atau menurunkan peran akunnya sendiri
  IF OLD.id = auth.uid() AND (NEW.is_active = false OR NEW.role <> OLD.role) THEN
    RAISE EXCEPTION 'Anda tidak dapat menonaktifkan atau mengubah peran akun yang sedang digunakan.';
  END IF;

  -- Pastikan selalu tersisa minimal 1 super_admin aktif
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

DROP TRIGGER IF EXISTS trg_guard_admin_profile_mutation ON public.admin_profiles;
CREATE TRIGGER trg_guard_admin_profile_mutation
  BEFORE UPDATE ON public.admin_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_admin_profile_mutation();

-- Aktifkan RLS pada seluruh tabel
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agendas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.management_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.management_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Policies: admin_profiles
CREATE POLICY "Admin aktif dapat membaca daftar profil admin"
  ON public.admin_profiles FOR SELECT
  USING (public.is_active_admin());

CREATE POLICY "Super Admin dapat menambah profil admin"
  ON public.admin_profiles FOR INSERT
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Admin memperbarui profil sendiri atau Super Admin memperbarui akun lain"
  ON public.admin_profiles FOR UPDATE
  USING (public.is_super_admin() OR (id = auth.uid() AND public.is_active_admin()))
  WITH CHECK (public.is_super_admin() OR (id = auth.uid() AND public.is_active_admin()));

CREATE POLICY "Super Admin dapat menghapus akun admin lain"
  ON public.admin_profiles FOR DELETE
  USING (public.is_super_admin() AND id <> auth.uid());

-- Policies: article_categories
CREATE POLICY "Publik dapat membaca kategori artikel"
  ON public.article_categories FOR SELECT
  USING (true);

CREATE POLICY "Admin aktif dapat mengelola kategori artikel"
  ON public.article_categories FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- Policies: articles
CREATE POLICY "Publik membaca artikel terbit dan admin membaca semua artikel"
  ON public.articles FOR SELECT
  USING (status = 'published' OR public.is_active_admin());

CREATE POLICY "Admin aktif dapat mengelola artikel"
  ON public.articles FOR INSERT
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menyunting artikel"
  ON public.articles FOR UPDATE
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menghapus artikel"
  ON public.articles FOR DELETE
  USING (public.is_active_admin());

-- Policies: agendas
CREATE POLICY "Publik dapat membaca agenda kegiatan"
  ON public.agendas FOR SELECT
  USING (true);

CREATE POLICY "Admin aktif dapat menambah agenda"
  ON public.agendas FOR INSERT
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menyunting agenda"
  ON public.agendas FOR UPDATE
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menghapus agenda"
  ON public.agendas FOR DELETE
  USING (public.is_active_admin());

-- Policies: management_periods
CREATE POLICY "Publik dapat membaca periode kepengurusan"
  ON public.management_periods FOR SELECT
  USING (true);

CREATE POLICY "Admin aktif dapat menambah periode"
  ON public.management_periods FOR INSERT
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menyunting periode"
  ON public.management_periods FOR UPDATE
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menghapus periode"
  ON public.management_periods FOR DELETE
  USING (public.is_active_admin());

-- Policies: management_members
CREATE POLICY "Publik dapat membaca daftar pengurus"
  ON public.management_members FOR SELECT
  USING (true);

CREATE POLICY "Admin aktif dapat menambah pengurus"
  ON public.management_members FOR INSERT
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menyunting pengurus"
  ON public.management_members FOR UPDATE
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menghapus pengurus"
  ON public.management_members FOR DELETE
  USING (public.is_active_admin());

-- Policies: gallery_albums
CREATE POLICY "Publik membaca album tampil dan admin membaca semua album"
  ON public.gallery_albums FOR SELECT
  USING (status = 'published' OR public.is_active_admin());

CREATE POLICY "Admin aktif dapat menambah album"
  ON public.gallery_albums FOR INSERT
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menyunting album"
  ON public.gallery_albums FOR UPDATE
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menghapus album"
  ON public.gallery_albums FOR DELETE
  USING (public.is_active_admin());

-- Policies: gallery_photos
CREATE POLICY "Publik membaca foto dari album tampil dan admin membaca semua"
  ON public.gallery_photos FOR SELECT
  USING (
    public.is_active_admin()
    OR EXISTS (
      SELECT 1 FROM public.gallery_albums a
      WHERE a.id = album_id AND a.status = 'published'
    )
  );

CREATE POLICY "Admin aktif dapat menambah foto"
  ON public.gallery_photos FOR INSERT
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menyunting foto"
  ON public.gallery_photos FOR UPDATE
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menghapus foto"
  ON public.gallery_photos FOR DELETE
  USING (public.is_active_admin());

-- Policies: contact_messages (Tidak pernah boleh dibaca publik!)
CREATE POLICY "Pengunjung dapat mengirim pesan kontak baru"
  ON public.contact_messages FOR INSERT
  WITH CHECK (status = 'unread');

CREATE POLICY "Admin aktif dapat membaca pesan kontak"
  ON public.contact_messages FOR SELECT
  USING (public.is_active_admin());

CREATE POLICY "Admin aktif dapat memperbarui status pesan kontak"
  ON public.contact_messages FOR UPDATE
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Admin aktif dapat menghapus pesan kontak"
  ON public.contact_messages FOR DELETE
  USING (public.is_active_admin());

-- Policies: activity_logs (Append-only, read-only bagi admin berwenang)
CREATE POLICY "Admin aktif dapat membaca log aktivitas"
  ON public.activity_logs FOR SELECT
  USING (public.is_active_admin());

CREATE POLICY "Admin aktif dapat mencatat log aktivitas sendiri"
  ON public.activity_logs FOR INSERT
  WITH CHECK (public.is_active_admin() AND actor_id = auth.uid());

-- Policies: site_settings
CREATE POLICY "Publik dapat membaca pengaturan situs"
  ON public.site_settings FOR SELECT
  USING (true);

CREATE POLICY "Super Admin dapat memperbarui pengaturan situs"
  ON public.site_settings FOR UPDATE
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- RPC: Aktivasi periode kepengurusan secara atomik
CREATE OR REPLACE FUNCTION public.activate_management_period(target_period_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_active_admin() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya administrator aktif yang dapat mengubah periode.';
  END IF;

  UPDATE public.management_periods
  SET is_active = false
  WHERE is_active = true AND id <> target_period_id;

  UPDATE public.management_periods
  SET is_active = true
  WHERE id = target_period_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Periode kepengurusan tidak ditemukan.';
  END IF;
END;
$$;

-- RPC: Menetapkan foto sampul album secara atomik
CREATE OR REPLACE FUNCTION public.set_album_cover_photo(target_album_id uuid, target_photo_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  chosen_url text;
BEGIN
  IF NOT public.is_active_admin() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya administrator aktif yang dapat mengubah sampul album.';
  END IF;

  SELECT image_url INTO chosen_url
  FROM public.gallery_photos
  WHERE id = target_photo_id AND album_id = target_album_id;

  IF chosen_url IS NULL THEN
    RAISE EXCEPTION 'Foto tidak ditemukan pada album ini.';
  END IF;

  UPDATE public.gallery_photos
  SET is_cover = false
  WHERE album_id = target_album_id AND is_cover = true;

  UPDATE public.gallery_photos
  SET is_cover = true
  WHERE id = target_photo_id;

  UPDATE public.gallery_albums
  SET cover_photo_url = chosen_url
  WHERE id = target_album_id;
END;
$$;
