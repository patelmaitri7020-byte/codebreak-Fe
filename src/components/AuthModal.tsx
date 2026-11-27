import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getRememberMePreference } from '../lib/supabase';
import { validatePasswordStrength } from '../lib/authValidation';
import { BrandLogoMark } from './EngineIcon';

const PasswordChecklist: React.FC<{ password: string }> = ({ password }) => {
  const { checks, score } = validatePasswordStrength(password);
  const items = [
    { ok: checks.minLength, label: '8+ characters' },
    { ok: checks.hasUppercase, label: 'Uppercase (A-Z)' },
    { ok: checks.hasLowercase, label: 'Lowercase (a-z)' },
    { ok: checks.hasNumber, label: 'Number (0-9)' },
    { ok: checks.hasSpecial, label: 'Special symbol (!@#$...)' },
  ];

  const barColor =
    score <= 2 ? 'bg-red-500' : score <= 4 ? 'bg-signal-500' : 'bg-emerald-500';

  return (
    <div className="mt-2 rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-slate-600">Password Strength</span>
        <span className="font-mono font-bold text-navy-900">{score}/5</span>
      </div>
      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${barColor}`}
          style={{ width: `${(score / 5) * 100}%` }}
        />
      </div>
      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
        {items.map((item) => (
          <div
            key={item.label}
            className={`flex items-center gap-1.5 text-[11px] ${
              item.ok ? 'text-emerald-700 font-medium' : 'text-slate-500'
            }`}
          >
            <CheckCircle2
              className={`w-3.5 h-3.5 shrink-0 ${
                item.ok ? 'text-emerald-600' : 'text-slate-300'
              }`}
            />
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AuthModal: React.FC = () => {
  const {
    authScreen,
    authPromptReason,
    closeAuthScreen,
    setAuthScreen,
    isConfigured,
    pendingVerificationEmail,
    user,
    signUp,
    signIn,
    signOut,
    resendVerificationEmail,
    sendPasswordResetEmail,
    completePasswordReset,
    refreshAuth,
  } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState<boolean>(() => getRememberMePreference());
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setSuccessMsg(null);
    setSubmitting(false);
  }, [authScreen]);

  if (!authScreen) return null;

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    const res = await signIn({ email, password, rememberMe });
    setSubmitting(false);
    if (!res.success && res.error) {
      setError(res.error);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await signUp({ fullName, email, password });
    setSubmitting(false);
    if (!res.success && res.error) {
      setError(res.error);
    } else if (res.success && res.requiresVerification) {
      setSuccessMsg('Account created! Please check your email to verify your address.');
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    const res = await sendPasswordResetEmail(email);
    setSubmitting(false);
    if (!res.success && res.error) {
      setError(res.error);
    } else {
      setSuccessMsg(
        'If an account exists for that email, a password reset link has been sent. Please check your inbox.'
      );
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await completePasswordReset(password);
    setSubmitting(false);
    if (!res.success && res.error) {
      setError(res.error);
    }
  };

  const handleResendVerification = async () => {
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    const res = await resendVerificationEmail(email || undefined);
    setSubmitting(false);
    if (!res.success && res.error) {
      setError(res.error);
    } else {
      setSuccessMsg('Verification email sent! Please check your inbox and spam folder.');
    }
  };

  const handleCheckVerification = async () => {
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    const verified = await refreshAuth();
    setSubmitting(false);
    if (verified) {
      closeAuthScreen();
    } else {
      setError('Your email is not verified yet. Click the confirmation link in your email, then try again.');
    }
  };

  const targetVerifyEmail = pendingVerificationEmail || user?.email || email;

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-elevated max-w-4xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-12 my-4">
        {/* Left Brand Panel */}
        <div className="md:col-span-5 dark-lab-grid text-white p-6 sm:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-navy-800">
          <div>
            <div className="flex items-center justify-between md:justify-start gap-3">
              <div className="flex items-center gap-3">
                <BrandLogoMark className="w-9 h-9 shrink-0" />
                <div>
                  <div className="text-sm font-extrabold tracking-wider">CODEBREAK LAB</div>
                  <div className="text-[11px] font-mono text-electric-400">STARTER EDITION</div>
                </div>
              </div>
              <button
                type="button"
                onClick={closeAuthScreen}
                className="md:hidden text-slate-400 hover:text-white p-1"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-signal-400/15 border border-signal-400/30 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-widest text-signal-300">
                <ShieldCheck className="w-3 h-3" />
                Agent Clearance Portal
              </span>
              <h2 className="mt-3 text-xl font-extrabold tracking-tight">
                {authScreen === 'signup' && 'Create Your Creator Account'}
                {authScreen === 'signin' && 'Welcome Back, Agent'}
                {authScreen === 'verify_email' && 'Verify Your Email Address'}
                {authScreen === 'forgot_password' && 'Recover Account Access'}
                {authScreen === 'reset_password' && 'Set a New Password'}
              </h2>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                {authScreen === 'signup' &&
                  'Unlock 30 free printable PDF exports every month, cloud-synced creations, and cross-device access.'}
                {authScreen === 'signin' &&
                  'Sign in to access your saved secret-code missions and monthly PDF export allowance.'}
                {authScreen === 'verify_email' &&
                  'Email verification protects your account and activates your 30 monthly Starter PDF exports.'}
                {authScreen === 'forgot_password' &&
                  'Enter your registered email address and we will send you a secure password recovery link.'}
                {authScreen === 'reset_password' &&
                  'Choose a strong new password to secure your CODEBREAK LAB account.'}
              </p>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/10 space-y-2 text-[11px] text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-signal-400 shrink-0" />
              <span>Unlimited puzzle generation &amp; previews</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-signal-400 shrink-0" />
              <span>30 printable PDF exports per calendar month</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-signal-400 shrink-0" />
              <span>Sync saved creations across devices</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-6 sm:p-8 relative">
          <button
            type="button"
            onClick={closeAuthScreen}
            className="hidden md:flex absolute top-5 right-5 text-slate-400 hover:text-navy-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          {authPromptReason && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-electric-500/10 border border-electric-500/25 px-3.5 py-2.5 text-xs text-navy-900">
              <ShieldCheck className="w-4 h-4 text-electric-600 shrink-0 mt-0.5" />
              <span>{authPromptReason}</span>
            </div>
          )}

          {!isConfigured && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-3 text-xs text-amber-950">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Supabase Configuration Required</p>
                <p className="mt-0.5 text-amber-800">
                  Add <code className="font-mono bg-amber-100 px-1 rounded">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono bg-amber-100 px-1 rounded">VITE_SUPABASE_ANON_KEY</code> to{' '}
                  <code className="font-mono bg-amber-100 px-1 rounded">.env.local</code> and run the SQL migration in{' '}
                  <code className="font-mono bg-amber-100 px-1 rounded">supabase/migrations/</code>.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-900">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* SIGN IN */}
          {authScreen === 'signin' && (
            <form onSubmit={handleSignInSubmit} className="space-y-4">
              <div>
                <h3 className="text-lg font-extrabold text-navy-900">Sign In</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Access your CODEBREAK LAB creator dashboard.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="agent@school.org"
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500 focus:border-electric-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy-900">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setAuthScreen('forgot_password')}
                    className="text-xs font-semibold text-electric-600 hover:text-electric-700"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-10 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500 focus:border-electric-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 accent-electric-600 rounded"
                />
                <span>Remember me on this device</span>
              </label>

              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="w-full rounded-xl bg-electric-600 hover:bg-electric-700 disabled:opacity-50 text-white font-bold py-2.5 px-4 text-sm shadow-sm transition-colors"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>

              <p className="text-center text-xs text-slate-500 pt-1">
                New to CODEBREAK LAB?{' '}
                <button
                  type="button"
                  onClick={() => setAuthScreen('signup')}
                  className="font-bold text-electric-600 hover:text-electric-700"
                >
                  Create Account
                </button>
              </p>
            </form>
          )}

          {/* SIGN UP */}
          {authScreen === 'signup' && (
            <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
              <div>
                <h3 className="text-lg font-extrabold text-navy-900">Create Account</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Start with 30 free PDF exports every calendar month.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jordan Vance"
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="agent@school.org"
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-10 py-2 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <PasswordChecklist password={password} />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="w-full rounded-xl bg-signal-400 hover:bg-signal-300 disabled:opacity-50 text-navy-950 font-extrabold py-2.5 px-4 text-sm shadow-sm transition-colors"
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>

              <p className="text-center text-xs text-slate-500 pt-1">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setAuthScreen('signin')}
                  className="font-bold text-electric-600 hover:text-electric-700"
                >
                  Sign In
                </button>
              </p>
            </form>
          )}

          {/* EMAIL VERIFICATION */}
          {authScreen === 'verify_email' && (
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-electric-500/10 text-electric-600 flex items-center justify-center">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-navy-900">Check Your Inbox</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  We sent a verification link to{' '}
                  <strong className="text-navy-900">{targetVerifyEmail || 'your email address'}</strong>.
                  Please click the link in that email to activate PDF exports.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleCheckVerification}
                  disabled={submitting}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-electric-600 hover:bg-electric-700 disabled:opacity-50 text-white font-bold py-2.5 px-4 text-xs transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>I&apos;ve Verified My Email</span>
                </button>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 hover:border-electric-500 text-navy-900 font-semibold py-2.5 px-4 text-xs transition-colors"
                >
                  <span>Resend Email</span>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => setAuthScreen('signin')}
                  className="font-semibold text-electric-600 hover:text-electric-700"
                >
                  Back to Sign In
                </button>
                {user && (
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      setAuthScreen('signin');
                    }}
                    className="font-semibold text-slate-600 hover:text-red-600"
                  >
                    Sign Out
                  </button>
                )}
              </div>
            </div>
          )}

          {/* FORGOT PASSWORD */}
          {authScreen === 'forgot_password' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <h3 className="text-lg font-extrabold text-navy-900">Forgot Password</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter your email address to receive a password reset link.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="agent@school.org"
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="w-full rounded-xl bg-electric-600 hover:bg-electric-700 disabled:opacity-50 text-white font-bold py-2.5 px-4 text-sm transition-colors"
              >
                {submitting ? 'Sending Reset Link...' : 'Send Reset Link'}
              </button>

              <button
                type="button"
                onClick={() => setAuthScreen('signin')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
            </form>
          )}

          {/* RESET PASSWORD */}
          {authScreen === 'reset_password' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div className="w-11 h-11 rounded-xl bg-signal-400/20 text-navy-900 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-navy-900">Reset Password</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter a new strong password for your account.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1">
                  New Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new strong password"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500"
                />
                <PasswordChecklist password={password} />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1">
                  Confirm New Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-navy-900 hover:bg-electric-600 disabled:opacity-50 text-white font-bold py-2.5 px-4 text-sm transition-colors"
              >
                {submitting ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
