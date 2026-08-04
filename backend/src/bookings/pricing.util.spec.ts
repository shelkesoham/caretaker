import { calculateBookingPrice } from './pricing.util';

describe('calculateBookingPrice', () => {
  it('applies the surge multiplier for instant bookings', () => {
    const result = calculateBookingPrice('tier_1_companionship', 2, true);
    expect(result.baseAmount).toBe(400);
    expect(result.surgeMultiplier).toBe(1.25);
    expect(result.total).toBe(500);
  });

  it('applies no surge for scheduled bookings', () => {
    const result = calculateBookingPrice('tier_2_adl_mobility', 3, false);
    expect(result.baseAmount).toBe(900);
    expect(result.surgeMultiplier).toBe(1.0);
    expect(result.total).toBe(900);
  });

  it('throws on an unknown tier', () => {
    expect(() => calculateBookingPrice('not_a_real_tier', 1, true)).toThrow();
  });
});