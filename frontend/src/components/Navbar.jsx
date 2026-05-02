import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => { logout(); navigate('/login'); };

  const navLinks = [
    { to: '/dashboard', label: '📊 Dashboard' },
    { to: '/projects', label: '📁 Projects' },
    { to: '/tasks', label: '✅ Tasks' },
  ];

  return (
    <nav style={{
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      padding: '0 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: '60px',
      position: 'sticky', top: 0, zIndex: 100
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
        <Link to="/dashboard" style={{ fontWeight: 700, fontSize: '18px', color: 'var(--accent)' }}>
          TaskFlow
        </Link>
        <div style={{ display: 'flex', gap: '4px' }}>
          {navLinks.map(link => (
            <Link key={link.to} to={link.to} style={{
              padding: '6px 14px',
              borderRadius: '8px',
              fontSize: '14px',
              color: location.pathname.startsWith(link.to) ? 'var(--accent)' : 'var(--text-muted)',
              background: location.pathname.startsWith(link.to) ? 'rgba(108,99,255,0.12)' : 'transparent',
              transition: 'all 0.2s'
            }}>{link.label}</Link>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          {user?.name} <span className={`badge badge-${user?.role}`}>{user?.role}</span>
        </span>
        <button className="btn-ghost" onClick={handleLogout} style={{ padding: '6px 14px' }}>Logout</button>
      </div>
    </nav>
  );
}
