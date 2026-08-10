import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAsync } from '../hooks/useAsync';
import { ErrorNote, EmptyState, Loading } from '../components/Feedback';
import { STATUS_LABELS, TERMINAL_STATUSES, type Booking } from '../lib/types';
import { listBookings } from '../lib/endpoints';
import { formatDateTime, formatRelative } from '../lib/format';
import { IconArrowRight, IconClock, IconList, IconMapPin } from '../components/Icons';

type Filter = 'all' | 'active' | 'completed';

export function JobHistory() {
  const [filter, setFilter] = useState<Filter>('all');

  const fetcher = useCallbackForFilter(filter);
  const { data, loading, error, refetch } = useAsync(fetcher);

  const bookings = data ?? [];

  return (
    <div className="page stack-lg">
      <div className="row-between">
        <h1>Job history</h1>
        <div className="row" style={{ gap: 4 }}>
          {(['all', 'active', 'completed'] as Filter[]).map((f) => (
            <button
              key={f}
              className={`btn btn-sm ${filter === f ? '' : 'btn-secondary'}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading && <Loading label="Loading history" />}
      {error && <ErrorNote error={error} onRetry={() => refetch()} />}

      {!loading && !error && bookings.length === 0 && (
        <div className="card">
          <EmptyState
            icon={<IconList size={28} />}
            title="No visits yet"
            description="Your completed and active visits will appear here."
          />
        </div>
      )}

      <div className="stack stack-sm stagger">
        {bookings.map((b) => (
          <BookingRow key={b.id} booking={b} />
        ))}
      </div>
    </div>
  );
}

function useCallbackForFilter(filter: Filter) {
  switch (filter) {
    case 'active':
      return () => listBookings('matched').then((r) => r as Booking[]).catch(() => listBookings().then((all) =>
        all.filter((b) => !TERMINAL_STATUSES.includes(b.status as any))
      ));
    case 'completed':
      return () => listBookings().then((all) =>
        all.filter((b) => TERMINAL_STATUSES.includes(b.status as any))
      );
    default:
      return () => listBookings();
  }
}

function BookingRow({ booking }: { booking: Booking }) {
  const terminal = TERMINAL_STATUSES.includes(booking.status as any);

  return (
    <Link to={`/bookings/${booking.id}`} className="card card-interactive stack-sm" style={{ textDecoration: 'none', display: 'block' }}>
      <div className="row-between">
        <div className="row">
          <span className={`badge ${terminal ? '' : 'badge-primary'}`}>
            {STATUS_LABELS[booking.status] ?? booking.status}
          </span>
          <span className="badge">{booking.required_tier.replace(/tier_\d_/, '').replace(/_/g, ' ')}</span>
          {booking.is_surge && <span className="badge badge-accent">Surge</span>}
        </div>
        <IconArrowRight size={16} style={{ color: 'var(--text-faint)' }} />
      </div>

      <div className="row-between">
        <span className="strong">{booking.care_recipient?.full_name ?? 'Care recipient'}</span>
        <span className="small muted">{formatDateTime(booking.created_at)}</span>
      </div>

      <div className="row row-wrap">
        {booking.care_recipient?.address_line && (
          <span className="tiny muted row" style={{ gap: 4 }}>
            <IconMapPin size={11} /> {booking.care_recipient.address_line}
          </span>
        )}
        {booking.session_start && (
          <span className="tiny muted row" style={{ gap: 4 }}>
            <IconClock size={11} /> {formatRelative(booking.session_start)}
          </span>
        )}
      </div>
    </Link>
  );
}
