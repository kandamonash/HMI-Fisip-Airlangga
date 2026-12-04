import { requireSupabase } from '@/src/lib/supabase';
import { validateImageFileSignature } from '@/src/lib/validation';

export type MediaFolder = 'articles' | 'management' | 'gallery' | 'site';
export type PrivateMediaFolder = 'drafts' | 'internal';
export type StorageBucketName = 'media' | 'media-private';

const PUBLIC_FOLDERS: readonly string[] = ['articles', 'management', 'gallery', 'site'];
const PRIVATE_FOLDERS: readonly string[] = ['drafts', 'internal'];

export interface UploadedMedia {
  publicUrl: string;
  path: string;
}

export interface UploadedPrivateMedia {
  path: string;
  bucket: 'media-private';
}

export interface DeleteMediaResult {
  ok: boolean;
  error?: string;
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function generateSafeFilename(fileType: string): string {
  const ext = MIME_TO_EXT[fileType] || 'jpg';
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${uniqueSuffix}.${ext}`;
}

export async function uploadMediaFile(
  file: File,
  folder: MediaFolder
): Promise<UploadedMedia> {
  if (!PUBLIC_FOLDERS.includes(folder)) {
    throw new Error('Folder penyimpanan publik tidak valid.');
  }

  const validationError = await validateImageFileSignature(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const supabase = requireSupabase();
  const filePath = `${folder}/${generateSafeFilename(file.type)}`;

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

export async function uploadPrivateMediaFile(
  file: File,
  folder: PrivateMediaFolder
): Promise<UploadedPrivateMedia> {
  if (!PRIVATE_FOLDERS.includes(folder)) {
    throw new Error('Folder penyimpanan privat tidak valid.');
  }

  const validationError = await validateImageFileSignature(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const supabase = requireSupabase();
  const filePath = `${folder}/${generateSafeFilename(file.type)}`;

  const { error: uploadError } = await supabase.storage
    .from('media-private')
    .upload(filePath, file, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah berkas privat: ${uploadError.message}`);
  }

  return {
    path: filePath,
    bucket: 'media-private',
  };
}

export async function getSignedMediaUrl(
  path: string,
  expiresInSeconds = 300
): Promise<string> {
  if (!path || path.includes('..') || path.startsWith('/')) {
    throw new Error('Jalur berkas privat tidak valid.');
  }
  const supabase = requireSupabase();
  const { data, error } = await supabase.storage
    .from('media-private')
    .createSignedUrl(path, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Gagal membuat tautan akses sementara untuk berkas privat.');
  }

  return data.signedUrl;
}

export async function deleteMediaFile(
  path: string | null | undefined,
  bucket: StorageBucketName = 'media'
): Promise<DeleteMediaResult> {
  if (!path) return { ok: true };

  const trimmed = path.trim();
  if (!trimmed || trimmed.includes('..') || trimmed.startsWith('/')) {
    return { ok: false, error: 'Jalur media tidak valid.' };
  }

  const folder = trimmed.split('/')[0];
  const allowedFolders = bucket === 'media-private' ? PRIVATE_FOLDERS : PUBLIC_FOLDERS;
  if (!allowedFolders.includes(folder)) {
    return { ok: false, error: 'Folder media tidak sesuai bucket tujuan.' };
  }

  const supabase = requireSupabase();
  const { error } = await supabase.storage.from(bucket).remove([trimmed]);
  if (error) {
    console.warn(`Peringatan penghapusan media (${bucket}):`, error.message);
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
