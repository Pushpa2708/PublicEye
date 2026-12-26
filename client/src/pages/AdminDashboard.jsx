import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowRight, Bell, Check, ChevronRight,
  ClipboardCheck, FileText, Flame, LayoutDashboard, LogOut, MapPinned, Search,
  ShieldCheck, Users, Wrench, X
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { REPORT_STATUSES } from '../components/StatusProgress.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { fetchAllReports, getApiError } from '../lib/api.js';

const categoryColors = ['#54a995', '#e7aa5d', '#7696c6', '#d57f76', '#9889c1', '#829a74'];

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'A';
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Time unavailable' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function getEdit(report) {
  return {
    status: report.status,
    priority: report.priority || 'Medium',
    assignedTo: typeof report.assignedTo === 'object' ? report.assignedTo?._id || report.assignedTo?.id || '' : report.assignedTo || '',
    note: ''
  };
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [reports, setReports] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All categories');
  const [priorityFilter, setPriorityFilter] = useState('All priorities');
  const [selectedReport, setSelectedReport] = useState(null);
  const [toast, setToast] = useState('');
  const [savingId, setSavingId] = useState('');
  const [rowFeedback, setRowFeedback] = useState({});

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [analyticsResponse, reportList, assigneeResponse] = await Promise.all([
        api.get('/analytics'),
        fetchAllReports(),
        api.get('/auth/assignees')
      ]);
      setAnalytics(analyticsResponse.data);
      setReports(reportList);
      setAssignees(assigneeResponse.data.assignees || []);
      setEdits(Object.fromEntries(reportList.map((report) => [report._id, getEdit(report)])));
    } catch (error) {
      setLoadError(getApiError(error, 'The dashboard could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredReports = useMemo(() => {
    const term = search.trim().toLowerCase();
    return reports.filter((report) => {
      const matchesStatus = statusFilter === 'All' || report.status === statusFilter;
      const matchesCategory = categoryFilter === 'All categories' || report.category === categoryFilter;
      const matchesPriority = priorityFilter === 'All priorities' || (report.priority || 'Medium') === priorityFilter;
      const matchesSearch = !term || [
        report.title,
        report.description,
        report.trackingId,
        report.category,
        report.location?.address,
        report.createdBy?.name
      ].some((value) => String(value || '').toLowerCase().includes(term));
      return matchesStatus && matchesCategory && matchesPriority && matchesSearch;
    });
  }, [reports, search, statusFilter, categoryFilter, priorityFilter]);

  function updateEdit(reportId, key, value) {
    setEdits((current) => ({
      ...current,
      [reportId]: { ...(current[reportId] || {}), [key]: value }
    }));
    setRowFeedback((current) => ({ ...current, [reportId]: '' }));
  }

  async function saveReport(report) {
    const edit = edits[report._id] || getEdit(report);
    setSavingId(report._id);
    setRowFeedback((current) => ({ ...current, [report._id]: '' }));
    try {
      const { data } = await api.patch(`/reports/${report._id}/status`, {
        status: edit.status,
        priority: edit.priority,
        note: edit.note,
        assignedTo: edit.assignedTo || null
      });
      setReports((current) => current.map((item) => item._id === report._id ? data.report : item));
      setEdits((current) => ({ ...current, [report._id]: getEdit(data.report) }));
      setSelectedReport((current) => current?._id === report._id ? data.report : current);
      setRowFeedback((current) => ({ ...current, [report._id]: 'Saved' }));
      setToast(`${report.trackingId} updated. The citizen's tracker reflects this change.`);
      setAnalytics((current) => {
        if (!current || report.status === edit.status) return current;
        return {
          ...current,
          countsByStatus: {
            ...current.countsByStatus,
            [report.status]: Math.max(0, (current.countsByStatus?.[report.status] || 0) - 1),
            [edit.status]: (current.countsByStatus?.[edit.status] || 0) + 1
          }
        };
      });
    } catch (error) {
      setRowFeedback((current) => ({ ...current, [report._id]: getApiError(error, 'Could not save this update.') }));
    } finally {
      setSavingId('');
    }
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const categories = analytics?.categoryBreakdown || [];
  const maxCategoryCount = Math.max(1, ...categories.map((item) => item.count));
  const statuses = analytics?.countsByStatus || {};
  const inProgressCount = (statuses.Assigned || 0) + (statuses['In Progress'] || 0);
  const resolutionRate = analytics?.totalReports
    ? Math.round(((statuses.Resolved || 0) / analytics.totalReports) * 100)
    : 0;
  const hotspots = analytics?.hotspots || [];

  return (
    <div className="workspace admin-workspace">
      <aside className="sidebar admin-sidebar">
        <a className="brand" href="#admin-top">
          <span className="brand-symbol"><EyeIcon /></span>
          <span>public<span>eye</span></span>
        </a>
        <div className="admin-workspace-label"><span className="admin-workspace-dot" /> CITY OPERATIONS</div>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Admin dashboard">
          <a className="sidebar-link active" href="#admin-top"><LayoutDashboard size={17} /> Overview</a>
          <Link className="sidebar-link" to="/admin/complaints"><ClipboardCheck size={17} /> Complaints <span className="nav-count">{analytics?.totalReports || 0}</span></Link>
          <a className="sidebar-link" href="#issue-queue"><Activity size={17} /> Issue queue</a>
          <a className="sidebar-link" href="#city-insights"><MapPinned size={17} /> City insights</a>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-help admin-sidebar-help">
          <span className="sidebar-help-icon"><ShieldCheck size={18} /></span>
          <strong>Operations are live</strong>
          <p>Every update is visible to the resident who reported it.</p>
        </div>
        <div className="sidebar-profile">
          <div className="avatar avatar-admin">{initials(user?.name)}</div>
          <div className="profile-copy"><strong>{user?.name}</strong><span>{user?.department || 'City administrator'}</span></div>
          <button className="icon-button profile-logout" onClick={handleLogout} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button>
        </div>
      </aside>

      <main className="main-content" id="admin-top">
        <header className="topbar">
          <div className="mobile-brand">
            <a className="brand" href="#admin-top"><span className="brand-symbol"><EyeIcon /></span><span>public<span>eye</span></span></a>
          </div>
          <div className="breadcrumb"><span>City operations</span><ChevronRight size={14} /><strong>Overview</strong></div>
          <div className="topbar-actions">
            <span className="topbar-date"><span className="online-dot" /> Operations dashboard</span>
            <button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><span className="notification-dot" /></button>
            <div className="topbar-avatar admin-topbar-avatar">{initials(user?.name)}</div>
          </div>
        </header>

        <div className="page-content admin-page">
          <section className="admin-page-heading">
            <div>
              <span className="eyebrow"><span className="eyebrow-live-dot" /> CITY OPERATIONS · LIVE OVERVIEW</span>
              <h1>Good morning, {user?.name?.split(' ')[0] || 'Admin'}.</h1>
              <p>Here’s what’s happening across your community today.</p>
            </div>
            <button className="button button-outline" onClick={loadDashboard} type="button"><Activity size={16} /> Refresh data</button>
          </section>

          {loadError && <div className="inline-message message-error admin-load-error" role="alert">{loadError} <button onClick={loadDashboard} type="button">Try again</button></div>}

          <section className="admin-kpis" aria-label="Report key performance indicators">
            <article className="kpi-card">
              <div className="kpi-card-top"><span className="kpi-icon kpi-icon-blue"><FileText size={18} /></span><span className="kpi-trend"><ArrowDownRight size={14} /> ALL TIME</span></div>
              <span className="kpi-label">Total reports</span>
              <strong>{loading ? '—' : analytics?.totalReports ?? 0}</strong>
              <span className="kpi-caption">Issues raised by residents</span>
            </article>
            <article className="kpi-card">
              <div className="kpi-card-top"><span className="kpi-icon kpi-icon-amber"><AlertTriangle size={18} /></span><span className="kpi-tag kpi-tag-amber">NEEDS ACTION</span></div>
              <span className="kpi-label">Pending</span>
              <strong>{loading ? '—' : statuses.Reported || 0}</strong>
              <span className="kpi-caption">New reports to review</span>
            </article>
            <article className="kpi-card">
              <div className="kpi-card-top"><span className="kpi-icon kpi-icon-purple"><Wrench size={18} /></span><span className="kpi-tag kpi-tag-purple">IN MOTION</span></div>
              <span className="kpi-label">In progress</span>
              <strong>{loading ? '—' : inProgressCount}</strong>
              <span className="kpi-caption">Assigned or being addressed</span>
            </article>
            <article className="kpi-card">
              <div className="kpi-card-top"><span className="kpi-icon kpi-icon-green"><Check size={18} /></span><span className="kpi-tag kpi-tag-green">COMPLETED</span></div>
              <span className="kpi-label">Resolution rate</span>
              <strong>{loading ? '—' : `${resolutionRate}%`}</strong>
              <span className="kpi-caption">{statuses.Resolved || 0} reports resolved</span>
            </article>
          </section>

          <section className="admin-insights-grid" id="city-insights">
            <article className="panel insight-panel category-panel">
              <div className="panel-heading insight-heading">
                <div><span className="eyebrow">WHAT RESIDENTS REPORT</span><h2>Issues by category</h2><p>Breakdown of all submitted reports.</p></div>
                <span className="panel-heading-icon"><Activity size={18} /></span>
              </div>
              {categories.length ? (
                <div className="category-chart">
                  {categories.slice(0, 6).map((item, index) => (
                    <div className="category-chart-row" key={item._id}>
                      <div className="category-chart-label"><span className="category-legend" style={{ backgroundColor: categoryColors[index % categoryColors.length] }} />{item._id || 'Other'}<strong>{item.count}</strong></div>
                      <div className="category-bar-track"><span style={{ width: `${Math.max(3, (item.count / maxCategoryCount) * 100)}%`, backgroundColor: categoryColors[index % categoryColors.length] }} /></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="chart-empty">{loading ? 'Loading category data…' : 'Category insights will appear when reports arrive.'}</div>
              )}
              <div className="chart-footnote"><span><span className="footnote-dot" /> From all recorded reports</span><strong>{analytics?.totalReports || 0} TOTAL</strong></div>
            </article>

            <article className="panel insight-panel hotspot-panel">
              <div className="panel-heading insight-heading">
                <div><span className="eyebrow">WHERE ATTENTION IS NEEDED</span><h2>Community hotspots</h2><p>Areas with the highest report density.</p></div>
                <span className="panel-heading-icon panel-heading-icon-warm"><MapPinned size={18} /></span>
              </div>
              {hotspots.length ? (
                <>
                  <div className="hotspot-map" aria-label="Report density plot">
                    <div className="map-grid-lines" />
                    <div className="map-river" />
                    {hotspots.slice(0, 18).map((spot, index) => {
                      const lats = hotspots.map((item) => item.lat);
                      const lngs = hotspots.map((item) => item.lng);
                      const minLat = Math.min(...lats);
                      const maxLat = Math.max(...lats);
                      const minLng = Math.min(...lngs);
                      const maxLng = Math.max(...lngs);
                      const left = maxLng === minLng ? 50 : 8 + ((spot.lng - minLng) / (maxLng - minLng)) * 84;
                      const top = maxLat === minLat ? 50 : 8 + ((maxLat - spot.lat) / (maxLat - minLat)) * 84;
                      return <span aria-label={`${spot.count} report(s)`} className={`hotspot-point ${index < 3 ? 'hotspot-point-major' : ''}`} key={`${spot.lat}-${spot.lng}`} style={{ left: `${left}%`, top: `${top}%` }} title={`${spot.count} reports`}><i>{spot.count}</i></span>;
                    })}
                    <span className="map-caption"><MapPinned size={13} /> REPORT CLUSTERS</span>
                  </div>
                  <div className="hotspot-summary">
                    <span><span className="hotspot-legend-dot" /> {hotspots.length} active location {hotspots.length === 1 ? 'cluster' : 'clusters'}</span>
                    <strong>{hotspots.slice(0, 3).reduce((sum, item) => sum + item.count, 0)}<small> reports in top areas</small></strong>
                  </div>
                </>
              ) : (
                <div className="chart-empty hotspot-empty">{loading ? 'Loading location data…' : 'Location hotspots will appear when reports arrive.'}</div>
              )}
            </article>
          </section>

          <section className="panel issue-queue-panel" id="issue-queue">
            <div className="panel-heading queue-heading">
              <div><span className="eyebrow">REVIEW, ASSIGN & FOLLOW THROUGH</span><h2>Issue queue <span className="count-chip">{reports.length}</span></h2><p>Verify reports and keep residents in the loop with timely updates.</p></div>
              <span className="queue-live"><span /> LIVE QUEUE</span>
            </div>
            <div className="queue-toolbar">
              <label className="queue-search"><Search size={16} /><input aria-label="Search reports" onChange={(event) => setSearch(event.target.value)} placeholder="Search reports, IDs, streets…" value={search} /></label>
              <label className="queue-filter"><span className="sr-only">Filter report category</span><select onChange={(event) => setCategoryFilter(event.target.value)} value={categoryFilter}><option>All categories</option>{Array.from(new Set(reports.map((report) => report.category).filter(Boolean))).sort().map((category) => <option key={category}>{category}</option>)}</select></label>
              <label className="queue-filter"><span className="sr-only">Filter report priority</span><select onChange={(event) => setPriorityFilter(event.target.value)} value={priorityFilter}><option>All priorities</option>{['Low', 'Medium', 'High'].map((priority) => <option key={priority}>{priority}</option>)}</select></label>
              <span className="queue-result-count">{filteredReports.length} {filteredReports.length === 1 ? 'issue' : 'issues'}</span>
            </div>
            <div className="status-filter-tabs admin-status-tabs" role="tablist" aria-label="Filter reports by status">
              {['All', ...REPORT_STATUSES].map((status) => (
                <button aria-selected={statusFilter === status} className={statusFilter === status ? 'status-filter-tab status-filter-tab-active' : 'status-filter-tab'} key={status} onClick={() => setStatusFilter(status)} role="tab" type="button">{status}</button>
              ))}
            </div>

            {loading ? (
              <div className="queue-empty"><span className="button-spinner" /> Loading issue queue…</div>
            ) : reports.length ? (
              <div className="issue-table-wrap">
                <table className="issue-table">
                  <thead><tr><th>REPORTED ISSUE</th><th>LOCATION</th><th>SUBMITTED BY</th><th>STATUS & ASSIGNMENT</th><th>UPDATE</th></tr></thead>
                  <tbody>
                    {filteredReports.map((report) => {
                      const edit = edits[report._id] || getEdit(report);
                      return (
                        <tr key={report._id}>
                          <td>
                            <button className="table-issue-review" onClick={() => setSelectedReport(report)} type="button">
                              <span className="table-issue-icon"><FileText size={15} /></span><span><strong>{report.title}</strong><span>{report.trackingId} <i /> {report.category}</span></span>
                            </button>
                            {report.photoUrl && (
                              <a className="table-photo-link" href={report.photoUrl} rel="noreferrer" target="_blank">
                                <img alt={`Photo for ${report.title}`} className="table-photo-thumbnail" loading="lazy" src={report.photoUrl} />
                                <span>View photo</span><ArrowRight size={12} />
                              </a>
                            )}
                          </td>
                          <td><span className="table-location">{report.location?.address || 'Address not provided'}</span><small>{report.location?.lat?.toFixed?.(4)}, {report.location?.lng?.toFixed?.(4)}</small></td>
                          <td><span className="reporter-name"><span className="reporter-avatar">{initials(report.createdBy?.name)}</span>{report.createdBy?.name || 'Resident'}</span><small>{formatDate(report.createdAt)}</small></td>
                          <td>
                            <div className="table-edit-fields">
                              <label className="sr-only" htmlFor={`status-${report._id}`}>Status</label>
                              <select className="table-status-select" id={`status-${report._id}`} onChange={(event) => updateEdit(report._id, 'status', event.target.value)} value={edit.status}>
                                {REPORT_STATUSES.map((status) => <option key={status}>{status}</option>)}
                              </select>
                              <label className="sr-only" htmlFor={`priority-${report._id}`}>Priority</label>
                              <select className="table-status-select" id={`priority-${report._id}`} onChange={(event) => updateEdit(report._id, 'priority', event.target.value)} value={edit.priority}>{['Low', 'Medium', 'High'].map((priority) => <option key={priority}>{priority}</option>)}</select>
                              <label className="sr-only" htmlFor={`assignee-${report._id}`}>Assign department or officer</label>
                              <select className="table-status-select" id={`assignee-${report._id}`} onChange={(event) => updateEdit(report._id, 'assignedTo', event.target.value)} value={edit.assignedTo}>
                                <option value="">Unassigned</option>
                                {assignees.map((assignee) => <option key={assignee.id} value={assignee.id}>{assignee.department ? `${assignee.department} · ` : ''}{assignee.name}</option>)}
                              </select>
                              <label className="sr-only" htmlFor={`note-${report._id}`}>Update note</label>
                              <input className="assignee-input" id={`note-${report._id}`} onChange={(event) => updateEdit(report._id, 'note', event.target.value)} placeholder="Resident update note (optional)" value={edit.note} />
                            </div>
                          </td>
                          <td>
                            <button className="button button-save" disabled={savingId === report._id} onClick={() => saveReport(report)} type="button">
                              {savingId === report._id ? <span className="button-spinner" /> : <Check size={14} />}
                              {savingId === report._id ? 'Saving' : 'Save update'}
                            </button>
                            {rowFeedback[report._id] && <span className={`row-feedback ${rowFeedback[report._id] === 'Saved' ? 'row-feedback-success' : 'row-feedback-error'}`}>{rowFeedback[report._id]}</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!filteredReports.length && <div className="queue-empty"><Search size={20} /> No reports match these filters.</div>}
              </div>
            ) : (
              <div className="queue-empty queue-empty-large"><span className="empty-report-icon"><ClipboardCheck size={22} /></span><strong>No reports yet</strong><p>New citizen reports will appear here for review.</p></div>
            )}
            <p className="assignment-hint"><Users size={14} /> Choose a registered municipal officer or department. Open any report for its full details and status timeline.</p>
          </section>

          <footer className="page-footer">
            <span>© {new Date().getFullYear()} PublicEye Operations</span>
            <span>Community insight. Practical action.</span>
            <a href="#admin-top">Back to top <ChevronRight size={13} className="back-top-icon" /></a>
          </footer>
        </div>
      </main>
      {selectedReport && (() => {
        const report = reports.find((item) => item._id === selectedReport._id) || selectedReport;
        const edit = edits[report._id] || getEdit(report);
        const coordinates = report.location ? `${report.location.lat}, ${report.location.lng}` : '';
        const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(coordinates)}`;
        return (
          <div className="review-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedReport(null); }}>
            <section aria-labelledby="review-title" aria-modal="true" className="review-drawer" role="dialog">
              <header className="review-drawer-heading">
                <div><span className="eyebrow">COMPLAINT REVIEW</span><h2 id="review-title">{report.trackingId}</h2><p>{report.title}</p></div>
                <button aria-label="Close complaint review" className="icon-button" onClick={() => setSelectedReport(null)} type="button"><X size={19} /></button>
              </header>
              <div className="review-drawer-content">
                <div className="review-summary-badges">
                  <span className="category-badge">{report.category}</span>
                  <span className={`status-pill status-${report.status?.toLowerCase().replaceAll(' ', '-')}`}><span className="status-dot" />{report.status}</span>
                  <span className={`priority-badge priority-${(report.priority || 'Medium').toLowerCase()}`}>{report.priority || 'Medium'} priority</span>
                </div>
                <div className="review-citizen"><span className="reporter-avatar">{initials(report.createdBy?.name)}</span><div><strong>{report.createdBy?.name || 'Citizen'}</strong><span>Submitted {formatDate(report.createdAt)}</span></div></div>
                <p className="review-description">{report.description}</p>
                {report.photoUrl && <a className="review-photo-link" href={report.photoUrl} rel="noreferrer" target="_blank"><img alt={`Full citizen photo for ${report.title}`} src={report.photoUrl} /><span>Open full image <ArrowRight size={13} /></span></a>}
                {coordinates && <a className="map-coordinate-link review-map-link" href={mapUrl} rel="noreferrer" target="_blank"><MapPinned size={15} /> {coordinates} · Open in Google Maps</a>}
                <section className="review-timeline"><h3>Status history</h3>
                  {report.statusHistory?.length ? (
                    <ol className="history-list">
                      {[...report.statusHistory].reverse().map((entry, index) => (
                        <li className="history-item" key={`${entry.updatedAt || entry.status}-${index}`}>
                          <span className={`history-marker ${index === 0 ? 'history-marker-latest' : ''}`}>{index === 0 ? <Activity size={13} /> : <span />}</span>
                          <div className="history-copy"><strong>{entry.status}</strong>{entry.note && <p>{entry.note}</p>}<time dateTime={entry.updatedAt}>{formatDateTime(entry.updatedAt)}</time></div>
                        </li>
                      ))}
                    </ol>
                  ) : <p className="empty-note">No status updates yet.</p>}
                </section>
                <section className="review-update-form"><h3>Update complaint</h3>
                  <label className="field"><span>Status</span><select onChange={(event) => updateEdit(report._id, 'status', event.target.value)} value={edit.status}>{REPORT_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
                  <label className="field"><span>Priority</span><select onChange={(event) => updateEdit(report._id, 'priority', event.target.value)} value={edit.priority}>{['Low', 'Medium', 'High'].map((priority) => <option key={priority}>{priority}</option>)}</select></label>
                  <label className="field"><span>Department / officer</span><select onChange={(event) => updateEdit(report._id, 'assignedTo', event.target.value)} value={edit.assignedTo}><option value="">Unassigned</option>{assignees.map((assignee) => <option key={assignee.id} value={assignee.id}>{assignee.department ? `${assignee.department} · ` : ''}{assignee.name}</option>)}</select></label>
                  <label className="field"><span>Official public resolution note</span><textarea maxLength={1000} onChange={(event) => updateEdit(report._id, 'note', event.target.value)} placeholder="Write an update the citizen can see…" rows={3} value={edit.note} /></label>
                  {rowFeedback[report._id] && <span className={`row-feedback ${rowFeedback[report._id] === 'Saved' ? 'row-feedback-success' : 'row-feedback-error'}`}>{rowFeedback[report._id]}</span>}
                  <button className="button button-primary review-save-button" disabled={savingId === report._id} onClick={() => saveReport(report)} type="button">{savingId === report._id ? <span className="button-spinner" /> : <Check size={15} />}{savingId === report._id ? 'Saving update…' : 'Save & Update Citizen Status'}</button>
                </section>
              </div>
            </section>
          </div>
        );
      })()}
      {toast && <div className="municipal-toast municipal-toast-success" role="status">{toast}</div>}
    </div>
  );
}

function EyeIcon() {
  return <span className="brand-eye-mark"><span /></span>;
}
