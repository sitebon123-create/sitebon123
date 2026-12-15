import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import type { TranslationDictionary } from '../i18n/translations';
import {
  isUserEmailConfirmed,
  normalizeGmailAddress,
  type GmailValidationErrorCode,
} from '../lib/gmail';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { verifyAdminMembership } from '../services/adminService';

export type AuthErrorCode =
  | 'non_gmail_domain'
  | 'invalid_email'
  | 'email_not_confirmed'
  | 'email_already_registered'
  | 'invalid_credentials'
  | 'password_too_short'
  | 'rate_limited'
  | 'full_name_required'
  | 'not_configured'
  | 'unknown';

export interface CustomerRegisterInput {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface CustomerRegisterResult {
  error: string | null;
  errorCode: AuthErrorCode | null;
  requiresEmailConfirmation: boolean;
  normalizedEmail?: string;
  wasEmailNormalized?: boolean;
}

export interface CustomerSignInResult {
  error: string | null;
  errorCode: AuthErrorCode | null;
  emailNotConfirmed: boolean;
  normalizedEmail?: string;
}

export interface CustomerEmailActionResult {
  error: string | null;
  errorCode: AuthErrorCode | null;
  normalizedEmail?: string;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isEmailConfirmed: boolean;
  isAdmin: boolean;
  isRecoveryMode: boolean;
  loading: boolean;
  authError: string | null;
  /** Admin sign-in: verifies Supabase Auth + membership in public.admin_users (untouched by customer Gmail rules) */
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  /** Customer sign-in: normalizes Gmail address, enforces email confirmation, does not require admin_users */
  signInCustomer: (email: string, password: string) => Promise<CustomerSignInResult>;
  /** Customer registration: enforces @gmail.com canonical normalization & mandatory email confirmation */
  registerCustomer: (input: CustomerRegisterInput) => Promise<CustomerRegisterResult>;
  /** Resends signup email confirmation using the unified Gmail normalization */
  resendCustomerConfirmation: (email: string) => Promise<CustomerEmailActionResult>;
  /** Sends a Supabase Auth password reset email using the unified Gmail normalization */
  requestPasswordReset: (email: string) => Promise<CustomerEmailActionResult>;
  /** Updates password during an authenticated session or recovery flow */
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapGmailErrorCode(code: GmailValidationErrorCode): AuthErrorCode {
  return code === 'non_gmail_domain' ? 'non_gmail_domain' : 'invalid_email';
}

function getGmailValidationFallbackMessage(code: GmailValidationErrorCode): string {
  if (code === 'non_gmail_domain') {
    return 'Only @gmail.com email addresses are accepted. Outlook, Yahoo, and other domains are not allowed.';
  }
  return 'Please enter a valid Gmail address (example: name@gmail.com).';
}

export function classifyAuthError(rawMessage?: string | null): AuthErrorCode {
  const lower = (rawMessage || '').trim().toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'invalid_credentials';
  }
  if (lower.includes('email not confirmed')) {
    return 'email_not_confirmed';
  }
  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered') ||
    lower.includes('gmail inbox already exists') ||
    lower.includes('already exists')
  ) {
    return 'email_already_registered';
  }
  if (
    lower.includes('only @gmail.com') ||
    lower.includes('canonical @gmail.com') ||
    lower.includes('canonical gmail format')
  ) {
    return 'non_gmail_domain';
  }
  if (lower.includes('password should be at least')) {
    return 'password_too_short';
  }
  if (
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('for security purposes, you can only request this after')
  ) {
    return 'rate_limited';
  }
  return 'unknown';
}

export function resolveCustomerAuthErrorMessage(
  errorCode: AuthErrorCode | null | undefined,
  fallbackMessage: string | null | undefined,
  accountText: TranslationDictionary['account']
): string {
  switch (errorCode) {
    case 'non_gmail_domain':
      return accountText.gmailOnlyError;
    case 'invalid_email':
      return accountText.invalidEmailError;
    case 'full_name_required':
      return accountText.fullNameRequiredError;
    case 'email_already_registered':
      return accountText.emailAlreadyRegisteredError;
    case 'email_not_confirmed':
      return accountText.emailNotConfirmedError;
    case 'invalid_credentials':
      return accountText.invalidCredentialsError;
    case 'password_too_short':
      return accountText.passwordLengthError;
    case 'rate_limited':
      return accountText.rateLimitError;
    default:
      return fallbackMessage || accountText.invalidCredentialsError;
  }
}

export function formatAuthErrorMessage(rawMessage?: string | null): string {
  const msg = (rawMessage || '').trim();
  const lower = msg.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address using the confirmation link sent to your Gmail inbox before signing in.';
  }
  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered') ||
    lower.includes('gmail inbox already exists')
  ) {
    return 'An account for this Gmail address already exists. Please sign in or reset your password.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }
  if (
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('for security purposes, you can only request this after')
  ) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  if (lower.includes('jwt expired') || lower.includes('session')) {
    return 'Your session has expired. Please sign in again.';
  }
  return msg || 'Authentication failed. Please try again.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncUserAdminStatus = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setIsAdmin(false);
      return false;
    }
    const verified = await verifyAdminMembership(nextUser.id);
    setIsAdmin(verified);
    return verified;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(formatAuthErrorMessage(error.message));
          setUser(null);
          setIsAdmin(false);
        } else {
          const sessionUser = data.session?.user ?? null;
          setUser(sessionUser);
          await syncUserAdminStatus(sessionUser);
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        if (event === 'PASSWORD_RECOVERY') {
          setIsRecoveryMode(true);
        } else if (event === 'SIGNED_OUT') {
          setIsRecoveryMode(false);
        }
        const sessionUser = session?.user ?? null;
        setUser(sessionUser);
        await syncUserAdminStatus(sessionUser);
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [syncUserAdminStatus]);

  /**
   * Admin sign-in (used exclusively by /admin/login).
   * Preserves strict verification against public.admin_users without applying
   * customer Gmail restrictions.
   */
  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      if (!isSupabaseConfigured || !supabase) {
        return { error: 'Supabase is not configured.' };
      }

      setAuthError(null);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        const friendly = formatAuthErrorMessage(error.message);
        setAuthError(friendly);
        return { error: friendly };
      }

      const signedInUser = data.user ?? null;
      setUser(signedInUser);
      const verified = await syncUserAdminStatus(signedInUser);

      if (!verified) {
        const msg =
          'This account is authenticated, but its user ID is not registered in admin_users.';
        setAuthError(msg);
        return { error: msg };
      }

      return { error: null };
    },
    [syncUserAdminStatus]
  );

  /**
   * Customer sign-in (used by /account/login).
   * Normalizes Gmail aliases (dots / +tags) to the canonical address and
   * blocks access until the customer's email address is confirmed.
   */
  const signInCustomer = useCallback(
    async (email: string, password: string): Promise<CustomerSignInResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          error: 'Supabase is not configured.',
          errorCode: 'not_configured',
          emailNotConfirmed: false,
        };
      }

      const normalized = normalizeGmailAddress(email);
      if (!normalized.ok) {
        return {
          error: getGmailValidationFallbackMessage(normalized.code),
          errorCode: mapGmailErrorCode(normalized.code),
          emailNotConfirmed: false,
        };
      }

      setAuthError(null);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalized.normalizedEmail,
        password,
      });

      if (error) {
        const errorCode = classifyAuthError(error.message);
        return {
          error: formatAuthErrorMessage(error.message),
          errorCode,
          emailNotConfirmed: errorCode === 'email_not_confirmed',
          normalizedEmail: normalized.normalizedEmail,
        };
      }

      const signedInUser = data.user ?? null;

      // Mandatory email confirmation guard: never allow an unconfirmed customer session
      if (!isUserEmailConfirmed(signedInUser)) {
        await supabase.auth.signOut();
        setUser(null);
        setIsAdmin(false);
        return {
          error: formatAuthErrorMessage('email not confirmed'),
          errorCode: 'email_not_confirmed',
          emailNotConfirmed: true,
          normalizedEmail: normalized.normalizedEmail,
        };
      }

      setUser(signedInUser);
      await syncUserAdminStatus(signedInUser);

      return {
        error: null,
        errorCode: null,
        emailNotConfirmed: false,
        normalizedEmail: normalized.normalizedEmail,
      };
    },
    [syncUserAdminStatus]
  );

  /**
   * Customer registration (used exclusively by /account/register).
   * Enforces @gmail.com-only canonical normalization and mandatory email confirmation.
   */
  const registerCustomer = useCallback(
    async (input: CustomerRegisterInput): Promise<CustomerRegisterResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          error: 'Supabase is not configured.',
          errorCode: 'not_configured',
          requiresEmailConfirmation: false,
        };
      }

      const fullName = input.fullName.trim();
      const phone = input.phone?.trim() || '';

      if (!fullName) {
        return {
          error: 'Full name is required.',
          errorCode: 'full_name_required',
          requiresEmailConfirmation: false,
        };
      }

      const normalized = normalizeGmailAddress(input.email);
      if (!normalized.ok) {
        return {
          error: getGmailValidationFallbackMessage(normalized.code),
          errorCode: mapGmailErrorCode(normalized.code),
          requiresEmailConfirmation: false,
        };
      }

      setAuthError(null);

      const emailRedirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/account/login`
          : undefined;

      const { data, error } = await supabase.auth.signUp({
        email: normalized.normalizedEmail,
        password: input.password,
        options: {
          emailRedirectTo,
          data: {
            full_name: fullName,
            phone: phone || null,
          },
        },
      });

      if (error) {
        return {
          error: formatAuthErrorMessage(error.message),
          errorCode: classifyAuthError(error.message),
          requiresEmailConfirmation: false,
          normalizedEmail: normalized.normalizedEmail,
        };
      }

      // When email confirmation is enabled, Supabase returns empty identities if email is already registered
      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        return {
          error:
            'An account for this Gmail address already exists. Please sign in or reset your password.',
          errorCode: 'email_already_registered',
          requiresEmailConfirmation: false,
          normalizedEmail: normalized.normalizedEmail,
        };
      }

      // Mandatory email confirmation: never allow entering the customer account unconfirmed
      const createdUser = data.session?.user ?? data.user ?? null;
      if (!data.session || !isUserEmailConfirmed(createdUser)) {
        if (data.session) {
          await supabase.auth.signOut();
          setUser(null);
          setIsAdmin(false);
        }
        return {
          error: null,
          errorCode: null,
          requiresEmailConfirmation: true,
          normalizedEmail: normalized.normalizedEmail,
          wasEmailNormalized: normalized.wasTransformed,
        };
      }

      // If Supabase returned a confirmed session (only if Confirm Email is disabled on server),
      // keep existing profile sync behavior intact.
      setUser(data.session.user);
      await syncUserAdminStatus(data.session.user);

      await supabase
        .from('customer_profiles')
        .update({
          full_name: fullName,
          phone: phone || null,
        })
        .eq('user_id', data.session.user.id);

      return {
        error: null,
        errorCode: null,
        requiresEmailConfirmation: false,
        normalizedEmail: normalized.normalizedEmail,
        wasEmailNormalized: normalized.wasTransformed,
      };
    },
    [syncUserAdminStatus]
  );

  /**
   * Resends the Supabase signup confirmation email using the unified Gmail address.
   */
  const resendCustomerConfirmation = useCallback(
    async (email: string): Promise<CustomerEmailActionResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          error: 'Supabase is not configured.',
          errorCode: 'not_configured',
        };
      }

      const normalized = normalizeGmailAddress(email);
      if (!normalized.ok) {
        return {
          error: getGmailValidationFallbackMessage(normalized.code),
          errorCode: mapGmailErrorCode(normalized.code),
        };
      }

      const emailRedirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/account/login`
          : undefined;

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: normalized.normalizedEmail,
        options: {
          emailRedirectTo,
        },
      });

      if (error) {
        return {
          error: formatAuthErrorMessage(error.message),
          errorCode: classifyAuthError(error.message),
          normalizedEmail: normalized.normalizedEmail,
        };
      }

      return {
        error: null,
        errorCode: null,
        normalizedEmail: normalized.normalizedEmail,
      };
    },
    []
  );

  /**
   * Sends a password reset email using the unified Gmail normalization so
   * customers can enter their usual Gmail format (with dots or +aliases).
   */
  const requestPasswordReset = useCallback(
    async (email: string): Promise<CustomerEmailActionResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          error: 'Supabase is not configured.',
          errorCode: 'not_configured',
        };
      }

      const normalized = normalizeGmailAddress(email);
      if (!normalized.ok) {
        return {
          error: getGmailValidationFallbackMessage(normalized.code),
          errorCode: mapGmailErrorCode(normalized.code),
        };
      }

      const redirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/account/reset-password`
          : undefined;

      const { error } = await supabase.auth.resetPasswordForEmail(
        normalized.normalizedEmail,
        {
          redirectTo,
        }
      );

      if (error) {
        return {
          error: formatAuthErrorMessage(error.message),
          errorCode: classifyAuthError(error.message),
          normalizedEmail: normalized.normalizedEmail,
        };
      }

      return {
        error: null,
        errorCode: null,
        normalizedEmail: normalized.normalizedEmail,
      };
    },
    []
  );

  const updatePassword = useCallback(
    async (newPassword: string): Promise<{ error: string | null }> => {
      if (!isSupabaseConfigured || !supabase) {
        return { error: 'Supabase is not configured.' };
      }

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        return { error: formatAuthErrorMessage(error.message) };
      }

      setIsRecoveryMode(false);
      return { error: null };
    },
    []
  );

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setIsAdmin(false);
    setIsRecoveryMode(false);
    setAuthError(null);
  }, []);

  const isEmailConfirmed = useMemo(() => isUserEmailConfirmed(user), [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isEmailConfirmed,
      isAdmin,
      isRecoveryMode,
      loading,
      authError,
      signIn,
      signInCustomer,
      registerCustomer,
      resendCustomerConfirmation,
      requestPasswordReset,
      updatePassword,
      signOut,
    }),
    [
      user,
      isEmailConfirmed,
      isAdmin,
      isRecoveryMode,
      loading,
      authError,
      signIn,
      signInCustomer,
      registerCustomer,
      resendCustomerConfirmation,
      requestPasswordReset,
      updatePassword,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

