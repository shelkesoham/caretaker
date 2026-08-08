import { calculatePayoutSplit, PLATFORM_TAKE_RATE } from './payout.util';

describe('calculatePayoutSplit', () => {
  it('matches the figures proven manually in Phase 5 (gross 500)', () => {
    const { platformFee, caretakerPayout, platformTakeRate } =
      calculatePayoutSplit(500);
    expect(platformTakeRate).toBe(0.18);
    expect(platformFee).toBe(90);
    expect(caretakerPayout).toBe(410);
  });

  it('always reconciles: fee + payout === gross', () => {
    for (const gross of [200, 375, 500, 1125, 2700]) {
      const { platformFee, caretakerPayout } = calculatePayoutSplit(gross);
      expect(Math.round((platformFee + caretakerPayout) * 100) / 100).toBe(
        gross,
      );
    }
  });

  it('rounds to paise rather than leaving floating point dust', () => {
    const { platformFee, caretakerPayout } = calculatePayoutSplit(333.33);
    expect(platformFee).toBe(
      Math.round(333.33 * PLATFORM_TAKE_RATE * 100) / 100,
    );
    expect(Number.isInteger(caretakerPayout * 100)).toBe(true);
  });
});
