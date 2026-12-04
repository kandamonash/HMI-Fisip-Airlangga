import { requireSupabase } from '@/src/lib/supabase';
import { validateImageFile } from '@/src/lib/validation';

export type MediaFolder = 'articles' | 'management' | 'gallery' | 'site';

export interface UploadedMedia {
  publicUrl: string;
  path: string;
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function uploadMediaFile(
  file: File,
  folder: MediaFolder
): Promise<UploadedMedia> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const supabase = requireSupabase();
  const ext = MIME_TO_EXT[file.type] || 'jpg';
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const filePath = `${folder}/${uniqueSuffix}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('media')
    .upload(filePath, file, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah berkas: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from('media').getPublicUrl(filePath);
  return {
    publicUrl: data.publicUrl,
    path: filePath,
  };
}

export async function deleteMediaFile(path: string | null | undefined): Promise<void> {
  if (!path) return;
  const supabase = requireSupabase();
  const { error } = await supabase.storage.from('media').remove([path]);
  if (error) {
    // Jangan gagalkan operasi utama bila file lama sudah terhapus di bucket
    console.warn('Peringatan penghapusan media:', error.message);
  }
}
