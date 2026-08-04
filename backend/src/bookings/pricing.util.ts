export const HOURLY_RATE_BY_TIER: Record<string, number> = {
  tier_1_companionship: 200,
  tier_2_adl_mobility: 300,
  tier_3_specialized: 450,
};

export interface PriceBreakdown {
  hourlyRate: number;
  baseAmount: number;
  surgeMultiplier: number;
  total: number;
}

export function calculateBookingPrice(
  tier: string,
  durationHours: number,
  isInstant: boolean,
): PriceBreakdown {
  const hourlyRate = HOURLY_RATE_BY_TIER[tier];
  if (!hourlyRate) {
    throw new Error(`Unknown tier for pricing: ${tier}`);
  }
  const baseAmount = hourlyRate * durationHours;
  const surgeMultiplier = isInstant ? 1.25 : 1.0;
  const total = Math.round(baseAmount * surgeMultiplier * 100) / 100;
  return { hourlyRate, baseAmount, surgeMultiplier, total };
}