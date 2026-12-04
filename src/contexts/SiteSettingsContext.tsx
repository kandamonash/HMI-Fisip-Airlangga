import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { OFFICIAL_ORG_NAME } from '@/src/constants/branding';
import { isSupabaseConfigured, supabase } from '@/src/lib/supabase';
import type { SiteSettings, SocialLinkItem } from '@/src/types/models';

const FALLBACK_SETTINGS: SiteSettings = {
  id: 1,
  organization_name: OFFICIAL_ORG_NAME,
  official_logo_url: null,
  home_statement: null,
  home_hero_image_url: null,
  home_hero_image_path: null,
  home_hero_image_alt: null,
  secretariat_address: null,
  service_hours: null,
  official_email: null,
  maps_url: null,
  social_links: [],
  profile_about_html: null,
  profile_history_html: null,
  profile_vision: null,
  profile_missions: [],
  profile_updated_at: null,
  updated_at: new Date().toISOString(),
};

interface SiteSettingsContextValue {
  settings: SiteSettings;
  loading: boolean;
  error: string | null;
  reloadSettings: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | undefined>(undefined);

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(FALLBACK_SETTINGS);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const reloadSettings = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('site_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (fetchError) throw fetchError;
      if (data) {
        setSettings({
          ...FALLBACK_SETTINGS,
          ...data,
          social_links: Array.isArray(data.social_links)
            ? (data.social_links as SocialLinkItem[])
            : [],
          profile_missions: Array.isArray(data.profile_missions)
            ? (data.profile_missions as string[])
            : [],
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pengaturan situs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadSettings();
  }, [reloadSettings]);

  return (
    <SiteSettingsContext.Provider value={{ settings, loading, error, reloadSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings(): SiteSettingsContextValue {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) {
    throw new Error('useSiteSettings must be used within SiteSettingsProvider');
  }
  return ctx;
}
