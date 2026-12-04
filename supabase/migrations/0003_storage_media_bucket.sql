-- Migration 0003: Supabase Storage Bucket & Security Policies for Media Uploads

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media',
  'media',
  true,
  3145728,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Publik dapat membaca file gambar pada bucket media
CREATE POLICY "Publik dapat melihat media organisasi"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'media');

-- Hanya administrator aktif yang dapat mengunggah media
CREATE POLICY "Admin aktif dapat mengunggah media"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'media'
    AND public.is_active_admin()
  );

-- Hanya administrator aktif yang dapat memperbarui metadata media
CREATE POLICY "Admin aktif dapat memperbarui media"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'media'
    AND public.is_active_admin()
  )
  WITH CHECK (
    bucket_id = 'media'
    AND public.is_active_admin()
  );

-- Hanya administrator aktif yang dapat menghapus media
CREATE POLICY "Admin aktif dapat menghapus media"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'media'
    AND public.is_active_admin()
  );
