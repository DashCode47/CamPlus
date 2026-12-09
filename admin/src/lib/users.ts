import { supabase, unwrap } from './supabase';

export type AdminUser = {
  id: string;
  email: string;
  full_name: string | null;
  career: string | null;
  avatar_url: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  is_admin: boolean;
  is_moderator: boolean;
  is_premium: boolean;
  premium_until: string | null;
  ban_reason: string | null;
  banned_until: string | null;
  banned_at: string | null;
  is_banned: boolean;
  total_count: number;
};

export type UserFilter = 'ALL' | 'BANNED' | 'ADMINS' | 'MODERATORS' | 'PREMIUM';

export async function listUsers(search: string, filter: UserFilter, limit: number, offset: number) {
  return unwrap(
    await supabase.rpc('admin_list_users', {
      p_search: search || null,
      p_filter: filter,
      p_limit: limit,
      p_offset: offset,
    }),
  ) as AdminUser[];
}

export async function getUser(id: string) {
  const rows = unwrap(await supabase.rpc('admin_list_users', { p_user: id, p_limit: 1 })) as AdminUser[];
  return rows[0] ?? null;
}

export async function banUser(id: string, reason: string, days: number | null) {
  return unwrap(
    await supabase.rpc('admin_ban_user', { p_user: id, p_reason: reason, p_days: days }),
  ) as { banned_until: string | null; login_blocked: boolean };
}

export async function unbanUser(id: string) {
  unwrap(await supabase.rpc('admin_unban_user', { p_user: id }));
}

export async function setRole(id: string, role: 'ADMIN' | 'MODERATOR', enabled: boolean) {
  unwrap(await supabase.rpc('admin_set_role', { p_user: id, p_role: role, p_enabled: enabled }));
}

export const displayName = (u: Pick<AdminUser, 'full_name' | 'email'>) =>
  u.full_name?.trim() || u.email.split('@')[0];
