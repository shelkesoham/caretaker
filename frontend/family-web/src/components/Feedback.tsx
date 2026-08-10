import type { ReactNode } from 'react';
import { ApiError } from '../lib/api';
import { IconAlert, IconSpinner } from './Icons';

/**
 * Renders an error the way the backend actually returns it.
 *
 * The global ValidationPipe returns `message` as a string[], and the
 * caretaker go-online gate returns a `missing_verifications` array. Both are
 * surfaced here rather than flattened into a generic toast — losing that
 * detail is what makes an API feel opaque.
 */
export function ErrorNote({ error, onRetry }: { error: Error | null; onRetry?: () => void }) {
  if (!error) return null;

  const api = error instanceof ApiError ? error : null;
  const validation = api?.validationMessages ?? [];
  const missing: string[] = api?.body?.missing_verifications ?? [];

  return (
    <div className="alert alert-error fade-in" role="alert">
      <IconAlert size={18} />
      <div className="stack stack-xs" style={{ flex: 1 }}>
        <span className="strong">{error.message}</span>

        {validation.length > 1 && (
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {validation.map((m) => (
              <li key={m} className="small">
                {m}
              </li>
            ))}
          </ul>
        )}

        {missing.length > 0 && (
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {missing.map((m) => (
              <li key={m} className="small">
                {m.replace(/_/g, ' ')}
              </li>
            ))}
          </ul>
        )}

        {onRetry && (
          <button className="btn btn-sm btn-secondary" onClick={onRetry} style={{ alignSelf: 'flex-start', marginTop: 4 }}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="row" style={{ color: 'var(--text-muted)', padding: '24px 0' }}>
      <IconSpinner size={18} />
      <span className="small">{label}…</span>
    </div>
  );
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="card stack stack-sm" aria-hidden>
      <div className="skeleton" style={{ height: 20, width: '45%' }} />
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 13, width: `${90 - i * 15}%` }} />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div
      className="stack stack-sm"
      style={{ alignItems: 'center', textAlign: 'center', padding: '48px 24px' }}
    >
      {icon && (
        <div
          className="scale-in"
          style={{
            width: 64,
            height: 64,
            borderRadius: 'var(--radius-lg)',
            background: 'linear-gradient(135deg, var(--primary-soft) 0%, var(--bg-sunken) 100%)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--primary)',
            marginBottom: 4,
            boxShadow: '0 4px 16px rgba(15, 100, 102, 0.1)',
          }}
        >
          {icon}
        </div>
      )}
      <h3>{title}</h3>
      {description && (
        <p className="muted small" style={{ maxWidth: 380 }}>
          {description}
        </p>
      )}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}
