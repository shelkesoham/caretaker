import { api } from './api';
import type {
  Booking,
  CareRecipient,
  CaretakerTier,
  CaretakerTrust,
  ChatCaretakerOption,
  ChatConversationDetail,
  ChatConversationSummary,
  ChatMessage,
  ChatThread,
  EmergencyResult,
  LiveLocation,
  NearbyCaretaker,
  Seeker,
  SessionEvent,
  SessionEventType,
} from './types';

/**
 * Every backend route the family app touches, in one place. Nothing else in
 * the app should build a URL string — if a path changes, it changes here.
 */

// --- auth (both @Public, so no token is attached) ---

export const sendOtp = (phone: string) =>
  api.post<{ message: string }>('/auth/otp/send', { phone, role: 'care_seeker' }, { anonymous: true });

export const verifyOtp = (phone: string, code: string) =>
  api.post<{ access_token: string }>('/auth/otp/verify', { phone, code }, { anonymous: true });

// --- care seeker profile (CareSeekerModule) ---

/** Creates the seeker row on first call — see CareSeekerService. */
export const getMySeeker = () => api.get<Seeker>('/me/seeker');

export const listCareRecipients = () => api.get<CareRecipient[]>('/care-recipients');

export interface CreateCareRecipientInput {
  full_name: string;
  age?: number;
  relationship_to_seeker?: string;
  gender?: string;
  profile_photo_url?: string;
  preferred_language?: string;
  date_of_birth?: string;
  is_pwd?: boolean;
  address_line?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  secondary_emergency_contact_name?: string;
  secondary_emergency_contact_phone?: string;
  preferred_hospital?: string;
  care_requirements?: { id: string; label: string }[];
  special_instructions?: string;
  food_preferences?: {
    diet_type?: string;
    allergies?: string[];
    meal_timings?: { breakfast?: string; lunch?: string; dinner?: string };
    dietary_restrictions?: string;
    food_preferences?: string;
    sleeping_preferences?: string;
    communication_preferences?: string;
  };
  home_info?: {
    floor_number?: string;
    lift_available?: boolean;
    parking_info?: string;
    entry_instructions?: string;
    doorbell_instructions?: string;
    security_instructions?: string;
    reporting_location?: string;
    accessibility_info?: string;
  };
  caretaker_preferences?: {
    gender?: string;
    languages?: string[];
    experience_level?: string;
    availability?: string[];
  };
}

export const createCareRecipient = (input: CreateCareRecipientInput) =>
  api.post<CareRecipient>('/care-recipients', input);

export const updateCareRecipientLocation = (id: string, latitude: number, longitude: number) =>
  api.patch<CareRecipient>(`/care-recipients/${id}/location`, { latitude, longitude });

// --- caretakers ---

export const findNearbyCaretakers = (params: {
  latitude: number;
  longitude: number;
  radius_meters?: number;
  tier?: CaretakerTier;
}) => {
  const q = new URLSearchParams({
    latitude: String(params.latitude),
    longitude: String(params.longitude),
  });
  if (params.radius_meters) q.set('radius_meters', String(params.radius_meters));
  if (params.tier) q.set('tier', params.tier);
  return api.get<NearbyCaretaker[]>(`/caretakers/nearby?${q.toString()}`);
};

/** Public-safe trust summary. Never returns document contents. */
export const getCaretakerTrust = (caretakerId: string) =>
  api.get<CaretakerTrust>(`/caretakers/${caretakerId}/trust`);

// --- bookings ---

export interface CreateBookingInput {
  seeker_id: string;
  care_recipient_id: string;
  required_tier: CaretakerTier;
  booking_type?: 'instant' | 'scheduled';
  duration_hours?: number;
  is_surge?: boolean;
}

/**
 * Note: dispatch runs synchronously inside this request, so the booking comes
 * back already at `matching` or `no_match_escalated` — never `requested`.
 */
export const createBooking = (input: CreateBookingInput) =>
  api.post<Booking>('/bookings', input);

export const getBooking = (id: string) => api.get<Booking>(`/bookings/${id}`);

export const listBookings = (status?: string) =>
  api.get<Booking[]>(`/bookings${status ? `?status=${status}` : ''}`);

export const cancelBooking = (id: string, reason?: string) =>
  api.delete<Booking>(`/bookings/${id}`, { reason });

export const triggerEmergency = (id: string) =>
  api.post<EmergencyResult>(`/bookings/${id}/emergency`);

// --- sessions (mounted under /bookings/:id/..., not /sessions) ---

/** Excludes location_ping unless a type is passed — see SessionsService. */
export const listSessionEvents = (bookingId: string, type?: SessionEventType) =>
  api.get<SessionEvent[]>(`/bookings/${bookingId}/events${type ? `?type=${type}` : ''}`);

/** Returns null when there's no cached ping and no stored location yet. */
export const getLiveLocation = (bookingId: string) =>
  api.get<LiveLocation | null>(`/bookings/${bookingId}/location`);

// --- family <-> admin chat (ChatModule) ---

/** The family's own conversations, newest activity first. */
export const listChatConversations = () =>
  api.get<ChatConversationSummary[]>('/chat/conversations');

/** Caretakers this family has actually had for a recipient — the "new chat" picker. */
export const listChatCaretakers = (recipientId: string) =>
  api.get<ChatCaretakerOption[]>(`/chat/recipients/${recipientId}/caretakers`);

export interface StartConversationInput {
  care_recipient_id: string;
  caretaker_id: string;
  subject?: string;
}

/** Opens (or re-opens) the thread for a (recipient, caretaker) pair. */
export const startChatConversation = (input: StartConversationInput) =>
  api.post<ChatConversationDetail>('/chat/conversations', input);

export const getChatConversation = (id: string) =>
  api.get<ChatThread>(`/chat/conversations/${id}`);

export const sendChatMessage = (id: string, body: string) =>
  api.post<ChatMessage>(`/chat/conversations/${id}/messages`, { body });
