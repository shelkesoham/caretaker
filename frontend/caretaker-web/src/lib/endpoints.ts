import { api } from './api';
import type {
  Booking,
  CaretakerMe,
  CaretakerStatus,
  CaretakerTrust,
  CheckoutResult,
  EmergencyResult,
  OpenOffer,
  SessionEvent,
  SessionEventType,
  VerificationDocument,
} from './types';

// --- auth (@Public) ---

export const sendOtp = (phone: string) =>
  api.post<{ message: string }>('/auth/otp/send', { phone, role: 'caretaker' }, { anonymous: true });

export const verifyOtp = (phone: string, code: string) =>
  api.post<{ access_token: string }>('/auth/otp/verify', { phone, code }, { anonymous: true });

// --- caretaker profile ---

/** Auto-creates the caretaker row on first call. Returns caretaker.id, which every other route needs. */
export const getMyCaretaker = () => api.get<CaretakerMe>('/me/caretaker');

export const getCaretakerStatus = (caretakerId: string) =>
  api.get<CaretakerMe>(`/caretakers/${caretakerId}`);

export const updateStatus = (caretakerId: string, status: CaretakerStatus) =>
  api.patch<CaretakerMe>(`/caretakers/${caretakerId}/status`, { status });

export const updateLocation = (caretakerId: string, latitude: number, longitude: number) =>
  api.patch<CaretakerMe>(`/caretakers/${caretakerId}/location`, { latitude, longitude });

export const updateProfile = (caretakerId: string, profile: Partial<CaretakerMe>) =>
  api.patch<CaretakerMe>(`/caretakers/${caretakerId}/profile`, profile);

export const getCaretakerTrust = (caretakerId: string) =>
  api.get<CaretakerTrust>(`/caretakers/${caretakerId}/trust`);

// --- dispatch / offers ---

/** Scoped by the JWT — a caretaker can only ever see their own offers. */
export const getOffers = () => api.get<OpenOffer[]>('/dispatch/offers');

export const respondToOffer = (attemptId: string, response: 'accept' | 'decline') =>
  api.patch<{ attempt: any; booking?: Booking }>(`/dispatch/${attemptId}/respond`, { response });

// --- bookings ---

/** For role caretaker, automatically scoped to the signed-in caretaker. */
export const listBookings = (status?: string) =>
  api.get<Booking[]>(`/bookings${status ? `?status=${status}` : ''}`);

export const getBooking = (id: string) => api.get<Booking>(`/bookings/${id}`);

// --- sessions (mounted under /bookings/:id/...) ---

export const checkin = (bookingId: string) =>
  api.post<Booking>(`/bookings/${bookingId}/checkin`);

export const checkout = (bookingId: string) =>
  api.post<CheckoutResult>(`/bookings/${bookingId}/checkout`);

export const createSessionEvent = (
  bookingId: string,
  input: { event_type: SessionEventType; note?: string; photo_uri?: string; latitude?: number; longitude?: number },
) => api.post<SessionEvent>(`/bookings/${bookingId}/events`, input);

export const listSessionEvents = (bookingId: string, type?: SessionEventType) =>
  api.get<SessionEvent[]>(`/bookings/${bookingId}/events${type ? `?type=${type}` : ''}`);

export const triggerEmergency = (bookingId: string) =>
  api.post<EmergencyResult>(`/bookings/${bookingId}/emergency`);

// --- verification (caretaker self-upload) ---

/** Raw records: document status + reference checks. Any caretaker can pass any caretakerId. */
export const getVerificationRecords = (caretakerId: string) =>
  api.get<VerificationDocument[]>(`/verification/caretakers/${caretakerId}`);

export const uploadDocument = (
  caretakerId: string,
  documentType: 'aadhaar' | 'police_check',
  storageUri: string,
  fileData: string,
  fileName: string,
  mimeType: string,
) =>
  api.post<VerificationDocument>('/verification/documents', {
    caretaker_id: caretakerId,
    document_type: documentType,
    storage_uri: storageUri,
    file_data: fileData,
    file_name: fileName,
    mime_type: mimeType,
  });

// Reference checks are ops-only — POST /verification/reference-checks requires OPS_VERIFICATION.
// Caretakers can only see their reference status via getVerificationRecords.
