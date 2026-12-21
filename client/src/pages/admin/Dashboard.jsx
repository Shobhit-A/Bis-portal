import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import api from '../../lib/axios';
import toast from 'react-hot-toast';
import { Users, FileText, LogOut, Plus, Eye, EyeOff, Download, Trash2, Key, X, Loader2, Check, UserCheck, SlidersHorizontal, ExternalLink, RefreshCw, Mail, Search } from 'lucide-react';
import { FORM_TYPES } from '../../lib/constants';

const FORM_TYPE_LABELS = { ISI_RENEWAL: 'ISI Renewal' };
// Blank copies of each form's Excel export; keys and file names as in server/src/services/excelTemplates.js
// [key, title, example products] — the PESO examples follow CATEGORY_HELP in portal/peso/ApplicationDetails.jsx
const EXCEL_TEMPLATES = [['FMCS', 'FMCS'], ['ISI', 'ISI'], ['ISI_RENEWAL', 'ISI Renewal'], ['CRS', 'CRS'], ['WPC', 'WPC'],
  ['PESO_EX', 'PESO Ex Electrical', 'Flameproof cameras / CCTV, motors, lights, junction boxes, panels, sensors'],
  ['PESO_GAS', 'PESO Gas Valves & Regulators', 'Cylinder valves, gas and LPG regulators'],
  ['PESO_CYLINDERS', 'PESO Gas Cylinder Manufacture', 'Making LPG, CNG, oxygen, CO₂ and other gas cylinders'],
  ['PESO_IMPORT', 'PESO Gas Cylinder Import', 'Importing cylinders, valves or LPG regulators made abroad'],
  ['PESO_SMPV', 'PESO SMPV Storage Licence', 'Storing gas at your site in fixed tanks']];

// Other Absolute Veritas platforms admin can jump to in one click. Add more entries
// here as new platforms come online — the sidebar renders this list automatically.
const EXTERNAL_PLATFORMS = [
  { key: 'renewals', label: 'Client Renewals Tracker', url: 'https://automation-eight-sigma.vercel.app/', icon: RefreshCw },
  { key: 'brevo', label: 'Brevo', url: 'https://app.brevo.com', icon: Mail },
];

function StatusBadge({ status }) {
  if (status === 'SUBMITTED') return <span className="badge-submitted">Submitted</span>;
  if (status === 'IN_PROGRESS') return <span className="badge-progress">In Progress</span>;
  return <span className="badge-notstarted">Not Started</span>;
}

function FormsBadges({ allowedForms }) {
  if (!allowedForms || allowedForms.length === 0) {
    return <span className="text-[10px] text-gray-400">No forms enabled</span>;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {allowedForms.map(f => (
        <span key={f} className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">{FORM_TYPE_LABELS[f] || f}</span>
      ))}
    </div>
  );
}

function ManageFormsModal({ user, onClose, onSaved }) {
  const [selected, setSelected] = useState(user.allowedForms || []);
  const [loading, setLoading] = useState(false);

  const toggle = (f) => setSelected(prev => prev.includes(f) ? prev.filter(x => x !== f) : [...prev, f]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await api.patch(`/admin/users/${user.id}/forms`, { allowedForms: selected });
      toast.success(`Form access updated for ${user.username}`);
      onSaved(res.data.allowedForms);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update form access');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-sm shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-semibold text-gray-900">Manage Forms — {user.username}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="p-6 space-y-3">
          <p className="text-xs text-gray-500">Choose which form types this client can see and fill out.</p>
          {FORM_TYPES.map(f => (
            <label key={f} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" checked={selected.includes(f)} onChange={() => toggle(f)} />
              {FORM_TYPE_LABELS[f] || f}
            </label>
          ))}
          <div className="flex gap-3 pt-2">
            <button onClick={handleSave} className="btn-primary flex-1" disabled={loading}>
              {loading ? 'Saving...' : 'Save'}
            </button>
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateUserModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/admin/users', form);
      toast.success(`Account created for ${res.data.username}`);
      onCreated(res.data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-semibold text-gray-900">Create Client Account</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="label">Username <span className="required">*</span></label>
            <input className="input" placeholder="e.g. companyname_2025" value={form.username}
              onChange={e => setForm(p => ({ ...p, username: e.target.value }))} required minLength={3} />
            <p className="text-xs text-gray-400 mt-1">Client will use this to log in</p>
          </div>
          <div>
            <label className="label">Password <span className="required">*</span></label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} className="input pr-10" placeholder="Set a strong password"
                value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required minLength={6} />
              <button type="button" onClick={() => setShowPassword(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                tabIndex={-1} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1" disabled={loading}>
              {loading ? 'Creating...' : 'Create Account'}
            </button>
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ResetPasswordModal({ user, onClose }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.patch(`/admin/users/${user.id}/password`, { password });
      toast.success('Password reset successfully');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-sm shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-semibold text-gray-900">Reset Password — {user.username}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="label">New Password <span className="required">*</span></label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} className="input pr-10" placeholder="Enter new password"
                value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
              <button type="button" onClick={() => setShowPassword(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                tabIndex={-1} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [resetUser, setResetUser] = useState(null);
  const [manageFormsUser, setManageFormsUser] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadingDocsId, setDownloadingDocsId] = useState(null);

  useEffect(() => {
    api.get('/admin/users')
      .then(res => setUsers(res.data))
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id, username) => {
    if (!window.confirm(`Delete account "${username}"? This will delete all their form data and documents.`)) return;
    try {
      await api.delete(`/admin/users/${id}`);
      setUsers(prev => prev.filter(u => u.id !== id));
      toast.success('Account deleted');
    } catch { toast.error('Delete failed'); }
  };

  const [approvingId, setApprovingId] = useState(null);
  const [search, setSearch] = useState('');

  const handleApprove = async (id, username) => {
    setApprovingId(id);
    try {
      await api.patch(`/admin/users/${id}/approve`);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, approved: true } : u));
      toast.success(`${username} approved`);
    } catch { toast.error('Approval failed'); }
    finally { setApprovingId(null); }
  };

  const handleReject = async (id, username) => {
    if (!window.confirm(`Reject registration for "${username}"? This deletes their pending account.`)) return;
    try {
      await api.delete(`/admin/users/${id}`);
      setUsers(prev => prev.filter(u => u.id !== id));
      toast.success('Registration rejected');
    } catch { toast.error('Rejection failed'); }
  };

  const handleDownloadExcel = async (submissionId, username) => {
    setDownloadingId(submissionId);
    try {
      const res = await api.get(`/admin/submissions/${submissionId}/excel`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a'); a.href = url; a.download = `${username}_BIS_Form.xlsx`; a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      if (err.response?.status === 501) {
        const text = await err.response.data.text();
        toast.error(JSON.parse(text).error);
      } else {
        toast.error('Download failed');
      }
    }
    finally { setDownloadingId(null); }
  };

  const [downloadingTemplate, setDownloadingTemplate] = useState(null);
  const handleDownloadTemplate = async (key, title) => {
    setDownloadingTemplate(key);
    try {
      const res = await api.get(`/admin/excel-templates/${key}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a'); a.href = url; a.download = `${title.replace(/[^A-Za-z0-9]+/g, '_')}_Blank_Template.xlsx`; a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Template download failed');
    } finally {
      setDownloadingTemplate(null);
    }
  };

  const handleDownloadDocs = async (submissionId, username) => {
    setDownloadingDocsId(submissionId);
    try {
      const res = await api.get(`/admin/submissions/${submissionId}/docs`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a'); a.href = url; a.download = `${username}_documents.zip`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Download failed'); }
    finally { setDownloadingDocsId(null); }
  };

  const pendingUsers = users.filter(u => !u.approved);
  const approvedUsers = users.filter(u => u.approved);

  const allSubmissions = approvedUsers.flatMap(u => u.submissions || []);
  const stats = {
    total: approvedUsers.length,
    submitted: allSubmissions.filter(s => s.status === 'SUBMITTED').length,
    inProgress: allSubmissions.filter(s => s.status === 'IN_PROGRESS').length,
    notStarted: allSubmissions.filter(s => s.status === 'NOT_STARTED').length,
  };

  // One row per form; clients with zero forms still get one row so their
  // account remains visible/manageable (reset password, delete).
  const allRows = approvedUsers.flatMap(u =>
    u.submissions && u.submissions.length > 0
      ? u.submissions.map((s, i) => ({ ...s, userId: u.id, username: u.username, accountCreatedAt: u.createdAt, allowedForms: u.allowedForms, isFirstRowForUser: i === 0 }))
      : [{ id: null, label: null, status: null, updatedAt: null, userId: u.id, username: u.username, accountCreatedAt: u.createdAt, allowedForms: u.allowedForms, isFirstRowForUser: true }]
  );
  // Search by username, form name or form type
  const q = search.trim().toLowerCase();
  const rows = (q ? allRows.filter(r => [r.username, r.label, r.formType].some(v => (v || '').toLowerCase().includes(q))) : allRows)
    // The account badges and actions sit on a client's first shown row
    .map((r, i, shown) => ({ ...r, isFirstRowForUser: shown.findIndex(x => x.userId === r.userId) === i }));

  return (
    <div className="min-h-screen bg-surface flex">
      <aside className="w-56 bg-primary shrink-0 flex flex-col py-6 px-3 gap-1">
        <div className="px-3 mb-6">
          <div className="bg-white rounded-lg px-3 py-2.5">
            <img src="/logo.png" alt="Absolute Veritas" className="w-full h-auto" />
          </div>
        </div>
        <div className="text-[10px] font-semibold text-white/40 uppercase tracking-wide px-3 mb-1">Platforms</div>
        {EXTERNAL_PLATFORMS.map(p => (
          <a key={p.key} href={p.url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors">
            <p.icon size={18} className="shrink-0" />
            <span className="flex-1">{p.label}</span>
            <ExternalLink size={13} className="opacity-50 shrink-0" />
          </a>
        ))}
      </aside>

      <div className="flex-1 min-w-0">
        <nav className="bg-white border-b border-border shadow-sm px-6 py-3 flex items-center justify-between">
          <span className="text-gray-900 font-semibold text-sm">Absolute Veritas Form Submission · Admin</span>
          <div className="flex items-center gap-4">
            <span className="text-gray-400 text-xs">{user?.email || user?.username}</span>
            <button onClick={() => { logout(); navigate('/login'); }} className="text-gray-500 hover:text-primary flex items-center gap-1.5 text-xs">
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Clients', value: stats.total, color: 'text-primary' },
            { label: 'Submitted', value: stats.submitted, color: 'text-green-600' },
            { label: 'In Progress', value: stats.inProgress, color: 'text-yellow-600' },
            { label: 'Not Started', value: stats.notStarted, color: 'text-gray-500' },
          ].map(s => (
            <div key={s.label} className="card p-4">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>


        {pendingUsers.length > 0 && (
          <div className="mb-8">
            <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-3">
              <UserCheck size={16} className="text-yellow-600" /> Pending Approvals ({pendingUsers.length})
            </h2>
            <div className="card overflow-hidden border-yellow-200">
              <div className="divide-y divide-border">
                {pendingUsers.map(u => (
                  <div key={u.id} className="flex items-center justify-between px-4 py-3 bg-yellow-50/50">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{u.username}</div>
                      <div className="text-xs text-gray-500">{u.email} · registered {new Date(u.createdAt).toLocaleDateString('en-IN')}</div>
                      <div className="mt-1"><FormsBadges allowedForms={u.allowedForms} /></div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setManageFormsUser(u)}
                        className="p-1.5 text-gray-400 hover:text-primary rounded hover:bg-blue-50" title="Manage forms">
                        <SlidersHorizontal size={15} />
                      </button>
                      <button onClick={() => handleApprove(u.id, u.username)} disabled={approvingId === u.id}
                        className="btn-primary bg-green-600 hover:bg-green-700 flex items-center gap-1.5 px-3 py-1.5 text-xs disabled:opacity-60">
                        {approvingId === u.id ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Approve
                      </button>
                      <button onClick={() => handleReject(u.id, u.username)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50" title="Reject">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mb-4">
          <h1 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Users size={18} className="text-primary" /> Client Accounts
          </h1>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search client, form or type"
                className="input pl-9 w-72" />
            </div>
            <details className="relative">
              <summary className="btn-secondary flex items-center gap-2 cursor-pointer list-none">
                <FileText size={15} /> Excel Templates
              </summary>
              <div className="absolute right-0 mt-1 w-80 bg-white border border-border rounded-lg shadow-lg z-20 py-1">
                <div className="px-3 py-1.5 text-[11px] text-gray-400">Blank copy of each form's Excel download</div>
                {EXCEL_TEMPLATES.map(([key, title, examples]) => (
                  <button key={key} onClick={() => handleDownloadTemplate(key, title)} disabled={downloadingTemplate === key}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm text-left text-gray-700 hover:bg-blue-50 disabled:opacity-60">
                    <span>{title}{examples && <span className="block text-[11px] text-gray-400 leading-snug">{examples}</span>}</span>
                    {downloadingTemplate === key ? <Loader2 size={14} className="animate-spin shrink-0" /> : <Download size={14} className="text-gray-400 shrink-0" />}
                  </button>
                ))}
              </div>
            </details>
            <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
              <Plus size={15} /> New Account
            </button>
          </div>
        </div>

        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-border">
                <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase tracking-wide">Username</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase tracking-wide">Last Updated</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase tracking-wide">Created</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600 text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400 text-sm">Loading...</td></tr>
              ) : approvedUsers.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400 text-sm">No client accounts yet. Create one to get started.</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400 text-sm">No client or form matches "{search}".</td></tr>
              ) : rows.map((row, i) => (
                <tr key={row.id || `${row.userId}-empty`} className={`border-b border-border last:border-0 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {row.username}
                    {row.label && <span className="text-gray-400 font-normal"> — {row.label}</span>}
                    {row.formType && (
                      <span className={`ml-2 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                        row.formType === 'ISI' ? 'bg-purple-100 text-purple-700' :
                        row.formType === 'CRS' ? 'bg-amber-100 text-amber-700' :
                        row.formType === 'WPC' ? 'bg-teal-100 text-teal-700' :
                        row.formType === 'ISI_RENEWAL' ? 'bg-rose-100 text-rose-700' :
                        row.formType === 'PESO' ? 'bg-orange-100 text-orange-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {FORM_TYPE_LABELS[row.formType] || row.formType}
                      </span>
                    )}
                    {row.isFirstRowForUser && <div className="mt-1"><FormsBadges allowedForms={row.allowedForms} /></div>}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {row.updatedAt ? new Date(row.updatedAt).toLocaleDateString('en-IN') : '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {new Date(row.accountCreatedAt).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {row.id && (
                        <>
                          <button onClick={() => navigate(`/admin/submissions/${row.id}`)}
                            className="p-1.5 text-gray-400 hover:text-primary rounded hover:bg-blue-50" title="View form">
                            <Eye size={15} />
                          </button>
                          <button onClick={() => handleDownloadExcel(row.id, `${row.username}_${row.label}`)}
                            disabled={downloadingId === row.id}
                            className="p-1.5 text-gray-400 hover:text-green-600 rounded hover:bg-green-50 disabled:opacity-60" title="Download Excel">
                            {downloadingId === row.id
                              ? <Loader2 size={15} className="animate-spin" />
                              : <FileText size={15} />}
                          </button>
                          <button onClick={() => handleDownloadDocs(row.id, `${row.username}_${row.label}`)}
                            disabled={downloadingDocsId === row.id}
                            className="p-1.5 text-gray-400 hover:text-blue-600 rounded hover:bg-blue-50 disabled:opacity-60" title="Download Documents ZIP">
                            {downloadingDocsId === row.id
                              ? <Loader2 size={15} className="animate-spin" />
                              : <Download size={15} />}
                          </button>
                        </>
                      )}
                      {row.isFirstRowForUser && (
                        <button onClick={() => setManageFormsUser({ id: row.userId, username: row.username, allowedForms: row.allowedForms })}
                          className="p-1.5 text-gray-400 hover:text-primary rounded hover:bg-blue-50" title="Manage forms">
                          <SlidersHorizontal size={15} />
                        </button>
                      )}
                      <button onClick={() => setResetUser({ id: row.userId, username: row.username })}
                        className="p-1.5 text-gray-400 hover:text-yellow-600 rounded hover:bg-yellow-50" title="Reset password">
                        <Key size={15} />
                      </button>
                      <button onClick={() => handleDelete(row.userId, row.username)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50" title="Delete account">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </div>

      {showCreate && <CreateUserModal onClose={() => setShowCreate(false)} onCreated={u => setUsers(prev => [{ ...u, submissions: [] }, ...prev])} />}
      {resetUser && <ResetPasswordModal user={resetUser} onClose={() => setResetUser(null)} />}
      {manageFormsUser && (
        <ManageFormsModal user={manageFormsUser} onClose={() => setManageFormsUser(null)}
          onSaved={allowedForms => setUsers(prev => prev.map(u => u.id === manageFormsUser.id ? { ...u, allowedForms } : u))} />
      )}
    </div>
  );
}
