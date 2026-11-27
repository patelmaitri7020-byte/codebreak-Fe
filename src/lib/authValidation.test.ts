import { describe, expect, it } from 'vitest';
import {
  clearRateLimit,
  getRateLimitRemainingSeconds,
  isValidEmail,
  recordRateLimitFailure,
  validatePasswordStrength,
} from './authValidation';

describe('authValidation', () => {
  it('validates email addresses properly', () => {
    expect(isValidEmail('agent@codebreaklab.com')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidEmail('missing@domain')).toBe(false);
  });

  it('enforces strong password requirements', () => {
    expect(validatePasswordStrength('weak').valid).toBe(false);
    expect(validatePasswordStrength('AllLowercase1!').valid).toBe(true);
    expect(validatePasswordStrength('NoSpecial123').valid).toBe(false);
    expect(validatePasswordStrength('NoNumber!Abc').valid).toBe(false);
    expect(validatePasswordStrength('Short1!').valid).toBe(false);
  });

  it('tracks client-side rate limit cooldowns', () => {
    clearRateLimit('test_login');
    expect(getRateLimitRemainingSeconds('test_login')).toBe(0);
    expect(recordRateLimitFailure('test_login', 2, 30)).toBe(0);
    expect(recordRateLimitFailure('test_login', 2, 30)).toBeGreaterThan(0);
    expect(getRateLimitRemainingSeconds('test_login')).toBeGreaterThan(0);
    clearRateLimit('test_login');
  });
});
