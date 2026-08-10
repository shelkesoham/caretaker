import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAction } from '../hooks/useAsync';
import { usePolling } from '../hooks/usePolling';
import { ErrorNote, EmptyState, Loading } from '../components/Feedback';
import {
  EMERGENCY_ELIGIBLE_STATUSES,
  TERMINAL_STATUSES,
  STATUS_LABELS,
  type Booking,
  type CheckoutResult,
  type SessionEventType,
} from '../lib/types';
import {
  checkin,
  checkout,
  createSessionEvent,
  getBooking,
  listSessionEvents,
  triggerEmergency,
} from '../lib/endpoints';
import { formatRelative, formatRupees, toNumber } from '../lib/format';
import {
  IconAlert,
  IconCamera,
  IconCheck,
  IconClock,
  IconMapPin,
  IconNote,
  IconSpinner,
} from '../components/Icons';

export function ActiveSession() {
  const { id } = useParams<{ id: string }>();
  if (!id) return null;

  const isTerminal = useCallback((s: string) => TERMINAL_STATUSES.includes(s as any), []);
  const bookingFetcher = useCallback(() => getBooking(id), [id]);
  const [stopped, setStopped] = useState(false);
  const {
    data: booking,
    loading: bookingLoading,
    error: bookingError,
    refetch: refetchBooking,
  } = usePolling(bookingFetcher, 3000, {
    enabled: !stopped,
  });

  if (booking && isTerminal(booking.status) && !stopped) {
    setStopped(true);
  }

  if (bookingLoading && !booking) return <div className="page"><Loading label="Loading visit" /></div>;
  if (bookingError && !booking) return (
    <div className="page">
      <div className="page-narrow stack stack-md">
        <ErrorNote error={bookingError} onRetry={() => refetchBooking()} />
      </div>
    </div>
  );

  if (!booking) return null;

  const terminal = isTerminal(booking.status);
  const showCheckin = booking.status === 'matched';
  const showSession = booking.status === 'in_progress';
  const showCheckout = booking.status === 'in_progress';
  const emergencyEligible = EMERGENCY_ELIGIBLE_STATUSES.includes(booking.status);

  return (
    <div className="page stack-md">
      <BookingHeader booking={booking} />

      <div className="grid-2">
        <div className="stack stack-md">
          {showCheckin && <CheckinCard bookingId={id} onDone={() => refetchBooking()} />}
          {showSession && <SessionControls bookingId={id} />}
          {showCheckout && <CheckoutCard bookingId={id} />}

          {emergencyEligible && <EmergencyButton bookingId={id} onDone={() => refetchBooking()} />}

          {terminal && (
            <div className="card">
              <EmptyState
                icon={<IconCheck size={28} />}
                title="Visit complete"
                description={STATUS_LABELS[booking.status] ?? booking.status}
              />
            </div>
          )}
        </div>

        <SessionTimeline bookingId={id} terminal={terminal} />
      </div>
    </div>
  );
}

function BookingHeader({ booking }: { booking: Booking }) {
  return (
    <div className="card card-glass stack-sm">
      <div className="row-between">
        <div className="row">
          <span className="badge badge-primary">{STATUS_LABELS[booking.status] ?? booking.status}</span>
          <span className="badge">{booking.required_tier.replace(/tier_\d_/, '').replace(/_/g, ' ')}</span>
          {booking.is_surge && <span className="badge badge-accent">Surge</span>}
        </div>
      </div>

      <h2>{booking.care_recipient?.full_name ?? 'Care recipient'}</h2>

      <div className="row row-wrap">
        {booking.care_recipient?.address_line && (
          <span className="small muted row" style={{ gap: 4 }}>
            <IconMapPin size={13} /> {booking.care_recipient.address_line}
          </span>
        )}
        {booking.duration_hours != null && (
          <span className="small muted row" style={{ gap: 4 }}>
            <IconClock size={13} /> {booking.duration_hours}h
          </span>
        )}
      </div>
    </div>
  );
}

function CheckinCard({ bookingId, onDone }: { bookingId: string; onDone: () => void }) {
  const checkinAction = useAction(async () => {
    await checkin(bookingId);
    onDone();
  });

  return (
    <div className="card stack-sm" style={{ borderColor: 'var(--primary)' }}>
      <div className="row">
        <IconMapPin size={18} style={{ color: 'var(--primary)' }} />
        <span className="strong">You've been assigned</span>
      </div>
      <p className="small muted">Check in when you arrive at the location to start the visit.</p>

      {checkinAction.error && <ErrorNote error={checkinAction.error} />}

      <button className="btn btn-block" onClick={() => void checkinAction.run()} disabled={checkinAction.pending}>
        {checkinAction.pending ? <IconSpinner size={18} /> : <IconCheck size={18} />}
        {checkinAction.pending ? 'Checking in…' : 'Check in — start visit'}
      </button>
    </div>
  );
}

function SessionControls({ bookingId }: { bookingId: string }) {
  const [note, setNote] = useState('');
  const [eventType, setEventType] = useState<SessionEventType>('task_log');

  const logEvent = useAction(async () => {
    const body: any = { event_type: eventType };
    if (eventType === 'task_log' && note.trim()) body.note = note.trim();
    await createSessionEvent(bookingId, body);
    setNote('');
  });

  return (
    <div className="card stack-sm">
      <h3>Log activity</h3>

      <div className="row" style={{ gap: 8 }}>
        <button
          className={`btn btn-sm ${eventType === 'task_log' ? '' : 'btn-secondary'}`}
          onClick={() => setEventType('task_log')}
        >
          <IconNote size={14} /> Task
        </button>
        <button
          className={`btn btn-sm ${eventType === 'photo_checkin' ? '' : 'btn-secondary'}`}
          onClick={() => setEventType('photo_checkin')}
        >
          <IconCamera size={14} /> Photo
        </button>
      </div>

      {eventType === 'task_log' && (
        <div className="field">
          <label className="label" htmlFor="note">What did you do?</label>
          <input
            id="note"
            className="input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Helped with bathing and dressing"
          />
        </div>
      )}

      {logEvent.error && <ErrorNote error={logEvent.error} />}

      <button className="btn btn-secondary btn-sm" onClick={() => void logEvent.run()} disabled={logEvent.pending}>
        {logEvent.pending ? <IconSpinner size={14} /> : <IconCheck size={14} />}
        Log event
      </button>
    </div>
  );
}

function CheckoutCard({ bookingId }: { bookingId: string }) {
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const checkoutAction = useAction(async () => {
    const r = await checkout(bookingId);
    setResult(r);
  });

  if (result) {
    return (
      <div className="card stack-sm" style={{ borderColor: 'var(--success)' }}>
        <div className="row">
          <IconCheck size={18} style={{ color: 'var(--success)' }} />
          <span className="strong">Visit complete</span>
        </div>
        <div className="stack stack-xs">
          <div className="row-between">
            <span className="small muted">Total bill</span>
            <span>{formatRupees(toNumber(result.payment.gross_amount))}</span>
          </div>
          <div className="row-between">
            <span className="small muted">Your payout (82%)</span>
            <span className="strong" style={{ color: 'var(--success)' }}>
              {formatRupees(toNumber(result.payment.caretaker_payout))}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card stack-sm" style={{ borderColor: 'var(--warning)' }}>
      <h3>End visit</h3>
      <p className="small muted">Check out when the visit is complete. You'll see your earnings immediately.</p>

      {checkoutAction.error && <ErrorNote error={checkoutAction.error} />}

      <button className="btn btn-block btn-danger" onClick={() => void checkoutAction.run()} disabled={checkoutAction.pending}>
        {checkoutAction.pending ? <IconSpinner size={18} /> : null}
        {checkoutAction.pending ? 'Checking out…' : 'Check out — end visit'}
      </button>
    </div>
  );
}

function EmergencyButton({ bookingId, onDone }: { bookingId: string; onDone: () => void }) {
  const [confirmed, setConfirmed] = useState(false);
  const emergency = useAction(async () => {
    await triggerEmergency(bookingId);
    setConfirmed(true);
    onDone();
  });

  if (confirmed) {
    return (
      <div className="card" style={{ borderColor: 'var(--danger)', background: 'var(--danger-soft)' }}>
        <div className="row">
          <IconAlert size={18} style={{ color: 'var(--danger)' }} />
          <span className="strong" style={{ color: 'var(--danger)' }}>Emergency reported</span>
        </div>
        <p className="small" style={{ color: 'var(--danger)' }}>
          Ops has been notified. Stay safe.
        </p>
      </div>
    );
  }

  return (
    <div className="card stack-sm" style={{ borderColor: 'var(--danger)' }}>
      <div className="row">
        <IconAlert size={18} style={{ color: 'var(--danger)' }} />
        <span className="strong" style={{ color: 'var(--danger)' }}>Emergency</span>
      </div>
      <p className="small muted">Alert the ops team immediately for any safety concern.</p>

      {emergency.error && <ErrorNote error={emergency.error} />}

      <button
        className="btn btn-danger btn-block"
        onClick={() => void emergency.run()}
        disabled={emergency.pending}
      >
        {emergency.pending ? <IconSpinner size={18} /> : <IconAlert size={18} />}
        {emergency.pending ? 'Reporting…' : 'Report emergency (SOS)'}
      </button>
    </div>
  );
}

function SessionTimeline({ bookingId, terminal }: { bookingId: string; terminal: boolean }) {
  const eventsFetcher = useCallback(() => listSessionEvents(bookingId), [bookingId]);
  const { data: events, error: eventsError } = usePolling(eventsFetcher, 3000, { enabled: !terminal });

  return (
    <div className="card stack-sm">
      <div className="row-between">
        <h3>Timeline</h3>
        <IconClock size={16} style={{ color: 'var(--text-faint)' }} />
      </div>

      {eventsError && <ErrorNote error={eventsError} />}

      {!events || events.length === 0 ? (
        <p className="small muted">Events will appear here as the visit progresses.</p>
      ) : (
        <div className="stack stack-sm stagger">
          {events.map((e) => (
            <div key={e.id} className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: 'var(--primary)',
                  marginTop: 6,
                  flexShrink: 0,
                }}
              />
              <div className="stack stack-xs" style={{ flex: 1 }}>
                <span className="small strong">
                  {e.event_type === 'task_log' ? 'Task' : e.event_type === 'photo_checkin' ? 'Photo' : 'Location'}
                </span>
                {e.note && <span className="small muted">{e.note}</span>}
                <span className="tiny faint">{formatRelative(e.event_time)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
