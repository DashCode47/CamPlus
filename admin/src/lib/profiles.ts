import { supabase } from './supabase';

export type MiniProfile = { id: string; full_name: string | null; avatar_url: string | null };

/** Loads names and avatars for a set of user ids (admins can read every profile). */
export async function fetchProfiles(ids: (string | null | undefined)[]): Promise<Record<string, MiniProfile>> {
  const unique = Array.from(new Set(ids.filter(Boolean))) as string[];
  if (unique.length === 0) return {};
  const out: Record<string, MiniProfile> = {};
  for (let i = 0; i < unique.length; i += 150) {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url')
      .in('id', unique.slice(i, i + 150));
    if (error) throw new Error(error.message);
    for (const p of data ?? []) out[p.id] = p as MiniProfile;
  }
  return out;
}
