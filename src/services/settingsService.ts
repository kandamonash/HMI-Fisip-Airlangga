import { requireSupabase } from '@/src/lib/supabase';
import { sanitizeEditorialHtml } from '@/src/lib/sanitize';
import { deleteMediaFile } from '@/src/services/storageService';
import type { AdminProfile, SiteSettings, SocialLinkItem } from '@/src/types/models';

export interface UpdateSiteIdentityInput {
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
}

export interface UpdateProfileContentInput {
  profile_about_html: string | null;
  profile_history_html: string | null;
  profile_vision: string | null;
  profile_missions: string[];
}

export async function updateSiteIdentitySettings(
  input: UpdateSiteIdentityInput,
  _actor?: AdminProfile
): Promise<SiteSettings> {
  const supabase = requireSupabase();

  const { data: previousRow } = await supabase
    .from('site_settings')
    .select('home_hero_image_path')
    .eq('id', 1)
    .maybeSingle();

  const nextHeroPath = input.home_hero_image_path || null;

  const { data, error } = await supabase
    .from('site_settings')
    .update({
      organization_name: input.organization_name.trim(),
      official_logo_url: input.official_logo_url?.trim() || null,
      home_statement: input.home_statement?.trim() || null,
      home_hero_image_url: input.home_hero_image_url || null,
      home_hero_image_path: nextHeroPath,
      home_hero_image_alt: input.home_hero_image_url ? input.home_hero_image_alt?.trim() || null : null,
      secretariat_address: input.secretariat_address?.trim() || null,
      service_hours: input.service_hours?.trim() || null,
      official_email: input.official_email?.trim() || null,
      maps_url: input.maps_url?.trim() || null,
      social_links: input.social_links
        .filter((s) => s.platform.trim() && s.url.trim())
        .map((s) => ({ platform: s.platform.trim(), url: s.url.trim() })),
    })
    .eq('id', 1)
    .select('*')
    .single();

  if (error) throw new Error(error.message);

  const oldHeroPath = previousRow?.home_hero_image_path as string | null | undefined;
  if (oldHeroPath && oldHeroPath !== nextHeroPath) {
    await deleteMediaFile(oldHeroPath);
  }

  return data as SiteSettings;
}

export async function updateProfilePageContent(
  input: UpdateProfileContentInput,
  _actor?: AdminProfile
): Promise<SiteSettings> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('site_settings')
    .update({
      profile_about_html: input.profile_about_html
        ? sanitizeEditorialHtml(input.profile_about_html)
        : null,
      profile_history_html: input.profile_history_html
        ? sanitizeEditorialHtml(input.profile_history_html)
        : null,
      profile_vision: input.profile_vision?.trim() || null,
      profile_missions: input.profile_missions.map((m) => m.trim()).filter(Boolean),
      profile_updated_at: new Date().toISOString(),
    })
    .eq('id', 1)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as SiteSettings;
}
