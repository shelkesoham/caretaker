import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useAction, useAsync } from '../hooks/useAsync';
import { usePolling } from '../hooks/usePolling';
import { ErrorNote, EmptyState, Loading } from '../components/Feedback';
import { CaretakerProfileForm } from '../components/CaretakerProfileForm';

import {
  CARETAKER_STATUS_LABELS,
  type CaretakerMe,
  type CaretakerStatus,
  type MissingVerification,
  type OpenOffer,
} from '../lib/types';
import {
  getMyCaretaker,
  getCaretakerTrust,
  getOffers,
  respondToOffer,
  updateLocation,
  updateStatus,
} from '../lib/endpoints';
import { formatDistance, formatRupees } from '../lib/format';
import { getAccuratePosition } from '../lib/geolocation';
import {
  IconAlert,
  IconCheck,
  IconClock,
  IconMapPin,
  IconShield,
  IconSpinner,
  IconX,
} from '../components/Icons';

function hasProfileData(c: CaretakerMe): boolean {
  return !!c.age || !!c.gender || !!c.bio || !!c.address || (c.care_skills?.length ?? 0) > 0;
}

export function Home() {
  const { accountId } = useAuth();
  const [caretaker, setCaretaker] = useState<CaretakerMe | null>(null);
  const [locationPermission, setLocationPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [locating, setLocating] = useState(false);

  const meFetcher = useCallback(() => getMyCaretaker(), []);
  const { data: me, loading: meLoading, error: meError, refetch: refetchMe } = useAsync(meFetcher, [accountId]);

  useEffect(() => {
    if (me) setCaretaker(me);
  }, [me]);

  const requestLocation = async () => {
    setLocating(true);
    try {
      const pos = await getAccuratePosition();
      setLocationPermission('granted');
      if (caretaker) {
        await updateLocation(caretaker.id, pos.latitude, pos.longitude);
      }
    } catch {
      setLocationPermission('denied');
    } finally {
      setLocating(false);
    }
  };

  const trustFetcher = () => caretaker ? getCaretakerTrust(caretaker.id) : Promise.resolve(null);
  const { data: trust } = useAsync(trustFetcher, [caretaker?.id]);
  const missing: MissingVerification[] = [];
  if (trust && !trust.aadhaar_verified) missing.push('aadhaar');
  if (trust && !trust.police_check_verified) missing.push('police_check');

  if (meLoading && !caretaker) return <div className="page"><Loading label="Loading your profile" /></div>;
  if (meError && !caretaker) return (
    <div className="page">
      <div className="page-narrow stack stack-md">
        <ErrorNote error={meError} onRetry={() => refetchMe()} />
      </div>
    </div>
  );

  if (!caretaker) return null;

  const showProfileForm = !hasProfileData(caretaker);

  return (
    <div className="page stack-lg">
      {locationPermission !== 'granted' && (
        <LocationPermissionCard onAllow={requestLocation} denied={locationPermission === 'denied'} locating={locating} />
      )}
      {showProfileForm ? (
        <CaretakerProfileForm caretaker={caretaker} missing={missing} onSaved={refetchMe} />
      ) : (
        <>
          <AvailabilityCard caretaker={caretaker} onChanged={setCaretaker} />
          <OffersSection currentStatus={caretaker.current_status} />
        </>
      )}
    </div>
  );
}

function LocationPermissionCard({ onAllow, denied, locating }: { onAllow: () => void; denied: boolean; locating: boolean }) {
  return (
    <div className="card stack-sm" style={{ borderColor: denied ? 'var(--danger)' : 'var(--primary)' }}>
      <div className="row">
        <IconMapPin size={18} style={{ color: 'var(--primary)' }} />
        <span className="strong">Enable location access</span>
      </div>
      <p className="small muted">
        CareLink needs your location so families nearby can find you for care visits.
        Your location is only shared while you're online.
      </p>
      {denied && (
        <div className="alert alert-error">
          <IconAlert size={16} />
          <span className="small">Location blocked. Please enable it in your browser settings, then click again.</span>
        </div>
      )}
      {locating && (
        <div className="alert alert-info">
          <IconSpinner size={16} />
          <span className="small">Waiting for accurate location... stay on this page.</span>
        </div>
      )}
      <button className="btn btn-block" onClick={onAllow} disabled={locating}>
        {locating ? <IconSpinner size={16} /> : <IconMapPin size={16} />}
        {locating ? 'Getting location...' : denied ? 'Try again' : 'Allow location access'}
      </button>
    </div>
  );
}

function AvailabilityCard({
  caretaker,
  onChanged,
}: {
  caretaker: CaretakerMe;
  onChanged: (c: CaretakerMe) => void;
}) {
  const [showTrust, setShowTrust] = useState(false);
  const [geoError, setGeoError] = useState('');

  const trustFetcher = useCallback(() => getCaretakerTrust(caretaker.id), [caretaker.id]);
  const { data: trust } = useAsync(trustFetcher, [caretaker.id]);

  const goOnline = useAction(async () => {
    setGeoError('');
    try {
      const pos = await getAccuratePosition();
      await updateLocation(caretaker.id, pos.latitude, pos.longitude);
      const updated = await updateStatus(caretaker.id, 'online');
      onChanged(updated);
    } catch {
      setGeoError('Could not get your location. Please allow location access and try again.');
    }
  });

  const goOffline = useAction(async () => {
    const updated = await updateStatus(caretaker.id, 'offline');
    onChanged(updated);
  });

  const isOnline = caretaker.current_status === 'online';
  const isOnBooking = caretaker.current_status === 'on_booking';

  return (
    <div className="card card-lift stack-md">
      <div className="row-between">
        <div className="row">
          <span
            className={`badge ${isOnline ? 'badge-success' : isOnBooking ? 'badge-warning' : ''}`}
            style={{ fontSize: '0.85rem', padding: '6px 14px' }}
          >
            <span
              className={isOnline ? 'pulse' : ''}
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'currentColor',
                display: 'inline-block',
              }}
            />
            {CARETAKER_STATUS_LABELS[caretaker.current_status]}
          </span>
          <span className="badge badge-primary">{caretaker.current_tier.replace(/tier_\d_/, '').replace(/_/g, ' ')}</span>
        </div>
        {trust?.is_verified && (
          <span className="badge badge-success"><IconShield size={13} /> Verified</span>
        )}
      </div>

      <div className="stack stack-xs">
        <h2>{caretaker.account.full_name ?? 'Caretaker'}</h2>
        <p className="muted small">
          {caretaker.years_experience != null ? `${caretaker.years_experience} years experience` : 'Experience not set'}
          {caretaker.account.city ? ` · ${caretaker.account.city}` : ''}
        </p>
      </div>

      {goOnline.error && <ErrorNote error={goOnline.error} />}

      <div className="row row-wrap">
        {!isOnline ? (
          <button className="btn btn-lg" onClick={() => void goOnline.run()} disabled={goOnline.pending || isOnBooking}>
            {goOnline.pending ? <IconSpinner size={18} /> : <IconMapPin size={18} />}
            {goOnline.pending ? 'Going online…' : 'Go online'}
          </button>
        ) : (
          <button className="btn btn-secondary btn-lg" onClick={() => void goOffline.run()} disabled={goOffline.pending}>
            {goOffline.pending ? <IconSpinner size={18} /> : null}
            Go offline
          </button>
        )}

        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setShowTrust((v) => !v)}
        >
          <IconShield size={15} />
          {showTrust ? 'Hide' : 'Verification'} status
        </button>
      </div>

      {showTrust && trust && <TrustSummary trust={trust} />}
      {showTrust && !trust && <Loading label="Loading verification status" />}

      {geoError && (
        <div className="alert alert-warning">
          <IconAlert size={18} />
          <span className="small">{geoError}</span>
        </div>
      )}

      <ManualLocation caretakerId={caretaker.id} />
    </div>
  );
}

function TrustSummary({ trust }: { trust: any }) {
  const checks = [
    { label: 'Aadhaar', verified: trust.aadhaar_verified },
    { label: 'Police check', verified: trust.police_check_verified },
  ];

  const missing = checks.filter((c) => !c.verified);

  return (
    <div className="card stack-sm" style={{ background: 'var(--bg-sunken)' }}>
      <div className="stack stack-xs">
        {checks.map((c) => (
          <div key={c.label} className="row" style={{ gap: 8 }}>
            {c.verified ? (
              <IconCheck size={16} style={{ color: 'var(--success)' }} />
            ) : (
              <IconX size={16} style={{ color: 'var(--danger)' }} />
            )}
            <span className="small">{c.label}</span>
            <span className="spacer" />
            <span className={`tiny ${c.verified ? 'badge-success' : 'badge-warning'} badge`}>
              {c.verified ? 'Done' : 'Pending'}
            </span>
          </div>
        ))}
      </div>

      {trust.certification_valid_until && (
        <p className="tiny faint">
          Certification valid until {new Date(trust.certification_valid_until).toLocaleDateString('en-IN')}
        </p>
      )}

      {missing.length > 0 && (
        <div className="alert alert-warning" style={{ marginTop: 8 }}>
          <IconAlert size={16} />
          <span className="small">
            Complete {missing.map((m) => m.label).join(', ')} to go online.
            Click "Go online" above to upload your documents.
          </span>
        </div>
      )}
    </div>
  );
}

function ManualLocation({ caretakerId }: { caretakerId: string }) {
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [saved, setSaved] = useState(false);
  const update = useAction(async () => {
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    if (isNaN(latitude) || isNaN(longitude)) return;
    await updateLocation(caretakerId, latitude, longitude);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  });

  return (
    <div className="card stack-sm" style={{ background: 'var(--bg-sunken)' }}>
      <span className="small strong">Set exact location</span>
      <div className="row" style={{ gap: 8 }}>
        <input
          className="input"
          placeholder="Latitude"
          value={lat}
          onChange={(e) => setLat(e.target.value)}
          style={{ flex: 1 }}
        />
        <input
          className="input"
          placeholder="Longitude"
          value={lng}
          onChange={(e) => setLng(e.target.value)}
          style={{ flex: 1 }}
        />
        <button className="btn btn-sm" onClick={() => void update.run()} disabled={update.pending}>
          {saved ? <><IconCheck size={14} /> Saved</> : 'Set'}
        </button>
      </div>
      <span className="tiny muted">Use the same coordinates as your care recipient for matching.</span>
    </div>
  );
}

function OffersSection({ currentStatus }: { currentStatus: CaretakerStatus }) {
  const isOnline = currentStatus === 'online';
  const offersFetcher = useCallback(() => getOffers(), []);
  const { data: offers, error: offersError } = usePolling(offersFetcher, 3000, {
    enabled: isOnline,
  });

  if (!isOnline) {
    return (
      <div className="card">
        <EmptyState
          icon={<IconClock size={28} />}
          title="You're offline"
          description="Go online to start receiving visit offers from nearby families."
        />
      </div>
    );
  }

  return (
    <div className="stack stack-md">
      <div className="row-between">
        <h2>Incoming offers</h2>
        <span className="badge badge-primary"><IconClock size={13} /> Live</span>
      </div>

      {offersError && <ErrorNote error={offersError} />}

      {offers?.length === 0 && (
        <div className="card">
          <EmptyState
            icon={<IconMapPin size={28} />}
            title="No offers right now"
            description="You'll see visit requests here when a nearby family books. Stay online — offers expire in 25 seconds."
          />
        </div>
      )}

      <div className="stagger">
        {offers?.map((offer) => (
          <OfferCard key={offer.attempt_id} offer={offer} />
        ))}
      </div>
    </div>
  );
}

function OfferCard({ offer }: { offer: OpenOffer }) {
  const [now, setNow] = useState(Date.now());
  const [acceptedBookingId, setAcceptedBookingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, []);

  const remainingMs = new Date(offer.expires_at).getTime() - now;
  const remainingSec = Math.max(0, Math.floor(remainingMs / 1000));
  const urgency = remainingSec <= 8;

  const respond = useAction(async (response: 'accept' | 'decline') => {
    const result = await respondToOffer(offer.attempt_id, response);
    if (response === 'accept' && result.booking) {
      setAcceptedBookingId(result.booking.id);
    }
  });

  if (acceptedBookingId) {
    return (
      <div className="card stack-sm" style={{ borderColor: 'var(--success)' }}>
        <div className="row">
          <IconCheck size={20} style={{ color: 'var(--success)' }} />
          <span className="strong">Offer accepted</span>
        </div>
        <Link to={`/bookings/${acceptedBookingId}`} className="btn btn-sm">
          View active visit <IconMapPin size={14} />
        </Link>
      </div>
    );
  }

  if (remainingSec <= 0) return null;

  const dist = formatDistance(offer.distance_meters);

  return (
    <div className={`card stack-sm fade-in ${urgency ? '' : ''}`} style={urgency ? { borderColor: 'var(--warning)' } : undefined}>
      <div className="row-between">
        <div className="row">
          <span className="strong">{offer.care_recipient_name}</span>
          {offer.is_surge && <span className="badge badge-accent">Surge</span>}
        </div>
        <span className={`badge ${urgency ? 'badge-danger' : 'badge-warning'}`}>
          <IconClock size={12} />
          {remainingSec}s
        </span>
      </div>

      <div className="row row-wrap">
        <span className="badge">{offer.required_tier.replace(/tier_\d_/, '').replace(/_/g, ' ')}</span>
        <span className="badge">{offer.booking_type}</span>
        {offer.duration_hours != null && <span className="badge">{offer.duration_hours}h</span>}
        {dist !== '—' && <span className="badge"><IconMapPin size={11} /> {dist}</span>}
      </div>

      {offer.address_line && <p className="small muted">{offer.address_line}</p>}

      <div className="row" style={{ gap: 8 }}>
        <span className="small">Estimated payout:</span>
        <span className="strong">{formatRupees(offer.estimated_payout)}</span>
      </div>

      {respond.error && <ErrorNote error={respond.error} />}

      <div className="row" style={{ gap: 12 }}>
        <button
          className="btn btn-sm"
          onClick={() => void respond.run('accept')}
          disabled={respond.pending}
        >
          {respond.pending ? <IconSpinner size={14} /> : <IconCheck size={14} />}
          Accept
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => void respond.run('decline')}
          disabled={respond.pending}
        >
          Decline
        </button>
      </div>
    </div>
  );
}
