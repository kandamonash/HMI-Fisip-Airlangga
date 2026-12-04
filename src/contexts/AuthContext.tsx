import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/src/lib/supabase';
import type { AdminProfile } from '@/src/types/models';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: AdminProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const fetchAdminProfile = useCallback(async (userId: string): Promise<AdminProfile | null> => {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('admin_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const typed = data as AdminProfile;
    if (!typed.is_active) {
      await supabase.auth.signOut();
      return null;
    }

    return typed;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!supabase || !session?.user) {
      setProfile(null);
      return;
    }
    const fetched = await fetchAdminProfile(session.user.id);
    setProfile(fetched);
  }, [fetchAdminProfile, session?.user]);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const initAuth = async () => {
      try {
        const {
          data: { session: initialSession },
        } = await client.auth.getSession();

        if (!mounted) return;
        setSession(initialSession);

        if (initialSession?.user) {
          const loadedProfile = await fetchAdminProfile(initialSession.user.id);
          if (!mounted) return;
          if (!loadedProfile) {
            setSession(null);
            setProfile(null);
          } else {
            setProfile(loadedProfile);
          }
        } else {
          setProfile(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initAuth();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);

      if (nextSession?.user) {
        void fetchAdminProfile(nextSession.user.id).then((loadedProfile) => {
          if (!mounted) return;
          if (!loadedProfile) {
            setSession(null);
            setProfile(null);
          } else {
            setProfile(loadedProfile);
          }
        });
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchAdminProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        throw new Error('Koneksi Supabase belum dikonfigurasi.');
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error || !data.user) {
        throw new Error('Surel atau kata sandi tidak sesuai.');
      }

      const loadedProfile = await fetchAdminProfile(data.user.id);
      if (!loadedProfile) {
        await supabase.auth.signOut();
        throw new Error('Akun tidak terdaftar sebagai administrator aktif.');
      }

      setSession(data.session);
      setProfile(loadedProfile);

      // Catat waktu masuk terakhir & log aktivitas nyata
      await supabase
        .from('admin_profiles')
        .update({ last_login_at: new Date().toISOString() })
        .eq('id', loadedProfile.id);

      await supabase.from('activity_logs').insert({
        actor_id: loadedProfile.id,
        actor_name: loadedProfile.full_name,
        action_type: 'LOGIN',
        module_name: 'auth',
        target_id: loadedProfile.id,
        target_label: loadedProfile.email,
        summary: `Masuk ke portal administrator: "${loadedProfile.full_name}"`,
      });
    },
    [fetchAdminProfile]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    if (profile) {
      await supabase.from('activity_logs').insert({
        actor_id: profile.id,
        actor_name: profile.full_name,
        action_type: 'LOGOUT',
        module_name: 'auth',
        target_id: profile.id,
        target_label: profile.email,
        summary: `Keluar dari portal administrator: "${profile.full_name}"`,
      });
    }
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, [profile]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        isAuthenticated: Boolean(session?.user && profile && profile.is_active),
        isSuperAdmin: profile?.role === 'super_admin' && profile.is_active,
        signIn,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
