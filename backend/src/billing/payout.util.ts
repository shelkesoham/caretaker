/**
 * The platform take rate and the payout split, extracted as a pure function
 * so the caretaker app can show an accurate "you'll earn" estimate on a
 * dispatch offer without duplicating the arithmetic that BillingService
 * actually writes to the DB at checkout. One source of truth for the money.
 *
 * Locked by payout.util.spec.ts against the exact numbers proven manually in
 * Phase 5 (gross 500 -> fee 90, payout 410).
 */
export const PLATFORM_TAKE_RATE = 0.18;

export interface PayoutSplit {
  platformTakeRate: number;
  platformFee: number;
  caretakerPayout: number;
}

export function calculatePayoutSplit(grossAmount: number): PayoutSplit {
  const platformFee = Math.round(grossAmount * PLATFORM_TAKE_RATE * 100) / 100;
  const caretakerPayout = Math.round((grossAmount - platformFee) * 100) / 100;
  return { platformTakeRate: PLATFORM_TAKE_RATE, platformFee, caretakerPayout };
}
