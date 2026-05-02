import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTIONS = ['todo', 'in-progress', 'done', 'overdue'];

function TaskModal({ task, projects, users, onClose, onSaved }) {
  const isEdit = !!task;
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    project_id: task?.project_id || '',
    assigned_to: task?.assigned_to || '',
    status: task?.status || 'todo',
    due_date: task?.due_date ? task.due_date.substring(0, 10) : ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const payload = { ...form, assigned_to: form.assigned_to || null, due_date: form.due_date || null };
      let res;
      if (isEdit) res = await api.patch(`/tasks/${task.id}`, payload);
      else res = await api.post('/tasks', payload);
      onSaved(res.data, isEdit);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save task');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: '520px' }} onClick={e => e.stopPropagation()}>
        <h3>{isEdit ? 'Edit Task' : 'Create New Task'}</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title *</label>
            <input placeholder="Task title" value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea rows={3} placeholder="Task details..." value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              style={{ resize: 'vertical' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label>Project *</label>
              <select value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })} required>
                <option value="">Select project</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Assign To</label>
              <select value={form.assigned_to} onChange={e => setForm({ ...form, assigned_to: e.target.value })}>
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Due Date</label>
              <input type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} />
            </div>
          </div>
          {error && <p className="error-msg">{error}</p>}
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px' }}>
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Saving...' : isEdit ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function StatusUpdateModal({ task, onClose, onUpdated }) {
  const [status, setStatus] = useState(task.status);
  const [loading, setLoading] = useState(false);

  const handleUpdate = async () => {
    setLoading(true);
    try {
      const res = await api.patch(`/tasks/${task.id}`, { status });
      onUpdated(res.data);
      onClose();
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: '360px' }} onClick={e => e.stopPropagation()}>
        <h3>Update Status</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '16px' }}>{task.title}</p>
        <div className="form-group">
          <label>New Status</label>
          <select value={status} onChange={e => setStatus(e.target.value)}>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px' }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleUpdate} disabled={loading}>
            {loading ? 'Updating...' : 'Update'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Tasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [statusTask, setStatusTask] = useState(null);
  const [filter, setFilter] = useState({ status: '', project_id: '' });

  useEffect(() => {
    const calls = [api.get('/tasks'), api.get('/projects')];
    if (user?.role === 'admin') calls.push(api.get('/users'));
    Promise.all(calls).then(([t, p, u]) => {
      setTasks(t.data);
      setProjects(p.data);
      if (u) setUsers(u.data);
    }).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this task?')) return;
    await api.delete(`/tasks/${id}`);
    setTasks(t => t.filter(x => x.id !== id));
  };

  const handleSaved = (saved, isEdit) => {
    if (isEdit) setTasks(t => t.map(x => x.id === saved.id ? { ...x, ...saved } : x));
    else setTasks(t => [saved, ...t]);
  };

  const handleStatusUpdated = (updated) => {
    setTasks(t => t.map(x => x.id === updated.id ? { ...x, ...updated } : x));
  };

  const filtered = tasks.filter(t => {
    if (filter.status && t.status !== filter.status) return false;
    if (filter.project_id && t.project_id !== parseInt(filter.project_id)) return false;
    return true;
  });

  return (
    <div style={{ padding: '32px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700 }}>Tasks</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>{filtered.length} task{filtered.length !== 1 ? 's' : ''}</p>
        </div>
        {user?.role === 'admin' && (
          <button className="btn-primary" onClick={() => setShowCreate(true)}>+ New Task</button>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
        <select value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}
          style={{ width: 'auto', minWidth: '150px' }}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filter.project_id} onChange={e => setFilter({ ...filter, project_id: e.target.value })}
          style={{ width: 'auto', minWidth: '180px' }}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {(filter.status || filter.project_id) && (
          <button className="btn-ghost" onClick={() => setFilter({ status: '', project_id: '' })}>Clear</button>
        )}
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '60px 0' }}>Loading tasks...</p>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
          <p style={{ fontSize: '18px' }}>No tasks found</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filtered.map(task => (
            <div key={task.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <span className={`badge badge-${task.status}`}>{task.status}</span>
                  <h3 style={{ fontSize: '15px', fontWeight: 600 }}>{task.title}</h3>
                </div>
                <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: 'var(--text-muted)' }}>
                  <span>📁 {task.project_name || 'Unknown'}</span>
                  {task.assignee_name && <span>👤 {task.assignee_name}</span>}
                  {task.due_date && <span>📅 {new Date(task.due_date).toLocaleDateString()}</span>}
                </div>
                {task.description && (
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '6px' }}>{task.description}</p>
                )}
              </div>
              <div style={{ display: 'flex', gap: '8px', marginLeft: '16px' }}>
                {user?.role === 'admin' ? (
                  <>
                    <button className="btn-ghost" onClick={() => setEditTask(task)}
                      style={{ padding: '6px 14px', fontSize: '13px' }}>Edit</button>
                    <button className="btn-danger" onClick={() => handleDelete(task.id)}
                      style={{ padding: '6px 14px', fontSize: '13px' }}>Delete</button>
                  </>
                ) : (
                  task.assigned_to === user?.id && (
                    <button className="btn-primary" onClick={() => setStatusTask(task)}
                      style={{ padding: '6px 14px', fontSize: '13px' }}>Update Status</button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <TaskModal projects={projects} users={users} onClose={() => setShowCreate(false)} onSaved={handleSaved} />
      )}
      {editTask && (
        <TaskModal task={editTask} projects={projects} users={users} onClose={() => setEditTask(null)} onSaved={handleSaved} />
      )}
      {statusTask && (
        <StatusUpdateModal task={statusTask} onClose={() => setStatusTask(null)} onUpdated={handleStatusUpdated} />
      )}
    </div>
  );
}
