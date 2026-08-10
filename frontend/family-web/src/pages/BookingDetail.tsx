import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePolling } from '../hooks/usePolling';
import { useAction } from '../hooks/useAsync';
import {
  cancelBooking,
  getBooking,
  getLiveLocation,
  listSessionEvents,
  triggerEmergency,
} from '../lib/endpoints';
import {
  formatDateTime,
  formatDuration,
  formatRelative,
  formatRupees,
  formatTime,
  previewPrice,
  toNumber,
} from '../lib/format';
import {
  EMERGENCY_ELIGIBLE_STATUSES,
  TERMINAL_STATUSES,
  TIER_LABELS,
  type Booking,
  type SessionEvent,
} from '../lib/types';
import { ErrorNote, Loading } from '../components/Feedback';
import { StatusPill } from '../components/StatusPill';
import { TrustBadges } from '../components/TrustBadges';
import { LiveMap } from '../components/LiveMap';
import {
  IconAlert,
  IconArrowLeft,
  IconCamera,
  IconCheck,
  IconClock,
  IconNote,
  IconPhone,
  IconPin,
  IconSpinner,
  IconStar,
  IconUser,
} from '../components/Icons';

/**
 * The live tracking screen — the centre of the family experience.
 *
 * Three independent polls, each at a different cadence and each disabled the
 * moment it stops being relevant:
 *   - booking status: 5s, until the booking reaches a terminal state
 *   - live location:  3s, only while in_progress
 *   - session events: 5s, only while in_progress
 *
 * All three pause automatically when the tab is hidden (see usePolling).
 */
export function BookingDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [confirmEmergency, setConfirmEmergency] = useState(false);

  const {
    data: booking,
    error,
    loading,
    refetch,
  } = usePolling<Booking>(() => getBooking(id), 5000, { enabled: !!id });

  const isTerminal = booking ? TERMINAL_STATUSES.includes(booking.status) : false;
  const isActive = booking?.status === 'in_progress';

  const { data: location } = usePolling(() => getLiveLocation(id), 3000, {
    enabled: isActive,
  });

  const { data: events } = usePolling(() => listSessionEvents(id), 5000, {
    enabled: isActive || isTerminal,
  });

  const emergency = useAction(async () => {
    await triggerEmergency(id);
    setConfirmEmergency(false);
    await refetch();
  });

  const cancel = useAction(async () => {
    await cancelBooking(id, 'Cancelled by family');
    await refetch();
  });

  if (loading && !booking) {
    return (
      <div className="page-narrow">
        <Loading label="Loading visit" />
      </div>
    );
  }

  if (error && !booking) {
    return (
      <div className="page-narrow stack stack-md">
        <ErrorNote error={error} onRetry={refetch} />
        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          Back to dashboard
        </button>
      </div>
    );
  }

  if (!booking) return null;

  const recipientCoords = booking.care_recipient?.location
    ? {
        // PostGIS returns GeoJSON [lng, lat] — not [lat, lng].
        longitude: booking.care_recipient.location.coordinates[0],
        latitude: booking.care_recipient.location.coordinates[1],
      }
    : null;

  const canCancel = !isTerminal && booking.status !== 'emergency_escalated';
  const showEmergency = EMERGENCY_ELIGIBLE_STATUSES.includes(booking.status);

  return (
    <div className="page-narrow stack stack-md">
      <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => navigate('/')}>
        <IconArrowLeft size={15} />
        Dashboard
      </button>

      {/* --- header --- */}
      <div className="stack stack-sm">
        <div className="row-between row-wrap">
          <h1>{booking.care_recipient?.full_name ?? 'Care visit'}</h1>
          <StatusPill status={booking.status} />
        </div>
        <p className="muted small">
          {TIER_LABELS[booking.required_tier]} · {formatDuration(booking.duration_hours)} ·{' '}
          {formatDateTime(booking.session_start ?? booking.requested_at)}
        </p>
      </div>

      <StatusPanel booking={booking} />

      {/* --- caretaker --- */}
      {booking.caretaker && (
        <div className="card card-lift stack stack-md">
          <div className="row" style={{ gap: 13 }}>
            <span
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--primary-soft) 0%, var(--bg-sunken) 100%)',
                color: 'var(--primary)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                boxShadow: '0 2px 8px rgba(15, 100, 102, 0.12)',
              }}
            >
              <IconUser size={23} />
            </span>
            <div className="stack" style={{ gap: 2, minWidth: 0 }}>
              <span className="strong" style={{ fontSize: '1.05rem' }}>
                {booking.caretaker.full_name ?? 'Your caretaker'}
              </span>
              <span className="small muted">{TIER_LABELS[booking.caretaker.current_tier]}</span>
            </div>
            <div className="spacer" />
            {booking.caretaker.phone_number && (
              <a href={`tel:${booking.caretaker.phone_number}`} className="btn btn-secondary btn-sm">
                <IconPhone size={15} />
                Call
              </a>
            )}
          </div>

          <hr className="divider" />

          <TrustBadges caretakerId={booking.caretaker.id} />
        </div>
      )}

      {/* --- live map --- */}
      {isActive && (
        <div className="card stack stack-sm">
          <div className="row-between">
            <span className="section-title">Live location</span>
            {location ? (
              <span className="badge badge-success">
                <span
                  className="pulse"
                  style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }}
                />
                Updated {formatRelative(location.updated_at)}
              </span>
            ) : (
              <span className="badge">Waiting for first update</span>
            )}
          </div>

          {location || recipientCoords ? (
            <LiveMap caretaker={location} home={recipientCoords} />
          ) : null}

          {!location && (
            <p className="tiny faint">
              Your caretaker's location will appear here once they start sharing it.
            </p>
          )}

          {/* Surfaces whether the Redis cache or the Postgres fallback served
              this — genuinely useful when verifying the caching path. */}
          {location && (
            <p className="tiny faint">
              Source: {location.source === 'cache' ? 'live cache' : 'last recorded position'}
            </p>
          )}
        </div>
      )}

      {/* --- visit timeline --- */}
      {(isActive || isTerminal) && <Timeline events={events ?? []} active={isActive} />}

      {/* --- completed summary --- */}
      {booking.status === 'completed' && <CompletedSummary booking={booking} />}

      {/* --- actions --- */}
      <div className="stack stack-sm">
        {showEmergency && (
          <div className="card stack stack-sm" style={{ borderColor: 'rgba(179,53,44,0.3)' }}>
            <div className="row" style={{ gap: 10, color: 'var(--danger)' }}>
              <IconAlert size={18} />
              <span className="strong small">Emergency</span>
            </div>
            <p className="tiny muted">
              Alerts our on-call safety team immediately and escalates this visit.
            </p>

            <ErrorNote error={emergency.error} />

            {!confirmEmergency ? (
              <button className="btn btn-danger btn-block" onClick={() => setConfirmEmergency(true)}>
                <IconAlert size={16} />
                Report an emergency
              </button>
            ) : (
              <div className="stack stack-xs">
                <p className="small strong" style={{ color: 'var(--danger)' }}>
                  Are you sure? This immediately alerts our safety team.
                </p>
                <div className="row" style={{ gap: 8 }}>
                  <button
                    className="btn btn-danger"
                    style={{ flex: 1 }}
                    disabled={emergency.pending}
                    onClick={() => void emergency.run()}
                  >
                    {emergency.pending ? <IconSpinner size={16} /> : null}
                    Yes, alert them now
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => setConfirmEmergency(false)}
                    disabled={emergency.pending}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <ErrorNote error={cancel.error} />

        {canCancel && (
          <button
            className="btn btn-ghost"
            disabled={cancel.pending}
            onClick={() => void cancel.run()}
          >
            {cancel.pending ? 'Cancelling…' : 'Cancel this booking'}
          </button>
        )}
      </div>
    </div>
  );
}

/** The "what's happening right now" explainer, per status. */
function StatusPanel({ booking }: { booking: Booking }) {
  switch (booking.status) {
    case 'requested':
    case 'matching':
      return (
        <div className="card row" style={{ gap: 14, background: 'var(--primary-soft)', borderColor: 'var(--primary)' }}>
          <IconSpinner size={22} style={{ color: 'var(--primary)' }} />
          <div className="stack" style={{ gap: 2 }}>
            <span className="strong">Finding a caretaker nearby</span>
            <span className="small muted">
              We're offering this visit to verified caretakers within 5 km, nearest first.
            </span>
          </div>
        </div>
      );

    // Never leave the user staring at a spinner — the roadmap is explicit
    // that escalated bookings must not look silently stuck.
    case 'no_match_escalated':
      return (
        <div className="alert alert-warning">
          <IconAlert size={18} />
          <div className="stack stack-xs">
            <span className="strong">No caretaker available right now</span>
            <span className="small">
              Our dispatch team has been notified and is arranging someone manually. You don't need
              to do anything.
            </span>
          </div>
        </div>
      );

    case 'matched':
      return (
        <div className="alert alert-success">
          <IconCheck size={18} />
          <div className="stack stack-xs">
            <span className="strong">Caretaker assigned</span>
            <span className="small">
              They'll check in when they arrive, and you'll be able to follow the visit live.
            </span>
          </div>
        </div>
      );

    case 'en_route':
      return (
        <div className="alert alert-info">
          <IconPin size={18} />
          <span className="small strong">Your caretaker is on the way.</span>
        </div>
      );

    case 'emergency_escalated':
      return (
        <div className="alert alert-error">
          <IconAlert size={18} />
          <div className="stack stack-xs">
            <span className="strong">Emergency escalated</span>
            <span className="small">
              Our safety team has been alerted and is handling this now.
            </span>
          </div>
        </div>
      );

    case 'cancelled':
      return (
        <div className="alert alert-warning">
          <span className="small">
            This booking was cancelled
            {booking.cancellation_reason ? ` — ${booking.cancellation_reason}` : ''}.
          </span>
        </div>
      );

    default:
      return null;
  }
}

function Timeline({ events, active }: { events: SessionEvent[]; active: boolean }) {
  return (
    <div className="card stack stack-sm">
      <div className="row-between">
        <span className="section-title">Visit timeline</span>
        {active && <span className="badge badge-primary">Live</span>}
      </div>

      {events.length === 0 ? (
        <p className="small faint">
          {active
            ? 'Updates from your caretaker will appear here as the visit goes on.'
            : 'No updates were logged during this visit.'}
        </p>
      ) : (
        <div className="stack stack-sm">
          {events.map((e, i) => (
            <div key={e.id} className="row fade-in" style={{ gap: 12, alignItems: 'flex-start' }}>
              <div className="stack" style={{ alignItems: 'center', gap: 0, flexShrink: 0 }}>
                <span
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    background:
                      e.event_type === 'photo_checkin' ? 'var(--accent-soft)' : 'var(--primary-soft)',
                    color: e.event_type === 'photo_checkin' ? 'var(--accent)' : 'var(--primary)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {e.event_type === 'photo_checkin' ? <IconCamera size={14} /> : <IconNote size={14} />}
                </span>
                {i < events.length - 1 && (
                  <span style={{ width: 2, flex: 1, minHeight: 18, background: 'var(--border)' }} />
                )}
              </div>

              <div className="stack" style={{ gap: 4, paddingBottom: 10, minWidth: 0, flex: 1 }}>
                <span className="row" style={{ gap: 8 }}>
                  <span className="small strong">
                    {e.event_type === 'photo_checkin' ? 'Photo check-in' : 'Task logged'}
                  </span>
                  <span className="tiny faint">{formatTime(e.event_time)}</span>
                </span>

                {e.note && <span className="small muted">{e.note}</span>}

                {e.photo_uri && (
                  <img
                    src={e.photo_uri}
                    alt="Check-in photo"
                    style={{
                      maxWidth: 220,
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)',
                    }}
                    onError={(ev) => {
                      (ev.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CompletedSummary({ booking }: { booking: Booking }) {
  const hours = toNumber(booking.duration_hours) ?? 1;
  const price = previewPrice(booking.required_tier, hours, booking.is_surge);

  return (
    <div className="card stack stack-sm">
      <span className="section-title">Visit summary</span>

      <div className="row-between small">
        <span className="muted row" style={{ gap: 7 }}>
          <IconClock size={14} />
          Started
        </span>
        <span>{formatTime(booking.session_start)}</span>
      </div>
      <div className="row-between small">
        <span className="muted row" style={{ gap: 7 }}>
          <IconCheck size={14} />
          Finished
        </span>
        <span>{formatTime(booking.session_end)}</span>
      </div>

      <hr className="divider" />

      <div className="row-between">
        <span className="strong">Total</span>
        <span className="strong" style={{ fontSize: '1.1rem' }}>
          {formatRupees(price.total)}
        </span>
      </div>

      <hr className="divider" />

      {/* Ratings are Phase 6 — RatingsModule is still an empty scaffold, so
          this is deliberately disabled rather than quietly wired up. */}
      <button className="btn btn-secondary btn-block" disabled title="Coming soon">
        <IconStar size={15} />
        Rate this visit — coming soon
      </button>
    </div>
  );
}
