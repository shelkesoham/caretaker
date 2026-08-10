import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAction, useAsync } from '../hooks/useAsync';
import { listBookings, listCareRecipients, updateCareRecipientLocation } from '../lib/endpoints';
import { formatDateTime } from '../lib/format';
import { TERMINAL_STATUSES, TIER_LABELS, type Booking, type CareRecipient } from '../lib/types';
import { EmptyState, ErrorNote, SkeletonCard } from '../components/Feedback';
import { StatusPill } from '../components/StatusPill';
import {
  IconArrowRight,
  IconCheck,
  IconHeart,
  IconPin,
  IconPlus,
  IconUser,
} from '../components/Icons';

/**
 * Landing screen: any live visit first (that's what someone opens the app
 * for), then care recipients, then history.
 */
export function Home() {
  const navigate = useNavigate();
  const recipients = useAsync(() => listCareRecipients(), []);
  const bookings = useAsync(() => listBookings(), []);
  const [editingId, setEditingId] = useState<string | null>(null);

  const active = (bookings.data ?? []).filter((b) => !TERMINAL_STATUSES.includes(b.status));
  const past = (bookings.data ?? []).filter((b) => TERMINAL_STATUSES.includes(b.status));

  return (
    <div className="page stack stack-lg">
      <div className="row-between row-wrap">
        <div className="stack stack-xs">
          <h1>Your care dashboard</h1>
          <p className="muted">Everything happening right now, in one place.</p>
        </div>
        <Link to="/book" className="btn">
          <IconPlus size={17} />
          Book care
        </Link>
      </div>

      {/* --- live visits --- */}
      {active.length > 0 && (
        <section className="stack stack-sm">
          <span className="section-title">Happening now</span>
          <div className="stack stack-sm">
            {active.map((b) => (
              <BookingRow key={b.id} booking={b} highlight />
            ))}
          </div>
        </section>
      )}

      {/* --- recipients --- */}
      <section className="stack stack-sm">
        <div className="row-between">
          <span className="section-title">Who you care for</span>
          <Link to="/recipients/new" className="btn btn-ghost btn-sm">
            <IconPlus size={15} />
            Add
          </Link>
        </div>

        <ErrorNote error={recipients.error} onRetry={recipients.refetch} />

        {recipients.loading ? (
          <SkeletonCard lines={2} />
        ) : recipients.data && recipients.data.length > 0 ? (
          <div className="grid-2">
            {recipients.data.map((r) => (
              <div key={r.id} className="card card-lift stack stack-xs">
                <div className="row" style={{ gap: 11 }}>
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, var(--accent-soft) 0%, var(--bg-sunken) 100%)',
                      color: 'var(--accent)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      boxShadow: '0 2px 8px rgba(194, 103, 63, 0.1)',
                    }}
                  >
                    <IconHeart size={19} />
                  </span>
                  <div className="stack" style={{ gap: 1, minWidth: 0 }}>
                    <span className="strong">{r.full_name}</span>
                    <span className="small muted">
                      {r.relationship_to_seeker ?? 'Family member'}
                      {r.city ? ` · ${r.city}` : ''}
                    </span>
                  </div>
                </div>

                {/* Without coordinates dispatch can never match anyone, so this
                    warning is functional, not cosmetic. */}
                {!r.location && (
                  <p className="tiny" style={{ color: 'var(--warning)' }}>
                    No location saved — bookings for {r.full_name} can't be matched yet.
                  </p>
                )}

                {editingId === r.id ? (
                  <RecipientLocationEditor recipient={r} onDone={() => { setEditingId(null); recipients.refetch(); }} />
                ) : (
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => setEditingId(r.id)}
                  >
                    <IconPin size={13} />
                    {r.location ? 'Change location' : 'Set location'}
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="card">
            <EmptyState
              icon={<IconUser size={24} />}
              title="Add the person you're caring for"
              description="We'll use their address to find verified caretakers nearby."
              action={
                <button className="btn" onClick={() => navigate('/recipients/new')}>
                  <IconPlus size={16} />
                  Add care recipient
                </button>
              }
            />
          </div>
        )}
      </section>

      {/* --- history --- */}
      <section className="stack stack-sm">
        <span className="section-title">Past visits</span>

        <ErrorNote error={bookings.error} onRetry={bookings.refetch} />

        {bookings.loading ? (
          <SkeletonCard />
        ) : past.length > 0 ? (
          <div className="stack stack-sm">
            {past.slice(0, 8).map((b) => (
              <BookingRow key={b.id} booking={b} />
            ))}
          </div>
        ) : (
          !bookings.loading &&
          active.length === 0 && (
            <div className="card">
              <EmptyState
                title="No visits yet"
                description="When you book care, it'll show up here with a full record of what happened."
              />
            </div>
          )
        )}
      </section>
    </div>
  );
}

function RecipientLocationEditor({ recipient, onDone }: { recipient: CareRecipient; onDone: () => void }) {
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [saved, setSaved] = useState(false);
  const update = useAction(async () => {
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    if (isNaN(latitude) || isNaN(longitude)) return;
    await updateCareRecipientLocation(recipient.id, latitude, longitude);
    setSaved(true);
    setTimeout(() => onDone(), 1000);
  });

  return (
    <div className="stack stack-xs" style={{ marginTop: 8 }}>
      <span className="tiny strong">Set exact location</span>
      <div className="row" style={{ gap: 6 }}>
        <input
          className="input input-sm"
          placeholder="Latitude"
          value={lat}
          onChange={(e) => setLat(e.target.value)}
          style={{ flex: 1 }}
        />
        <input
          className="input input-sm"
          placeholder="Longitude"
          value={lng}
          onChange={(e) => setLng(e.target.value)}
          style={{ flex: 1 }}
        />
        <button className="btn btn-sm" onClick={() => void update.run()} disabled={update.pending}>
          {saved ? <><IconCheck size={12} /> Saved</> : 'Set'}
        </button>
      </div>
    </div>
  );
}

function BookingRow({ booking, highlight }: { booking: Booking; highlight?: boolean }) {
  return (
    <Link
      to={`/bookings/${booking.id}`}
      className="card card-interactive row-between"
      style={{
        textDecoration: 'none',
        color: 'inherit',
        borderColor: highlight ? 'var(--primary)' : undefined,
        background: highlight ? 'var(--primary-soft)' : undefined,
      }}
    >
      <div className="stack stack-xs" style={{ minWidth: 0 }}>
        <div className="row row-wrap" style={{ gap: 9 }}>
          <StatusPill status={booking.status} />
          <span className="small muted">{TIER_LABELS[booking.required_tier]}</span>
        </div>
        <span className="strong">{booking.care_recipient?.full_name ?? 'Care visit'}</span>
        <span className="tiny faint">
          {booking.caretaker?.full_name
            ? `${booking.caretaker.full_name} · `
            : ''}
          {formatDateTime(booking.session_start ?? booking.requested_at)}
        </span>
      </div>
      <IconArrowRight size={18} className="faint" />
    </Link>
  );
}
