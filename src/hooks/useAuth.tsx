import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { isLocalMode, isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { Profile } from '../lib/types';

const LOCAL_USER_KEY = 'local_user';
const LOCAL_PROFILE_KEY = 'local_profile';

function readLocalUser(): User | null {
  const raw = localStorage.getItem(LOCAL_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function readLocalProfile(): Profile | null {
  const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Profile;
  } catch {
    return null;
  }
}

function writeLocalSession(email: string) {
  const existingUser = readLocalUser();
  const id = existingUser?.id ?? crypto.randomUUID();
  const user = { id, email } as User;
  const existingProfile = readLocalProfile();
  const profile: Profile = {
    id,
    email,
    role: existingProfile?.role ?? 'user',
    approved: true,
    created_at: existingProfile?.created_at ?? new Date().toISOString()
  };
  localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
  localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
  return { user, profile };
}

function clearLocalSession() {
  localStorage.removeItem(LOCAL_USER_KEY);
  localStorage.removeItem(LOCAL_PROFILE_KEY);
}

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  signup: (email: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string, email?: string | null) => {
    if (!supabase) return;
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (!data && email) {
      const { data: created } = await supabase
        .from('profiles')
        .insert({ id: userId, email, role: 'user', approved: false })
        .select('*')
        .single();
      setProfile((created ?? null) as Profile | null);
      return;
    }
    setProfile((data ?? null) as Profile | null);
  };

  useEffect(() => {
    if (isLocalMode) {
      const localUser = readLocalUser();
      const localProfile = readLocalProfile();
      setUser(localUser);
      setProfile(localProfile);
      setLoading(false);
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      if (data.session?.user?.id) {
        fetchProfile(data.session.user.id, data.session.user.email).finally(() =>
          setLoading(false)
        );
      } else {
        setLoading(false);
      }
    });
    const { data: subscription } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setUser(session?.user ?? null);
        if (session?.user?.id) {
          await fetchProfile(session.user.id, session.user.email);
        } else {
          setProfile(null);
        }
      }
    );
    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    if (isLocalMode) {
      const session = writeLocalSession(email);
      setUser(session.user);
      setProfile(session.profile);
      return null;
    }
    if (!supabase) return 'Supabase is not configured.';
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error?.message ?? null;
  };

  const signup = async (email: string, password: string) => {
    if (isLocalMode) {
      const session = writeLocalSession(email);
      setUser(session.user);
      setProfile(session.profile);
      return null;
    }
    if (!supabase) return 'Supabase is not configured.';
    const { error } = await supabase.auth.signUp({ email, password });
    return error?.message ?? null;
  };

  const logout = async () => {
    if (isLocalMode) {
      clearLocalSession();
      setUser(null);
      setProfile(null);
      return;
    }
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const value = useMemo(
    () => ({ user, profile, loading, login, signup, logout }),
    [user, profile, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
