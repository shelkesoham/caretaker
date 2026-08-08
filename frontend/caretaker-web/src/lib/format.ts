import { TIER_HOURLY_RATE, type CaretakerTier } from './types';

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

export function previewPrice(tier: CaretakerTier, durationHours: number, isInstant: boolean) {
  const hourlyRate = TIER_HOURLY_RATE[tier];
  const baseAmount = hourlyRate * durationHours;
  const surgeMultiplier = isInstant ? 1.25 : 1.0;
  const total = Math.round(baseAmount * surgeMultiplier * 100) / 100;
  return { hourlyRate, baseAmount, surgeMultiplier, total };
}

export function normalisePhone(raw: string): string {
  let s = raw.trim().replace(/[^\d+]/g, '');
  if (!s) return '';

  if (s.startsWith('00')) s = `+${s.slice(2)}`;

  const hadPlus = s.startsWith('+');
  let digits = s.replace(/\D/g, '');
  if (!digits) return '';

  if (hadPlus) {
    if (digits.startsWith('0')) digits = `91${digits.replace(/^0+/, '')}`;
    else if (digits.startsWith('910')) digits = `91${digits.slice(2).replace(/^0+/, '')}`;
    return `+${digits}`;
  }

  const national = digits.replace(/^0+/, '');
  if (!national) return '';

  if (national.length === 10) return `+91${national}`;
  if (national.length === 12 && national.startsWith('91')) return `+${national}`;

  return `+${national}`;
}

export function isValidPhone(normalised: string): boolean {
  return /^\+?[1-9]\d{7,14}$/.test(normalised);
}
