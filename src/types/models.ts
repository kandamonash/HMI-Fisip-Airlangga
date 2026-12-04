export type AdminRole = 'super_admin' | 'editor';

export interface AdminProfile {
  id: string;
  full_name: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ArticleCategory {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  created_at: string;
}

export type ArticleStatus = 'draft' | 'published';

export interface Article {
  id: string;
  category_id: string;
  category?: ArticleCategory | null;
  author_id: string | null;
  author_label: string;
  title: string;
  slug: string;
  excerpt: string;
  content_html: string;
  cover_image_url: string | null;
  cover_image_path: string | null;
  cover_image_alt: string | null;
  cover_image_caption: string | null;
  status: ArticleStatus;
  is_featured: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type AgendaStatus = 'draft' | 'scheduled' | 'completed' | 'cancelled';

export interface Agenda {
  id: string;
  title: string;
  slug: string;
  start_date: string;
  end_date: string | null;
  time_label: string;
  location_or_platform: string;
  organizer_unit: string;
  target_audience: string | null;
  description: string;
  registration_url: string | null;
  status: AgendaStatus;
  status_note: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ManagementPeriod {
  id: string;
  period_range: string;
  cabinet_name: string | null;
  is_active: boolean;
  use_photo_layout: boolean;
  created_at: string;
  updated_at: string;
  member_count?: number;
}

export type ManagementGroupType = 'harian' | 'bidang';

export interface ManagementMember {
  id: string;
  period_id: string;
  full_name: string;
  position_title: string;
  group_type: ManagementGroupType;
  department_name: string | null;
  display_order: number;
  photo_url: string | null;
  photo_path: string | null;
  created_at: string;
  updated_at: string;
}

export type AlbumStatus = 'published' | 'draft';

export interface GalleryAlbum {
  id: string;
  title: string;
  slug: string;
  event_date: string;
  period_label: string;
  description: string | null;
  status: AlbumStatus;
  cover_photo_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  photo_count?: number;
}

export interface GalleryPhoto {
  id: string;
  album_id: string;
  image_url: string;
  image_path: string;
  alt_text: string;
  caption: string | null;
  display_order: number;
  is_cover: boolean;
  created_at: string;
}

export type ContactMessageStatus = 'unread' | 'read' | 'resolved';

export interface ContactMessage {
  id: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  message_body: string;
  status: ContactMessageStatus;
  created_at: string;
  updated_at: string;
}

export type ActivityModule =
  | 'auth'
  | 'artikel'
  | 'agenda'
  | 'kepengurusan'
  | 'galeri'
  | 'pesan'
  | 'administrator'
  | 'pengaturan';

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  actor_name: string;
  action_type: string;
  module_name: ActivityModule;
  target_id: string | null;
  target_label: string | null;
  summary: string;
  created_at: string;
}

export interface SocialLinkItem {
  platform: string;
  url: string;
}

export interface SiteSettings {
  id: number;
  organization_name: string;
  official_logo_url: string | null;
  home_statement: string | null;
  home_hero_image_url: string | null;
  home_hero_image_path: string | null;
  home_hero_image_alt: string | null;
  secretariat_address: string | null;
  service_hours: string | null;
  official_email: string | null;
  maps_url: string | null;
  social_links: SocialLinkItem[];
  profile_about_html: string | null;
  profile_history_html: string | null;
  profile_vision: string | null;
  profile_missions: string[];
  profile_updated_at: string | null;
  updated_at: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
