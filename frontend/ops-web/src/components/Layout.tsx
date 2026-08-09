import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { IconList, IconLogout, IconShield } from './Icons';

const NAV = [
  { to: '/', label: 'Queue', icon: <IconList size={17} />, end: true },
];

export function Layout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          height: 'var(--header-height)',
          borderBottom: '1px solid var(--border)',
          background: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(10px)',
          position: 'sticky',
          top: 0,
          zIndex: 500,
        }}
      >
        <div
          className="row-between"
          style={{ maxWidth: 1120, margin: '0 auto', padding: '0 24px', height: '100%' }}
        >
          <NavLink to="/" className="row" style={{ gap: 9, textDecoration: 'none' }}>
            <span style={{
              width: 32, height: 32, borderRadius: 9,
              background: 'var(--primary)', color: '#fff',
              display: 'grid', placeItems: 'center',
            }}>
              <IconShield size={17} />
            </span>
            <span style={{ fontWeight: 700, fontSize: '1.06rem', color: 'var(--text)' }}>
              CareLink Ops
            </span>
          </NavLink>

          <nav className="row" style={{ gap: 4 }}>
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className="row"
                style={({ isActive }) => ({
                  gap: 7, padding: '8px 14px',
                  borderRadius: 'var(--radius-full)', fontSize: '0.9rem',
                  fontWeight: 600, textDecoration: 'none',
                  color: isActive ? 'var(--primary)' : 'var(--text-muted)',
                  background: isActive ? 'var(--primary-soft)' : 'transparent',
                })}
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}

            <button className="btn btn-ghost" onClick={handleLogout} title="Sign out" aria-label="Sign out">
              <IconLogout size={17} />
            </button>
          </nav>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
    </div>
  );
}
