import { requireSupabase } from '@/src/lib/supabase';
import { sanitizeEditorialHtml } from '@/src/lib/sanitize';
import { recordActivityLog } from '@/src/services/activityLogService';
import { deleteMediaFile } from '@/src/services/storageService';
import type {
  AdminProfile,
  Article,
  ArticleCategory,
  ArticleStatus,
  PaginatedResult,
} from '@/src/types/models';

export async function listArticleCategories(): Promise<ArticleCategory[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('article_categories')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data || []) as ArticleCategory[];
}

export interface ListArticlesParams {
  page?: number;
  pageSize?: number;
  categorySlug?: string;
  categoryId?: string;
  status?: ArticleStatus | 'all';
  search?: string;
  publishedOnly?: boolean;
}

export async function listArticles(
  params: ListArticlesParams = {}
): Promise<PaginatedResult<Article>> {
  const supabase = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = params.pageSize ?? 8;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let categoryFilterId = params.categoryId;
  if (!categoryFilterId && params.categorySlug && params.categorySlug !== 'all') {
    const { data: cat } = await supabase
      .from('article_categories')
      .select('id')
      .eq('slug', params.categorySlug)
      .maybeSingle();
    categoryFilterId = cat?.id || '00000000-0000-0000-0000-000000000000';
  }

  let query = supabase
    .from('articles')
    .select('*, category:article_categories(*)', { count: 'exact' });

  if (params.publishedOnly) {
    query = query
      .eq('status', 'published')
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
  } else {
    query = query.order('updated_at', { ascending: false });
  }

  if (params.status && params.status !== 'all') {
    query = query.eq('status', params.status);
  }
  if (categoryFilterId && categoryFilterId !== 'all') {
    query = query.eq('category_id', categoryFilterId);
  }
  if (params.search?.trim()) {
    const term = params.search.trim();
    query = query.or(`title.ilike.%${term}%,excerpt.ilike.%${term}%`);
  }

  const { data, count, error } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  return {
    items: (data || []) as Article[],
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function listHomeHighlightArticles(limit = 5): Promise<Article[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('articles')
    .select('*, category:article_categories(*)')
    .eq('status', 'published')
    .order('is_featured', { ascending: false })
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data || []) as Article[];
}

export async function getPublishedArticleBySlug(slug: string): Promise<Article | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('articles')
    .select('*, category:article_categories(*)')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as Article) || null;
}

export async function listRelatedArticles(
  categoryId: string,
  excludeArticleId: string,
  limit = 3
): Promise<Article[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('articles')
    .select('*, category:article_categories(*)')
    .eq('status', 'published')
    .eq('category_id', categoryId)
    .neq('id', excludeArticleId)
    .order('published_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data || []) as Article[];
}

export interface UpsertArticleInput {
  id?: string;
  title: string;
  slug: string;
  category_id: string;
  author_label: string;
  excerpt: string;
  content_html: string;
  cover_image_url: string | null;
  cover_image_path: string | null;
  cover_image_alt: string | null;
  cover_image_caption: string | null;
  status: ArticleStatus;
  is_featured: boolean;
  published_at: string | null;
}

export async function saveArticle(
  input: UpsertArticleInput,
  actor: AdminProfile
): Promise<Article> {
  const supabase = requireSupabase();
  const cleanHtml = sanitizeEditorialHtml(input.content_html);
  const publishedAt =
    input.status === 'published'
      ? input.published_at || new Date().toISOString()
      : input.published_at;

  const payload = {
    title: input.title.trim(),
    slug: input.slug.trim(),
    category_id: input.category_id,
    author_id: actor.id,
    author_label: input.author_label.trim(),
    excerpt: input.excerpt.trim(),
    content_html: cleanHtml,
    cover_image_url: input.cover_image_url,
    cover_image_path: input.cover_image_path,
    cover_image_alt: input.cover_image_url ? (input.cover_image_alt || '').trim() : null,
    cover_image_caption: input.cover_image_url ? input.cover_image_caption?.trim() || null : null,
    status: input.status,
    is_featured: input.is_featured,
    published_at: publishedAt,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('articles')
      .update(payload)
      .eq('id', input.id)
      .select('*, category:article_categories(*)')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Slug URL sudah digunakan oleh artikel lain.');
      }
      throw new Error(error.message);
    }

    await recordActivityLog({
      actorId: actor.id,
      actorName: actor.full_name,
      actionType: input.status === 'published' ? 'PUBLISH' : 'UPDATE',
      moduleName: 'artikel',
      targetId: data.id,
      targetLabel: data.title,
      summary: `${input.status === 'published' ? 'Menyunting/menerbitkan' : 'Menyimpan draf'} artikel: "${data.title}"`,
    });

    return data as Article;
  }

  const { data, error } = await supabase
    .from('articles')
    .insert(payload)
    .select('*, category:article_categories(*)')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Slug URL sudah digunakan oleh artikel lain.');
    }
    throw new Error(error.message);
  }

  await recordActivityLog({
    actorId: actor.id,
    actorName: actor.full_name,
    actionType: input.status === 'published' ? 'PUBLISH' : 'CREATE',
    moduleName: 'artikel',
    targetId: data.id,
    targetLabel: data.title,
    summary: `${input.status === 'published' ? 'Menerbitkan' : 'Membuat draf'} artikel: "${data.title}"`,
  });

  return data as Article;
}

export async function toggleArticleStatus(
  article: Article,
  nextStatus: ArticleStatus,
  actor: AdminProfile
): Promise<Article> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('articles')
    .update({
      status: nextStatus,
      published_at:
        nextStatus === 'published' ? article.published_at || new Date().toISOString() : article.published_at,
    })
    .eq('id', article.id)
    .select('*, category:article_categories(*)')
    .single();

  if (error) throw new Error(error.message);

  await recordActivityLog({
    actorId: actor.id,
    actorName: actor.full_name,
    actionType: nextStatus === 'published' ? 'PUBLISH' : 'UNPUBLISH',
    moduleName: 'artikel',
    targetId: article.id,
    targetLabel: article.title,
    summary: `${nextStatus === 'published' ? 'Menerbitkan' : 'Menarik ke draf'} artikel: "${article.title}"`,
  });

  return data as Article;
}

export async function deleteArticle(article: Article, actor: AdminProfile): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('articles').delete().eq('id', article.id);
  if (error) throw new Error(error.message);

  await deleteMediaFile(article.cover_image_path);

  await recordActivityLog({
    actorId: actor.id,
    actorName: actor.full_name,
    actionType: 'DELETE',
    moduleName: 'artikel',
    targetId: article.id,
    targetLabel: article.title,
    summary: `Menghapus artikel: "${article.title}"`,
  });
}
