import { supabase } from '../../lib/supabase';

export type ReportTarget = 'PRODUCT' | 'EVENT' | 'PLAN' | 'TRIP';

export type ContentReportReason =
  | 'ESTAFA' | 'ACOSO' | 'ODIO' | 'DATOS_PERSONALES' | 'SEXUAL' | 'MENORES' | 'PELIGROSO' | 'SPAM' | 'OTRO';

export const CONTENT_REPORT_REASONS: Array<{ value: ContentReportReason; label: string }> = [
  { value: 'ESTAFA', label: 'Parece una estafa o es falso' },
  { value: 'PELIGROSO', label: 'Es peligroso o ilegal' },
  { value: 'ACOSO', label: 'Acoso o burla a alguien' },
  { value: 'ODIO', label: 'Odio o discriminación' },
  { value: 'SEXUAL', label: 'Contenido sexual' },
  { value: 'MENORES', label: 'Abuso o explotación de menores' },
  { value: 'DATOS_PERSONALES', label: 'Expone datos de una persona' },
  { value: 'SPAM', label: 'Spam o publicidad' },
  { value: 'OTRO', label: 'Otro motivo' },
];

/** Sends the report to the admins. `isNew` is false if this student had already reported it. */
export async function reportContent(
  target: ReportTarget,
  id: string,
  reason: ContentReportReason,
): Promise<{ isNew: boolean; problem: string | null }> {
  try {
    const { data, error } = await supabase.rpc('report_content', { p_type: target, p_id: id, p_reason: reason });
    if (error) {
      // P0001: the function's own messages, already written for the student.
      return { isNew: false, problem: error.code === 'P0001' ? error.message : 'Revisa tu conexión e intenta de nuevo.' };
    }
    return { isNew: data === true, problem: null };
  } catch {
    return { isNew: false, problem: 'Revisa tu conexión e intenta de nuevo.' };
  }
}
