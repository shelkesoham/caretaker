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

export type DocumentType = 'aadhaar' | 'police_check';

export type VerificationStatus = 'pending' | 'cleared' | 'failed';

export interface PendingItem {
  kind: 'document' | 'reference';
  id: string;
  caretaker_id: string;
  caretaker_name: string | null;
  caretaker_phone: string | null;
  document_type?: DocumentType;
  storage_uri?: string;
  reference_name?: string;
  reference_relation?: string;
  reference_phone?: string;
  status: VerificationStatus;
  created_at: string;
}

export interface VerificationDocument {
  id: string;
  caretaker_id: string;
  document_type: DocumentType;
  storage_uri: string;
  status: VerificationStatus;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface ReferenceCheck {
  id: string;
  caretaker_id: string;
  reference_name: string;
  reference_relation: string;
  reference_phone: string;
  contacted_at: string | null;
  outcome_notes: string | null;
  status: VerificationStatus;
}

export interface VerificationRecords {
  documents: VerificationDocument[];
  referenceChecks: ReferenceCheck[];
}

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  aadhaar: 'Aadhaar',
  police_check: 'Police Verification',
};

export const STATUS_LABELS: Record<VerificationStatus, string> = {
  pending: 'Pending',
  cleared: 'Cleared',
  failed: 'Rejected',
};

export interface DashboardCounts {
  total_users: number;
  total_caretakers: number;
  pending_verification: number;
  approved_caretakers: number;
  rejected_caretakers: number;
  active_bookings: number;
  completed_bookings: number;
  cancelled_bookings: number;
}

export interface DashboardData {
  counts: DashboardCounts;
  booking_trend: { date: string; bookings: number }[];
  recent_registrations: {
    id: string;
    full_name: string;
    phone_number: string;
    is_verified: boolean;
    account_status: string;
    created_at: string;
  }[];
  recent_bookings: {
    id: string;
    status: string;
    booking_type: string;
    care_recipient_name: string | null;
    caretaker_name: string | null;
    created_at: string;
  }[];
}

export type CaretakerManagementStatus =
  | 'all'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'suspended'
  | 'inactive';

export type CaretakerAdminAction =
  | 'approve'
  | 'reject'
  | 'suspend'
  | 'reactivate'
  | 'mark_inactive';

export interface ManagedCaretaker {
  id: string;
  full_name: string;
  phone_number: string;
  email: string | null;
  account_status: string;
  current_status: string;
  current_tier: string;
  is_verified: boolean;
  overall_rating: number;
  years_experience: number | null;
  created_at: string;
  has_pending: boolean;
  has_failed: boolean;
  completed_jobs: number;
  management_status: Exclude<CaretakerManagementStatus, 'all'>;
}
