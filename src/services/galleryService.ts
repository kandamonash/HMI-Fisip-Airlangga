import { requireSupabase } from '@/src/lib/supabase';
import { sanitizeSearchTerm } from '@/src/lib/validation';
import { deleteMediaFile, uploadMediaFile } from '@/src/services/storageService';
import type {
  AdminProfile,
  AlbumStatus,
  GalleryAlbum,
  GalleryPhoto,
  PaginatedResult,
} from '@/src/types/models';

export interface ListAlbumsParams {
  page?: number;
  pageSize?: number;
  periodLabel?: string;
  search?: string;
  publishedOnly?: boolean;
}

export async function listGalleryAlbums(
  params: ListAlbumsParams = {}
): Promise<PaginatedResult<GalleryAlbum>> {
  const supabase = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = params.pageSize ?? 9;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('gallery_albums')
    .select('*, gallery_photos(count)', { count: 'exact' })
    .order('event_date', { ascending: false });

  if (params.publishedOnly) {
    query = query.eq('status', 'published');
  }
  if (params.periodLabel && params.periodLabel !== 'all') {
    query = query.eq('period_label', params.periodLabel);
  }
  if (params.search?.trim()) {
    const term = sanitizeSearchTerm(params.search);
    if (term) {
      query = query.ilike('title', `%${term}%`);
    }
  }

  const { data, count, error } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const items: GalleryAlbum[] = (data || []).map((row) => {
    const countData = (row as { gallery_photos?: Array<{ count: number }> }).gallery_photos;
    const photoCount = Array.isArray(countData) && countData[0] ? countData[0].count : 0;
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      event_date: row.event_date,
      period_label: row.period_label,
      description: row.description,
      status: row.status,
      cover_photo_url: row.cover_photo_url,
      created_by: row.created_by,
      created_at: row.created_at,
      updated_at: row.updated_at,
      photo_count: photoCount,
    };
  });

  const total = count ?? 0;
  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function listDistinctAlbumPeriods(publishedOnly = true): Promise<string[]> {
  const supabase = requireSupabase();
  let query = supabase.from('gallery_albums').select('period_label');
  if (publishedOnly) {
    query = query.eq('status', 'published');
  }
  const { data, error } = await query.order('period_label', { ascending: false });
  if (error) throw new Error(error.message);

  const set = new Set<string>();
  (data || []).forEach((row) => {
    if (row.period_label) set.add(row.period_label);
  });
  return Array.from(set);
}

export async function getPublishedAlbumWithPhotos(slug: string): Promise<{
  album: GalleryAlbum;
  photos: GalleryPhoto[];
} | null> {
  const supabase = requireSupabase();
  const { data: album, error } = await supabase
    .from('gallery_albums')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!album) return null;

  const photos = await listPhotosByAlbum(album.id);
  return {
    album: { ...(album as GalleryAlbum), photo_count: photos.length },
    photos,
  };
}

export async function listPhotosByAlbum(albumId: string): Promise<GalleryPhoto[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('gallery_photos')
    .select('*')
    .eq('album_id', albumId)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return (data || []) as GalleryPhoto[];
}

export interface UpsertAlbumInput {
  id?: string;
  title: string;
  slug: string;
  event_date: string;
  period_label: string;
  description: string | null;
  status: AlbumStatus;
}

export async function saveGalleryAlbum(
  input: UpsertAlbumInput,
  actor: AdminProfile
): Promise<GalleryAlbum> {
  const supabase = requireSupabase();
  const payload = {
    title: input.title.trim(),
    slug: input.slug.trim(),
    event_date: input.event_date,
    period_label: input.period_label.trim(),
    description: input.description?.trim() || null,
    status: input.status,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('gallery_albums')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') throw new Error('Slug URL album sudah digunakan.');
      throw new Error(error.message);
    }

    return data as GalleryAlbum;
  }

  const { data, error } = await supabase
    .from('gallery_albums')
    .insert({ ...payload, created_by: actor.id })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') throw new Error('Slug URL album sudah digunakan.');
    throw new Error(error.message);
  }

  return data as GalleryAlbum;
}

export async function deleteGalleryAlbum(
  album: GalleryAlbum,
  _actor?: AdminProfile
): Promise<void> {
  const supabase = requireSupabase();
  const photos = await listPhotosByAlbum(album.id);

  const { error } = await supabase.from('gallery_albums').delete().eq('id', album.id);
  if (error) throw new Error(error.message);

  await Promise.all(photos.map((photo) => deleteMediaFile(photo.image_path)));
}

export async function uploadAlbumPhotos(
  album: GalleryAlbum,
  files: Array<{ file: File; altText: string; caption?: string }>,
  _actor?: AdminProfile
): Promise<GalleryPhoto[]> {
  const supabase = requireSupabase();
  const existing = await listPhotosByAlbum(album.id);
  let nextOrder = existing.length > 0 ? Math.max(...existing.map((p) => p.display_order)) + 1 : 1;

  const inserted: GalleryPhoto[] = [];

  for (const item of files) {
    const uploaded = await uploadMediaFile(item.file, 'gallery');
    const shouldBeCover = existing.length === 0 && inserted.length === 0;

    const { data, error } = await supabase
      .from('gallery_photos')
      .insert({
        album_id: album.id,
        image_url: uploaded.publicUrl,
        image_path: uploaded.path,
        alt_text: item.altText.trim(),
        caption: item.caption?.trim() || null,
        display_order: nextOrder++,
        is_cover: shouldBeCover,
      })
      .select('*')
      .single();

    if (error) {
      await deleteMediaFile(uploaded.path);
      throw new Error(error.message);
    }

    if (shouldBeCover) {
      await supabase
        .from('gallery_albums')
        .update({ cover_photo_url: uploaded.publicUrl })
        .eq('id', album.id);
    }

    inserted.push(data as GalleryPhoto);
  }

  return inserted;
}

export async function updateGalleryPhotoMeta(
  photo: GalleryPhoto,
  updates: { alt_text: string; caption: string | null; display_order: number },
  _actor?: AdminProfile
): Promise<GalleryPhoto> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('gallery_photos')
    .update({
      alt_text: updates.alt_text.trim(),
      caption: updates.caption?.trim() || null,
      display_order: Math.max(1, updates.display_order),
    })
    .eq('id', photo.id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as GalleryPhoto;
}

export async function setAlbumCoverPhoto(
  album: GalleryAlbum,
  photo: GalleryPhoto,
  _actor?: AdminProfile
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.rpc('set_album_cover_photo', {
    target_album_id: album.id,
    target_photo_id: photo.id,
  });

  if (error) throw new Error(error.message);
}

export async function deleteGalleryPhoto(
  album: GalleryAlbum,
  photo: GalleryPhoto,
  _actor?: AdminProfile
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('gallery_photos').delete().eq('id', photo.id);
  if (error) throw new Error(error.message);

  await deleteMediaFile(photo.image_path);

  if (photo.is_cover) {
    const remaining = await listPhotosByAlbum(album.id);
    const nextCover = remaining[0] || null;
    if (nextCover) {
      await supabase.rpc('set_album_cover_photo', {
        target_album_id: album.id,
        target_photo_id: nextCover.id,
      });
    } else {
      await supabase
        .from('gallery_albums')
        .update({ cover_photo_url: null })
        .eq('id', album.id);
    }
  }
}
