import { describe, expect, it } from 'vitest';
import { isValidPhone, normalisePhone, previewPrice } from './format';

/** The exact regex from backend/src/auth/dto/send-otp.dto.ts. */
const BACKEND_PHONE_REGEX = /^\+?[1-9]\d{7,14}$/;

describe('normalisePhone', () => {
  const indian = [
    '7498810048',
    '07498810048',
    '+917498810048',
    '917498810048',
    '+91 74988 10048',
    '0091-7498810048',
    '(+91) 74988-10048',
    '+91-7498810048',
    '  7498810048  ',
    '+91 (0) 7498810048',
    '74988 10048',
  ];

  it.each(indian)('normalises %s to +917498810048', (input) => {
    expect(normalisePhone(input)).toBe('+917498810048');
  });

  it('leaves international numbers with their own country code', () => {
    expect(normalisePhone('+1 415 555 2671')).toBe('+14155552671');
    expect(normalisePhone('+44 20 7946 0958')).toBe('+442079460958');
    expect(normalisePhone('+971 50 123 4567')).toBe('+971501234567');
  });

  it('produces something the backend regex accepts, for every real format', () => {
    for (const input of [...indian, '+1 415 555 2671', '+44 20 7946 0958']) {
      expect(BACKEND_PHONE_REGEX.test(normalisePhone(input))).toBe(true);
    }
  });

  it('rejects junk rather than sending a doomed request', () => {
    for (const bad of ['', '   ', 'abcdef', '+', '12345', '000000']) {
      expect(isValidPhone(normalisePhone(bad))).toBe(false);
    }
  });

  it('agrees with the backend regex exactly — no false accepts or rejects', () => {
    const samples = [...indian, '+14155552671', '12345', '', 'abc', '+', '000000', '9'];
    for (const s of samples) {
      const n = normalisePhone(s);
      expect(isValidPhone(n)).toBe(BACKEND_PHONE_REGEX.test(n));
    }
  });
});

describe('previewPrice', () => {
  // Locked against backend/src/bookings/pricing.util.ts.
  it('matches the backend tier rates', () => {
    expect(previewPrice('tier_1_companionship', 2, false).total).toBe(400);
    expect(previewPrice('tier_2_adl_mobility', 2, false).total).toBe(600);
    expect(previewPrice('tier_3_specialized', 2, false).total).toBe(900);
  });

  it('applies the 1.25x instant surge, matching the backend', () => {
    const p = previewPrice('tier_1_companionship', 2, true);
    expect(p.baseAmount).toBe(400);
    expect(p.surgeMultiplier).toBe(1.25);
    expect(p.total).toBe(500); // the exact figure proven in the Phase 5 E2E
  });
});
