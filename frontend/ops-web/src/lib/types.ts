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
