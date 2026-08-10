import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAction, useAsync } from '../hooks/useAsync';
import { ErrorNote, EmptyState, Loading } from '../components/Feedback';
import { listManagedCaretakers, updateManagedCaretakerStatus } from '../lib/endpoints';
import type { CaretakerAdminAction, CaretakerManagementStatus, ManagedCaretaker } from '../lib/types';
import { IconCheck, IconEye, IconShield, IconSpinner, IconX } from '../components/Icons';

const filters: { value: CaretakerManagementStatus; label: string }[] = [
  { value: 'all', label: 'All caretakers' },
  { value: 'pending', label: 'Pending verification' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'inactive', label: 'Inactive' },
];

export function Caretakers() {
  const [status, setStatus] = useState<CaretakerManagementStatus>('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const fetcher = useCallback(() => listManagedCaretakers(status, search), [status, search]);
  const { data, loading, error, refetch } = useAsync(fetcher, [status, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  return (
    <div className="page stack-lg">
      <div className="stack stack-xs">
        <span className="eyebrow">Workforce operations</span>
        <h1>Caretaker management</h1>
        <p className="muted">Review profiles, verification state, experience, availability and account access.</p>
      </div>

      <div className="management-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Caretaker status">
          {filters.map((filter) => (
            <button
              key={filter.value}
              className={`filter-tab ${status === filter.value ? 'filter-tab-active' : ''}`}
              onClick={() => setStatus(filter.value)}
              role="tab"
              aria-selected={status === filter.value}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <input
          className="input management-search"
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search name, phone or email"
          aria-label="Search caretakers"
        />
      </div>

      {error && <ErrorNote error={error} onRetry={refetch} />}
      {loading && !data && <Loading label="Loading caretakers" />}
      {!loading && data?.length === 0 && (
        <div className="card">
          <EmptyState icon={<IconShield size={28} />} title="No caretakers found" description="Try another status or search." />
        </div>
      )}

      {data && data.length > 0 && (
        <div className="card card-flush table-scroll">
          <table className="management-table">
            <thead>
              <tr>
                <th>Caretaker</th>
                <th>Status</th>
                <th>Tier</th>
                <th>Experience</th>
                <th>Rating</th>
                <th>Jobs</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((caretaker) => (
                <CaretakerRow key={caretaker.id} caretaker={caretaker} onChanged={refetch} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CaretakerRow({ caretaker, onChanged }: { caretaker: ManagedCaretaker; onChanged: () => Promise<void> }) {
  const action = useAction(async (nextAction: CaretakerAdminAction) => {
    const prompt = actionPrompt(nextAction, caretaker.full_name);
    if (!window.confirm(prompt)) return;
    await updateManagedCaretakerStatus(caretaker.id, nextAction);
    await onChanged();
  });

  return (
    <tr>
      <td>
        <div className="row" style={{ gap: 10 }}>
          <span className="avatar">{initials(caretaker.full_name)}</span>
          <span className="stack stack-xs">
            <Link className="small strong" to={`/caretakers/${caretaker.id}`}>{caretaker.full_name || 'Unnamed caretaker'}</Link>
            <span className="tiny muted">{caretaker.phone_number}</span>
          </span>
        </div>
      </td>
      <td><StatusBadge status={caretaker.management_status} /></td>
      <td><span className="small">{humanize(caretaker.current_tier.replace(/tier_\d_/, ''))}</span></td>
      <td><span className="small">{caretaker.years_experience ?? 0} yrs</span></td>
      <td><span className="small">★ {Number(caretaker.overall_rating || 0).toFixed(1)}</span></td>
      <td><span className="small">{caretaker.completed_jobs}</span></td>
      <td>
        <div className="row row-wrap" style={{ gap: 6 }}>
          <Link className="btn btn-ghost btn-sm" to={`/caretakers/${caretaker.id}`}><IconEye size={14} /> View</Link>
          {caretaker.management_status === 'pending' && (
            <>
              <button className="btn btn-sm" disabled={action.pending} onClick={() => void action.run('approve')}>
                {action.pending ? <IconSpinner size={13} /> : <IconCheck size={13} />} Approve
              </button>
              <button className="btn btn-danger btn-sm" disabled={action.pending} onClick={() => void action.run('reject')}>
                <IconX size={13} /> Reject
              </button>
            </>
          )}
          {(caretaker.management_status === 'suspended' || caretaker.management_status === 'inactive') ? (
            <button className="btn btn-secondary btn-sm" disabled={action.pending} onClick={() => void action.run('reactivate')}>Reactivate</button>
          ) : (
            <button className="btn btn-secondary btn-sm" disabled={action.pending} onClick={() => void action.run('suspend')}>Suspend</button>
          )}
        </div>
        {action.error && <span className="tiny" style={{ color: 'var(--danger)' }}>{action.error.message}</span>}
      </td>
    </tr>
  );
}

function StatusBadge({ status }: { status: ManagedCaretaker['management_status'] }) {
  const className = status === 'approved' ? 'badge-success' : status === 'pending' ? 'badge-warning' : status === 'rejected' || status === 'suspended' ? 'badge-danger' : '';
  return <span className={`badge ${className}`}>{humanize(status)}</span>;
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
}

function humanize(value: string) {
  return value.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase());
}

function actionPrompt(action: CaretakerAdminAction, name: string) {
  if (action === 'approve') return `Approve all pending verification checks for ${name}?`;
  if (action === 'reject') return `Reject all pending verification checks for ${name}?`;
  if (action === 'suspend') return `Suspend ${name} and take them offline?`;
  if (action === 'mark_inactive') return `Mark ${name} inactive?`;
  return `Reactivate ${name}'s account?`;
}
