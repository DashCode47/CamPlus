import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type Role = 'ADMIN' | 'MODERATOR' | null;

interface AuthState {
  loading: boolean;
  session: Session | null;
  role: Role;
  roleError: string | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadRole = async (s: Session | null) => {
      setSession(s);
      if (!s) {
        setRole(null);
        setLoading(false);
        return;
      }
      const { data, error } = await supabase.rpc('admin_my_role');
      if (!active) return;
      if (error) {
        setRoleError(
          error.message.includes('admin_my_role')
            ? 'Falta aplicar la migración admin_panel_v1.sql en Supabase.'
            : error.message,
        );
        setRole(null);
      } else {
        setRoleError(null);
        setRole((data as Role) ?? null);
      }
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data }) => loadRole(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        setLoading(true);
        loadRole(s);
      } else {
        setSession(s);
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) return null;
    if (error.message.toLowerCase().includes('invalid login')) return 'Correo o contraseña incorrectos.';
    return error.message;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ loading, session, role, roleError, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth fuera de AuthProvider');
  return ctx;
}
