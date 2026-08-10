import { useParams } from 'react-router-dom';
import { useAsync } from '../hooks/useAsync';
import { getCareRecipient } from '../lib/endpoints';
import { ErrorNote, Loading } from '../components/Feedback';

export function CareRecipientDetail() {
  const { id } = useParams<{ id: string }>();
  const fetcher = id ? () => getCareRecipient(id) : () => Promise.resolve(null);
  const { data: r, loading, error } = useAsync(fetcher, [id]);

  if (loading) return <div className="page"><Loading label="Loading care recipient" /></div>;
  if (error) return <div className="page"><ErrorNote error={error} /></div>;
  if (!r) return null;

  const Row = ({ label, value }: { label: string; value?: any }) => (
    <div className="row">
      <span className="small strong">{label}:</span>
      <span className="spacer" />
      <span className="small">{value || '-'}</span>
    </div>
  );

  return (
    <div className="page stack-lg">
      <h1>Care Recipient</h1>

      <div className="card stack-sm">
        <h3>Basic Info</h3>
        <Row label="Name" value={r.full_name} />
        <Row label="Age" value={r.age} />
        <Row label="Gender" value={r.gender} />
        <Row label="Relationship" value={r.relationship_to_seeker} />
        <Row label="Preferred Language" value={r.preferred_language} />
        <Row label="City" value={r.city} />
        <Row label="Address" value={r.address_line} />
        <Row label="Person with Disability" value={r.is_pwd ? 'Yes' : 'No'} />
      </div>

      <div className="card stack-sm">
        <h3>Emergency Contact</h3>
        <Row label="Name" value={r.emergency_contact_name} />
        <Row label="Relation" value={r.emergency_contact_relationship} />
        <Row label="Phone" value={r.emergency_contact_phone} />
        <Row label="Secondary Contact" value={r.secondary_emergency_contact_name} />
        <Row label="Secondary Phone" value={r.secondary_emergency_contact_phone} />
        <Row label="Preferred Hospital" value={r.preferred_hospital} />
      </div>

      <div className="card stack-sm">
        <h3>Care Requirements</h3>
        <Row label="Requirements" value={r.care_requirements?.map((c: any) => c.label).join(', ')} />
      </div>

      <div className="card stack-sm">
        <h3>Special Instructions</h3>
        <p className="small">{r.special_instructions || '-'}</p>
      </div>

      <div className="card stack-sm">
        <h3>Food & Lifestyle</h3>
        <Row label="Diet Type" value={r.food_preferences?.diet_type} />
        <Row label="Allergies" value={r.food_preferences?.allergies?.join(', ')} />
        <Row label="Breakfast" value={r.food_preferences?.meal_timings?.breakfast} />
        <Row label="Lunch" value={r.food_preferences?.meal_timings?.lunch} />
        <Row label="Dinner" value={r.food_preferences?.meal_timings?.dinner} />
        <Row label="Dietary Restrictions" value={r.food_preferences?.dietary_restrictions} />
      </div>

      <div className="card stack-sm">
        <h3>Home & Visit Info</h3>
        <Row label="Floor" value={r.home_info?.floor_number} />
        <Row label="Lift" value={r.home_info?.lift_available ? 'Yes' : 'No'} />
        <Row label="Parking" value={r.home_info?.parking_info} />
        <Row label="Entry Instructions" value={r.home_info?.entry_instructions} />
        <Row label="Doorbell" value={r.home_info?.doorbell_instructions} />
        <Row label="Security" value={r.home_info?.security_instructions} />
        <Row label="Accessibility" value={r.home_info?.accessibility_info} />
      </div>

      <div className="card stack-sm">
        <h3>Caretaker Preferences</h3>
        <Row label="Gender" value={r.caretaker_preferences?.gender} />
        <Row label="Languages" value={r.caretaker_preferences?.languages?.join(', ')} />
        <Row label="Experience" value={r.caretaker_preferences?.experience_level} />
        <Row label="Availability" value={r.caretaker_preferences?.availability?.join(', ')} />
      </div>
    </div>
  );
}
