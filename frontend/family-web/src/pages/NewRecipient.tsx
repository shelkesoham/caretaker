import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAction } from '../hooks/useAsync';
import { createCareRecipient } from '../lib/endpoints';
import { ErrorNote } from '../components/Feedback';
import { LocationPicker, type Coords } from '../components/LocationPicker';
import { IconArrowLeft, IconSpinner } from '../components/Icons';

const RELATIONSHIPS = ['Mother', 'Father', 'Grandmother', 'Grandfather', 'Spouse', 'Myself', 'Other'];

export function NewRecipient() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [relationship, setRelationship] = useState('Mother');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [isPwd, setIsPwd] = useState(false);
  const [coords, setCoords] = useState<Coords | null>(null);

  const submit = useAction(async () => {
    const created = await createCareRecipient({
      full_name: fullName.trim(),
      relationship_to_seeker: relationship,
      is_pwd: isPwd,
      address_line: addressLine.trim() || undefined,
      city: city.trim() || undefined,
      latitude: coords?.latitude,
      longitude: coords?.longitude,
    });
    if (created) navigate('/', { replace: true });
  });

  const canSubmit = fullName.trim().length > 1 && !!coords && !submit.pending;

  return (
    <div className="page-narrow stack stack-md">
      <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => navigate(-1)}>
        <IconArrowLeft size={15} />
        Back
      </button>

      <div className="stack stack-xs">
        <h1>Who needs care?</h1>
        <p className="muted">
          These details help us match a caretaker with the right skills, nearby.
        </p>
      </div>

      <form
        className="card stack stack-md"
        onSubmit={(e) => {
          e.preventDefault();
          void submit.run();
        }}
      >
        <div className="field">
          <label className="label" htmlFor="name">
            Full name
          </label>
          <input
            id="name"
            className="input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Sunita Sharma"
            autoFocus
            required
          />
        </div>

        <div className="field">
          <label className="label" htmlFor="rel">
            Their relationship to you
          </label>
          <select
            id="rel"
            className="input"
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
          >
            {RELATIONSHIPS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label className="label" htmlFor="addr">
            Address <span className="faint">(optional)</span>
          </label>
          <input
            id="addr"
            className="input"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            placeholder="Flat 4B, Sunrise Apartments"
          />
        </div>

        <div className="field">
          <label className="label" htmlFor="city">
            City <span className="faint">(optional)</span>
          </label>
          <input
            id="city"
            className="input"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Mumbai"
          />
        </div>

        <LocationPicker value={coords} onChange={setCoords} />

        <label className="row" style={{ gap: 10, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={isPwd}
            onChange={(e) => setIsPwd(e.target.checked)}
            style={{ width: 17, height: 17, accentColor: 'var(--primary)' }}
          />
          <span className="small">They are a person with a disability</span>
        </label>

        <ErrorNote error={submit.error} />

        <button className="btn btn-lg btn-block" disabled={!canSubmit}>
          {submit.pending ? <IconSpinner size={17} /> : null}
          {submit.pending ? 'Saving' : 'Save and continue'}
        </button>

        {!coords && (
          <p className="hint" style={{ textAlign: 'center' }}>
            A location is required so we can find caretakers nearby.
          </p>
        )}
      </form>
    </div>
  );
}
