import { useState } from 'react';
import { IconPin, IconSpinner } from './Icons';

export interface Coords {
  latitude: number;
  longitude: number;
}

/**
 * Coordinates are effectively mandatory, even though the backend accepts a
 * recipient without them.
 *
 * DispatchService.offerToNextCandidate filters on `cr.location IS NOT NULL`,
 * so a recipient with no coordinates can never be matched — the booking
 * escalates instantly with no candidates and no obvious reason why. Better to
 * insist here, with a manual fallback for when the browser refuses.
 */
export function LocationPicker({
  value,
  onChange,
}: {
  value: Coords | null;
  onChange: (coords: Coords | null) => void;
}) {
  const [status, setStatus] = useState<'idle' | 'locating' | 'denied' | 'unsupported'>('idle');
  const [manual, setManual] = useState(false);
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');

  const detect = () => {
    if (!('geolocation' in navigator)) {
      setStatus('unsupported');
      setManual(true);
      return;
    }
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setStatus('idle');
      },
      () => {
        setStatus('denied');
        setManual(true);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const applyManual = () => {
    const la = Number(lat);
    const ln = Number(lng);
    if (Number.isFinite(la) && Number.isFinite(ln) && Math.abs(la) <= 90 && Math.abs(ln) <= 180) {
      onChange({ latitude: la, longitude: ln });
    }
  };

  return (
    <div className="field">
      <label className="label">Where is care needed?</label>

      {value ? (
        <div
          className="row-between"
          style={{
            padding: '12px 14px',
            borderRadius: 'var(--radius)',
            background: 'var(--success-soft)',
            border: '1px solid rgba(47,125,84,0.2)',
          }}
        >
          <span className="row small" style={{ color: 'var(--success)', gap: 8 }}>
            <IconPin size={15} />
            <span className="mono">
              {value.latitude.toFixed(5)}, {value.longitude.toFixed(5)}
            </span>
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              onChange(null);
              setManual(false);
              setStatus('idle');
            }}
          >
            Change
          </button>
        </div>
      ) : (
        <div className="stack stack-sm">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={detect}
            disabled={status === 'locating'}
          >
            {status === 'locating' ? <IconSpinner size={16} /> : <IconPin size={16} />}
            {status === 'locating' ? 'Finding your location' : 'Use my current location'}
          </button>

          {status === 'denied' && (
            <p className="hint">
              Location access was blocked. Enter coordinates manually below.
            </p>
          )}
          {status === 'unsupported' && (
            <p className="hint">This browser can't detect location. Enter it manually below.</p>
          )}

          {!manual ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => setManual(true)}
            >
              Enter coordinates manually
            </button>
          ) : (
            <div className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
              <div className="field" style={{ flex: 1 }}>
                <span className="hint">Latitude</span>
                <input
                  className="input"
                  inputMode="decimal"
                  placeholder="19.0760"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                />
              </div>
              <div className="field" style={{ flex: 1 }}>
                <span className="hint">Longitude</span>
                <input
                  className="input"
                  inputMode="decimal"
                  placeholder="72.8777"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                />
              </div>
              <button type="button" className="btn btn-secondary" onClick={applyManual}>
                Set
              </button>
            </div>
          )}
        </div>
      )}

      <span className="hint">
        We match caretakers within 5 km, so this needs to be accurate.
      </span>
    </div>
  );
}
