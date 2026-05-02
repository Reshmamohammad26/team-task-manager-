import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const StatCard = ({ label, value, color, icon }) => (
  <div className="card" style={{ borderLeft: `4px solid ${color}` }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{label}</p>
        <p style={{ fontSize: '32px', fontWeight: 700, marginTop: '4px' }}>{value}</p>
      </div>
      <span style={{ fontSize: '32px' }}>{icon}</span>
    </div>
  </div>
);

const statusColor = { todo: '#94a3b8', 'in-progress': '#60a5fa', done: '#4ade80', overdue: '#f87171' };

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '40px', marginBottom: '12px' }}>⏳</div>
        <p style={{ color: 'var(--text-muted)' }}>Loading dashboard...</p>
      </div>
    </div>
  );

  const byStatus = {};
  (data?.tasks_by_status || []).forEach(s => { byStatus[s.status] = parseInt(s.count); });

  return (
    <div style={{ padding: '32px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700 }}>Welcome back, {user?.name} 👋</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Here's what's happening with your projects.</p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        <StatCard label="Total Projects" value={data?.total_projects || 0} color="var(--accent)" icon="📁" />
        <StatCard label="Total Tasks" value={data?.total_tasks || 0} color="var(--info)" icon="✅" />
        {user?.role === 'admin' && <StatCard label="Team Members" value={data?.total_members || 0} color="var(--success)" icon="👥" />}
        <StatCard label="Overdue Tasks" value={data?.overdue_tasks || 0} color="var(--danger)" icon="⚠️" />
      </div>

      {/* Status Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '32px' }}>
        <div className="card">
          <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '20px' }}>Task Status Overview</h3>
          {['todo', 'in-progress', 'done', 'overdue'].map(s => (
            <div key={s} style={{ marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px' }}>
                <span style={{ textTransform: 'capitalize', color: 'var(--text-muted)' }}>{s}</span>
                <span style={{ fontWeight: 600, color: statusColor[s] }}>{byStatus[s] || 0}</span>
              </div>
              <div style={{ height: '6px', background: 'var(--surface2)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${data?.total_tasks > 0 ? ((byStatus[s] || 0) / data.total_tasks) * 100 : 0}%`,
                  background: statusColor[s],
                  borderRadius: '3px',
                  transition: 'width 0.5s ease'
                }} />
              </div>
            </div>
          ))}
        </div>

        {/* Recent / My Tasks */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600 }}>
              {user?.role === 'admin' ? 'Recent Tasks' : 'My Tasks'}
            </h3>
            <Link to="/tasks" style={{ fontSize: '13px', color: 'var(--accent)' }}>View all →</Link>
          </div>
          {(user?.role === 'admin' ? data?.recent_tasks : data?.my_tasks)?.slice(0, 5).map(task => (
            <div key={task.id} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '10px 0', borderBottom: '1px solid var(--border)'
            }}>
              <div>
                <p style={{ fontSize: '14px', fontWeight: 500 }}>{task.title}</p>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{task.project_name}</p>
              </div>
              <span className={`badge badge-${task.status}`}>{task.status}</span>
            </div>
          ))}
          {!(user?.role === 'admin' ? data?.recent_tasks : data?.my_tasks)?.length && (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', textAlign: 'center', padding: '20px 0' }}>No tasks yet</p>
          )}
        </div>
      </div>

      {/* My Projects (member view) */}
      {user?.role === 'member' && data?.my_projects?.length > 0 && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600 }}>My Projects</h3>
            <Link to="/projects" style={{ fontSize: '13px', color: 'var(--accent)' }}>View all →</Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
            {data.my_projects.map(p => (
              <Link key={p.id} to={`/projects/${p.id}`}>
                <div style={{
                  background: 'var(--surface2)', borderRadius: '8px', padding: '14px',
                  border: '1px solid var(--border)', cursor: 'pointer', transition: 'border-color 0.2s'
                }}>
                  <p style={{ fontWeight: 600, fontSize: '14px' }}>{p.name}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '4px' }}>{p.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
