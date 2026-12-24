import { Either } from '../../../../core/utils/either';
import { Failure } from '../../../../core/errors/failure';
import { AuthUser } from '../entities/auth_user.entity';

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  career: string;
}

export interface RegisterResult {
  /** Null when the email must be confirmed before signing in. */
  user: AuthUser | null;
}

/** `field`: the form field the message is about, when it is about one. */
export type RegisterFailure = Failure & { field?: 'email' | 'password' };

export interface ResetPasswordData {
  email: string;
  /** The code from the recovery email. */
  code: string;
  password: string;
}

export interface IAuthRepository {
  login(data: LoginData): Promise<Either<Failure, AuthUser>>;
  register(data: RegisterData): Promise<Either<RegisterFailure, RegisterResult>>;
  /** Sends the confirmation email again. */
  resendConfirmation(email: string): Promise<Either<Failure, void>>;
  /** Emails a recovery code. Succeeds even if there is no such account (it must not reveal it). */
  requestPasswordReset(email: string): Promise<Either<Failure, void>>;
  /** Checks the code and sets the new password. It does not sign in. */
  resetPassword(data: ResetPasswordData): Promise<Either<Failure, void>>;
  /** Deletes the signed-in student's photos, content and account for good. */
  deleteAccount(): Promise<Either<Failure, void>>;
  logout(): Promise<Either<Failure, void>>;
  getCurrentUser(): Promise<Either<Failure, AuthUser | null>>;
  isAuthenticated(): Promise<Either<Failure, boolean>>;
  updateProfile(profileData: Partial<AuthUser>): Promise<Either<Failure, AuthUser>>;
  updateAvatar(params: { base64: string; fileExt: string }): Promise<Either<Failure, string>>;
}
