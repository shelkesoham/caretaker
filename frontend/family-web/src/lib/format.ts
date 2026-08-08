import { TIER_HOURLY_RATE, type CaretakerTier } from './types';

/** Numeric Postgres columns arrive as strings over JSON. */
export function toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function formatRupees(amount: number | null): string {
  if (amount === null) return '—';
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelative(iso: string | null | undefined): string {
  if (!iso) return '—';
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return formatDateTime(iso);
}

export function formatDistance(meters: number | string | null): string {
  const m = toNumber(meters);
  if (m === null) return '—';
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

export function formatDuration(hours: string | number | null): string {
  const h = toNumber(hours);
  if (h === null) return '—';
  if (h === 1) return '1 hour';
  return `${h} hours`;
}

/**
 * Client-side preview of backend/src/bookings/pricing.util.ts.
 *
 * This is a PREVIEW ONLY — the backend recomputes the real amount at checkout
 * and that figure is authoritative. Kept in sync by hand; if the backend rate
 * table changes, TIER_HOURLY_RATE in types.ts must change with it.
 */
export function previewPrice(tier: CaretakerTier, durationHours: number, isInstant: boolean) {
  const hourlyRate = TIER_HOURLY_RATE[tier];
  const baseAmount = hourlyRate * durationHours;
  const surgeMultiplier = isInstant ? 1.25 : 1.0;
  const total = Math.round(baseAmount * surgeMultiplier * 100) / 100;
  return { hourlyRate, baseAmount, surgeMultiplier, total };
}

/**
 * Turns however someone naturally types their number into the single format
 * the backend accepts.
 *
 * The backend DTO validates against /^\+?[1-9]\d{7,14}$/, which notably
 * rejects a LEADING ZERO — and "09876543210" is an extremely common way to
 * write an Indian mobile. It also rejects spaces and dashes. So we strip
 * separators, drop STD/IDD prefixes, and add +91 to a bare 10-digit number.
 *
 * Accepts:  9876543210 · 09876543210 · +91 98765 43210 · 919876543210
 *           0091-9876543210 · (+91) 98765-43210
 * Produces: +919876543210
 */
export function normalisePhone(raw: string): string {
  // Keep only digits and a leading +. Drops spaces, dashes, brackets, dots.
  let s = raw.trim().replace(/[^\d+]/g, '');
  if (!s) return '';

  // "0091…" — the IDD prefix written as 00 instead of +.
  if (s.startsWith('00')) s = `+${s.slice(2)}`;

  const hadPlus = s.startsWith('+');
  let digits = s.replace(/\D/g, '');
  if (!digits) return '';

  if (hadPlus) {
    // "+0…" isn't a country code; treat the remainder as an Indian national
    // number rather than producing something the backend will reject.
    if (digits.startsWith('0')) digits = `91${digits.replace(/^0+/, '')}`;
    // "+91 (0) 98765 43210" — a national trunk zero left in after the country
    // code. Standard E.164 practice is to drop it.
    else if (digits.startsWith('910')) digits = `91${digits.slice(2).replace(/^0+/, '')}`;
    return `+${digits}`;
  }

  // No plus: a national format. Strip any trunk zero (09876543210).
  const national = digits.replace(/^0+/, '');
  if (!national) return '';

  // Bare 10-digit mobile — assume India, the app's only market today.
  if (national.length === 10) return `+91${national}`;
  // Already carries the country code: 919876543210
  if (national.length === 12 && national.startsWith('91')) return `+${national}`;

  return `+${national}`;
}

/** Mirrors the backend DTO regex, so we can catch a bad number before sending. */
export function isValidPhone(normalised: string): boolean {
  return /^\+?[1-9]\d{7,14}$/.test(normalised);
}
