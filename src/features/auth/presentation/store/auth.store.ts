import { create } from 'zustand';
import { AuthUser } from '../../domain/entities/auth_user.entity';
import { AuthRepositoryImpl } from '../../data/repositories/auth.repository.impl';
import { LoginData, RegisterData, ResetPasswordData } from '../../domain/repositories/auth.repository';
import { LoginUseCase } from '../../domain/usecases/login.usecase';
import { RegisterUseCase } from '../../domain/usecases/register.usecase';
import { LogoutUseCase } from '../../domain/usecases/logout.usecase';
import { GetCurrentUserUseCase } from '../../domain/usecases/get_current_user.usecase';
import { UpdateProfileUseCase } from '../../domain/usecases/update_profile.usecase';
import { UpdateAvatarUseCase } from '../../domain/usecases/update_avatar.usecase';
import { NoParams } from '../../../../core/usecase/usecase';
import { resetUserState } from '../../../../core/session/reset-user-state';

const repository = new AuthRepositoryImpl();
const loginUseCase = new LoginUseCase(repository);
const registerUseCase = new RegisterUseCase(repository);
const logoutUseCase = new LogoutUseCase(repository);
const getCurrentUserUseCase = new GetCurrentUserUseCase(repository);
const updateProfileUseCase = new UpdateProfileUseCase(repository);
const updateAvatarUseCase = new UpdateAvatarUseCase(repository);

export type RegisterOutcome =
  | { status: 'signedIn' }
  | { status: 'confirmEmail' }
  | { status: 'failed'; message: string; field?: 'email' | 'password' };

interface AuthStore {
  user: AuthUser | null;
  isLoading: boolean;
  error: string | null;

  login: (data: LoginData) => Promise<void>;
  /** What happened: signed in, waiting for the email to be confirmed, or a problem to show. */
  register: (data: RegisterData) => Promise<RegisterOutcome>;
  /** Error message, or null on success. */
  resendConfirmation: (email: string) => Promise<string | null>;
  /** Both return an error message, or null on success. */
  requestPasswordReset: (email: string) => Promise<string | null>;
  resetPassword: (data: ResetPasswordData) => Promise<string | null>;
  /** Deletes the account for good and signs out. Error message, or null. */
  deleteAccount: () => Promise<string | null>;
  logout: () => Promise<void>;
  fetchCurrentUser: () => Promise<void>;
  updateProfile: (data: Partial<AuthUser>) => Promise<void>;
  updateAvatar: (params: { base64: string; fileExt: string }) => Promise<string>;
  clearError: () => void;
}

import { productAnalytics } from '../../../../services/product-analytics';

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isLoading: false,
  error: null,

  login: async (data: LoginData) => {
    set({ isLoading: true, error: null });
    const result = await loginUseCase.execute(data);
    if (result.isRight()) {
      set({ user: result.value, isLoading: false });
      productAnalytics.identify(result.value);
      productAnalytics.login();
    } else {
      set({ error: result.value.message, isLoading: false });
      throw new Error(result.value.message);
    }
  },

  register: async (data: RegisterData) => {
    set({ isLoading: true, error: null });
    const result = await registerUseCase.execute(data);
    if (result.isLeft()) {
      const { message, field } = result.value;
      set({ error: message, isLoading: false });
      return { status: 'failed', message, field };
    }
    const { user } = result.value as { user: AuthUser | null };
    productAnalytics.signUp();
    if (!user) {
      set({ isLoading: false });
      return { status: 'confirmEmail' };
    }
    set({ user, isLoading: false });
    productAnalytics.identify(user);
    return { status: 'signedIn' };
  },

  resendConfirmation: async email => {
    const result = await repository.resendConfirmation(email);
    return result.isLeft() ? result.value.message : null;
  },

  requestPasswordReset: async email => {
    const result = await repository.requestPasswordReset(email);
    return result.isLeft() ? result.value.message : null;
  },

  resetPassword: async data => {
    const result = await repository.resetPassword(data);
    return result.isLeft() ? result.value.message : null;
  },

  deleteAccount: async () => {
    const result = await repository.deleteAccount();
    if (result.isLeft()) {return result.value.message;}
    resetUserState();
    set({ user: null, error: null });
    return null;
  },

  logout: async () => {
    set({ isLoading: true, error: null });
    const result = await logoutUseCase.execute(new NoParams());
    if (result.isRight()) {
      resetUserState();
      set({ user: null, isLoading: false });
    } else {
      set({ error: result.value.message, isLoading: false });
    }
  },

  fetchCurrentUser: async () => {
    set({ isLoading: true, error: null });
    const result = await getCurrentUserUseCase.execute(new NoParams());
    if (result.isRight()) {
      set({ user: result.value, isLoading: false });
      productAnalytics.identify(result.value);
    } else {
      set({ error: result.value.message, isLoading: false });
    }
  },

  updateProfile: async (data: Partial<AuthUser>) => {
    set({ isLoading: true, error: null });
    const result = await updateProfileUseCase.execute(data);
    if (result.isRight()) {
      set({ user: result.value, isLoading: false });
      productAnalytics.identify(result.value);
    } else {
      set({ error: result.value.message, isLoading: false });
      throw new Error(result.value.message);
    }
  },

  updateAvatar: async (params: { base64: string; fileExt: string }) => {
    set({ isLoading: true, error: null });
    const result = await updateAvatarUseCase.execute(params);
    if (result.isRight()) {
      // Refresh user so avatarUrl in store reflects the new photo
      const userResult = await getCurrentUserUseCase.execute(new NoParams());
      if (userResult.isRight()) set({ user: userResult.value, isLoading: false });
      else set({ isLoading: false });
      return result.value;
    } else {
      set({ error: result.value.message, isLoading: false });
      throw new Error(result.value.message);
    }
  },

  clearError: () => set({ error: null }),
}));
