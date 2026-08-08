import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAction, useAsync } from '../hooks/useAsync';
import { createBooking, getMySeeker, listCareRecipients } from '../lib/endpoints';
import { formatRupees, previewPrice } from '../lib/format';
import {
  TIER_DESCRIPTIONS,
  TIER_HOURLY_RATE,
  TIER_LABELS,
  type CaretakerTier,
} from '../lib/types';
import { EmptyState, ErrorNote, Loading } from '../components/Feedback';
import { IconArrowLeft, IconCheck, IconPlus, IconSpinner, IconUser } from '../components/Icons';

const TIERS: CaretakerTier[] = [
  'tier_1_companionship',
  'tier_2_adl_mobility',
  'tier_3_specialized',
];

const DURATIONS = [1, 2, 3, 4, 6, 8];

export function NewBooking() {
  const navigate = useNavigate();

  // getMySeeker creates the seeker row on first call, so this doubles as
  // onboarding — a brand-new account never has to be seeded by hand.
  const seeker = useAsync(() => getMySeeker(), []);
  const recipients = useAsync(() => listCareRecipients(), []);

  const [recipientId, setRecipientId] = useState<string>('');
  const [tier, setTier] = useState<CaretakerTier>('tier_1_companionship');
  const [duration, setDuration] = useState(2);
  const [instant, setInstant] = useState(true);

  // Default to the first recipient that actually has coordinates — one without
  // them can never be matched by dispatch.
  const bookable = useMemo(
    () => (recipients.data ?? []).filter((r) => !!r.location),
    [recipients.data],
  );
  const effectiveRecipientId = recipientId || bookable[0]?.id || '';

  const price = previewPrice(tier, duration, instant);

  const submit = useAction(async () => {
    if (!seeker.data) return;
    const booking = await createBooking({
      seeker_id: seeker.data.id,
      care_recipient_id: effectiveRecipientId,
      required_tier: tier,
      booking_type: instant ? 'instant' : 'scheduled',
      // Always sent: without it, checkout falls back to wall-clock elapsed
      // time and the final price becomes non-deterministic.
      duration_hours: duration,
    });
    if (booking) navigate(`/bookings/${booking.id}`, { replace: true });
  });

  if (seeker.loading || recipients.loading) {
    return (
      <div className="page-narrow">
        <Loading label="Getting things ready" />
      </div>
    );
  }

  if (bookable.length === 0) {
    return (
      <div className="page-narrow">
        <div className="card">
          <EmptyState
            icon={<IconUser size={24} />}
            title="Add someone to care for first"
            description="We need their location to find verified caretakers within 5 km."
            action={
              <Link to="/recipients/new" className="btn">
                <IconPlus size={16} />
                Add care recipient
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page-narrow stack stack-md">
      <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => navigate(-1)}>
        <IconArrowLeft size={15} />
        Back
      </button>

      <div className="stack stack-xs">
        <h1>Book care</h1>
        <p className="muted">We'll find the nearest verified caretaker who matches.</p>
      </div>

      <ErrorNote error={seeker.error ?? recipients.error} />

      <form
        className="stack stack-md"
        onSubmit={(e) => {
          e.preventDefault();
          void submit.run();
        }}
      >
        {/* --- who --- */}
        <div className="card stack stack-sm">
          <span className="section-title">Who is this for?</span>
          <div className="stack stack-xs">
            {bookable.map((r) => {
              const selected = r.id === effectiveRecipientId;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRecipientId(r.id)}
                  className="row-between"
                  style={{
                    padding: '13px 15px',
                    borderRadius: 'var(--radius)',
                    border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
                    background: selected ? 'var(--primary-soft)' : 'var(--bg-elevated)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    font: 'inherit',
                  }}
                >
                  <span className="stack" style={{ gap: 1 }}>
                    <span className="strong">{r.full_name}</span>
                    <span className="tiny muted">
                      {r.relationship_to_seeker ?? 'Family member'}
                      {r.city ? ` · ${r.city}` : ''}
                    </span>
                  </span>
                  {selected && <IconCheck size={17} style={{ color: 'var(--primary)' }} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* --- what kind of care --- */}
        <div className="card stack stack-sm">
          <span className="section-title">What kind of care?</span>
          <div className="stack stack-xs">
            {TIERS.map((t) => {
              const selected = t === tier;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTier(t)}
                  className="stack"
                  style={{
                    gap: 3,
                    padding: '13px 15px',
                    borderRadius: 'var(--radius)',
                    border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
                    background: selected ? 'var(--primary-soft)' : 'var(--bg-elevated)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    font: 'inherit',
                  }}
                >
                  <span className="row-between">
                    <span className="strong">{TIER_LABELS[t]}</span>
                    <span className="small muted">₹{TIER_HOURLY_RATE[t]}/hr</span>
                  </span>
                  <span className="tiny muted">{TIER_DESCRIPTIONS[t]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* --- how long --- */}
        <div className="card stack stack-sm">
          <span className="section-title">How long?</span>
          <div className="row row-wrap" style={{ gap: 8 }}>
            {DURATIONS.map((h) => {
              const selected = h === duration;
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => setDuration(h)}
                  style={{
                    padding: '9px 17px',
                    borderRadius: 'var(--radius-full)',
                    border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
                    background: selected ? 'var(--primary)' : 'var(--bg-elevated)',
                    color: selected ? '#fff' : 'var(--text)',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                  }}
                >
                  {h}h
                </button>
              );
            })}
          </div>

          <hr className="divider" />

          <label className="row-between" style={{ cursor: 'pointer' }}>
            <span className="stack" style={{ gap: 1 }}>
              <span className="strong small">Start as soon as possible</span>
              <span className="tiny muted">Instant bookings include a 1.25× surge rate</span>
            </span>
            <input
              type="checkbox"
              checked={instant}
              onChange={(e) => setInstant(e.target.checked)}
              style={{ width: 19, height: 19, accentColor: 'var(--primary)' }}
            />
          </label>
        </div>

        {/* --- price preview --- */}
        <div className="card stack stack-xs" style={{ background: 'var(--bg-sunken)' }}>
          <div className="row-between small">
            <span className="muted">
              {formatRupees(price.hourlyRate)} × {duration}h
            </span>
            <span>{formatRupees(price.baseAmount)}</span>
          </div>
          {price.surgeMultiplier !== 1 && (
            <div className="row-between small">
              <span className="muted">Instant surge ×{price.surgeMultiplier}</span>
              <span style={{ color: 'var(--accent)' }}>
                +{formatRupees(price.total - price.baseAmount)}
              </span>
            </div>
          )}
          <hr className="divider" />
          <div className="row-between">
            <span className="strong">Estimated total</span>
            <span className="strong" style={{ fontSize: '1.15rem' }}>
              {formatRupees(price.total)}
            </span>
          </div>
          <span className="tiny faint">
            Confirmed at checkout. You're only charged after the visit is complete.
          </span>
        </div>

        <ErrorNote error={submit.error} />

        <button className="btn btn-lg btn-block" disabled={submit.pending || !effectiveRecipientId}>
          {submit.pending ? <IconSpinner size={17} /> : null}
          {submit.pending ? 'Finding a caretaker' : 'Find a caretaker'}
        </button>
      </form>
    </div>
  );
}
