import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAsync } from '../hooks/useAsync';
import { findNearbyCaretakers, listCareRecipients } from '../lib/endpoints';
import { formatDistance } from '../lib/format';
import { TIER_LABELS, type CaretakerTier, type NearbyCaretaker } from '../lib/types';
import { EmptyState, ErrorNote, Loading, SkeletonCard } from '../components/Feedback';
import { TrustBadges } from '../components/TrustBadges';
import { IconPin, IconPlus, IconSearch, IconUser } from '../components/Icons';

const TIER_FILTERS: Array<{ value: CaretakerTier | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'tier_1_companionship', label: 'Companionship' },
  { value: 'tier_2_adl_mobility', label: 'Daily living' },
  { value: 'tier_3_specialized', label: 'Specialised' },
];

/**
 * Read-only browse of who's online nearby, powered by GET /caretakers/nearby.
 *
 * This never books anyone — dispatch picks the caretaker automatically. It
 * exists so a family can see that real, verified people are actually around
 * before committing to a booking.
 */
export function Browse() {
  const recipients = useAsync(() => listCareRecipients(), []);
  const [tier, setTier] = useState<CaretakerTier | 'all'>('all');
  const [radiusKm, setRadiusKm] = useState(5);

  const located = (recipients.data ?? []).find((r) => !!r.location);
  const coords = located?.location
    ? {
        longitude: located.location.coordinates[0],
        latitude: located.location.coordinates[1],
      }
    : null;

  const nearby = useAsync(
    async (): Promise<NearbyCaretaker[]> => {
      if (!coords) return [];
      return findNearbyCaretakers({
        latitude: coords.latitude,
        longitude: coords.longitude,
        radius_meters: radiusKm * 1000,
        tier: tier === 'all' ? undefined : tier,
      });
    },
    [coords?.latitude, coords?.longitude, tier, radiusKm],
  );

  if (recipients.loading) {
    return (
      <div className="page">
        <Loading />
      </div>
    );
  }

  if (!coords) {
    return (
      <div className="page">
        <div className="card">
          <EmptyState
            icon={<IconPin size={24} />}
            title="Add a location first"
            description="Once we know where care is needed, we can show you who's available nearby."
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
    <div className="page stack stack-md">
      <div className="stack stack-xs">
        <h1>Caretakers near {located?.full_name}</h1>
        <p className="muted">
          Verified caretakers who are online right now, nearest first.
        </p>
      </div>

      <div className="card stack stack-sm">
        <div className="stack stack-xs">
          <span className="section-title">Type of care</span>
          <div className="row row-wrap" style={{ gap: 8 }}>
            {TIER_FILTERS.map((f) => {
              const selected = f.value === tier;
              return (
                <button
                  key={f.value}
                  onClick={() => setTier(f.value)}
                  style={{
                    padding: '7px 15px',
                    borderRadius: 'var(--radius-full)',
                    border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
                    background: selected ? 'var(--primary)' : 'var(--bg-elevated)',
                    color: selected ? '#fff' : 'var(--text)',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="stack stack-xs">
          <span className="section-title">Within {radiusKm} km</span>
          <input
            type="range"
            min={1}
            max={25}
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            style={{ accentColor: 'var(--primary)' }}
          />
        </div>
      </div>

      <ErrorNote error={nearby.error} onRetry={nearby.refetch} />

      {nearby.loading ? (
        <div className="grid-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (nearby.data ?? []).length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<IconSearch size={24} />}
            title="Nobody online in this area yet"
            description="Try widening the radius or removing the care-type filter. You can still book — our team will arrange someone if no one is immediately available."
            action={
              <Link to="/book" className="btn">
                Book anyway
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid-2">
          {(nearby.data ?? []).map((c) => (
            <div key={c.id} className="card stack stack-sm">
              <div className="row-between">
                <div className="row" style={{ gap: 11 }}>
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      background: 'var(--primary-soft)',
                      color: 'var(--primary)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <IconUser size={19} />
                  </span>
                  <div className="stack" style={{ gap: 1 }}>
                    <span className="strong small">{TIER_LABELS[c.current_tier]}</span>
                    <span className="tiny muted row" style={{ gap: 5 }}>
                      <IconPin size={11} />
                      {formatDistance(c.distance_meters)} away
                    </span>
                  </div>
                </div>
                <span className="badge badge-success">Online</span>
              </div>

              <hr className="divider" />

              <TrustBadges caretakerId={c.id} />
            </div>
          ))}
        </div>
      )}

      <p className="tiny faint" style={{ textAlign: 'center' }}>
        When you book, we automatically offer the visit to the nearest available match.
      </p>
    </div>
  );
}
