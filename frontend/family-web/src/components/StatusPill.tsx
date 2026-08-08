import { STATUS_LABELS, type BookingStatus } from '../lib/types';

/**
 * Booking status, colour-coded by what the family should feel about it.
 * `no_match_escalated` and `emergency_escalated` are deliberately loud —
 * a booking must never look calm while it's actually stuck or escalated.
 */
const TONE: Record<BookingStatus, string> = {
  requested: 'badge',
  matching: 'badge badge-primary',
  matched: 'badge badge-success',
  no_match_escalated: 'badge badge-warning',
  en_route: 'badge badge-primary',
  in_progress: 'badge badge-success',
  completed: 'badge',
  cancelled: 'badge',
  no_show: 'badge badge-warning',
  emergency_escalated: 'badge badge-danger',
};

const LIVE: BookingStatus[] = ['matching', 'en_route', 'in_progress'];

export function StatusPill({ status }: { status: BookingStatus }) {
  return (
    <span className={TONE[status]}>
      {LIVE.includes(status) && (
        <span
          className="pulse"
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: 'currentColor',
            display: 'inline-block',
          }}
        />
      )}
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
