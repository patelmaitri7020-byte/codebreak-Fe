import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  UploadCloud,
  User,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { MonthlyUsageState } from '../storage/usageTracker';
import { UsageMeter } from './UsageMeter';

interface AccountProfileViewProps {
  usage: MonthlyUsageState;
  localCreationsCount: number;
  onMigrateLocalCreations: () => Promise<void>;
  onOpenSettings: () => void;
}

export const AccountProfileView: React.FC<AccountProfileViewProps> = ({
  usage,
  localCreationsCount,
  onMigrateLocalCreations,
  onOpenSettings,
}) => {
  const {
    user,
    profile,
    emailVerified,
    updateProfileName,
    resendVerificationEmail,
    sendPasswordResetEmail,
    openAuthScreen,
    signOut,
  } = useAuth();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [saving, setSaving] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFullName(profile?.fullName || '');
  }, [profile?.fullName]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-card p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-navy-900 text-signal-400 flex items-center justify-center mx-auto">
          <User className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-extrabold text-navy-900">Sign In to View Your Profile</h1>
        <p className="text-sm text-slate-600">
          Create a free Starter Edition account or sign in to manage your profile, sync saved creations, and track your 30 monthly PDF exports.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => openAuthScreen('signin')}
            className="rounded-xl bg-electric-600 hover:bg-electric-700 text-white font-bold px-5 py-2.5 text-xs transition-colors"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => openAuthScreen('signup')}
            className="rounded-xl bg-signal-400 hover:bg-signal-300 text-navy-950 font-bold px-5 py-2.5 text-xs transition-colors"
          >
            Create Account
          </button>
        </div>
      </div>
    );
  }

  const initials = (profile?.fullName || user.email || 'AG')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    const res = await updateProfileName(fullName);
    setSaving(false);
    if (!res.success && res.error) {
      setError(res.error);
    } else {
      setNotice('Profile name updated.');
    }
  };

  const handleSendReset = async () => {
    if (!user.email) return;
    setError(null);
    setNotice(null);
    const res = await sendPasswordResetEmail(user.email);
    if (!res.success && res.error) {
      setError(res.error);
    } else {
      setNotice(`Password reset link sent to ${user.email}.`);
    }
  };

  const handleResendVerify = async () => {
    setError(null);
    setNotice(null);
    const res = await resendVerificationEmail(user.email || undefined);
    if (!res.success && res.error) {
      setError(res.error);
    } else {
      setNotice(`Verification email resent to ${user.email}.`);
    }
  };

  const handleMigrate = async () => {
    setError(null);
    setNotice(null);
    setMigrating(true);
    try {
      await onMigrateLocalCreations();
      setNotice('Local creations synced to your cloud account.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync local creations.');
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Account Profile</h1>
          <p className="text-sm text-slate-500">
            Manage your CODEBREAK LAB identity, security, and Starter Edition export allowance.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="rounded-lg border border-slate-300 hover:border-electric-500 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 transition-colors"
        >
          Worksheet Settings
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-900">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Identity Card */}
          <form
            onSubmit={handleSaveName}
            className="bg-white rounded-xl border border-slate-200 shadow-card p-6 space-y-5"
          >
            <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
              <div className="w-14 h-14 rounded-2xl bg-navy-900 text-signal-400 font-extrabold text-lg flex items-center justify-center shrink-0">
                {initials || 'AG'}
              </div>
              <div className="min-w-0">
                <div className="text-base font-extrabold text-navy-900 truncate">
                  {profile?.fullName || 'Agent'}
                </div>
                <div className="text-xs text-slate-500 truncate">{user.email}</div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-electric-500/10 text-electric-700">
                    Starter Edition
                  </span>
                  {emailVerified ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      <ShieldCheck className="w-3 h-3" />
                      Email Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                      <Mail className="w-3 h-3" />
                      Verification Required
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5">
                Registered Email
              </label>
              <input
                type="email"
                disabled
                value={user.email || ''}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-electric-600 hover:bg-electric-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2.5 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Profile'}</span>
              </button>

              {!emailVerified && (
                <button
                  type="button"
                  onClick={handleResendVerify}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-900"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Resend Verification Email</span>
                </button>
              )}
            </div>
          </form>

          {/* Local Data Migration */}
          {localCreationsCount > 0 && (
            <div className="bg-white rounded-xl border border-electric-500/30 shadow-card p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-navy-900">
                  Local Browser Creations Detected ({localCreationsCount})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sync your existing browser-saved puzzles to your cloud account without deleting local copies.
                </p>
              </div>
              <button
                type="button"
                onClick={handleMigrate}
                disabled={migrating}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 hover:bg-electric-600 text-white text-xs font-semibold px-3.5 py-2 transition-colors"
              >
                <UploadCloud className="w-4 h-4" />
                <span>{migrating ? 'Syncing...' : 'Sync to Account'}</span>
              </button>
            </div>
          )}

          {/* Security Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-card p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-navy-900 border-b border-slate-100 pb-3">
              Account Security
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-navy-900">Password</div>
                <div className="text-xs text-slate-500">
                  Send a secure password reset link to your email address.
                </div>
              </div>
              <button
                type="button"
                onClick={handleSendReset}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 hover:border-electric-500 px-3.5 py-2 text-xs font-semibold text-navy-900"
              >
                <KeyRound className="w-3.5 h-3.5 text-electric-600" />
                <span>Reset Password</span>
              </button>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-navy-900">Sign Out</div>
                <div className="text-xs text-slate-500">
                  End your authenticated session on this browser.
                </div>
              </div>
              <button
                type="button"
                onClick={() => signOut()}
                className="inline-flex items-center gap-2 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 px-3.5 py-2 text-xs font-bold text-red-700"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <UsageMeter usage={usage} isAuthenticated={true} emailVerified={emailVerified} />
        </div>
      </div>
    </div>
  );
};
