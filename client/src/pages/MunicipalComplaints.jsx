import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, Check, ChevronRight, ClipboardList, Eye, FileText, LayoutDashboard,
  LogOut, MapPin, Search, ShieldCheck
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { REPORT_STATUSES } from '../components/StatusProgress.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { fetchAllReports, getApiError } from '../lib/api.js';

const statusTabs = [
  { label: 'All', value: 'All' },
  { label: 'Reported / Pending', value: 'Reported' },
  { label: 'Assigned', value: 'Assigned' },
  { label: 'In Progress', value: 'In Progress' },
  { label: 'Resolved', value: 'Resolved' }
];

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'A';
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function getEdit(report) {
  return {
    status: report.status,
    priority: report.priority || 'Medium',
    assignedTo: typeof report.assignedTo === 'object' ? report.assignedTo?._id || report.assignedTo?.id || '' : report.assignedTo || '',
    note: ''
  };
}

export default function MunicipalComplaints() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [edits, setEdits] = useState({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [savingId, setSavingId] = useState('');
  const [toast, setToast] = useState('');

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [reportList, assigneeResponse] = await Promise.all([
        fetchAllReports(),
        api.get('/auth/assignees')
      ]);
      setReports(reportList);
      setAssignees(assigneeResponse.data.assignees || []);
      setEdits(Object.fromEntries(reportList.map((report) => [report._id, getEdit(report)])));
    } catch (error) {
      setLoadError(getApiError(error, 'The complaint list could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadComplaints(); }, [loadComplaints]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredReports = useMemo(() => {
    const term = search.trim().toLowerCase();
    return reports.filter((report) => {
      const matchesStatus = statusFilter === 'All' || report.status === statusFilter;
      const matchesTrackingId = !term || report.trackingId?.toLowerCase().includes(term);
      return matchesStatus && matchesTrackingId;
    });
  }, [reports, search, statusFilter]);

  function updateEdit(reportId, key, value) {
    setEdits((current) => ({
      ...current,
      [reportId]: { ...(current[reportId] || {}), [key]: value }
    }));
  }

  async function saveReport(report) {
    const edit = edits[report._id] || getEdit(report);
    setSavingId(report._id);
    try {
      const { data } = await api.patch(`/reports/${report._id}/status`, {
        status: edit.status,
        priority: edit.priority,
        note: edit.note,
        assignedTo: edit.assignedTo || null
      });
      setReports((current) => current.map((item) => item._id === report._id ? data.report : item));
      setEdits((current) => ({ ...current, [report._id]: getEdit(data.report) }));
      try {
        const refreshedReports = await fetchAllReports();
        setReports(refreshedReports);
        setEdits(Object.fromEntries(refreshedReports.map((item) => [item._id, getEdit(item)])));
        setToast(`${report.trackingId} updated. The citizen's tracker now reflects this change.`);
      } catch (refreshError) {
        setToast(`${report.trackingId} was saved, but the complaint list could not be refreshed: ${getApiError(refreshError)}`);
      }
    } catch (error) {
      setToast(getApiError(error, 'Could not save this complaint update.'));
    } finally {
      setSavingId('');
    }
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="workspace admin-workspace">
      <aside className="sidebar admin-sidebar">
        <Link className="brand" to="/admin/complaints">
          <span className="brand-symbol"><Eye size={21} /></span><span>public<span>eye</span></span>
        </Link>
        <div className="admin-workspace-label"><span className="admin-workspace-dot" /> CITY OPERATIONS</div>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Admin dashboard">
          <Link className="sidebar-link" to="/admin"><LayoutDashboard size={17} /> Overview</Link>
          <Link className="sidebar-link active" to="/admin/complaints"><ClipboardList size={17} /> Complaints <span className="nav-count">{reports.length}</span></Link>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-help admin-sidebar-help">
          <span className="sidebar-help-icon"><ShieldCheck size={18} /></span>
          <strong>Updates are shared</strong>
          <p>Every status and public remark appears on the resident's issue tracker.</p>
        </div>
        <div className="sidebar-profile">
          <div className="avatar avatar-admin">{initials(user?.name)}</div>
          <div className="profile-copy"><strong>{user?.name}</strong><span>{user?.department || 'Municipal Admin'}</span></div>
          <button className="icon-button profile-logout" onClick={handleLogout} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="mobile-brand"><Link className="brand" to="/admin/complaints"><span className="brand-symbol"><Eye size={20} /></span><span>public<span>eye</span></span></Link></div>
          <div className="breadcrumb"><Link to="/admin">City operations</Link><ChevronRight size={14} /><strong>Complaints</strong></div>
          <span className="topbar-date"><span className="online-dot" /> Municipal grievance desk</span>
        </header>

        <div className="page-content admin-page municipal-page">
          <section className="admin-page-heading">
            <div>
              <span className="eyebrow"><span className="eyebrow-live-dot" /> CITIZEN REPORTS · LIVE QUEUE</span>
              <h1>Municipal issue resolution</h1>
              <p>Review citizen-submitted complaints and keep each resident informed.</p>
            </div>
            <button className="button button-outline" onClick={loadComplaints} type="button"><ArrowLeft size={15} /> Refresh reports</button>
          </section>

          {loadError && <div className="inline-message message-error admin-load-error" role="alert">{loadError} <button onClick={loadComplaints} type="button">Try again</button></div>}

          <section className="panel municipal-queue">
            <div className="panel-heading">
              <div><span className="eyebrow">TRACK, ASSIGN & RESOLVE</span><h2>Citizen complaints <span className="count-chip">{filteredReports.length}</span></h2><p>Search by tracking ID and choose a status to narrow the queue.</p></div>
            </div>
            <div className="queue-toolbar municipal-toolbar">
              <label className="queue-search"><Search size={16} /><input aria-label="Search by tracking ID" onChange={(event) => setSearch(event.target.value)} placeholder="Search tracking ID, e.g. PE-1001" value={search} /></label>
            </div>
            <div className="status-filter-tabs" role="tablist" aria-label="Filter complaints by status">
              {statusTabs.map((tab) => (
                <button
                  aria-selected={statusFilter === tab.value}
                  className={statusFilter === tab.value ? 'status-filter-tab status-filter-tab-active' : 'status-filter-tab'}
                  key={tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  role="tab"
                  type="button"
                >
                  {tab.label}
                  {tab.value !== 'All' && <span>{reports.filter((report) => report.status === tab.value).length}</span>}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="queue-empty"><span className="button-spinner" /> Loading citizen complaints…</div>
            ) : filteredReports.length ? (
              <div className="municipal-report-list">
                {filteredReports.map((report) => {
                  const edit = edits[report._id] || getEdit(report);
                  const coordinates = report.location ? `${report.location.lat}, ${report.location.lng}` : '';
                  const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(coordinates)}`;
                  return (
                    <article className="municipal-report-card" key={report._id}>
                      <div className="municipal-report-heading">
                        <div>
                          <span className="municipal-tracking-id">{report.trackingId}</span>
                          <h3>{report.title}</h3>
                        </div>
                        <div className="municipal-badges">
                          <span className="category-badge">{report.category}</span>
                          <span className={`status-pill status-${report.status?.toLowerCase().replaceAll(' ', '-')}`}><span className="status-dot" />{report.status}</span>
                        </div>
                      </div>
                      <div className="municipal-report-meta"><span>Submitted {formatDate(report.createdAt)}</span><span className={`priority-badge priority-${(report.priority || 'Medium').toLowerCase()}`}>{report.priority || 'Medium'} priority</span></div>
                      <div className="municipal-report-body">
                        <div className="municipal-citizen-details">
                          <span className="reporter-name"><span className="reporter-avatar">{initials(report.createdBy?.name)}</span>{report.createdBy?.name || 'Citizen'}</span>
                          <p>{report.description}</p>
                          {coordinates && <a className="map-coordinate-link" href={mapUrl} rel="noreferrer" target="_blank"><MapPin size={14} /> {coordinates} · View on Map</a>}
                        </div>
                        {report.photoUrl ? (
                          <a className="municipal-photo-link" href={report.photoUrl} rel="noreferrer" target="_blank" aria-label={`View full photo for ${report.trackingId}`}>
                            <img alt={`Citizen uploaded photo for ${report.title}`} loading="lazy" src={report.photoUrl} />
                            <span><FileText size={13} /> View photo</span>
                          </a>
                        ) : <div className="municipal-no-photo">No photo attached</div>}
                      </div>
                      <div className="municipal-action-panel">
                        <label className="field"><span>Update status</span><select onChange={(event) => updateEdit(report._id, 'status', event.target.value)} value={edit.status}>{REPORT_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
                        <label className="field"><span>Priority</span><select onChange={(event) => updateEdit(report._id, 'priority', event.target.value)} value={edit.priority}>{['Low', 'Medium', 'High'].map((priority) => <option key={priority}>{priority}</option>)}</select></label>
                        <label className="field"><span>Assign officer / department</span><select onChange={(event) => updateEdit(report._id, 'assignedTo', event.target.value)} value={edit.assignedTo}><option value="">Unassigned</option>{assignees.map((assignee) => <option key={assignee.id} value={assignee.id}>{assignee.department ? `${assignee.department} · ` : ''}{assignee.name}</option>)}</select></label>
                        <label className="field municipal-note-field"><span>Public resolution remark</span><textarea maxLength={1000} onChange={(event) => updateEdit(report._id, 'note', event.target.value)} placeholder="Write an update visible to the citizen…" rows={2} value={edit.note} /></label>
                        <button className="button button-primary municipal-save-button" disabled={savingId === report._id} onClick={() => saveReport(report)} type="button">
                          {savingId === report._id ? <span className="button-spinner" /> : <Check size={15} />}
                          {savingId === report._id ? 'Saving update…' : 'Save & Update Citizen Status'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="queue-empty queue-empty-large"><span className="empty-report-icon"><ClipboardList size={22} /></span><strong>No complaints found</strong><p>Try a different tracking ID or status filter.</p></div>
            )}
          </section>

          <footer className="page-footer"><Link to="/admin"><ArrowLeft size={13} /> Return to overview</Link><span>© {new Date().getFullYear()} PublicEye Operations</span><span>Community insight. Practical action.</span></footer>
        </div>
      </main>
      {toast && <div className={`municipal-toast ${toast.includes('updated.') ? 'municipal-toast-success' : ''}`} role="status">{toast}</div>}
    </div>
  );
}
