import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !anonKey) {
  throw new Error('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en admin/.env');
}

export const supabase = createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'camplus-admin-auth' },
});

/** Throws a readable error when a Supabase call fails. */
export function unwrap<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

/** Records an action in admin_audit_log. Never blocks the action itself. */
export async function logAction(
  action: string,
  entityType: string,
  entityId?: string | null,
  details: Record<string, unknown> = {},
) {
  const { error } = await supabase.rpc('admin_log', {
    p_action: action,
    p_entity_type: entityType,
    p_entity_id: entityId ?? null,
    p_details: details,
  });
  if (error) console.warn('No se pudo registrar la acción', error.message);
}

/** Uploads a picture to the admin-media bucket and returns its public URL. */
export async function uploadImage(file: File, folder: string): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from('admin-media')
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from('admin-media').getPublicUrl(path).data.publicUrl;
}
