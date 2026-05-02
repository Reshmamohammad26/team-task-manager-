import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

function AddMemberModal({ projectId, onClose, onAdded }) {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get(`/projects/${projectId}/available-users`).then(r => setUsers(r.data));
  }, [projectId]);

  const handleAdd = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      await api.post(`/projects/${projectId}/members`, { user_id: selected });
      const u = users.find(x => x.id === parseInt(selected));
      onAdded(u);
      onClose();
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3>Add Team Member</h3>
        <div className="form-group">
          <label>Select User</label>
          <select value={selected} onChange={e => setSelected(e.target.value)}>
            <option value="">-- Select a user --</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.name} ({u.email}) — {u.role}</option>
            ))}
          </select>
        </div>
        {users.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>All users are already members.</p>}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '16px' }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleAdd} disabled={!selected || loading}>
            {loading ? 'Adding...' : 'Add Member'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddMember, setShowAddMember] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get(`/projects/${id}`),
      api.get(`/tasks?project_id=${id}`)
    ]).then(([p, t]) => {
      setProject(p.data);
      setTasks(t.data);
    }).catch(() => navigate('/projects'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleRemoveMember = async (uid) => {
    if (!confirm('Remove this member?')) return;
    await api.delete(`/projects/${id}/members/${uid}`);
    setProject(p => ({ ...p, members: p.members.filter(m => m.id !== uid) }));
  };

  if (loading) return <div style={{ padding: '32px', color: 'var(--text-muted)' }}>Loading...</div>;
  if (!project) return null;

  const grouped = { todo: [], 'in-progress': [], done: [], overdue: [] };
  tasks.forEach(t => { if (grouped[t.status]) grouped[t.status].push(t); });

  return (
    <div style={{ padding: '32px', maxWidth: '1200px', margin: '0 auto' }}>
      <button onClick={() => navigate('/projects')} className="btn-ghost" style={{ marginBottom: '20px', fontSize: '13px' }}>
        ← Back to Projects
      </button>

      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700 }}>{project.name}</h1>
        {project.description && <p style={{ color: 'var(--text-muted)', marginTop: '6px' }}>{project.description}</p>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '24px', alignItems: 'flex-start' }}>
        {/* Task Columns */}
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>Tasks ({tasks.length})</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
            {Object.entries(grouped).map(([status, items]) => (
              <div key={status} className="card" style={{ minHeight: '100px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <span className={`badge badge-${status}`} style={{ fontSize: '13px' }}>{status}</span>
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{items.length}</span>
                </div>
                {items.map(task => (
                  <div key={task.id} style={{
                    background: 'var(--surface2)', borderRadius: '8px', padding: '10px', marginBottom: '8px',
                    border: '1px solid var(--border)'
                  }}>
                    <p style={{ fontSize: '13px', fontWeight: 500 }}>{task.title}</p>
                    {task.assignee_name && (
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>👤 {task.assignee_name}</p>
                    )}
                    {task.due_date && (
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        📅 {new Date(task.due_date).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                ))}
                {items.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>No tasks</p>}
              </div>
            ))}
          </div>
        </div>

        {/* Members Panel */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 600 }}>Members ({project.members?.length || 0})</h2>
            {user?.role === 'admin' && (
              <button className="btn-primary" onClick={() => setShowAddMember(true)}
                style={{ padding: '6px 12px', fontSize: '12px' }}>+ Add</button>
            )}
          </div>
          {project.members?.map(m => (
            <div key={m.id} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '10px 0', borderBottom: '1px solid var(--border)'
            }}>
              <div>
                <p style={{ fontSize: '14px', fontWeight: 500 }}>{m.name}</p>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{m.email}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className={`badge badge-${m.role}`}>{m.role}</span>
                {user?.role === 'admin' && m.id !== parseInt(user.id) && (
                  <button onClick={() => handleRemoveMember(m.id)}
                    style={{ background: 'none', color: 'var(--danger)', fontSize: '16px', cursor: 'pointer', border: 'none' }}>×</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showAddMember && (
        <AddMemberModal
          projectId={id}
          onClose={() => setShowAddMember(false)}
          onAdded={u => setProject(p => ({ ...p, members: [...p.members, u] }))}
        />
      )}
    </div>
  );
}
