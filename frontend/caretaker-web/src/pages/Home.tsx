import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useAction, useAsync } from '../hooks/useAsync';
import { usePolling } from '../hooks/usePolling';
import { ErrorNote, EmptyState, Loading } from '../components/Feedback';
import { VerificationUpload } from '../components/VerificationUpload';
import { ApiError } from '../lib/api';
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
import {
  IconAlert,
  IconCheck,
  IconClock,
  IconMapPin,
  IconShield,
  IconSpinner,
  IconX,
} from '../components/Icons';

export function Home() {
  const { accountId } = useAuth();
  const [caretaker, setCaretaker] = useState<CaretakerMe | null>(null);
  const [locationPermission, setLocationPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');

  const meFetcher = useCallback(() => getMyCaretaker(), []);
  const { data: me, loading: meLoading, error: meError, refetch: refetchMe } = useAsync(meFetcher, [accountId]);

  useEffect(() => {
    if (me) setCaretaker(me);
  }, [me]);

  // Push location only after the user grants permission via button click.
  // Browsers won't show the permission prompt without a user gesture.
  useEffect(() => {
    if (!caretaker || locationPermission !== 'granted') return;

    const pushLocation = () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            await updateLocation(caretaker.id, pos.coords.latitude, pos.coords.longitude);
          } catch {
            // silent — location push is best-effort
          }
        },
        () => {},
        { enableHighAccuracy: true, timeout: 15000 },
      );
    };

    // Push immediately
    pushLocation();

    // While online, refresh every 30s so dispatch always has a fresh location
    const intervalMs = caretaker.current_status === 'online' ? 30000 : 0;
    if (intervalMs === 0) return;

    const timer = setInterval(pushLocation, intervalMs);
    return () => clearInterval(timer);
  }, [caretaker?.id, caretaker?.current_status, locationPermission]);

  const requestLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLocationPermission('granted');
        if (caretaker) {
          await updateLocation(caretaker.id, pos.coords.latitude, pos.coords.longitude);
        }
      },
      () => setLocationPermission('denied'),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  if (meLoading && !caretaker) return <div className="page"><Loading label="Loading your profile" /></div>;
  if (meError && !caretaker) return (
    <div className="page">
      <div className="page-narrow stack stack-md">
        <ErrorNote error={meError} onRetry={() => refetchMe()} />
      </div>
    </div>
  );

  if (!caretaker) return null;

  return (
    <div className="page stack-lg">
      {locationPermission !== 'granted' && (
        <LocationPermissionCard onAllow={requestLocation} denied={locationPermission === 'denied'} />
      )}
      <AvailabilityCard caretaker={caretaker} onChanged={setCaretaker} />
      <OffersSection currentStatus={caretaker.current_status} />
    </div>
  );
}

function LocationPermissionCard({ onAllow, denied }: { onAllow: () => void; denied: boolean }) {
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
      <button className="btn btn-block" onClick={onAllow}>
        <IconMapPin size={16} />
        {denied ? 'Try again' : 'Allow location access'}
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
  const [missingVerifications, setMissingVerifications] = useState<MissingVerification[]>([]);

  const trustFetcher = useCallback(() => getCaretakerTrust(caretaker.id), [caretaker.id]);
  const { data: trust } = useAsync(trustFetcher, [caretaker.id]);

  const goOnline = useAction(async () => {
    setGeoError('');
    setMissingVerifications([]);
    if (!navigator.geolocation) {
      setGeoError('Your browser does not support geolocation.');
      return;
    }

    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 15000,
      });
    });

    const { latitude, longitude } = position.coords;
    await updateLocation(caretaker.id, latitude, longitude);
    try {
      const updated = await updateStatus(caretaker.id, 'online');
      onChanged(updated);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && Array.isArray(err.body?.missing_verifications)) {
        setMissingVerifications(err.body.missing_verifications);
      } else {
        throw err;
      }
    }
  });

  const goOffline = useAction(async () => {
    const updated = await updateStatus(caretaker.id, 'offline');
    onChanged(updated);
  });

  const isOnline = caretaker.current_status === 'online';
  const isOnBooking = caretaker.current_status === 'on_booking';

  return (
    <div className="card stack-md">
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

      {goOnline.error && missingVerifications.length === 0 && <ErrorNote error={goOnline.error} />}

      {missingVerifications.length > 0 && (
        <VerificationUpload
          caretakerId={caretaker.id}
          missing={missingVerifications}
          onUploaded={() => setMissingVerifications([])}
        />
      )}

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

      {offers?.map((offer) => (
        <OfferCard key={offer.attempt_id} offer={offer} />
      ))}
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
