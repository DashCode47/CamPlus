/**
 * Supabase answers in English; the student reads these instead. `field` says
 * which field of the form the message belongs to, when it belongs to one.
 */
export interface AuthProblem {
  message: string;
  field?: 'email' | 'password';
}

interface RawAuthError {
  message: string;
  code?: string;
  status?: number;
}

export const MIN_PASSWORD = 6;
export const OFFLINE_MESSAGE = 'No hay conexión. Revisa tu internet e intenta de nuevo.';
export const EMAIL_TAKEN_MESSAGE = 'Ya hay una cuenta con este correo. Inicia sesión o recupera tu contraseña.';
export const UNCONFIRMED_MESSAGE = 'Falta confirmar tu correo. Abre el enlace que te enviamos y vuelve a intentar.';

const describe = (error: RawAuthError) => `${error.code ?? ''} ${error.message}`.toLowerCase();

const shared = (error: RawAuthError, text: string): AuthProblem | null => {
  if (/network|fetch/.test(text)) {return { message: OFFLINE_MESSAGE };}
  if (error.status === 429 || /rate.?limit|security purposes/.test(text)) {
    return { message: 'Hiciste varios intentos seguidos. Espera unos minutos y prueba de nuevo.' };
  }
  return null;
};

export const signUpProblem = (error: RawAuthError): AuthProblem => {
  const text = describe(error);
  const common = shared(error, text);
  if (common) {return common;}
  if (/already|user_exists|email_exists/.test(text)) {return { field: 'email', message: EMAIL_TAKEN_MESSAGE };}
  if (/password/.test(text)) {
    return { field: 'password', message: 'Esa contraseña es muy débil. Usa una más larga, con letras y números.' };
  }
  if (/email/.test(text)) {return { field: 'email', message: 'Ese correo no es válido. Revisa que esté bien escrito.' };}
  return { message: 'No pudimos crear tu cuenta. Intenta de nuevo en un momento.' };
};

export const signInMessage = (error: RawAuthError): string => {
  const text = describe(error);
  const common = shared(error, text);
  if (common) {return common.message;}
  if (/not.?confirmed/.test(text)) {return UNCONFIRMED_MESSAGE;}
  if (/invalid.*credentials|invalid_grant/.test(text)) {return 'El correo o la contraseña no son correctos.';}
  return 'No pudimos iniciar sesión. Intenta de nuevo en un momento.';
};

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmailShaped = (email: string): boolean => EMAIL_SHAPE.test(email.trim());
