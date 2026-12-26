import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight, ArrowRight, Bell, Camera, Check, ChevronRight, CircleHelp,
  FileText, Flame, ImagePlus, LocateFixed, LogOut, MapPin, Plus,
  Search, Send, ShieldCheck, Sparkles, Waves, Wrench
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StatusProgress from '../components/StatusProgress.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getApiError } from '../lib/api.js';

const categories = ['Potholes', 'Broken Lights', 'Garbage', 'Water'];
const categoryIcons = {
  Potholes: Wrench,
  'Broken Lights': Sparkles,
  Garbage: FileText,
  Water: Waves
};

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'P';
}

function formatShortDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recently' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function CitizenDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [trackingId, setTrackingId] = useState('');
  const [trackingResult, setTrackingResult] = useState(null);
  const [trackingError, setTrackingError] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    address: '',
    lat: '',
    lng: '',
    photoUrl: ''
  });

  const openCount = useMemo(
    () => reports.filter((report) => report.status !== 'Resolved').length,
    [reports]
  );

  async function loadReports() {
    setReportsError('');
    setReportsLoading(true);
    try {
      const { data } = await api.get('/reports', { params: { page: 1, limit: 20 } });
      setReports(data.reports || []);
    } catch (error) {
      setReportsError(getApiError(error, 'Your reports could not be loaded.'));
    } finally {
      setReportsLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(photo);
    setPhotoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [photo]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setSubmitError('');
  }

  function handlePhotoChange(event) {
    const selectedPhoto = event.target.files?.[0];
    if (!selectedPhoto) return;
    if (!selectedPhoto.type.startsWith('image/')) {
      setSubmitError('Choose an image file to attach to your report.');
      event.target.value = '';
      return;
    }
    if (selectedPhoto.size > 5 * 1024 * 1024) {
      setSubmitError('The photo must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }
    setPhoto(selectedPhoto);
    setSubmitError('');
  }

  function useCurrentLocation() {
    setSubmitError('');
    if (!navigator.geolocation) {
      setSubmitError('Location services are not available in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setForm((current) => ({
          ...current,
          lat: coords.latitude.toFixed(6),
          lng: coords.longitude.toFixed(6)
        }));
        setLocating(false);
      },
      (error) => {
        setSubmitError(error.code === error.PERMISSION_DENIED
          ? 'Location permission was denied. You can enter coordinates manually.'
          : 'We could not get your location. Please try again or enter coordinates manually.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setSubmitError('Add a valid location using GPS or enter latitude and longitude.');
      return;
    }

    setSubmitting(true);
    try {
      const reportData = new FormData();
      reportData.append('title', form.title);
      reportData.append('description', form.description);
      reportData.append('category', form.category);
      reportData.append('photoUrl', form.photoUrl || '');
      reportData.append('location', JSON.stringify({ lat, lng, address: form.address }));
      if (photo) reportData.append('photo', photo);

      const { data } = await api.post('/reports', reportData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSubmitSuccess(`Report submitted. Your tracking ID is ${data.report.trackingId}.`);
      setTrackingId(data.report.trackingId);
      setTrackingResult(data.report);
      setForm({ title: '', description: '', category: '', address: '', lat: '', lng: '', photoUrl: '' });
      setPhoto(null);
      await loadReports();
    } catch (error) {
      setSubmitError(getApiError(error, 'Your report could not be submitted.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTrack(event) {
    event.preventDefault();
    const id = trackingId.trim();
    if (!id) {
      setTrackingError('Enter a tracking ID to look up an issue.');
      return;
    }
    setTrackingLoading(true);
    setTrackingError('');
    setTrackingResult(null);
    try {
      const { data } = await api.get(`/reports/track/${encodeURIComponent(id)}`);
      setTrackingResult(data.report);
    } catch (error) {
      setTrackingError(getApiError(error, 'We could not find that report.'));
    } finally {
      setTrackingLoading(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="workspace citizen-workspace">
      <aside className="sidebar">
        <a className="brand" href="#top">
          <span className="brand-symbol"><EyeIcon /></span>
          <span>public<span>eye</span></span>
        </a>
        <div className="sidebar-section-label">YOUR SPACE</div>
        <nav className="sidebar-nav" aria-label="Citizen dashboard">
          <a className="sidebar-link active" href="#top"><MapPin size={17} /> Overview</a>
          <a className="sidebar-link" href="#submit-report"><Plus size={17} /> Report an issue</a>
          <a className="sidebar-link" href="#issue-tracker"><Search size={17} /> Track an issue</a>
          <a className="sidebar-link" href="#my-reports"><FileText size={17} /> My reports</a>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-help">
          <div className="sidebar-help-icon"><CircleHelp size={18} /></div>
          <strong>Need a hand?</strong>
          <p>Our city assistant is here around the clock.</p>
          <span className="online-label"><span /> 24/7 assistant online</span>
        </div>
        <div className="sidebar-profile">
          <div className="avatar">{initials(user?.name)}</div>
          <div className="profile-copy"><strong>{user?.name}</strong><span>Community member</span></div>
          <button className="icon-button profile-logout" onClick={handleLogout} title="Sign out" aria-label="Sign out">
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <main className="main-content" id="top">
        <header className="topbar">
          <div className="mobile-brand">
            <a className="brand" href="#top"><span className="brand-symbol"><EyeIcon /></span><span>public<span>eye</span></span></a>
          </div>
          <div className="breadcrumb"><span>Citizen portal</span><ChevronRight size={14} /><strong>Overview</strong></div>
          <div className="topbar-actions">
            <span className="topbar-date"><span className="online-dot" /> City services active</span>
            <button className="icon-button notification-button" aria-label="Notifications">
              <Bell size={18} /><span className="notification-dot" />
            </button>
            <div className="topbar-avatar">{initials(user?.name)}</div>
          </div>
        </header>

        <div className="page-content citizen-page">
          <section className="welcome-banner">
            <div className="welcome-content">
              <span className="eyebrow eyebrow-light"><Sparkles size={13} /> YOUR NEIGHBORHOOD, IN THE LOOP</span>
              <h1>Good morning, {user?.name?.split(' ')[0] || 'neighbor'}.</h1>
              <p>Every report brings your community one step closer to a better place to live.</p>
              <a className="welcome-link" href="#submit-report">Make your first report <ArrowRight size={15} /></a>
            </div>
            <div className="welcome-art" aria-hidden="true">
              <div className="art-sun" />
              <div className="art-building building-back"><i /><i /><i /><i /></div>
              <div className="art-building building-front"><i /><i /><i /><i /><i /><i /></div>
              <div className="art-ground" />
              <div className="art-pin"><MapPin size={20} fill="currentColor" /></div>
            </div>
            <span className="banner-orbit banner-orbit-one" />
            <span className="banner-orbit banner-orbit-two" />
          </section>

          <section className="summary-grid" aria-label="Your report summary">
            <article className="summary-card">
              <span className="summary-icon summary-icon-blue"><FileText size={19} /></span>
              <div className="summary-label">Reports submitted</div>
              <strong>{reports.length}</strong>
              <span className="summary-foot">Your voice in action</span>
            </article>
            <article className="summary-card">
              <span className="summary-icon summary-icon-orange"><Flame size={19} /></span>
              <div className="summary-label">Still in progress</div>
              <strong>{openCount}</strong>
              <span className="summary-foot">We’re on it together</span>
            </article>
            <article className="summary-card summary-card-tip">
              <span className="summary-icon summary-icon-green"><ShieldCheck size={19} /></span>
              <div className="summary-label">Community impact</div>
              <strong>One report <ArrowDownRight size={20} /></strong>
              <span className="summary-foot">can make a real difference</span>
            </article>
          </section>

          <div className="citizen-content-grid">
            <section className="panel report-panel" id="submit-report">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">HELP IMPROVE YOUR CITY</span>
                  <h2>Report an issue</h2>
                  <p>Share what needs attention in your neighborhood.</p>
                </div>
                <span className="panel-heading-icon"><Plus size={19} /></span>
              </div>

              <form className="report-form" onSubmit={handleSubmit}>
                <label className="field">
                  <span>What needs attention?</span>
                  <input
                    maxLength={160}
                    name="title"
                    onChange={updateField}
                    placeholder="e.g. Large pothole on Oak Street"
                    required
                    value={form.title}
                  />
                </label>

                <label className="field">
                  <span>Issue category</span>
                  <select name="category" onChange={updateField} required value={form.category}>
                    <option disabled value="">Choose a category</option>
                    {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </label>

                <label className="field">
                  <span>Tell us a little more</span>
                  <textarea
                    maxLength={5000}
                    name="description"
                    onChange={updateField}
                    placeholder="What happened? When did you first notice it?"
                    required
                    rows={3}
                    value={form.description}
                  />
                </label>

                <div className="location-block">
                  <div className="field-label-row"><span className="field-label">Where is it?</span><span className="optional-label">Required</span></div>
                  <label className="field">
                    <span className="sr-only">Street address or landmark</span>
                    <span className="input-with-icon"><MapPin size={16} /><input name="address" onChange={updateField} placeholder="Street address or nearby landmark" value={form.address} /></span>
                  </label>
                  <div className="coordinate-row">
                    <label className="field"><span className="sr-only">Latitude</span><input aria-label="Latitude" name="lat" onChange={updateField} placeholder="Latitude" type="number" step="any" value={form.lat} /></label>
                    <label className="field"><span className="sr-only">Longitude</span><input aria-label="Longitude" name="lng" onChange={updateField} placeholder="Longitude" type="number" step="any" value={form.lng} /></label>
                  </div>
                  <button className="gps-button" disabled={locating} onClick={useCurrentLocation} type="button">
                    <LocateFixed size={16} /> {locating ? 'Finding your location…' : 'Use current GPS location'}
                  </button>
                </div>

                <div className="upload-section">
                  <div className="field-label-row"><span className="field-label">Add a photo</span><span className="optional-label">Optional</span></div>
                  <input
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    id="report-photo"
                    onChange={handlePhotoChange}
                    type="file"
                  />
                  {photoPreview ? (
                    <div className="upload-box has-preview">
                      <img alt="Selected issue preview" className="photo-preview" src={photoPreview} />
                      <button className="upload-remove" onClick={() => setPhoto(null)} type="button">Remove photo</button>
                    </div>
                  ) : (
                    <label className="upload-box upload-prompt" htmlFor="report-photo">
                      <span className="upload-icon"><ImagePlus size={19} /></span>
                      <span><strong>Attach a photo</strong><small>Take a photo or choose an image from your device.</small></span>
                    </label>
                  )}
                  <label className="upload-action" htmlFor="report-photo">
                    <Camera size={16} /> Take Photo / Upload Image
                  </label>
                  <p className="field-hint">Photos are securely stored with this report. You can also provide a hosted image URL.</p>
                  <label className="field">
                    <span className="sr-only">Hosted image URL fallback</span>
                    <input name="photoUrl" onChange={updateField} placeholder="Hosted image URL (optional)" type="url" value={form.photoUrl} />
                  </label>
                </div>

                {submitError && <p className="inline-message message-error" role="alert">{submitError}</p>}
                {submitSuccess && (
                  <div className="inline-message message-success" role="status">
                    <Check size={16} /><span>{submitSuccess}</span>
                  </div>
                )}
                <button className="button button-primary submit-report-button" disabled={submitting} type="submit">
                  {submitting ? 'Submitting report…' : 'Submit report'} {!submitting && <ArrowRight size={17} />}
                </button>
              </form>
            </section>

            <div className="right-column">
              <section className="panel tracker-panel" id="issue-tracker">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">KNOW WHAT’S HAPPENING</span>
                    <h2>Track an issue</h2>
                    <p>Get the latest update on any report.</p>
                  </div>
                  <span className="panel-heading-icon panel-heading-icon-mint"><Search size={18} /></span>
                </div>
                <form className="tracker-search" onSubmit={handleTrack}>
                  <label className="sr-only" htmlFor="tracking-id">Tracking ID</label>
                  <input id="tracking-id" onChange={(event) => setTrackingId(event.target.value)} placeholder="Enter ID, e.g. PE-1001" value={trackingId} />
                  <button aria-label="Search tracking ID" disabled={trackingLoading} type="submit">
                    {trackingLoading ? <span className="button-spinner" /> : <Search size={17} />}
                  </button>
                </form>
                {trackingError && <p className="inline-message message-error tracker-error" role="alert">{trackingError}</p>}
                {trackingResult ? (
                  <StatusProgress report={trackingResult} />
                ) : (
                  <div className="tracker-empty">
                    <span className="tracker-empty-art"><Search size={20} /></span>
                    <strong>Your issue, step by step.</strong>
                    <p>Enter the tracking ID from your report confirmation to see its progress.</p>
                    <span className="example-id"><span>EXAMPLE</span> PE-1001</span>
                  </div>
                )}
              </section>

              <section className="assistant-promo">
                <div className="assistant-promo-top">
                  <span className="assistant-avatar"><Sparkles size={18} /></span>
                  <span className="online-label"><span /> HERE FOR YOU, 24/7</span>
                </div>
                <h3>A little help goes a long way.</h3>
                <p>Ask our AI assistant about services, reporting, or a tracking ID.</p>
                <button className="assistant-prompt" onClick={() => window.dispatchEvent(new Event('publiceye:open-chat'))} type="button">
                  <span>“How do I track my report?”</span><Send size={15} />
                </button>
              </section>
            </div>
          </div>

          <section className="panel my-reports-panel" id="my-reports">
            <div className="panel-heading reports-heading">
              <div>
                <span className="eyebrow">YOUR COMMUNITY ACTIVITY</span>
                <h2>My reports <span className="count-chip">{reports.length}</span></h2>
                <p>Keep an eye on the issues you’ve raised.</p>
              </div>
              <a className="text-link" href="#submit-report">New report <Plus size={15} /></a>
            </div>

            {reportsLoading ? (
              <div className="list-placeholder"><span className="button-spinner" /> Loading your reports…</div>
            ) : reportsError ? (
              <div className="empty-reports"><p>{reportsError}</p><button className="text-link" onClick={loadReports} type="button">Try again <ArrowRight size={14} /></button></div>
            ) : reports.length ? (
              <div className="report-list">
                {reports.map((report) => {
                  const CategoryIcon = categoryIcons[report.category] || FileText;
                  return (
                    <article className="report-list-row" key={report._id}>
                      <span className={`report-category-icon category-${report.category?.toLowerCase().replaceAll(' ', '-')}`}><CategoryIcon size={17} /></span>
                      <div className="report-list-main">
                        <strong>{report.title}</strong>
                        <span><span className="report-tracking">{report.trackingId}</span><i />{report.category}<i />{report.location?.address || 'Location on file'}</span>
                      </div>
                      <div className="report-list-right">
                        <span className={`status-pill status-${report.status?.toLowerCase().replaceAll(' ', '-')}`}><span className="status-dot" />{report.status}</span>
                        <time>{formatShortDate(report.updatedAt || report.createdAt)}</time>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-reports">
                <span className="empty-report-icon"><FileText size={21} /></span>
                <strong>Your reports will appear here.</strong>
                <p>When you spot something that needs attention, let us know.</p>
              </div>
            )}
          </section>

          <footer className="page-footer">
            <span>© {new Date().getFullYear()} PublicEye</span>
            <span>Built for better neighborhoods <span className="footer-heart">♥</span></span>
            <a href="#top">Back to top <ChevronRight size={13} className="back-top-icon" /></a>
          </footer>
        </div>
      </main>
    </div>
  );
}

function EyeIcon() {
  return <span className="brand-eye-mark"><span /></span>;
}
