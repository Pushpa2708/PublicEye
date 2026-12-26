import { Check, Circle, Clock3 } from 'lucide-react';

export const REPORT_STATUSES = ['Reported', 'Assigned', 'In Progress', 'Resolved'];

function formatDate(value) {
  if (!value) return 'Time unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Time unavailable'
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export default function StatusProgress({ report }) {
  const activeIndex = REPORT_STATUSES.indexOf(report.status);
  const progress = activeIndex < 0 ? 0 : (activeIndex / (REPORT_STATUSES.length - 1)) * 100;
  const history = [...(report.statusHistory || [])].reverse();

  return (
    <div className="tracking-result">
      <div className="tracking-result-heading">
        <div>
          <span className="eyebrow">TRACKING ID</span>
          <strong className="tracking-id">{report.trackingId}</strong>
        </div>
        <span className={`status-pill status-${report.status?.toLowerCase().replaceAll(' ', '-')}`}>
          <span className="status-dot" />{report.status}
        </span>
      </div>
      <h3 className="tracking-title">{report.title}</h3>
      <p className="tracking-location">{report.location?.address || 'Location on file'}</p>
      {report.photoUrl && (
        <a className="tracking-photo-link" href={report.photoUrl} rel="noreferrer" target="_blank">
          <img alt={`Photo for ${report.title}`} className="tracking-photo" loading="lazy" src={report.photoUrl} />
          <span>View report photo</span>
        </a>
      )}

      <div className="progress-steps" aria-label={`Current status: ${report.status}`}>
        <div className="progress-rail"><span style={{ width: `${progress}%` }} /></div>
        {REPORT_STATUSES.map((status, index) => {
          const complete = index <= activeIndex;
          const current = index === activeIndex;
          return (
            <div className={`progress-step ${complete ? 'is-complete' : ''} ${current ? 'is-current' : ''}`} key={status}>
              <span className="step-marker">
                {index < activeIndex ? <Check size={13} strokeWidth={3} /> : current ? <span /> : <Circle size={7} fill="currentColor" />}
              </span>
              <span className="step-label">{status}</span>
            </div>
          );
        })}
      </div>

      <div className="history-heading"><span>Updates</span><span>{history.length} {history.length === 1 ? 'update' : 'updates'}</span></div>
      {history.length ? (
        <ol className="history-list">
          {history.map((item, index) => (
            <li className="history-item" key={`${item.updatedAt || item.status}-${index}`}>
              <span className={`history-marker ${index === 0 ? 'history-marker-latest' : ''}`}>
                {index === 0 ? <Clock3 size={13} /> : <span />}
              </span>
              <div className="history-copy">
                <strong>{item.status}</strong>
                {item.note && <p>{item.note}</p>}
                <time dateTime={item.updatedAt}>{formatDate(item.updatedAt)}</time>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="empty-note">No status updates yet.</p>
      )}
    </div>
  );
}
