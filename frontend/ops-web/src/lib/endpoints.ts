import { api } from './api';
import type {
  PendingItem,
  ReferenceCheck,
  VerificationDocument,
  VerificationRecords,
  VerificationStatus,
} from './types';

// --- auth (@Public) ---

export const sendOtp = (phone: string) =>
  api.post<{ message: string }>('/auth/otp/send', { phone, role: 'ops_verification' }, { anonymous: true });

export const verifyOtp = (phone: string, code: string) =>
  api.post<{ access_token: string }>('/auth/otp/verify', { phone, code }, { anonymous: true });

// --- verification review queue ---

/** Ops queue: all pending documents and reference checks across caretakers. */
export const getPendingItems = () =>
  api.get<PendingItem[]>('/verification/pending');

/** All raw records for one caretaker. */
export const getVerificationRecords = (caretakerId: string) =>
  api.get<VerificationRecords>(`/verification/caretakers/${caretakerId}`);

/** Approve or reject a document. */
export const reviewDocument = (id: string, status: VerificationStatus) =>
  api.patch<VerificationDocument>(`/verification/documents/${id}/review`, { status });

/** Approve or reject a reference check. */
export const reviewReferenceCheck = (id: string, status: VerificationStatus, outcomeNotes?: string) =>
  api.patch<ReferenceCheck>(`/verification/reference-checks/${id}/review`, {
    status,
    ...(outcomeNotes ? { outcome_notes: outcomeNotes } : {}),
  });
