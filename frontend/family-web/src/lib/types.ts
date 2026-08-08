/**
 * Types mirrored from the backend. Kept deliberately hand-written rather than
 * generated, so every field here is one someone consciously decided the family
 * app should see. If the backend adds a field, nothing breaks; if it renames
 * one, TypeScript won't catch it — the E2E run will.
 *
 * Sources:
 *   AccountRole        -> backend/src/auth/entities/account.entity.ts
 *   BookingStatus/Type -> backend/src/bookings/entities/booking.entity.ts
 *   CaretakerTier      -> backend/src/caretakers/entities/caretaker.entity.ts
 *   SessionEventType   -> backend/src/sessions/entities/session-event.entity.ts
 */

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

export interface Seeker {
  id: string;
  seeker_type: string;
  is_nri: boolean;
  created_at?: string;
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

/** The allowlisted shape from BookingsService.toBookingView — not the entity. */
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
  /** numeric column — arrives as a string over JSON. */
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

export interface LiveLocation {
  latitude: number;
  longitude: number;
  updated_at: string;
  source: 'cache' | 'db';
}

/** GET /caretakers/:id/trust — booleans and dates only, never documents. */
export interface CaretakerTrust {
  caretaker_id: string;
  full_name: string | null;
  is_verified: boolean;
  aadhaar_verified: boolean;
  police_check_verified: boolean;
  reference_checked: boolean;
  tier: CaretakerTier;
  certification_valid_until: string | null;
  years_experience: number | null;
  overall_rating: number | string | null;
}

export interface NearbyCaretaker {
  id: string;
  current_tier: CaretakerTier;
  distance_meters: number | string;
}

export interface Incident {
  id: string;
  severity: string;
  category: string;
  description: string | null;
  status: string;
  reported_at: string;
}

export interface EmergencyResult {
  incident: Incident;
  booking: Booking;
  status_changed: boolean;
}

/** Statuses where the visit is over and polling should stop. */
export const TERMINAL_STATUSES: BookingStatus[] = [
  'completed',
  'cancelled',
  'no_show',
];

/** Statuses where a caretaker is engaged and the emergency button applies. */
export const EMERGENCY_ELIGIBLE_STATUSES: BookingStatus[] = [
  'matched',
  'en_route',
  'in_progress',
];

export const TIER_LABELS: Record<CaretakerTier, string> = {
  tier_1_companionship: 'Companionship',
  tier_2_adl_mobility: 'Daily Living & Mobility',
  tier_3_specialized: 'Specialised Care',
};

export const TIER_DESCRIPTIONS: Record<CaretakerTier, string> = {
  tier_1_companionship:
    'Company, conversation, reminders, light help around the house.',
  tier_2_adl_mobility:
    'Help with moving, bathing, dressing and everyday physical tasks.',
  tier_3_specialized:
    'Experienced support for complex, higher-dependency needs.',
};

/** Mirrors HOURLY_RATE_BY_TIER in backend/src/bookings/pricing.util.ts. */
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
