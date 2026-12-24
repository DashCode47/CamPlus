import { createRecoveryClient, supabase } from '../../../../lib/supabase';
import { Either, right, left } from '../../../../core/utils/either';
import { Failure } from '../../../../core/errors/failure';
import { IAuthRepository, LoginData, RegisterData, RegisterFailure, RegisterResult, ResetPasswordData } from '../../domain/repositories/auth.repository';
import { AuthUser } from '../../domain/entities/auth_user.entity';
import { mapProfileToAuthUser } from '../mappers/auth.mapper';
import { EMAIL_TAKEN_MESSAGE, OFFLINE_MESSAGE, signInMessage, signUpProblem } from '../../../../core/utils/auth-message';

const BANNED_MESSAGE = 'Tu cuenta está suspendida. Si crees que es un error, escríbenos.';

/**
 * Returns a message when the user is blocked from the admin panel (user_bans),
 * or null. A missing table or a network error never blocks the user.
 */
async function getBanMessage(userId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('user_bans')
    .select('reason, banned_until')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return null;
  if (data.banned_until && new Date(data.banned_until).getTime() <= Date.now()) return null;
  const until = data.banned_until
    ? ` hasta el ${new Date(data.banned_until).toLocaleDateString('es-EC', { day: 'numeric', month: 'long' })}`
    : '';
  return `Tu cuenta está suspendida${until}. Motivo: ${data.reason}`;
}

/** Supabase answers in English; the student reads this instead. */
function recoveryMessage(error: { message: string; code?: string; status?: number }): string {
  const text = `${error.code ?? ''} ${error.message}`.toLowerCase();
  if (/network|fetch/.test(text)) {return OFFLINE_MESSAGE;}
  if (/otp|expired|invalid.*token|token.*invalid/.test(text)) {return 'El código no es correcto o ya venció. Revisa tu correo o pide otro.';}
  if (error.status === 429 || /rate.?limit|security purposes/.test(text)) {return 'Pediste varios códigos seguidos. Espera unos minutos e intenta de nuevo.';}
  if (/same.?password|different from the old/.test(text)) {return 'La contraseña nueva debe ser distinta de la anterior.';}
  if (/weak.?password|at least/.test(text)) {return 'Esa contraseña es muy débil. Usa una más larga, con letras y números.';}
  return 'Algo falló. Intenta de nuevo en un momento.';
}

/** Folders where a student's own photos live: `<bucket>/<user id>/...`. */
const PHOTO_BUCKETS = ['avatars', 'posts', 'events'];

/**
 * Never '*': the database doesn't let the app read `email` from profiles
 * (profile_emails_v1.sql). The user's own email comes from their session.
 */
const PROFILE_COLUMNS = 'id, full_name, career, gender, interests, avatar_url, created_at, updated_at';

/** Every file path inside a storage folder, subfolders included. */
async function listFiles(bucket: string, folder: string): Promise<string[]> {
  const paths: string[] = [];
  const PAGE = 100;
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabase.storage.from(bucket).list(folder, { limit: PAGE, offset });
    if (error) {throw error;}
    for (const item of data) {
      const path = `${folder}/${item.name}`;
      // Subfolders come without an id.
      if (item.id) {paths.push(path);} else {paths.push(...(await listFiles(bucket, path)));}
    }
    if (data.length < PAGE) {return paths;}
  }
}

export class AuthRepositoryImpl implements IAuthRepository {
  // Kept between tries: the code works only once, so if the new password is
  // rejected the next try goes on with the session the code already opened.
  private recovery: { client: ReturnType<typeof createRecoveryClient>; email: string; code: string } | null = null;

  async requestPasswordReset(email: string): Promise<Either<Failure, void>> {
    try {
      this.recovery = null;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
      return error ? left({ message: recoveryMessage(error) }) : right(undefined);
    } catch {
      return left({ message: OFFLINE_MESSAGE });
    }
  }

  async resetPassword(data: ResetPasswordData): Promise<Either<Failure, void>> {
    const email = data.email.trim().toLowerCase();
    const code = data.code.trim();
    try {
      if (this.recovery?.email !== email || this.recovery.code !== code) {
        const client = createRecoveryClient();
        const { error } = await client.auth.verifyOtp({ email, token: code, type: 'recovery' });
        if (error) {return left({ message: recoveryMessage(error) });}
        this.recovery = { client, email, code };
      }
      const { error } = await this.recovery.client.auth.updateUser({ password: data.password });
      if (error) {return left({ message: recoveryMessage(error) });}
      this.recovery = null;
      return right(undefined);
    } catch {
      return left({ message: OFFLINE_MESSAGE });
    }
  }

  async deleteAccount(): Promise<Either<Failure, void>> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {return left({ message: 'Inicia sesión de nuevo para eliminar tu cuenta.' });}

      // Admins are refused before anything is touched.
      const { error: blocked } = await supabase.rpc('can_delete_my_account');
      if (blocked) {
        return left({ message: /network|fetch/i.test(blocked.message) ? OFFLINE_MESSAGE : blocked.message });
      }

      // Photos first: they are public files the database can't remove, and
      // once the account is gone nobody could delete them.
      for (const bucket of PHOTO_BUCKETS) {
        const paths = await listFiles(bucket, session.user.id);
        for (let i = 0; i < paths.length; i += 100) {
          const { error } = await supabase.storage.from(bucket).remove(paths.slice(i, i + 100));
          if (error) {throw error;}
        }
      }

      const { error } = await supabase.rpc('delete_my_account');
      if (error) {throw error;}

      // The account no longer exists, so only the session on this phone is closed.
      await supabase.auth.signOut({ scope: 'local' });
      return right(undefined);
    } catch {
      return left({ message: 'No pudimos eliminar tu cuenta. Revisa tu conexión e intenta de nuevo.' });
    }
  }

  async login(data: LoginData): Promise<Either<Failure, AuthUser>> {
    try {
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email.trim().toLowerCase(),
        password: data.password,
      });

      if (error) {
        if (/banned/i.test(error.message)) return left({ message: BANNED_MESSAGE });
        return left({ message: signInMessage(error) });
      }

      const banMessage = await getBanMessage(authData.user.id);
      if (banMessage) {
        await supabase.auth.signOut();
        return left({ message: banMessage });
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', authData.user.id)
        .single();

      return right(mapProfileToAuthUser(authData.user, profile));
    } catch (error: any) {
      return left({ message: signInMessage(error) });
    }
  }

  async register(data: RegisterData): Promise<Either<RegisterFailure, RegisterResult>> {
    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email.trim().toLowerCase(),
        password: data.password,
        options: {
          // The database creates the profile from this (handle_new_user).
          // Interests are asked in the setup right after; gender, only in the profile.
          data: { full_name: data.name.trim(), career: data.career, interests: [] },
        },
      });

      if (error) {return left(signUpProblem(error));}
      // For an email that already has an account, Supabase answers with a user
      // that has no identities instead of an error.
      if (!authData.user || authData.user.identities?.length === 0) {
        return left({ field: 'email', message: EMAIL_TAKEN_MESSAGE });
      }

      // No session: the email has to be confirmed first.
      if (!authData.session) {return right({ user: null });}

      const { data: profile } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', authData.user.id)
        .maybeSingle();
      return right({ user: mapProfileToAuthUser(authData.user, profile) });
    } catch (error: any) {
      return left(signUpProblem({ message: String(error?.message ?? '') }));
    }
  }

  async resendConfirmation(email: string): Promise<Either<Failure, void>> {
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase() });
      return error ? left({ message: signUpProblem(error).message }) : right(undefined);
    } catch {
      return left({ message: OFFLINE_MESSAGE });
    }
  }

  async logout(): Promise<Either<Failure, void>> {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) return left({ message: error.message });
      return right(undefined);
    } catch (error: any) {
      return left({ message: error.message });
    }
  }

  async getCurrentUser(): Promise<Either<Failure, AuthUser | null>> {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();

      if (error) return left({ message: error.message });
      if (!user) return right(null);

      const banMessage = await getBanMessage(user.id);
      if (banMessage) {
        await supabase.auth.signOut();
        return left({ message: banMessage });
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', user.id)
        .single();

      return right(mapProfileToAuthUser(user, profile));
    } catch (error: any) {
      return left({ message: error.message });
    }
  }

  async isAuthenticated(): Promise<Either<Failure, boolean>> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return right(!!session);
    } catch (error: any) {
      return left({ message: error.message });
    }
  }

  async updateProfile(profileData: Partial<AuthUser>): Promise<Either<Failure, AuthUser>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        return left({ message: 'No authenticated user' });
      }

      const updateData: any = {
        id: user.id,
        updated_at: new Date().toISOString(),
      };

      if (profileData.name !== undefined) updateData.full_name = profileData.name;
      if (profileData.career !== undefined) updateData.career = profileData.career;
      if (profileData.gender !== undefined) updateData.gender = profileData.gender;
      if (profileData.bio !== undefined) updateData.bio = profileData.bio;
      if (profileData.avatarUrl !== undefined) updateData.avatar_url = profileData.avatarUrl;
      if (profileData.interests !== undefined) updateData.interests = profileData.interests;

      const { error } = await supabase.from('profiles').upsert(updateData);

      if (error) return left({ message: error.message });

      const { data: profile } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', user.id)
        .single();

      return right(mapProfileToAuthUser(user, profile));
    } catch (error: any) {
      return left({ message: error.message });
    }
  }

  async updateAvatar({ base64, fileExt }: { base64: string; fileExt: string }): Promise<Either<Failure, string>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return left({ message: 'No authenticated user' });

      const contentType = `image/${fileExt === 'jpg' ? 'jpeg' : fileExt}`;
      const fileName = `${user.id}/avatar.${fileExt}`;

      // Decode base64 → Uint8Array — works on Android and iOS without native modules
      const binaryString = atob(base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, bytes, {
          upsert: true,
          contentType,
        });

      if (uploadError) return left({ message: uploadError.message });

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(uploadData.path);

      const publicUrlWithCacheBust = `${publicUrl}?t=${Date.now()}`;

      await this.updateProfile({ avatarUrl: publicUrlWithCacheBust });

      return right(publicUrlWithCacheBust);
    } catch (error: any) {
      return left({ message: error.message });
    }
  }
}
