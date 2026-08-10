import { useRef, useState } from 'react';
import { useAction } from '../hooks/useAsync';
import {
  getVerificationRecords,
  uploadDocument,
} from '../lib/endpoints';
import { useAsync } from '../hooks/useAsync';
import { ErrorNote, Loading } from './Feedback';
import { IconCamera, IconCheck, IconShield, IconSpinner, IconUpload, IconX } from './Icons';
import type { MissingVerification } from '../lib/types';

interface VerificationUploadProps {
  caretakerId: string;
  missing: MissingVerification[];
  onUploaded: () => void;
}

export function VerificationUpload({ caretakerId, missing, onUploaded }: VerificationUploadProps) {
  const [refreshKey, setRefreshKey] = useState(0);

   const recordsFetcher = useCallbackGetRecords(caretakerId, refreshKey);
   const { data: records, loading, error, refetch } = useAsync(recordsFetcher);

  const refresh = () => {
    setRefreshKey((k) => k + 1);
    refetch();
  };

  return (
    <div className="card stack-md" style={{ borderColor: 'var(--warning)' }}>
      <div className="row">
        <IconShield size={18} style={{ color: 'var(--warning)' }} />
        <h3>Complete verification to go online</h3>
      </div>

      <p className="small muted">
        Upload your documents below. Our ops team will review them and clear your account for going online.
      </p>

      {error && <ErrorNote error={error} onRetry={refresh} />}

      {loading && !records && <Loading label="Loading verification status" />}

      {records && (
        <div className="stack stack-sm">
          {missing.includes('aadhaar') && (
            <DocumentUploadRow
              label="Aadhaar"
              description="Upload a clear photo of your Aadhaar card"
              documentType="aadhaar"
              caretakerId={caretakerId}
               existingDoc={records.find((d) => d.document_type === 'aadhaar')}
              onUploaded={refresh}
            />
          )}

          {missing.includes('police_check') && (
            <DocumentUploadRow
              label="Police Verification"
              description="Upload your police verification certificate"
              documentType="police_check"
              caretakerId={caretakerId}
               existingDoc={records.find((d) => d.document_type === 'police_check')}
              onUploaded={refresh}
            />
          )}


        </div>
      )}

      <button
        className="btn btn-secondary btn-sm"
        onClick={() => {
          onUploaded();
          refresh();
        }}
      >
        <IconCheck size={15} />
        I've uploaded everything — try again
      </button>
    </div>
  );
}

function useCallbackGetRecords(caretakerId: string, _refreshKey: number) {
  return () => getVerificationRecords(caretakerId);
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function DocumentUploadRow({
  label,
  description,
  documentType,
  caretakerId,
  existingDoc,
  onUploaded,
}: {
  label: string;
  description: string;
  documentType: 'aadhaar' | 'police_check';
  caretakerId: string;
  existingDoc: any;
  onUploaded: () => void;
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
    return (
      <div className="card stack-xs" style={{ background: 'var(--success-soft)' }}>
        <div className="row">
          <IconCheck size={16} style={{ color: 'var(--success)' }} />
          <span className="small strong">{label}</span>
          <span className="spacer" />
          <span className="badge badge-success">Cleared</span>
        </div>
      </div>
    );
  }

  if (existingDoc && existingDoc.status === 'pending') {
    return (
      <div className="card stack-xs" style={{ background: 'var(--warning-soft)' }}>
        <div className="row">
          <IconSpinner size={16} style={{ color: 'var(--warning)' }} />
          <span className="small strong">{label}</span>
          <span className="spacer" />
          <span className="badge badge-warning">Under review</span>
        </div>
        <p className="tiny muted">Uploaded on {new Date(existingDoc.created_at).toLocaleDateString('en-IN')}. Ops will review shortly.</p>
      </div>
    );
  }

  if (existingDoc && existingDoc.status === 'failed') {
    return (
      <div className="card stack-sm" style={{ background: 'var(--danger-soft)' }}>
        <div className="row">
          <IconX size={16} style={{ color: 'var(--danger)' }} />
          <span className="small strong">{label}</span>
          <span className="spacer" />
          <span className="badge badge-danger">Needs resubmission</span>
        </div>
        <p className="tiny muted">Your previous upload was rejected. Please upload a clearer document.</p>
        {upload.error && <ErrorNote error={upload.error} />}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => fileInputRef.current?.click()}
          disabled={upload.pending}
        >
          <IconUpload size={14} />
          Re-upload
        </button>
      </div>
    );
  }

  return (
    <div className="card stack-sm">
      <div className="row">
        <IconCamera size={16} style={{ color: 'var(--text-muted)' }} />
        <div className="stack stack-xs" style={{ flex: 1 }}>
          <span className="small strong">{label}</span>
          <span className="tiny muted">{description}</span>
        </div>
      </div>

      {upload.error && <ErrorNote error={upload.error} />}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      <button
        className="btn btn-sm btn-block"
        onClick={() => fileInputRef.current?.click()}
        disabled={upload.pending}
      >
        {upload.pending ? <IconSpinner size={14} /> : <IconUpload size={14} />}
        {upload.pending ? 'Uploading…' : fileName ? `Selected: ${fileName}` : 'Choose file & upload'}
      </button>
    </div>
  );
}


