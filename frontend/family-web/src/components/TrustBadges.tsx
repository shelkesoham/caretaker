import { useAsync } from '../hooks/useAsync';
import { getCaretakerTrust } from '../lib/endpoints';
import { toNumber } from '../lib/format';
import { TIER_LABELS } from '../lib/types';
import { IconCheck, IconClock, IconShield, IconStar, IconX } from './Icons';

/**
 * The trust panel — arguably the most important surface in the whole app.
 *
 * Data comes from GET /caretakers/:id/trust, which returns booleans and dates
 * only. Raw verification records (Aadhaar storage URIs, reviewer identities)
 * stay behind ops-only routes and are never fetched here.
 *
 * Deliberate choice: unverified items are shown as explicitly NOT verified
 * rather than hidden. A family deciding whether to let someone into their
 * parent's home deserves the absence, not just the presence.
 */

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="row" style={{ gap: 9 }}>
      <span
        style={{
          width: 20,
          height: 20,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          background: ok ? 'var(--success-soft)' : 'var(--bg-sunken)',
          color: ok ? 'var(--success)' : 'var(--text-faint)',
        }}
      >
        {ok ? <IconCheck size={12} /> : <IconX size={12} />}
      </span>
      <span
        className="small"
        style={{ color: ok ? 'var(--text)' : 'var(--text-faint)' }}
      >
        {label}
      </span>
    </div>
  );
}

export function TrustBadges({ caretakerId }: { caretakerId: string }) {
  const { data: trust, loading, error } = useAsync(
    () => getCaretakerTrust(caretakerId),
    [caretakerId],
  );

  if (loading) {
    return (
      <div className="stack stack-sm">
        <div className="skeleton" style={{ height: 15, width: '55%' }} />
        <div className="skeleton" style={{ height: 15, width: '42%' }} />
        <div className="skeleton" style={{ height: 15, width: '48%' }} />
      </div>
    );
  }

  // A failed trust lookup must not read as "unverified" — say so plainly.
  if (error || !trust) {
    return (
      <p className="small faint">
        Verification details are unavailable right now.
      </p>
    );
  }

  const rating = toNumber(trust.overall_rating);
  const validUntil = trust.certification_valid_until
    ? new Date(trust.certification_valid_until)
    : null;

  return (
    <div className="stack stack-sm fade-in">
      <div className="row-between">
        <span className="section-title">Verification</span>
        {trust.is_verified ? (
          <span className="badge badge-success">
            <IconShield size={13} />
            Fully verified
          </span>
        ) : (
          <span className="badge badge-warning">Checks incomplete</span>
        )}
      </div>

      <div className="stack stack-xs">
        <Check ok={trust.aadhaar_verified} label="Government ID (Aadhaar) verified" />
        <Check ok={trust.police_check_verified} label="Police background check cleared" />
        <Check ok={trust.reference_checked} label="Personal references contacted" />
      </div>

      <hr className="divider" />

      <div className="row row-wrap" style={{ gap: 8 }}>
        <span className="badge badge-primary">{TIER_LABELS[trust.tier] ?? trust.tier}</span>

        {trust.years_experience != null && (
          <span className="badge">{trust.years_experience} yrs experience</span>
        )}

        {/* A 0.00 rating means "no ratings yet", not "rated zero". Ratings
            arrive in Phase 6; until then this stays honest. */}
        {rating !== null && rating > 0 && (
          <span className="badge badge-accent">
            <IconStar size={12} />
            {rating.toFixed(1)}
          </span>
        )}
      </div>

      {validUntil && (
        <p className="tiny faint row" style={{ gap: 6 }}>
          <IconClock size={12} />
          Certified until{' '}
          {validUntil.toLocaleDateString('en-IN', {
            month: 'short',
            year: 'numeric',
          })}
        </p>
      )}
    </div>
  );
}
