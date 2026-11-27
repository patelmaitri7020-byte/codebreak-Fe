import React from 'react';
import { AlertTriangle, Download, Mail, ShieldAlert } from 'lucide-react';
import { MonthlyUsageState } from '../storage/usageTracker';

interface UsageMeterProps {
  usage: MonthlyUsageState;
  compact?: boolean;
  isAuthenticated?: boolean;
  emailVerified?: boolean;
  onSignInClick?: () => void;
}

export const UsageMeter: React.FC<UsageMeterProps> = ({
  usage,
  compact = false,
  isAuthenticated = true,
  emailVerified = true,
  onSignInClick,
}) => {
  const pct = Math.min(100, Math.round((usage.count / usage.limit) * 100));
  const barColor = usage.isLimitReached
    ? 'bg-red-500'
    : usage.isApproachingLimit
    ? 'bg-signal-500'
    : 'bg-electric-500';

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-semibold tracking-widest uppercase text-electric-600 bg-electric-500/10 px-2 py-0.5 rounded">
              Starter Edition
            </span>
            <span className="text-xs font-mono text-slate-400">{usage.monthKey}</span>
          </div>
          <h3 className="mt-2 text-sm font-bold tracking-wide uppercase text-navy-900">
            MONTHLY PDF EXPORTS
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {usage.limit} available downloads per calendar month.
          </p>
        </div>
        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-navy-900 text-signal-400 shrink-0">
          <Download className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between text-sm mb-1.5">
          <span className="font-semibold text-navy-900">
            {usage.count} / {usage.limit} used
          </span>
          <span
            className={`font-mono text-xs font-semibold ${
              usage.isLimitReached
                ? 'text-red-600'
                : usage.isApproachingLimit
                ? 'text-signal-600'
                : 'text-emerald-700'
            }`}
          >
            {usage.remaining} remaining
          </span>
        </div>
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/80">
          <div
            className={`h-full transition-all duration-300 ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {!isAuthenticated && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700">
          <span>Sign in to unlock 30 monthly PDF exports.</span>
          {onSignInClick && (
            <button
              type="button"
              onClick={onSignInClick}
              className="font-bold text-electric-600 hover:text-electric-700 shrink-0"
            >
              Sign In
            </button>
          )}
        </div>
      )}

      {isAuthenticated && !emailVerified && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
          <Mail className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>Verify your email address to activate PDF downloads.</span>
        </div>
      )}

      {isAuthenticated && emailVerified && usage.isApproachingLimit && !usage.isLimitReached && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Approaching Starter Edition monthly limit ({usage.remaining} PDF exports remaining this month).
          </span>
        </div>
      )}

      {isAuthenticated && usage.isLimitReached && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-900">
          <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Monthly Starter Edition limit reached ({usage.limit}/{usage.limit}).</p>
            <p className="mt-0.5 text-red-700">
              Your allowance resets automatically at the start of next calendar month. You can still generate, preview, and save puzzles.
            </p>
          </div>
        </div>
      )}

      {!compact && (
        <p className="mt-3 text-[11px] text-slate-400">
          Server-verified monthly allowance • Resets automatically on the 1st of each month (UTC).
        </p>
      )}
    </div>
  );
};
