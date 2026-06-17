import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/supabase';

type Profile = Database['public']['Tables']['profiles']['Row'];

interface AuthContextType {
  user: Profile | null;
  loading: boolean;
  signIn: (userId: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasSuperAdmin: boolean | null;
  signupAdmin: (userId: string, fullName: string, password: string, mobile: string) => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasSuperAdmin, setHasSuperAdmin] = useState<boolean | null>(null);

  const fetchProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return data;
  }, []);

  const refreshUser = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const profile = await fetchProfile(session.user.id);
      setUser(profile);
    } else {
      setUser(null);
    }
  }, [fetchProfile]);

  const checkSuperAdmin = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('has_super_admin');
      if (!error) {
        setHasSuperAdmin(data as boolean);
      }
    } catch {
      setHasSuperAdmin(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        await refreshUser();
        await checkSuperAdmin();
      } finally {
        setLoading(false);
      }
    };
    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        (async () => {
          const profile = await fetchProfile(session.user.id);
          setUser(profile);
        })();
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [refreshUser, fetchProfile, checkSuperAdmin]);

  const signIn = async (userId: string, password: string) => {
    try {
      const { data: rows, error: profileError } = await supabase
        .rpc('get_profile_for_login', { p_user_id: userId });

      const profileData = rows?.[0] ?? null;

      if (profileError || !profileData) {
        return { error: new Error('Invalid User ID') };
      }

      if (!profileData.is_active) {
        return { error: new Error('Account is deactivated. Contact admin.') };
      }

      const { data: authUserRow, error: authQueryError } = await supabase
        .rpc('get_auth_email_by_id', { p_user_id: profileData.auth_id });

      let loginEmail = '';
      if (authUserRow && !authQueryError) {
        loginEmail = authUserRow;
      }

      if (!loginEmail) {
        loginEmail = `${userId}@bawri.local`;
      }

      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });

      if (authError) {
        if (loginEmail !== `${userId}@bawri.local`) {
          const { data: fallbackData, error: fallbackError } = await supabase.auth.signInWithPassword({
            email: `${userId}@bawri.local`,
            password,
          });
          if (fallbackError) {
            return { error: fallbackError };
          }
          if (fallbackData.user) {
            const profile = await fetchProfile(fallbackData.user.id);
            setUser(profile);
          }
          return { error: null };
        }
        return { error: authError };
      }

      if (authData.user) {
        const profile = await fetchProfile(authData.user.id);
        setUser(profile);
        try {
          await supabase.from('login_history').insert({
            user_id: authData.user.id,
            ip_address: null,
          });
        } catch {}
      }

      return { error: null };
    } catch (err) {
      return { error: err as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const signupAdmin = async (userId: string, fullName: string, password: string, mobile: string): Promise<{ error: string | null }> => {
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const res = await fetch(`${supabaseUrl}/functions/v1/create-super-admin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supabaseAnonKey}`,
          apikey: supabaseAnonKey,
        },
        body: JSON.stringify({ user_id: userId, full_name: fullName, password, mobile }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        return { error: data.error || 'Failed to create admin account' };
      }

      setHasSuperAdmin(true);
      return { error: null };
    } catch {
      return { error: 'Network error. Please try again.' };
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, refreshUser, hasSuperAdmin, signupAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
