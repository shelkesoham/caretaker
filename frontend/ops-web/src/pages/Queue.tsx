import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAction } from '../hooks/useAsync';
import { usePolling } from '../hooks/usePolling';
import { ErrorNote, EmptyState, Loading } from '../components/Feedback';
import {
  DOCUMENT_TYPE_LABELS,
  STATUS_LABELS,
  type PendingItem,
  type VerificationStatus,
} from '../lib/types';
import {
  getDocumentFileUrl,
  getPendingItems,
  reviewDocument,
  reviewReferenceCheck,
} from '../lib/endpoints';
import { formatRelative } from '../lib/format';
import {
  IconCheck,
  IconClock,
  IconEye,
  IconFile,
  IconPhone,
  IconSpinner,
  IconX,
} from '../components/Icons';

export function Queue() {
  const [, setRefreshKey] = useState(0);

  const fetcher = useCallback(() => getPendingItems(), []);
  const { data: items, loading, error, refetch } = usePolling(fetcher, 5000, {
    enabled: true,
  });

  // Bump refreshKey to force refetch after a review action
  const refresh = () => {
    setRefreshKey((k) => k + 1);
    refetch();
  };

  return (
    <div className="page stack-lg">
      <div className="row-between">
        <div className="row">
          <h1>Verification queue</h1>
          {items && items.length > 0 && (
            <span className="badge badge-warning">{items.length} pending</span>
          )}
        </div>
        <button className="btn btn-ghost btn-sm" onClick={refresh}>
          <IconClock size={15} /> Refresh
        </button>
      </div>

      {error && <ErrorNote error={error} onRetry={refresh} />}

      {loading && !items && <Loading label="Loading queue" />}

      {!loading && items && items.length === 0 && (
        <div className="card">
          <EmptyState
            icon={<IconCheck size={28} />}
            title="All caught up"
            description="No pending documents or references to review."
          />
        </div>
      )}

      <div className="stack stack-sm stagger">
        {items?.map((item) => (
          <QueueItem key={`${item.kind}-${item.id}`} item={item} onReviewed={refresh} />
        ))}
      </div>
    </div>
  );
}

function QueueItem({ item, onReviewed }: { item: PendingItem; onReviewed: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [fileUrl, setFileUrl] = useState<string | null>(null);

  const reviewAction = useAction(async (status: VerificationStatus) => {
    if (item.kind === 'document') {
      await reviewDocument(item.id, status);
    } else {
      await reviewReferenceCheck(item.id, status);
    }
    onReviewed();
  });

  const isDocument = item.kind === 'document';

  const handleViewDocument = async () => {
    if (fileUrl) {
      window.open(fileUrl, '_blank');
      return;
    }
    const url = await getDocumentFileUrl(item.id);
    if (url) {
      setFileUrl(url);
      window.open(url, '_blank');
    }
  };

  return (
    <div className="card card-lift stack-sm fade-in">
      <div className="row-between">
        <div className="row">
          <span className="badge badge-warning">
            <IconClock size={12} />
            {STATUS_LABELS[item.status]}
          </span>
          <span className="badge">
            {isDocument ? <><IconFile size={11} /> {DOCUMENT_TYPE_LABELS[item.document_type!]}</> : <><IconPhone size={11} /> Reference</>}
          </span>
        </div>
        <span className="tiny faint">{formatRelative(item.created_at)}</span>
      </div>

      <div className="row-between">
        <div className="stack stack-xs">
          <Link to={`/caretakers/${item.caretaker_id}`} className="strong" style={{ color: 'var(--primary)', textDecoration: 'none' }}>
            {item.caretaker_name ?? 'Unknown caretaker'}
          </Link>
          {item.caretaker_phone && (
            <span className="small muted mono">{item.caretaker_phone}</span>
          )}
        </div>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? 'Less' : 'Details'}
        </button>
      </div>

      {expanded && (
        <div className="card stack-sm" style={{ background: 'var(--bg-sunken)' }}>
          {isDocument ? (
            <>
              <div className="row">
                <span className="small strong">Document type:</span>
                <span className="spacer" />
                <span className="small">{DOCUMENT_TYPE_LABELS[item.document_type!]}</span>
              </div>
              <div className="row">
                <span className="small strong">Storage URI:</span>
                <span className="spacer" />
                <span className="small mono" style={{ wordBreak: 'break-all' }}>{item.storage_uri}</span>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => void handleViewDocument()}
              >
                <IconEye size={14} />
                View document
              </button>
            </>
          ) : (
            <>
              {item.reference_name && (
                <div className="row">
                  <span className="small strong">Reference name:</span>
                  <span className="spacer" />
                  <span className="small">{item.reference_name}</span>
                </div>
              )}
              {item.reference_relation && (
                <div className="row">
                  <span className="small strong">Relation:</span>
                  <span className="spacer" />
                  <span className="small">{item.reference_relation}</span>
                </div>
              )}
              {item.reference_phone && (
                <div className="row">
                  <span className="small strong">Phone:</span>
                  <span className="spacer" />
                  <span className="small mono">{item.reference_phone}</span>
                </div>
              )}
            </>
          )}
          <div className="row">
            <span className="small strong">Caretaker ID:</span>
            <span className="spacer" />
            <span className="tiny mono">{item.caretaker_id}</span>
          </div>
        </div>
      )}

      {reviewAction.error && <ErrorNote error={reviewAction.error} />}

      <div className="row" style={{ gap: 8 }}>
        <button
          className="btn btn-sm"
          onClick={() => void reviewAction.run('cleared')}
          disabled={reviewAction.pending}
        >
          {reviewAction.pending ? <IconSpinner size={14} /> : <IconCheck size={14} />}
          Approve
        </button>
        <button
          className="btn btn-danger btn-sm"
          onClick={() => void reviewAction.run('failed')}
          disabled={reviewAction.pending}
        >
          {reviewAction.pending ? <IconSpinner size={14} /> : <IconX size={14} />}
          Reject
        </button>
      </div>
    </div>
  );
}
