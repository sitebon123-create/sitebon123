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
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { verifyAdminMembership } from '../services/adminService';

export interface CustomerRegisterInput {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface CustomerRegisterResult {
  error: string | null;
  requiresEmailConfirmation: boolean;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isRecoveryMode: boolean;
  loading: boolean;
  authError: string | null;
  /** Admin sign-in: verifies Supabase Auth + membership in public.admin_users */
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  /** Customer sign-in: authenticates via Supabase Auth without requiring admin_users membership */
  signInCustomer: (email: string, password: string) => Promise<{ error: string | null }>;
  /** Customer registration via Supabase Auth with full_name & optional phone metadata */
  registerCustomer: (input: CustomerRegisterInput) => Promise<CustomerRegisterResult>;
  /** Sends a Supabase Auth password reset email */
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>;
  /** Updates password during an authenticated session or recovery flow */
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function formatAuthErrorMessage(rawMessage?: string | null): string {
  const msg = (rawMessage || '').trim();
  const lower = msg.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address using the confirmation link sent to your inbox before signing in.';
  }
  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered')
  ) {
    return 'An account with this email address already exists. Please sign in instead.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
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
   * Preserves strict verification against public.admin_users.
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
   * Does NOT require membership in admin_users.
   */
  const signInCustomer = useCallback(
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
        return { error: formatAuthErrorMessage(error.message) };
      }

      const signedInUser = data.user ?? null;
      setUser(signedInUser);
      await syncUserAdminStatus(signedInUser);

      return { error: null };
    },
    [syncUserAdminStatus]
  );

  /**
   * Customer registration (used exclusively by /account/register).
   * Respects Supabase email confirmation: never assumes immediate session.
   */
  const registerCustomer = useCallback(
    async (input: CustomerRegisterInput): Promise<CustomerRegisterResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          error: 'Supabase is not configured.',
          requiresEmailConfirmation: false,
        };
      }

      const email = input.email.trim();
      const fullName = input.fullName.trim();
      const phone = input.phone?.trim() || '';

      if (!fullName) {
        return {
          error: 'Full name is required.',
          requiresEmailConfirmation: false,
        };
      }

      setAuthError(null);

      const emailRedirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/account/login`
          : undefined;

      const { data, error } = await supabase.auth.signUp({
        email,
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
          requiresEmailConfirmation: false,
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
            'An account with this email address already exists. Please sign in or reset your password.',
          requiresEmailConfirmation: false,
        };
      }

      if (data.session?.user) {
        setUser(data.session.user);
        await syncUserAdminStatus(data.session.user);

        // Best-effort sync of full_name & phone into the trigger-created customer_profiles row
        await supabase
          .from('customer_profiles')
          .update({
            full_name: fullName,
            phone: phone || null,
          })
          .eq('user_id', data.session.user.id);

        return {
          error: null,
          requiresEmailConfirmation: false,
        };
      }

      // Email confirmation required — no active session yet
      return {
        error: null,
        requiresEmailConfirmation: true,
      };
    },
    [syncUserAdminStatus]
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<{ error: string | null }> => {
      if (!isSupabaseConfigured || !supabase) {
        return { error: 'Supabase is not configured.' };
      }

      const redirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/account/reset-password`
          : undefined;

      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });

      if (error) {
        return { error: formatAuthErrorMessage(error.message) };
      }

      return { error: null };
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

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin,
      isRecoveryMode,
      loading,
      authError,
      signIn,
      signInCustomer,
      registerCustomer,
      requestPasswordReset,
      updatePassword,
      signOut,
    }),
    [
      user,
      isAdmin,
      isRecoveryMode,
      loading,
      authError,
      signIn,
      signInCustomer,
      registerCustomer,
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
