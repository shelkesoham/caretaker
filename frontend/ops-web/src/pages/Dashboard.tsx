import { Link } from 'react-router-dom';
import { useAsync } from '../hooks/useAsync';
import { ErrorNote, Loading } from '../components/Feedback';
import { getDashboard } from '../lib/endpoints';
import { formatRelative } from '../lib/format';
import type { DashboardData } from '../lib/types';
import { IconCheck, IconClock, IconList, IconShield, IconUser } from '../components/Icons';

const number = new Intl.NumberFormat('en-IN');

export function Dashboard() {
  const { data, loading, error, refetch } = useAsync(getDashboard, []);

  if (loading && !data) return <div className="page"><Loading label="Loading dashboard" /></div>;
  if (error && !data) return <div className="page"><ErrorNote error={error} onRetry={refetch} /></div>;
  if (!data) return null;

  const metrics = [
    ['Total users', data.counts.total_users, <IconUser key="users" size={18} />],
    ['Total caretakers', data.counts.total_caretakers, <IconShield key="caretakers" size={18} />],
    ['Pending verification', data.counts.pending_verification, <IconClock key="pending" size={18} />],
    ['Approved caretakers', data.counts.approved_caretakers, <IconCheck key="approved" size={18} />],
    ['Rejected caretakers', data.counts.rejected_caretakers, <IconList key="rejected" size={18} />],
    ['Active bookings', data.counts.active_bookings, <IconClock key="active" size={18} />],
    ['Completed bookings', data.counts.completed_bookings, <IconCheck key="completed" size={18} />],
    ['Cancelled bookings', data.counts.cancelled_bookings, <IconList key="cancelled" size={18} />],
  ] as const;

  return (
    <div className="page stack-lg">
      <div className="row-between dashboard-heading">
        <div className="stack stack-xs">
          <span className="eyebrow">Operations overview</span>
          <h1>Admin dashboard</h1>
          <p className="muted">Live values from CareLink's operational database.</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => void refetch()}>
          <IconClock size={15} /> Refresh
        </button>
      </div>

      {error && <ErrorNote error={error} onRetry={refetch} />}

      <section className="metric-grid" aria-label="Key metrics">
        {metrics.map(([label, value, icon]) => (
          <article className="card metric-card" key={label}>
            <div className="metric-icon">{icon}</div>
            <span className="small muted">{label}</span>
            <strong className="metric-value">{number.format(value)}</strong>
          </article>
        ))}
      </section>

      <section className="card stack-md">
        <div className="row-between">
          <div>
            <h2>Bookings overview</h2>
            <p className="small muted">Daily bookings over the last 14 days</p>
          </div>
          <span className="badge badge-primary">Live</span>
        </div>
        <BookingTrend data={data.booking_trend} />
      </section>

      <section className="dashboard-columns">
        <div className="card stack-md">
          <div className="row-between">
            <h2>Recent registrations</h2>
            <Link className="small strong" to="/caretakers">View all</Link>
          </div>
          <div className="stack stack-xs">
            {data.recent_registrations.map((item) => (
              <Link className="activity-row" to={`/caretakers/${item.id}`} key={item.id}>
                <span className="avatar">{initials(item.full_name)}</span>
                <span className="stack stack-xs activity-main">
                  <span className="small strong">{item.full_name || 'Unnamed caretaker'}</span>
                  <span className="tiny muted">{item.phone_number}</span>
                </span>
                <span className={`badge ${item.is_verified ? 'badge-success' : 'badge-warning'}`}>
                  {item.is_verified ? 'Approved' : 'Pending'}
                </span>
              </Link>
            ))}
            {data.recent_registrations.length === 0 && <p className="small muted">No registrations yet.</p>}
          </div>
        </div>

        <div className="card stack-md">
          <div className="row-between">
            <h2>Recent bookings</h2>
            <span className="small muted">Newest first</span>
          </div>
          <div className="stack stack-xs">
            {data.recent_bookings.map((item) => (
              <div className="activity-row" key={item.id}>
                <span className="booking-mark"><IconList size={15} /></span>
                <span className="stack stack-xs activity-main">
                  <span className="small strong">{item.care_recipient_name || `Booking ${item.id.slice(0, 8)}`}</span>
                  <span className="tiny muted">
                    {item.caretaker_name || 'Awaiting caretaker'} · {formatRelative(item.created_at)}
                  </span>
                </span>
                <span className="badge">{humanize(item.status)}</span>
              </div>
            ))}
            {data.recent_bookings.length === 0 && <p className="small muted">No bookings yet.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}

function BookingTrend({ data }: { data: DashboardData['booking_trend'] }) {
  const width = 900;
  const height = 260;
  const padX = 34;
  const padTop = 18;
  const padBottom = 42;
  const max = Math.max(1, ...data.map((point) => point.bookings));
  const plotHeight = height - padTop - padBottom;
  const x = (index: number) => padX + (index * (width - padX * 2)) / Math.max(1, data.length - 1);
  const y = (value: number) => padTop + plotHeight - (value / max) * plotHeight;
  const points = data.map((point, index) => `${x(index)},${y(point.bookings)}`).join(' ');
  const area = `${padX},${padTop + plotHeight} ${points} ${x(data.length - 1)},${padTop + plotHeight}`;

  return (
    <div className="chart-wrap">
      <svg className="booking-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Bookings per day for the last 14 days">
        <title>Bookings over the last 14 days</title>
        {[0, 0.5, 1].map((ratio) => (
          <g key={ratio}>
            <line x1={padX} y1={y(max * ratio)} x2={width - padX} y2={y(max * ratio)} className="chart-grid" />
            <text x={padX - 8} y={y(max * ratio) + 4} textAnchor="end" className="chart-label">
              {Math.round(max * ratio)}
            </text>
          </g>
        ))}
        <polygon points={area} className="chart-area" />
        <polyline points={points} className="chart-line" />
        {data.map((point, index) => (
          <g key={point.date}>
            <circle cx={x(index)} cy={y(point.bookings)} r="4" className="chart-point">
              <title>{new Date(point.date).toLocaleDateString('en-IN')}: {point.bookings} bookings</title>
            </circle>
            {(index === 0 || index === data.length - 1 || index % 3 === 0) && (
              <text x={x(index)} y={height - 12} textAnchor="middle" className="chart-label">
                {new Date(point.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
}

function humanize(value: string) {
  return value.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase());
}
