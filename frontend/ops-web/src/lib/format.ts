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

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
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
