export interface PasswordStrengthResult {
  valid: boolean;
  score: number; // 0..5
  checks: {
    minLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function validatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  const score = Object.values(checks).filter(Boolean).length;
  return {
    valid: score === 5,
    score,
    checks,
  };
}

interface RateLimitState {
  attempts: number;
  blockedUntil: number;
}

const RATE_LIMIT_PREFIX = 'codebreak_lab_rl_';
const memoryLimits = new Map<string, RateLimitState>();

function readRateLimit(key: string): RateLimitState {
  const fullKey = `${RATE_LIMIT_PREFIX}${key}`;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(fullKey);
      if (raw) {
        const parsed = JSON.parse(raw) as RateLimitState;
        if (typeof parsed.attempts === 'number' && typeof parsed.blockedUntil === 'number') {
          return parsed;
        }
      }
    }
  } catch {
    // fallback to memory
  }
  return memoryLimits.get(fullKey) ?? { attempts: 0, blockedUntil: 0 };
}

function writeRateLimit(key: string, state: RateLimitState): void {
  const fullKey = `${RATE_LIMIT_PREFIX}${key}`;
  memoryLimits.set(fullKey, state);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(fullKey, JSON.stringify(state));
    }
  } catch {
    // ignore
  }
}

export function getRateLimitRemainingSeconds(key: string): number {
  const state = readRateLimit(key);
  const diff = state.blockedUntil - Date.now();
  return diff > 0 ? Math.ceil(diff / 1000) : 0;
}

export function recordRateLimitFailure(
  key: string,
  maxAttempts: number,
  cooldownSeconds: number
): number {
  const state = readRateLimit(key);
  const now = Date.now();
  const nextAttempts = state.blockedUntil > now ? state.attempts : state.attempts + 1;
  let blockedUntil = state.blockedUntil;

  if (nextAttempts >= maxAttempts) {
    blockedUntil = now + cooldownSeconds * 1000;
  }

  writeRateLimit(key, {
    attempts: nextAttempts >= maxAttempts ? 0 : nextAttempts,
    blockedUntil,
  });

  return blockedUntil > now ? Math.ceil((blockedUntil - now) / 1000) : 0;
}

export function startCooldown(key: string, cooldownSeconds: number): void {
  writeRateLimit(key, {
    attempts: 0,
    blockedUntil: Date.now() + cooldownSeconds * 1000,
  });
}

export function clearRateLimit(key: string): void {
  const fullKey = `${RATE_LIMIT_PREFIX}${key}`;
  memoryLimits.delete(fullKey);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(fullKey);
    }
  } catch {
    // ignore
  }
}
