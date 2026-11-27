import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  clearRateLimit,
  getRateLimitRemainingSeconds,
  isValidEmail,
  recordRateLimitFailure,
  startCooldown,
  validatePasswordStrength,
} from '../lib/authValidation';
import {
  getRememberMePreference,
  isSupabaseConfigured,
  setRememberMePreference,
  supabase,
} from '../lib/supabase';
import {
  fetchUserProfile,
  updateUserProfileName,
  UserProfile,
} from '../services/supabaseData';

export type AuthScreen =
  | 'signin'
  | 'signup'
  | 'verify_email'
  | 'forgot_password'
  | 'reset_password';

interface AuthActionResult {
  success: boolean;
  error?: string;
  requiresVerification?: boolean;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  emailVerified: boolean;
  loading: boolean;
  isConfigured: boolean;
  authScreen: AuthScreen | null;
  authPromptReason: string | null;
  pendingVerificationEmail: string | null;
  openAuthScreen: (screen: AuthScreen, reason?: string) => void;
  closeAuthScreen: () => void;
  setAuthScreen: (screen: AuthScreen) => void;
  signUp: (params: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<AuthActionResult>;
  signIn: (params: {
    email: string;
    password: string;
    rememberMe: boolean;
  }) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  resendVerificationEmail: (email?: string) => Promise<AuthActionResult>;
  sendPasswordResetEmail: (email: string) => Promise<AuthActionResult>;
  completePasswordReset: (newPassword: string) => Promise<AuthActionResult>;
  updateProfileName: (fullName: string) => Promise<AuthActionResult>;
  refreshAuth: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function getRedirectUrl(): string {
  if (typeof window === 'undefined') return 'http://localhost:5173';
  return `${window.location.origin}/`;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [authScreen, setAuthScreen] = useState<AuthScreen | null>(null);
  const [authPromptReason, setAuthPromptReason] = useState<string | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);

  const emailVerified = Boolean(user?.email_confirmed_at);

  const loadProfile = useCallback(async (u: User | null) => {
    if (!u || !supabase) {
      setProfile(null);
      return;
    }
    try {
      const p = await fetchUserProfile(u.id);
      if (p) {
        setProfile(p);
      } else {
        setProfile({
          id: u.id,
          fullName: (u.user_metadata?.full_name as string) || u.email?.split('@')[0] || 'Agent',
          email: u.email || '',
          plan: 'starter',
          monthlyPdfLimit: 30,
          createdAt: u.created_at,
        });
      }
    } catch {
      setProfile({
        id: u.id,
        fullName: (u.user_metadata?.full_name as string) || u.email?.split('@')[0] || 'Agent',
        email: u.email || '',
        plan: 'starter',
        monthlyPdfLimit: 30,
        createdAt: u.created_at,
      });
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const queryParams = new URLSearchParams(window.location.search);
    const isRecoveryLink =
      hashParams.get('type') === 'recovery' || queryParams.get('type') === 'recovery';

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const currentSession = data.session ?? null;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      await loadProfile(currentSession?.user ?? null);
      if (isRecoveryLink && currentSession?.user) {
        setAuthScreen('reset_password');
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      await loadProfile(nextSession?.user ?? null);

      if (event === 'PASSWORD_RECOVERY') {
        setAuthScreen('reset_password');
      } else if (event === 'SIGNED_IN' && nextSession?.user) {
        if (!nextSession.user.email_confirmed_at) {
          setPendingVerificationEmail(nextSession.user.email ?? null);
          setAuthScreen('verify_email');
        }
      } else if (event === 'SIGNED_OUT') {
        setProfile(null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const openAuthScreen = useCallback((screen: AuthScreen, reason?: string) => {
    setAuthPromptReason(reason ?? null);
    setAuthScreen(screen);
  }, []);

  const closeAuthScreen = useCallback(() => {
    setAuthScreen(null);
    setAuthPromptReason(null);
  }, []);

  const signUp = useCallback(
    async ({
      fullName,
      email,
      password,
    }: {
      fullName: string;
      email: string;
      password: string;
    }): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          success: false,
          error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.',
        };
      }

      const cleanName = fullName.trim();
      const cleanEmail = email.trim().toLowerCase();

      if (cleanName.length < 2) {
        return { success: false, error: 'Please enter your full name (at least 2 characters).' };
      }
      if (!isValidEmail(cleanEmail)) {
        return { success: false, error: 'Please enter a valid email address.' };
      }
      const strength = validatePasswordStrength(password);
      if (!strength.valid) {
        return {
          success: false,
          error: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
        };
      }

      const waitSeconds = getRateLimitRemainingSeconds('signup');
      if (waitSeconds > 0) {
        return {
          success: false,
          error: `Too many registration attempts. Please wait ${waitSeconds} seconds before trying again.`,
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: cleanName },
          emailRedirectTo: getRedirectUrl(),
        },
      });

      if (error) {
        recordRateLimitFailure('signup', 4, 60);
        const msg = error.message.toLowerCase();
        if (msg.includes('already registered') || msg.includes('already exists')) {
          return {
            success: false,
            error: 'An account with this email address already exists. Please sign in instead.',
          };
        }
        if (msg.includes('rate limit') || error.status === 429) {
          return {
            success: false,
            error: 'Registration rate limit reached. Please wait a minute and try again.',
          };
        }
        return { success: false, error: error.message };
      }

      // Supabase returns an empty identities array when email already exists and email confirmation is enabled
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          success: false,
          error: 'An account with this email address already exists. Please sign in or reset your password.',
        };
      }

      clearRateLimit('signup');
      setPendingVerificationEmail(cleanEmail);

      if (data.session && data.user?.email_confirmed_at) {
        setAuthScreen(null);
        return { success: true, requiresVerification: false };
      }

      setAuthScreen('verify_email');
      return { success: true, requiresVerification: true };
    },
    []
  );

  const signIn = useCallback(
    async ({
      email,
      password,
      rememberMe,
    }: {
      email: string;
      password: string;
      rememberMe: boolean;
    }): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          success: false,
          error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.',
        };
      }

      const cleanEmail = email.trim().toLowerCase();
      if (!isValidEmail(cleanEmail)) {
        return { success: false, error: 'Please enter a valid email address.' };
      }
      if (!password) {
        return { success: false, error: 'Please enter your password.' };
      }

      const waitSeconds = getRateLimitRemainingSeconds('login');
      if (waitSeconds > 0) {
        return {
          success: false,
          error: `Too many failed sign-in attempts. Please wait ${waitSeconds} seconds before trying again.`,
        };
      }

      setRememberMePreference(rememberMe);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        const blockedFor = recordRateLimitFailure('login', 5, 45);
        const msg = error.message.toLowerCase();
        if (msg.includes('email not confirmed')) {
          setPendingVerificationEmail(cleanEmail);
          setAuthScreen('verify_email');
          return {
            success: false,
            requiresVerification: true,
            error: 'Please verify your email address before signing in. Check your inbox for the confirmation link.',
          };
        }
        if (msg.includes('rate limit') || error.status === 429) {
          return {
            success: false,
            error: 'Too many sign-in attempts. Please wait a moment before trying again.',
          };
        }
        if (blockedFor > 0) {
          return {
            success: false,
            error: `Invalid email or password. Too many failed attempts — please wait ${blockedFor} seconds.`,
          };
        }
        return {
          success: false,
          error: 'Invalid email or password. Please check your credentials and try again.',
        };
      }

      clearRateLimit('login');

      if (data.user && !data.user.email_confirmed_at) {
        setPendingVerificationEmail(data.user.email ?? cleanEmail);
        setAuthScreen('verify_email');
        return {
          success: true,
          requiresVerification: true,
        };
      }

      setAuthScreen(null);
      setAuthPromptReason(null);
      return { success: true, requiresVerification: false };
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setPendingVerificationEmail(null);
  }, []);

  const resendVerificationEmail = useCallback(
    async (explicitEmail?: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { success: false, error: 'Supabase is not configured.' };
      }
      const targetEmail = (explicitEmail || pendingVerificationEmail || user?.email || '').trim().toLowerCase();
      if (!isValidEmail(targetEmail)) {
        return { success: false, error: 'No valid email address to resend verification to.' };
      }

      const waitSeconds = getRateLimitRemainingSeconds('resend_verification');
      if (waitSeconds > 0) {
        return {
          success: false,
          error: `Please wait ${waitSeconds} seconds before requesting another verification email.`,
        };
      }

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: {
          emailRedirectTo: getRedirectUrl(),
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      startCooldown('resend_verification', 60);
      return { success: true };
    },
    [pendingVerificationEmail, user?.email]
  );

  const sendPasswordResetEmail = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { success: false, error: 'Supabase is not configured.' };
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }

    const waitSeconds = getRateLimitRemainingSeconds('forgot_password');
    if (waitSeconds > 0) {
      return {
        success: false,
        error: `Please wait ${waitSeconds} seconds before requesting another password reset.`,
      };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${getRedirectUrl()}?type=recovery`,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    startCooldown('forgot_password', 60);
    return { success: true };
  }, []);

  const completePasswordReset = useCallback(async (newPassword: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { success: false, error: 'Supabase is not configured.' };
    }
    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return {
        success: false,
        error: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      };
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { success: false, error: error.message };
    }

    // Clean recovery query/hash from URL
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    setAuthScreen(null);
    return { success: true };
  }, []);

  const updateProfileName = useCallback(
    async (fullName: string): Promise<AuthActionResult> => {
      if (!user) return { success: false, error: 'Not signed in.' };
      const clean = fullName.trim();
      if (clean.length < 2) {
        return { success: false, error: 'Full name must be at least 2 characters.' };
      }
      try {
        await updateUserProfileName(user.id, clean);
        setProfile((prev) => (prev ? { ...prev, fullName: clean } : prev));
        return { success: true };
      } catch (err) {
        return {
          success: false,
          error: err instanceof Error ? err.message : 'Unable to update profile.',
        };
      }
    },
    [user]
  );

  const refreshAuth = useCallback(async (): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return false;
    setUser(data.user);
    await loadProfile(data.user);
    return Boolean(data.user.email_confirmed_at);
  }, [loadProfile]);

  // Keep remember me preference initialized
  useEffect(() => {
    getRememberMePreference();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        emailVerified,
        loading,
        isConfigured: isSupabaseConfigured,
        authScreen,
        authPromptReason,
        pendingVerificationEmail,
        openAuthScreen,
        closeAuthScreen,
        setAuthScreen,
        signUp,
        signIn,
        signOut,
        resendVerificationEmail,
        sendPasswordResetEmail,
        completePasswordReset,
        updateProfileName,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
