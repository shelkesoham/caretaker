export type AccountRole =
  | 'care_seeker'
  | 'caretaker'
  | 'ops_dispatch'
  | 'ops_verification'
  | 'ops_trust_safety'
  | 'ops_support'
  | 'ops_superadmin'
  | 'b2b_hospital_admin'
  | 'b2b_facility_manager';

export type CaretakerTier =
  | 'tier_1_companionship'
  | 'tier_2_adl_mobility'
  | 'tier_3_specialized';

export type CaretakerStatus = 'online' | 'on_booking' | 'offline';

export type BookingStatus =
  | 'requested'
  | 'matching'
  | 'matched'
  | 'no_match_escalated'
  | 'en_route'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'emergency_escalated';

export type BookingType = 'instant' | 'scheduled' | 'recurring_plan' | 'b2b_dispatch';

export type SessionEventType = 'task_log' | 'photo_checkin' | 'location_ping';

export interface CaretakerAccount {
  id: string;
  role: AccountRole;
  phone_number: string | null;
  email: string | null;
  full_name: string | null;
  preferred_language: string | null;
  city: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface CaretakerMe {
  id: string;
  account: CaretakerAccount;
  current_tier: CaretakerTier;
  bio: string | null;
  years_experience: number | null;
  current_status: CaretakerStatus;
  current_location: string | null;
  location_updated_at: string | null;
  is_verified: boolean;
  overall_rating: number | string | null;
  idle_time_minutes_7d: number;
  age: number | null;
  gender: string | null;
  preferred_language: string | null;
  address: string | null;
  profile_photo_url: string | null;
  emergency_contact_name: string | null;
  emergency_contact_relationship: string | null;
  emergency_contact_phone: string | null;
  secondary_emergency_contact_name: string | null;
  secondary_emergency_contact_phone: string | null;
  highest_education: string | null;
  certifications: { type: string; name: string; verified: boolean }[] | null;
  first_aid_certified: boolean;
  cpr_certified: boolean;
  nursing_qualification: string | null;
  other_training: string | null;
  experience_details: { type: string; years?: number; description?: string }[] | null;
  previous_employers: string | null;
  previous_responsibilities: string | null;
  hospital_experience: boolean;
  home_care_experience: boolean;
  elderly_care_experience: boolean;
  post_treatment_experience: boolean;
  care_skills: string[] | null;
  additional_skills: string[] | null;
  availability: { day: string; available: boolean; start_time?: string; end_time?: string }[] | null;
  availability_type: string | null;
  one_time_jobs: boolean;
  recurring_jobs: boolean;
  day_shift: boolean;
  night_shift: boolean;
  max_hours_per_day: number | null;
  languages: { language: string; proficiency: string }[] | null;
  care_preferences: string[] | null;
  recipient_gender_preference: string | null;
  created_at: string;
}

export interface CaretakerTrust {
  caretaker_id: string;
  full_name: string | null;
  is_verified: boolean;
  aadhaar_verified: boolean;
  police_check_verified: boolean;
  tier: CaretakerTier;
  certification_valid_until: string | null;
  years_experience: number | null;
  overall_rating: number | string | null;
}

export interface OpenOffer {
  attempt_id: string;
  offered_at: string;
  expires_at: string;
  booking_id: string;
  required_tier: string;
  booking_type: string;
  duration_hours: number | null;
  is_surge: boolean;
  care_recipient_name: string;
  city: string | null;
  address_line: string | null;
  distance_meters: number | null;
  estimated_payout: number | null;
}

export interface BookingCaretaker {
  id: string;
  full_name: string | null;
  phone_number: string | null;
  current_tier: CaretakerTier;
  is_verified: boolean;
  overall_rating: number | string | null;
}

export interface BookingSeekerView {
  id: string;
  seeker_type: string;
  is_nri: boolean;
  account_id: string | null;
}

export interface CareRecipient {
  id: string;
  full_name: string;
  relationship_to_seeker: string | null;
  is_pwd: boolean;
  address_line: string | null;
  city: string | null;
  location: { type: string; coordinates: [number, number] } | null;
  created_at?: string;
}

export interface Booking {
  id: string;
  seeker: BookingSeekerView | null;
  care_recipient: CareRecipient | null;
  caretaker: BookingCaretaker | null;
  booking_type: BookingType;
  status: BookingStatus;
  required_tier: CaretakerTier;
  requested_at: string;
  scheduled_start: string | null;
  matched_at: string | null;
  dispatch_sla_minutes: number;
  session_start: string | null;
  session_end: string | null;
  duration_hours: string | number | null;
  is_surge: boolean;
  cancellation_reason: string | null;
  created_at: string;
}

export interface SessionEvent {
  id: string;
  event_type: SessionEventType;
  event_time: string;
  location: { type: string; coordinates: [number, number] } | null;
  photo_uri: string | null;
  note: string | null;
}

export interface CheckoutResult {
  booking: Booking;
  payment: {
    id: string;
    gross_amount: number | string;
    platform_take_rate: number | string;
    platform_fee: number | string;
    caretaker_payout: number | string;
    status: string;
  };
  payout: {
    id: string;
    payout_amount: number | string;
    status: string;
  };
}

export interface EmergencyResult {
  incident: { id: string; severity: string; description: string | null; status: string; reported_at: string };
  booking: Booking;
  status_changed: boolean;
}

export interface VerificationDocument {
  id: string;
  caretaker_id: string;
  document_type: 'aadhaar' | 'police_check';
  storage_uri: string;
  status: 'pending' | 'cleared' | 'failed';
  verified_by: string | null;
  verified_at: string | null;
  next_review_due: string | null;
  created_at: string;
}

export type MissingVerification = 'aadhaar' | 'police_check';

export const TERMINAL_STATUSES: BookingStatus[] = [
  'completed',
  'cancelled',
  'no_show',
];

export const EMERGENCY_ELIGIBLE_STATUSES: BookingStatus[] = [
  'matched',
  'in_progress',
];

export const TIER_LABELS: Record<CaretakerTier, string> = {
  tier_1_companionship: 'Companionship',
  tier_2_adl_mobility: 'Daily Living & Mobility',
  tier_3_specialized: 'Specialised Care',
};

export const TIER_HOURLY_RATE: Record<CaretakerTier, number> = {
  tier_1_companionship: 200,
  tier_2_adl_mobility: 300,
  tier_3_specialized: 450,
};

export const STATUS_LABELS: Record<BookingStatus, string> = {
  requested: 'Requested',
  matching: 'Finding a caretaker',
  matched: 'Caretaker assigned',
  no_match_escalated: 'No one available',
  en_route: 'On the way',
  in_progress: 'Visit in progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No show',
  emergency_escalated: 'Emergency escalated',
};

export const CARETAKER_STATUS_LABELS: Record<CaretakerStatus, string> = {
  online: 'Online',
  on_booking: 'On booking',
  offline: 'Offline',
};

/** Dispatch offer window in seconds — mirrors OFFER_TIMEOUT_SECONDS in dispatch.service.ts. */
export const OFFER_TIMEOUT_SECONDS = 25;
