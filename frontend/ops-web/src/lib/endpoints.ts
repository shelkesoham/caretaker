import { api, getToken } from './api';
import type {
  PendingItem,
  ReferenceCheck,
  VerificationDocument,
  VerificationRecords,
  VerificationStatus,
  DashboardData,
  ManagedCaretaker,
  CaretakerManagementStatus,
  CaretakerAdminAction,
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

export const getCaretakerProfile = (id: string) =>
  api.get<any>(`/admin/caretakers/${id}`);

export const updateCaretakerProfile = (id: string, input: Record<string, unknown>) =>
  api.patch<any>(`/admin/caretakers/${id}/profile`, input);

export const getCareRecipient = (id: string) =>
  api.get<any>(`/care-recipients/${id}`);

export const getDocumentFileUrl = async (id: string): Promise<string | null> => {
  const token = getToken();
  if (!token) return null;
  const response = await fetch(`${api.getUri()}/verification/documents/${id}/file`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

export const getDashboard = () => api.get<DashboardData>('/admin/dashboard');

export const listManagedCaretakers = (
  status: CaretakerManagementStatus,
  search = '',
) => {
  const query = new URLSearchParams({ status });
  if (search.trim()) query.set('search', search.trim());
  return api.get<ManagedCaretaker[]>(`/admin/caretakers?${query.toString()}`);
};

export const updateManagedCaretakerStatus = (
  id: string,
  action: CaretakerAdminAction,
) => api.patch(`/admin/caretakers/${id}/status`, { action });
