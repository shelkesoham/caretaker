import { useRef, useState } from 'react';
import { useAction } from '../hooks/useAsync';
import { getVerificationRecords, updateProfile, uploadDocument } from '../lib/endpoints';
import { useAsync } from '../hooks/useAsync';
import { ErrorNote, Loading } from './Feedback';
import type { CaretakerMe, MissingVerification } from '../lib/types';
import {
  IconCamera, IconCheck, IconShield, IconSpinner, IconUpload, IconX,
  IconHeart, IconClipboard, IconUtensils, IconStar, IconClock,
} from './Icons';

interface CaretakerProfileFormProps {
  caretaker: CaretakerMe;
  missing: MissingVerification[];
  onSaved: () => void;
}

const CARE_SKILLS = ['Elder care', 'Child care', 'Mobility assistance', 'Personal assistance', 'Companionship', 'Meal assistance', 'Hospital assistance', 'Appointment assistance', 'Post-treatment support'];
const ADDITIONAL_SKILLS = ['Basic first aid', 'CPR', 'Basic health monitoring', 'Patient mobility support', 'Wheelchair assistance', 'Walking assistance'];
const LANGUAGES = ['Marathi', 'Hindi', 'English', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Bengali', 'Gujarati', 'Punjabi'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const EDUCATION_LEVELS = ['10th', '12th', 'Graduate', 'Post Graduate', 'Diploma', 'Other'];
const CARE_PREFERENCES = ['Elder care', 'Child care', 'Companion care', 'Mobility assistance', 'Hospital visits', 'Night care', 'Day care', 'Long-term care', 'Short-term care'];

export function CaretakerProfileForm({ caretaker, missing, onSaved }: CaretakerProfileFormProps) {
  const [refreshKey, setRefreshKey] = useState(0);
  const recordsFetcher = () => getVerificationRecords(caretaker.id);
  const { data: records, loading, error, refetch } = useAsync(recordsFetcher, [caretaker.id, refreshKey]);
  const [saving, setSaving] = useState(false);

  const [age, setAge] = useState(caretaker.age?.toString() || '');
  const [gender, setGender] = useState(caretaker.gender || '');
  const [preferredLanguage, setPreferredLanguage] = useState(caretaker.preferred_language || '');
  const [address, setAddress] = useState(caretaker.address || '');
  const [bio, setBio] = useState(caretaker.bio || '');
  const [emergencyName, setEmergencyName] = useState(caretaker.emergency_contact_name || '');
  const [emergencyRelation, setEmergencyRelation] = useState(caretaker.emergency_contact_relationship || '');
  const [emergencyPhone, setEmergencyPhone] = useState(caretaker.emergency_contact_phone || '');
  const [secondaryEmergencyName, setSecondaryEmergencyName] = useState(caretaker.secondary_emergency_contact_name || '');
  const [secondaryEmergencyPhone, setSecondaryEmergencyPhone] = useState(caretaker.secondary_emergency_contact_phone || '');
  const [highestEducation, setHighestEducation] = useState(caretaker.highest_education || '');
  const [firstAid, setFirstAid] = useState(caretaker.first_aid_certified);
  const [cpr, setCpr] = useState(caretaker.cpr_certified);
  const [nursingQual, setNursingQual] = useState(caretaker.nursing_qualification || '');
  const [otherTraining, setOtherTraining] = useState(caretaker.other_training || '');
  const [yearsExperience, setYearsExperience] = useState(caretaker.years_experience?.toString() || '');
  const [prevEmployers, setPrevEmployers] = useState(caretaker.previous_employers || '');
  const [prevResponsibilities, setPrevResponsibilities] = useState(caretaker.previous_responsibilities || '');
  const [hospitalExp, setHospitalExp] = useState(caretaker.hospital_experience);
  const [homeCareExp, setHomeCareExp] = useState(caretaker.home_care_experience);
  const [elderlyCareExp, setElderlyCareExp] = useState(caretaker.elderly_care_experience);
  const [postTreatmentExp, setPostTreatmentExp] = useState(caretaker.post_treatment_experience);
  const [selectedCareSkills, setSelectedCareSkills] = useState<string[]>(caretaker.care_skills || []);
  const [selectedAdditionalSkills, setSelectedAdditionalSkills] = useState<string[]>(caretaker.additional_skills || []);
  const [availabilityType, setAvailabilityType] = useState(caretaker.availability_type || '');
  const [oneTimeJobs, setOneTimeJobs] = useState(caretaker.one_time_jobs);
  const [recurringJobs, setRecurringJobs] = useState(caretaker.recurring_jobs);
  const [dayShift, setDayShift] = useState(caretaker.day_shift);
  const [nightShift, setNightShift] = useState(caretaker.night_shift);
  const [maxHours, setMaxHours] = useState(caretaker.max_hours_per_day?.toString() || '');
  const [availabilitySlots, setAvailabilitySlots] = useState<Record<string, { available: boolean; start: string; end: string }>>(() => {
    const slots: Record<string, { available: boolean; start: string; end: string }> = {};
    DAYS.forEach((day) => {
      const existing: any = caretaker.availability?.find((a: any) => a.day === day);
      slots[day] = existing
        ? { available: existing.available, start: existing.start || existing.start_time || '09:00', end: existing.end || existing.end_time || '18:00' }
        : { available: false, start: '09:00', end: '18:00' };
    });
    return slots;
  });
  const [selectedLanguages, setSelectedLanguages] = useState(caretaker.languages || []);
  const [selectedCarePrefs, setSelectedCarePrefs] = useState<string[]>(caretaker.care_preferences || []);
  const [recipientGenderPref, setRecipientGenderPref] = useState(caretaker.recipient_gender_preference || '');

  const toggleSkill = (skill: string, list: string[], setList: (v: string[]) => void) => {
    setList(list.includes(skill) ? list.filter((s) => s !== skill) : [...list, skill]);
  };
  const toggleLanguage = (lang: string) => {
    if (selectedLanguages.find((l) => l.language === lang)) {
      setSelectedLanguages(selectedLanguages.filter((l) => l.language !== lang));
    } else {
      setSelectedLanguages([...selectedLanguages, { language: lang, proficiency: 'fluent' }]);
    }
  };
  const setLangProficiency = (lang: string, prof: string) => {
    setSelectedLanguages(selectedLanguages.map((l) => l.language === lang ? { ...l, proficiency: prof } : l));
  };
  const toggleSlot = (day: string) => {
    setAvailabilitySlots((prev) => ({ ...prev, [day]: { ...prev[day], available: !prev[day].available } }));
  };
  const setSlotTime = (day: string, field: string, value: string) => {
    setAvailabilitySlots((prev) => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  };

  const saveProfile = useAction(async () => {
    setSaving(true);
    try {
      await updateProfile(caretaker.id, {
        age: age ? parseInt(age) : undefined, gender: gender || undefined, preferred_language: preferredLanguage || undefined,
        address: address || undefined, bio: bio || undefined, emergency_contact_name: emergencyName || undefined,
        emergency_contact_relationship: emergencyRelation || undefined, emergency_contact_phone: emergencyPhone || undefined,
        secondary_emergency_contact_name: secondaryEmergencyName || undefined, secondary_emergency_contact_phone: secondaryEmergencyPhone || undefined,
        highest_education: highestEducation || undefined, first_aid_certified: firstAid, cpr_certified: cpr,
        nursing_qualification: nursingQual || undefined, other_training: otherTraining || undefined,
        years_experience: yearsExperience ? parseFloat(yearsExperience) : undefined, previous_employers: prevEmployers || undefined,
        previous_responsibilities: prevResponsibilities || undefined, hospital_experience: hospitalExp,
        home_care_experience: homeCareExp, elderly_care_experience: elderlyCareExp, post_treatment_experience: postTreatmentExp,
        care_skills: selectedCareSkills, additional_skills: selectedAdditionalSkills,
        availability: DAYS.map((day) => ({ day, available: availabilitySlots[day].available, start_time: availabilitySlots[day].start, end_time: availabilitySlots[day].end })), availability_type: availabilityType || undefined,
        one_time_jobs: oneTimeJobs, recurring_jobs: recurringJobs, day_shift: dayShift, night_shift: nightShift,
        max_hours_per_day: maxHours ? parseInt(maxHours) : undefined, languages: selectedLanguages,
        care_preferences: selectedCarePrefs, recipient_gender_preference: recipientGenderPref || undefined,
      });
      onSaved();
    } finally { setSaving(false); }
  });

  const refresh = () => { setRefreshKey((k) => k + 1); refetch(); };

  return (
    <div className="stack stack-md">
      <div className="card stack-md">
        <div className="row" style={{ gap: 8 }}><IconHeart size={18} style={{ color: 'var(--primary)' }} /><h3>Basic Profile</h3></div>
        <div className="row" style={{ gap: 12 }}>
          <div className="field" style={{ flex: 1 }}><label className="label">Age</label><input className="input" type="number" value={age} onChange={(e) => setAge(e.target.value)} placeholder="35" /></div>
          <div className="field" style={{ flex: 1 }}><label className="label">Gender</label><select className="input" value={gender} onChange={(e) => setGender(e.target.value)}><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></div>
        </div>
        <div className="field"><label className="label">Preferred Language</label><select className="input" value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)}><option value="">Select</option>{LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}</select></div>
        <div className="field"><label className="label">Current Address</label><textarea className="input" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Full address" /></div>
        <div className="field"><label className="label">Bio / About You</label><textarea className="input" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell families about yourself..." /></div>
      </div>
      <div className="card stack-md">
        <div className="row" style={{ gap: 8 }}><IconShield size={18} style={{ color: 'var(--danger)' }} /><h3>Emergency Contact</h3></div>
        <div className="row" style={{ gap: 12 }}>
          <div className="field" style={{ flex: 2 }}><label className="label">Name</label><input className="input" value={emergencyName} onChange={(e) => setEmergencyName(e.target.value)} placeholder="Contact name" /></div>
          <div className="field" style={{ flex: 1 }}><label className="label">Relation</label><input className="input" value={emergencyRelation} onChange={(e) => setEmergencyRelation(e.target.value)} placeholder="Son" /></div>
        </div>
        <div className="field"><label className="label">Phone</label><input className="input" value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} placeholder="+91 XXXXX XXXXX" /></div>
        <div className="field"><label className="label">Secondary Emergency Contact</label><input className="input" value={secondaryEmergencyName} onChange={(e) => setSecondaryEmergencyName(e.target.value)} placeholder="Name" /></div>
        <div className="field"><label className="label">Secondary Phone</label><input className="input" value={secondaryEmergencyPhone} onChange={(e) => setSecondaryEmergencyPhone(e.target.value)} placeholder="+91 XXXXX XXXXX" /></div>
      </div>
      <div className="card stack-md">
        <div className="row" style={{ gap: 8 }}><IconClipboard size={18} style={{ color: 'var(--primary)' }} /><h3>Education & Qualifications</h3></div>
        <div className="field"><label className="label">Highest Education</label><select className="input" value={highestEducation} onChange={(e) => setHighestEducation(e.target.value)}><option value="">Select</option>{EDUCATION_LEVELS.map((e) => <option key={e} value={e}>{e}</option>)}</select></div>
        <div className="row" style={{ gap: 12 }}>
          <label className="row" style={{ gap: 8, cursor: 'pointer' }}><input type="checkbox" checked={firstAid} onChange={(e) => setFirstAid(e.target.checked)} /><span className="small">First-aid certified</span></label>
          <label className="row" style={{ gap: 8, cursor: 'pointer' }}><input type="checkbox" checked={cpr} onChange={(e) => setCpr(e.target.checked)} /><span className="small">CPR certified</span></label>
        </div>
        <div className="field"><label className="label">Nursing Qualification</label><input className="input" value={nursingQual} onChange={(e) => setNursingQual(e.target.value)} placeholder="e.g. ANM, GNM, BSc Nursing" /></div>
        <div className="field"><label className="label">Other Training</label><textarea className="input" rows={2} value={otherTraining} onChange={(e) => setOtherTraining(e.target.value)} placeholder="Any other relevant training" /></div>
      </div>
      <div className="card stack-md">
        <div className="row" style={{ gap: 8 }}><IconStar size={18} style={{ color: 'var(--accent)' }} /><h3>Experience</h3></div>
        <div className="field"><label className="label">Years of Experience</label><input className="input" type="number" value={yearsExperience} onChange={(e) => setYearsExperience(e.target.value)} placeholder="5" /></div>
        <div className="field"><label className="label">Previous Employers</label><textarea className="input" rows={2} value={prevEmployers} onChange={(e) => setPrevEmployers(e.target.value)} placeholder="List previous employers or families" /></div>
        <div className="field"><label className="label">Previous Responsibilities</label><textarea className="input" rows={2} value={prevResponsibilities} onChange={(e) => setPrevResponsibilities(e.target.value)} placeholder="What you did in previous roles" /></div>
        <div className="row row-wrap" style={{ gap: 8 }}>
          <label className="row" style={{ gap: 6, cursor: 'pointer' }}><input type="checkbox" checked={hospitalExp} onChange={(e) => setHospitalExp(e.target.checked)} /><span className="small">Hospital</span></label>
          <label className="row" style={{ gap: 6, cursor: 'pointer' }}><input type="checkbox" checked={homeCareExp} onChange={(e) => setHomeCareExp(e.target.checked)} /><span className="small">Home care</span></label>
          <label className="row" style={{ gap: 6, cursor: 'pointer' }}><input type="checkbox" checked={elderlyCareExp} onChange={(e) => setElderlyCareExp(e.target.checked)} /><span className="small">Elderly care</span></label>
          <label className="row" style={{ gap: 6, cursor: 'pointer' }}><input type="checkbox" checked={postTreatmentExp} onChange={(e) => setPostTreatmentExp(e.target.checked)} /><span className="small">Post-treatment</span></label>
        </div>
      </div>
      <div className="card stack-md">
        <div className="row" style={{ gap: 8 }}><IconClipboard size={18} style={{ color: 'var(--primary)' }} /><h3>Skills</h3></div>
        <div className="field"><label className="label">Care Skills</label><div className="row row-wrap" style={{ gap: 8 }}>{CARE_SKILLS.map((s) => <button key={s} type="button" className={`chip ${selectedCareSkills.includes(s) ? 'chip-active' : ''}`} onClick={() => toggleSkill(s, selectedCareSkills, setSelectedCareSkills)}>{s}</button>)}</div></div>
        <div className="field"><label className="label">Additional Skills</label><div className="row row-wrap" style={{ gap: 8 }}>{ADDITIONAL_SKILLS.map((s) => <button key={s} type="button" className={`chip ${selectedAdditionalSkills.includes(s) ? 'chip-active' : ''}`} onClick={() => toggleSkill(s, selectedAdditionalSkills, setSelectedAdditionalSkills)}>{s}</button>)}</div></div>
      </div>
      <div className="card stack-md">
        <div className="row" style={{ gap: 8 }}><IconClock size={18} style={{ color: 'var(--primary)' }} /><h3>Availability</h3></div>
        <div className="field"><label className="label">Availability Type</label><div className="row" style={{ gap: 8 }}>{['full_time', 'part_time'].map((t) => <button key={t} type="button" className={`chip ${availabilityType === t ? 'chip-active' : ''}`} onClick={() => setAvailabilityType(t)}>{t.replace('_', ' ')}</button>)}</div></div>
        <div className="row" style={{ gap: 12 }}>
          <label className="row" style={{ gap: 8, cursor: 'pointer' }}><input type="checkbox" checked={oneTimeJobs} onChange={(e) => setOneTimeJobs(e.target.checked)} /><span className="small">One-time jobs</span></label>
          <label className="row" style={{ gap: 8, cursor: 'pointer' }}><input type="checkbox" checked={recurringJobs} onChange={(e) => setRecurringJobs(e.target.checked)} /><span className="small">Recurring jobs</span></label>
          <label className="row" style={{ gap: 8, cursor: 'pointer' }}><input type="checkbox" checked={dayShift} onChange={(e) => setDayShift(e.target.checked)} /><span className="small">Day shift</span></label>
          <label className="row" style={{ gap: 8, cursor: 'pointer' }}><input type="checkbox" checked={nightShift} onChange={(e) => setNightShift(e.target.checked)} /><span className="small">Night shift</span></label>
        </div>
        <div className="field"><label className="label">Max Hours Per Day</label><input className="input" type="number" value={maxHours} onChange={(e) => setMaxHours(e.target.value)} placeholder="8" /></div>
        <div className="field"><label className="label">Weekly Availability</label>
          <div className="stack stack-xs">
            {DAYS.map((day) => (
              <div key={day} className="row" style={{ gap: 8, alignItems: 'center' }}>
                <label className="row" style={{ gap: 6, width: 120, cursor: 'pointer' }}>
                  <input type="checkbox" checked={availabilitySlots[day]?.available} onChange={() => toggleSlot(day)} />
                  <span className="small">{day}</span>
                </label>
                {availabilitySlots[day]?.available && (
                  <div className="row" style={{ gap: 4, flex: 1 }}>
                    <input className="input input-sm" type="time" value={availabilitySlots[day]?.start} onChange={(e) => setSlotTime(day, 'start', e.target.value)} />
                    <span className="small">-</span>
                    <input className="input input-sm" type="time" value={availabilitySlots[day]?.end} onChange={(e) => setSlotTime(day, 'end', e.target.value)} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card stack-md">
        <div className="row" style={{ gap: 8 }}><IconUtensils size={18} style={{ color: 'var(--accent)' }} /><h3>Languages</h3></div>
        <div className="field"><label className="label">Languages you speak</label>
          <div className="stack stack-xs">
            <div className="row row-wrap" style={{ gap: 8 }}>{LANGUAGES.map((l) => <button key={l} type="button" className={`chip ${selectedLanguages.find((sl) => sl.language === l) ? 'chip-active' : ''}`} onClick={() => toggleLanguage(l)}>{l}</button>)}</div>
            {selectedLanguages.length > 0 && (
              <div className="stack stack-xs" style={{ marginTop: 8 }}>
                {selectedLanguages.map((sl) => (
                  <div key={sl.language} className="row" style={{ gap: 8, alignItems: 'center' }}>
                    <span className="small" style={{ width: 80 }}>{sl.language}</span>
                    <select className="input input-sm" value={sl.proficiency} onChange={(e) => setLangProficiency(sl.language, e.target.value)} style={{ width: 120 }}>
                      <option value="fluent">Fluent</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="basic">Basic</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="card stack-md">
        <div className="row" style={{ gap: 8 }}><IconHeart size={18} style={{ color: 'var(--primary)' }} /><h3>Care Preferences</h3></div>
        <div className="field"><label className="label">Type of assignments</label><div className="row row-wrap" style={{ gap: 8 }}>{CARE_PREFERENCES.map((p) => <button key={p} type="button" className={`chip ${selectedCarePrefs.includes(p) ? 'chip-active' : ''}`} onClick={() => toggleSkill(p, selectedCarePrefs, setSelectedCarePrefs)}>{p}</button>)}</div></div>
        <div className="field"><label className="label">Recipient gender preference</label><div className="row" style={{ gap: 8 }}>{['male', 'female', 'no_preference'].map((g) => <button key={g} type="button" className={`chip ${recipientGenderPref === g ? 'chip-active' : ''}`} onClick={() => setRecipientGenderPref(g)}>{g === 'no_preference' ? 'No preference' : g.charAt(0).toUpperCase() + g.slice(1)}</button>)}</div></div>
      </div>
      <div className="card stack-md" style={{ borderColor: 'var(--warning)' }}>
        <div className="row" style={{ gap: 8 }}><IconShield size={18} style={{ color: 'var(--warning)' }} /><h3>Document Verification</h3></div>
        <p className="small muted">Upload your documents below. Our ops team will review them and clear your account for going online.</p>
        {error && <ErrorNote error={error} onRetry={refresh} />}
        {loading && !records && <Loading label="Loading verification status" />}
        {records && (
          <div className="stack stack-sm">
            {missing.includes('aadhaar') && <DocumentUploadRow label="Aadhaar" description="Upload a clear photo of your Aadhaar card" documentType="aadhaar" caretakerId={caretaker.id} existingDoc={records.find((d) => d.document_type === 'aadhaar')} onUploaded={refresh} />}
            {missing.includes('police_check') && <DocumentUploadRow label="Police Verification" description="Upload your police verification certificate" documentType="police_check" caretakerId={caretaker.id} existingDoc={records.find((d) => d.document_type === 'police_check')} onUploaded={refresh} />}
          </div>
        )}
        <button className="btn btn-secondary btn-sm" onClick={() => { onSaved(); refresh(); }}><IconCheck size={15} />I've uploaded everything - try again</button>
      </div>
      <ErrorNote error={saveProfile.error} />
      <button className="btn btn-lg btn-block" onClick={() => void saveProfile.run()} disabled={saving}>
        {saving ? <><IconSpinner size={17} /> Saving...</> : 'Save Profile'}
      </button>
    </div>
  );
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => { const result = reader.result as string; resolve(result.split(',')[1]); };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function DocumentUploadRow({ label, description, documentType, caretakerId, existingDoc, onUploaded }: {
  label: string; description: string; documentType: 'aadhaar' | 'police_check'; caretakerId: string; existingDoc: any; onUploaded: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const upload = useAction(async (file: File) => {
    const storageUri = `carelink-local://${caretakerId}/${documentType}/${file.name}`;
    const fileData = await readFileAsBase64(file);
    await uploadDocument(caretakerId, documentType, storageUri, fileData, file.name, file.type);
    onUploaded();
  });
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    await upload.run(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };
  if (existingDoc && existingDoc.status === 'cleared') {
    return (<div className="card stack-xs" style={{ background: 'var(--success-soft)' }}><div className="row"><IconCheck size={16} style={{ color: 'var(--success)' }} /><span className="small strong">{label}</span><span className="spacer" /><span className="badge badge-success">Cleared</span></div></div>);
  }
  if (existingDoc && existingDoc.status === 'pending') {
    return (<div className="card stack-xs" style={{ background: 'var(--warning-soft)' }}><div className="row"><IconSpinner size={16} style={{ color: 'var(--warning)' }} /><span className="small strong">{label}</span><span className="spacer" /><span className="badge badge-warning">Under review</span></div><p className="tiny muted">Uploaded on {new Date(existingDoc.created_at).toLocaleDateString('en-IN')}. Ops will review shortly.</p></div>);
  }
  if (existingDoc && existingDoc.status === 'failed') {
    return (<div className="card stack-sm" style={{ background: 'var(--danger-soft)' }}><div className="row"><IconX size={16} style={{ color: 'var(--danger)' }} /><span className="small strong">{label}</span><span className="spacer" /><span className="badge badge-danger">Needs resubmission</span></div><p className="tiny muted">Your previous upload was rejected. Please upload a clearer document.</p>{upload.error && <ErrorNote error={upload.error} />}<input ref={fileInputRef} type="file" accept="image/*,.pdf" onChange={handleFileChange} style={{ display: 'none' }} /><button className="btn btn-sm btn-secondary" onClick={() => fileInputRef.current?.click()} disabled={upload.pending}><IconUpload size={14} />Re-upload</button></div>);
  }
  return (
    <div className="card stack-sm">
      <div className="row"><IconCamera size={16} style={{ color: 'var(--text-muted)' }} /><div className="stack stack-xs" style={{ flex: 1 }}><span className="small strong">{label}</span><span className="tiny muted">{description}</span></div></div>
      {upload.error && <ErrorNote error={upload.error} />}
      <input ref={fileInputRef} type="file" accept="image/*,.pdf" onChange={handleFileChange} style={{ display: 'none' }} />
      <button className="btn btn-sm btn-block" onClick={() => fileInputRef.current?.click()} disabled={upload.pending}>
        {upload.pending ? <IconSpinner size={14} /> : <IconUpload size={14} />}
        {upload.pending ? 'Uploading...' : fileName ? `Selected: ${fileName}` : 'Choose file & upload'}
      </button>
    </div>
  );
}
