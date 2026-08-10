import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAction } from '../hooks/useAsync';
import { createCareRecipient } from '../lib/endpoints';
import { ErrorNote } from '../components/Feedback';
import { LocationPicker, type Coords } from '../components/LocationPicker';
import { IconArrowLeft, IconHeart, IconHome, IconShield, IconSpinner, IconUtensils, IconClipboard } from '../components/Icons';

const RELATIONSHIPS = ['Mother', 'Father', 'Grandmother', 'Grandfather', 'Spouse', 'Myself', 'Other'];

const CARE_REQUIREMENTS = [
  { id: 'companionship', label: 'Companionship' },
  { id: 'walking', label: 'Walking assistance' },
  { id: 'mobility', label: 'Mobility assistance' },
  { id: 'meal', label: 'Meal assistance' },
  { id: 'medication', label: 'Medication reminders' },
  { id: 'hygiene', label: 'Personal hygiene assistance' },
  { id: 'hospital', label: 'Hospital visit assistance' },
  { id: 'appointment', label: 'Appointment assistance' },
  { id: 'household', label: 'Household assistance' },
  { id: 'post_treatment', label: 'Post-treatment assistance' },
  { id: 'night_supervision', label: 'Night-time supervision' },
  { id: 'other', label: 'Other' },
];

const LANGUAGES = ['Marathi', 'Hindi', 'English', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Bengali', 'Gujarati', 'Punjabi'];
const DIET_TYPES = ['vegetarian', 'non_vegetarian', 'vegan', 'eggetarian'];

export function NewRecipient() {
  const navigate = useNavigate();

  // Section 1: Basic info
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [relationship, setRelationship] = useState('Mother');
  const [gender, setGender] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('');
  const [isPwd, setIsPwd] = useState(false);

  // Section 2: Address & location
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [coords, setCoords] = useState<Coords | null>(null);

  // Section 3: Emergency contact
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('');
  const [secondaryEmergencyName, setSecondaryEmergencyName] = useState('');
  const [secondaryEmergencyPhone, setSecondaryEmergencyPhone] = useState('');
  const [preferredHospital, setPreferredHospital] = useState('');

  // Section 4: Care requirements
  const [selectedRequirements, setSelectedRequirements] = useState<string[]>([]);

  // Section 5: Special instructions
  const [specialInstructions, setSpecialInstructions] = useState('');

  // Section 6: Food preferences
  const [dietType, setDietType] = useState('');
  const [allergies, setAllergies] = useState('');
  const [breakfastTime, setBreakfastTime] = useState('');
  const [lunchTime, setLunchTime] = useState('');
  const [dinnerTime, setDinnerTime] = useState('');
  const [dietaryRestrictions, setDietaryRestrictions] = useState('');

  // Section 7: Home info
  const [floorNumber, setFloorNumber] = useState('');
  const [liftAvailable, setLiftAvailable] = useState(false);
  const [parkingInfo, setParkingInfo] = useState('');
  const [entryInstructions, setEntryInstructions] = useState('');
  const [doorbellInstructions, setDoorbellInstructions] = useState('');
  const [securityInstructions, setSecurityInstructions] = useState('');
  const [accessibilityInfo, setAccessibilityInfo] = useState('');

  // Section 8: Caretaker preferences
  const [caretakerGender, setCaretakerGender] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [experienceLevel, setExperienceLevel] = useState('');
  const [needDay, setNeedDay] = useState(true);
  const [needNight, setNeedNight] = useState(false);

  const submit = useAction(async () => {
    const requirements = selectedRequirements
      .map((id) => CARE_REQUIREMENTS.find((r) => r.id === id))
      .filter((r): r is { id: string; label: string } => r !== undefined);

    const foodPrefs = dietType || allergies || breakfastTime || lunchTime || dinnerTime || dietaryRestrictions
      ? {
          diet_type: dietType || undefined,
          allergies: allergies ? allergies.split(',').map((a) => a.trim()) : undefined,
          meal_timings: breakfastTime || lunchTime || dinnerTime
            ? { breakfast: breakfastTime || undefined, lunch: lunchTime || undefined, dinner: dinnerTime || undefined }
            : undefined,
          dietary_restrictions: dietaryRestrictions || undefined,
        }
      : undefined;

    const homeInfo = floorNumber || liftAvailable || parkingInfo || entryInstructions || doorbellInstructions || securityInstructions || accessibilityInfo
      ? {
          floor_number: floorNumber || undefined,
          lift_available: liftAvailable || undefined,
          parking_info: parkingInfo || undefined,
          entry_instructions: entryInstructions || undefined,
          doorbell_instructions: doorbellInstructions || undefined,
          security_instructions: securityInstructions || undefined,
          accessibility_info: accessibilityInfo || undefined,
        }
      : undefined;

    const caretakerPrefs = caretakerGender || selectedLanguages.length > 0 || experienceLevel || needDay || needNight
      ? {
          gender: caretakerGender || undefined,
          languages: selectedLanguages.length > 0 ? selectedLanguages : undefined,
          experience_level: experienceLevel || undefined,
           availability: [...(needDay ? ['day'] : []), ...(needNight ? ['night'] : [])],
        }
      : undefined;

    const created = await createCareRecipient({
      full_name: fullName.trim(),
      age: age ? parseInt(age) : undefined,
      relationship_to_seeker: relationship,
      gender: gender || undefined,
      preferred_language: preferredLanguage || undefined,
      is_pwd: isPwd,
      address_line: addressLine.trim() || undefined,
      city: city.trim() || undefined,
      latitude: coords?.latitude,
      longitude: coords?.longitude,
      emergency_contact_name: emergencyName.trim() || undefined,
      emergency_contact_phone: emergencyPhone.trim() || undefined,
      emergency_contact_relationship: emergencyRelation.trim() || undefined,
      secondary_emergency_contact_name: secondaryEmergencyName.trim() || undefined,
      secondary_emergency_contact_phone: secondaryEmergencyPhone.trim() || undefined,
      preferred_hospital: preferredHospital.trim() || undefined,
      care_requirements: requirements.length > 0 ? requirements : undefined,
      special_instructions: specialInstructions.trim() || undefined,
      food_preferences: foodPrefs,
      home_info: homeInfo,
      caretaker_preferences: caretakerPrefs,
    });
    if (created) navigate('/', { replace: true });
  });

  const canSubmit = fullName.trim().length > 1 && !!coords && !submit.pending;

  const toggleRequirement = (id: string) => {
    setSelectedRequirements((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id],
    );
  };

  const toggleLanguage = (lang: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang],
    );
  };

  return (
    <div className="page-narrow stack stack-md">
      <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => navigate(-1)}>
        <IconArrowLeft size={15} />
        Back
      </button>

      <div className="stack stack-xs">
        <h1>Who needs care?</h1>
        <p className="muted">These details help us match the right caretaker.</p>
      </div>

      <form
        className="card stack stack-md"
        onSubmit={(e) => {
          e.preventDefault();
          void submit.run();
        }}
      >
        {/* Section 1: Basic Info */}
        <div className="stack stack-sm">
          <div className="row" style={{ gap: 8 }}>
            <IconHeart size={16} style={{ color: 'var(--accent)' }} />
            <span className="small strong">About the person</span>
          </div>
          <div className="field">
            <label className="label" htmlFor="name">Full name *</label>
            <input id="name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Rajesh Shelke" autoFocus required />
          </div>
          <div className="row" style={{ gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" htmlFor="age">Age</label>
              <input id="age" className="input" type="number" value={age} onChange={(e) => setAge(e.target.value)} placeholder="72" />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" htmlFor="gender">Gender</label>
              <select id="gender" className="input" value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div className="row" style={{ gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" htmlFor="rel">Relationship</label>
              <select id="rel" className="input" value={relationship} onChange={(e) => setRelationship(e.target.value)}>
                {RELATIONSHIPS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" htmlFor="lang">Preferred language</label>
              <select id="lang" className="input" value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)}>
                <option value="">Select</option>
                {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>
          <label className="row" style={{ gap: 10, cursor: 'pointer' }}>
            <input type="checkbox" checked={isPwd} onChange={(e) => setIsPwd(e.target.checked)} style={{ width: 17, height: 17, accentColor: 'var(--primary)' }} />
            <span className="small">They are a person with a disability</span>
          </label>
        </div>

        <hr className="divider" />

        {/* Section 2: Location */}
        <div className="stack stack-sm">
          <div className="row" style={{ gap: 8 }}>
            <IconArrowLeft size={16} style={{ color: 'var(--primary)' }} />
            <span className="small strong">Where is care needed?</span>
          </div>
          <LocationPicker value={coords} onChange={setCoords} />
          <div className="field">
            <label className="label" htmlFor="addr">Address <span className="faint">(optional)</span></label>
            <input id="addr" className="input" value={addressLine} onChange={(e) => setAddressLine(e.target.value)} placeholder="Flat 4B, Sunrise Apartments" />
          </div>
          <div className="field">
            <label className="label" htmlFor="city">City</label>
            <input id="city" className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Mumbai" />
          </div>
        </div>

        <hr className="divider" />

        {/* Section 3: Emergency */}
        <div className="stack stack-sm">
          <div className="row" style={{ gap: 8 }}>
            <IconShield size={16} style={{ color: 'var(--danger)' }} />
            <span className="small strong">Emergency contact</span>
          </div>
          <div className="row" style={{ gap: 12 }}>
            <div className="field" style={{ flex: 2 }}>
              <label className="label" htmlFor="emgName">Name</label>
              <input id="emgName" className="input" value={emergencyName} onChange={(e) => setEmergencyName(e.target.value)} placeholder="Amit Shelke" />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" htmlFor="emgRel">Relation</label>
              <input id="emgRel" className="input" value={emergencyRelation} onChange={(e) => setEmergencyRelation(e.target.value)} placeholder="Son" />
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="emgPhone">Phone</label>
            <input id="emgPhone" className="input" value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} placeholder="+91 XXXXX XXXXX" />
          </div>
          <div className="field">
            <label className="label" htmlFor="secEmgName">Secondary emergency contact</label>
            <input id="secEmgName" className="input" value={secondaryEmergencyName} onChange={(e) => setSecondaryEmergencyName(e.target.value)} placeholder="Name (optional)" />
          </div>
          <div className="field">
            <label className="label" htmlFor="secEmgPhone">Secondary phone</label>
            <input id="secEmgPhone" className="input" value={secondaryEmergencyPhone} onChange={(e) => setSecondaryEmergencyPhone(e.target.value)} placeholder="+91 XXXXX XXXXX" />
          </div>
          <div className="field">
            <label className="label" htmlFor="hospital">Preferred hospital</label>
            <input id="hospital" className="input" value={preferredHospital} onChange={(e) => setPreferredHospital(e.target.value)} placeholder="ABC Hospital" />
          </div>
        </div>

        <hr className="divider" />

        {/* Section 4: Care Requirements */}
        <div className="stack stack-sm">
          <div className="row" style={{ gap: 8 }}>
            <IconClipboard size={16} style={{ color: 'var(--primary)' }} />
            <span className="small strong">What help is required?</span>
          </div>
          <div className="row row-wrap" style={{ gap: 8 }}>
            {CARE_REQUIREMENTS.map((req) => (
              <button
                key={req.id}
                type="button"
                className={`chip ${selectedRequirements.includes(req.id) ? 'chip-active' : ''}`}
                onClick={() => toggleRequirement(req.id)}
              >
                {req.label}
              </button>
            ))}
          </div>
        </div>

        <hr className="divider" />

        {/* Section 5: Special Instructions */}
        <div className="stack stack-sm">
          <div className="field">
            <label className="label" htmlFor="instructions">Important care instructions</label>
            <textarea
              id="instructions"
              className="input"
              rows={3}
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder={'• Do not leave the person alone.\n• Needs assistance while walking.\n• Prefers Marathi communication.'}
            />
          </div>
        </div>

        <hr className="divider" />

        {/* Section 6: Food Preferences */}
        <div className="stack stack-sm">
          <div className="row" style={{ gap: 8 }}>
            <IconUtensils size={16} style={{ color: 'var(--accent)' }} />
            <span className="small strong">Food & lifestyle</span>
          </div>
          <div className="field">
            <label className="label" htmlFor="diet">Diet type</label>
            <select id="diet" className="input" value={dietType} onChange={(e) => setDietType(e.target.value)}>
              <option value="">Select</option>
              {DIET_TYPES.map((d) => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="allergies">Allergies / intolerances</label>
            <input id="allergies" className="input" value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="e.g. peanuts, lactose (comma separated)" />
          </div>
          <div className="row" style={{ gap: 8 }}>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" htmlFor="bfast">Breakfast time</label>
              <input id="bfast" className="input" value={breakfastTime} onChange={(e) => setBreakfastTime(e.target.value)} placeholder="8:30 AM" />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" htmlFor="lunch">Lunch time</label>
              <input id="lunch" className="input" value={lunchTime} onChange={(e) => setLunchTime(e.target.value)} placeholder="1:00 PM" />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" htmlFor="dinner">Dinner time</label>
              <input id="dinner" className="input" value={dinnerTime} onChange={(e) => setDinnerTime(e.target.value)} placeholder="8:00 PM" />
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="restrictions">Other dietary restrictions</label>
            <input id="restrictions" className="input" value={dietaryRestrictions} onChange={(e) => setDietaryRestrictions(e.target.value)} placeholder="e.g. low sodium, diabetic diet" />
          </div>
        </div>

        <hr className="divider" />

        {/* Section 7: Home Info */}
        <div className="stack stack-sm">
          <div className="row" style={{ gap: 8 }}>
            <IconHome size={16} style={{ color: 'var(--primary)' }} />
            <span className="small strong">Home & visit info</span>
          </div>
          <div className="row" style={{ gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" htmlFor="floor">Floor number</label>
              <input id="floor" className="input" value={floorNumber} onChange={(e) => setFloorNumber(e.target.value)} placeholder="4" />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" style={{ marginBottom: 8 }}>Lift available</label>
              <label className="row" style={{ gap: 8, cursor: 'pointer', height: 42 }}>
                <input type="checkbox" checked={liftAvailable} onChange={(e) => setLiftAvailable(e.target.checked)} style={{ width: 17, height: 17, accentColor: 'var(--primary)' }} />
                <span className="small">Yes</span>
              </label>
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="parking">Parking info</label>
            <input id="parking" className="input" value={parkingInfo} onChange={(e) => setParkingInfo(e.target.value)} placeholder="Visitor parking available" />
          </div>
          <div className="field">
            <label className="label" htmlFor="entry">Entry instructions</label>
            <textarea id="entry" className="input" rows={2} value={entryInstructions} onChange={(e) => setEntryInstructions(e.target.value)} placeholder="Please call when you reach the gate." />
          </div>
          <div className="field">
            <label className="label" htmlFor="doorbell">Doorbell instructions</label>
            <input id="doorbell" className="input" value={doorbellInstructions} onChange={(e) => setDoorbellInstructions(e.target.value)} placeholder="Ring twice" />
          </div>
          <div className="field">
            <label className="label" htmlFor="security">Security / gate instructions</label>
            <input id="security" className="input" value={securityInstructions} onChange={(e) => setSecurityInstructions(e.target.value)} placeholder="Ask security for apartment 4B" />
          </div>
          <div className="field">
            <label className="label" htmlFor="accessibility">Accessibility info</label>
            <input id="accessibility" className="input" value={accessibilityInfo} onChange={(e) => setAccessibilityInfo(e.target.value)} placeholder="Wheelchair ramp at entrance" />
          </div>
        </div>

        <hr className="divider" />

        {/* Section 8: Caretaker Preferences */}
        <div className="stack stack-sm">
          <div className="row" style={{ gap: 8 }}>
            <IconHeart size={16} style={{ color: 'var(--primary)' }} />
            <span className="small strong">Caretaker preferences</span>
          </div>
          <div className="field">
            <label className="label">Caretaker gender</label>
            <div className="row" style={{ gap: 8 }}>
              {['male', 'female', 'no_preference'].map((g) => (
                <button key={g} type="button" className={`chip ${caretakerGender === g ? 'chip-active' : ''}`} onClick={() => setCaretakerGender(g)}>
                  {g === 'no_preference' ? 'No preference' : g.charAt(0).toUpperCase() + g.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label className="label">Languages</label>
            <div className="row row-wrap" style={{ gap: 8 }}>
              {LANGUAGES.map((lang) => (
                <button key={lang} type="button" className={`chip ${selectedLanguages.includes(lang) ? 'chip-active' : ''}`} onClick={() => toggleLanguage(lang)}>
                  {lang}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label className="label">Experience level</label>
            <div className="row" style={{ gap: 8 }}>
              {['any', 'experienced'].map((lvl) => (
                <button key={lvl} type="button" className={`chip ${experienceLevel === lvl ? 'chip-active' : ''}`} onClick={() => setExperienceLevel(lvl)}>
                  {lvl.charAt(0).toUpperCase() + lvl.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label className="label">Availability needed</label>
            <div className="row" style={{ gap: 12 }}>
              <label className="row" style={{ gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={needDay} onChange={(e) => setNeedDay(e.target.checked)} style={{ width: 17, height: 17, accentColor: 'var(--primary)' }} />
                <span className="small">Day</span>
              </label>
              <label className="row" style={{ gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={needNight} onChange={(e) => setNeedNight(e.target.checked)} style={{ width: 17, height: 17, accentColor: 'var(--primary)' }} />
                <span className="small">Night</span>
              </label>
            </div>
          </div>
        </div>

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
