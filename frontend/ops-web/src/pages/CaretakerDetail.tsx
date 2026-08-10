import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAction, useAsync } from '../hooks/useAsync';
import { getCaretakerProfile, getDocumentFileUrl, updateCaretakerProfile } from '../lib/endpoints';
import { ErrorNote, Loading } from '../components/Feedback';

export function CaretakerDetail() {
  const { id } = useParams<{ id: string }>();
  const fetcher = id ? () => getCaretakerProfile(id) : () => Promise.resolve(null);
  const { data: c, loading, error, refetch } = useAsync(fetcher, [id]);

  if (loading) return <div className="page"><Loading label="Loading caretaker profile" /></div>;
  if (error) return <div className="page"><ErrorNote error={error} /></div>;
  if (!c) return null;

  const Row = ({ label, value }: { label: string; value?: any }) => (
    <div className="row">
      <span className="small strong">{label}:</span>
      <span className="spacer" />
      <span className="small">{value || '-'}</span>
    </div>
  );

  return (
    <div className="page stack-lg">
      <div className="row-between">
        <h1>Caretaker Profile</h1>
        <span className={`badge ${c.is_verified ? 'badge-success' : 'badge-warning'}`}>{c.is_verified ? 'Approved' : 'Not approved'}</span>
      </div>

      <EditProfile profile={c} onSaved={refetch} />

      <div className="card stack-sm">
        <h3>Basic Info</h3>
        <Row label="Name" value={c.account?.full_name} />
        <Row label="Phone" value={c.account?.phone_number} />
        <Row label="Email" value={c.account?.email} />
        <Row label="Age" value={c.age} />
        <Row label="Gender" value={c.gender} />
        <Row label="Preferred Language" value={c.preferred_language} />
        <Row label="Address" value={c.address} />
        <Row label="Bio" value={c.bio} />
        <Row label="Years Experience" value={c.years_experience} />
        <Row label="Status" value={c.current_status} />
        <Row label="Verified" value={c.is_verified ? 'Yes' : 'No'} />
        <Row label="Rating" value={c.overall_rating} />
      </div>

      <div className="card stack-sm">
        <h3>Emergency Contact</h3>
        <Row label="Name" value={c.emergency_contact_name} />
        <Row label="Relation" value={c.emergency_contact_relationship} />
        <Row label="Phone" value={c.emergency_contact_phone} />
        <Row label="Secondary Contact" value={c.secondary_emergency_contact_name} />
        <Row label="Secondary Phone" value={c.secondary_emergency_contact_phone} />
      </div>

      <div className="card stack-sm">
        <h3>Education & Qualifications</h3>
        <Row label="Highest Education" value={c.highest_education} />
        <Row label="First Aid" value={c.first_aid_certified ? 'Yes' : 'No'} />
        <Row label="CPR" value={c.cpr_certified ? 'Yes' : 'No'} />
        <Row label="Nursing Qualification" value={c.nursing_qualification} />
        <Row label="Other Training" value={c.other_training} />
      </div>

      <div className="card stack-sm">
        <h3>Experience</h3>
        <Row label="Previous Employers" value={c.previous_employers} />
        <Row label="Previous Responsibilities" value={c.previous_responsibilities} />
        <Row label="Hospital Experience" value={c.hospital_experience ? 'Yes' : 'No'} />
        <Row label="Home Care" value={c.home_care_experience ? 'Yes' : 'No'} />
        <Row label="Elderly Care" value={c.elderly_care_experience ? 'Yes' : 'No'} />
        <Row label="Post-Treatment" value={c.post_treatment_experience ? 'Yes' : 'No'} />
      </div>

      <div className="card stack-sm">
        <h3>Skills</h3>
        <Row label="Care Skills" value={c.care_skills?.join(', ')} />
        <Row label="Additional Skills" value={c.additional_skills?.join(', ')} />
      </div>

      <div className="card stack-sm">
        <h3>Availability</h3>
        <Row label="Type" value={c.availability_type} />
        <Row label="One-time Jobs" value={c.one_time_jobs ? 'Yes' : 'No'} />
        <Row label="Recurring Jobs" value={c.recurring_jobs ? 'Yes' : 'No'} />
        <Row label="Day Shift" value={c.day_shift ? 'Yes' : 'No'} />
        <Row label="Night Shift" value={c.night_shift ? 'Yes' : 'No'} />
        <Row label="Max Hours/Day" value={c.max_hours_per_day} />
        {c.availability?.map((slot: any) => (
          <Row key={slot.day} label={slot.day} value={slot.available ? `${slot.start_time || slot.start} - ${slot.end_time || slot.end}` : 'Unavailable'} />
        ))}
      </div>

      <div className="card stack-sm">
        <h3>Languages</h3>
        {c.languages?.map((l: any) => (
          <Row key={l.language} label={l.language} value={l.proficiency} />
        ))}
      </div>

      <div className="card stack-sm">
        <h3>Care Preferences</h3>
        <Row label="Preferences" value={c.care_preferences?.join(', ')} />
        <Row label="Recipient Gender" value={c.recipient_gender_preference} />
      </div>

      <div className="card stack-sm">
        <div className="row-between">
          <h3>Verification documents</h3>
          <span className="badge">{c.documents?.length ?? 0}</span>
        </div>
        {c.documents?.length ? c.documents.map((document: any) => (
          <div className="activity-row" key={document.id}>
            <span className="stack stack-xs activity-main">
              <span className="small strong">{String(document.document_type).replace(/_/g, ' ')}</span>
              <span className="tiny muted">{document.file_name || document.storage_uri}</span>
            </span>
            <span className={`badge ${document.status === 'cleared' ? 'badge-success' : document.status === 'failed' ? 'badge-danger' : 'badge-warning'}`}>
              {document.status}
            </span>
            <button className="btn btn-ghost btn-sm" onClick={async () => {
              const url = await getDocumentFileUrl(document.id);
              if (url) window.open(url, '_blank', 'noopener,noreferrer');
            }}>View</button>
          </div>
        )) : <p className="small muted">No documents uploaded.</p>}
      </div>

      <div className="card stack-sm">
        <div className="row-between">
          <h3>Ratings</h3>
          <span className="badge">{c.ratings?.length ?? 0}</span>
        </div>
        {c.ratings?.length ? c.ratings.map((rating: any) => (
          <div className="activity-row" key={rating.id}>
            <span className="stack stack-xs activity-main">
              <span className="small strong">Overall feedback</span>
              <span className="tiny muted">{rating.comment || 'No written comment'}</span>
            </span>
            <span className="small">
              P {rating.punctuality_score ?? '-'} · C {rating.competence_score ?? '-'} · Com {rating.communication_score ?? '-'} · D {rating.dignity_respect_score ?? '-'}
            </span>
          </div>
        )) : <p className="small muted">No ratings yet.</p>}
      </div>

      <div className="card stack-sm">
        <div className="row-between">
          <h3>Completed jobs</h3>
          <span className="badge badge-success">{c.completed_jobs?.length ?? 0}</span>
        </div>
        {c.completed_jobs?.length ? c.completed_jobs.map((job: any) => (
          <div className="activity-row" key={job.id}>
            <span className="stack stack-xs activity-main">
              <span className="small strong">{job.care_recipient_name || `Booking ${String(job.id).slice(0, 8)}`}</span>
              <span className="tiny muted">{String(job.booking_type).replace(/_/g, ' ')}</span>
            </span>
            <span className="tiny muted">{job.session_end ? new Date(job.session_end).toLocaleDateString('en-IN') : '-'}</span>
          </div>
        )) : <p className="small muted">No completed jobs yet.</p>}
      </div>

      <div className="card stack-sm">
        <div className="row-between">
          <h3>Complaints</h3>
          <span className={`badge ${c.complaints?.length ? 'badge-danger' : 'badge-success'}`}>{c.complaints?.length ?? 0}</span>
        </div>
        {c.complaints?.length ? c.complaints.map((complaint: any) => (
          <div className="activity-row" key={complaint.id}>
            <span className="stack stack-xs activity-main">
              <span className="small strong">{complaint.severity?.replace(/_/g, ' ')}</span>
              <span className="tiny muted">{complaint.description}</span>
            </span>
            <span className="badge badge-warning">{complaint.status}</span>
          </div>
        )) : <p className="small muted">No complaints recorded.</p>}
      </div>
    </div>
  );
}

function EditProfile({ profile, onSaved }: { profile: any; onSaved: () => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile.account?.full_name ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [address, setAddress] = useState(profile.address ?? '');
  const [language, setLanguage] = useState(profile.preferred_language ?? '');
  const [experience, setExperience] = useState(String(profile.years_experience ?? ''));
  const save = useAction(async () => {
    await updateCaretakerProfile(profile.id, {
      full_name: fullName,
      bio,
      address,
      preferred_language: language,
      years_experience: experience === '' ? null : Number(experience),
    });
    await onSaved();
    setEditing(false);
  });

  if (!editing) {
    return <button className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setEditing(true)}>Edit profile</button>;
  }

  return (
    <div className="card stack-md">
      <div className="row-between"><h3>Edit basic profile</h3><button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Cancel</button></div>
      <div className="grid-2">
        <label className="field"><span className="label">Full name</span><input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
        <label className="field"><span className="label">Preferred language</span><input className="input" value={language} onChange={(e) => setLanguage(e.target.value)} /></label>
        <label className="field"><span className="label">Years experience</span><input className="input" type="number" min="0" step="0.5" value={experience} onChange={(e) => setExperience(e.target.value)} /></label>
        <label className="field"><span className="label">Address</span><input className="input" value={address} onChange={(e) => setAddress(e.target.value)} /></label>
      </div>
      <label className="field"><span className="label">Bio</span><textarea className="input" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} /></label>
      {save.error && <ErrorNote error={save.error} />}
      <button className="btn btn-sm" disabled={save.pending || !fullName.trim()} onClick={() => void save.run()}>Save changes</button>
    </div>
  );
}
