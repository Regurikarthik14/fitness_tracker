import { useEffect } from 'react';
import { fmtDate } from '../lib/format.js';

export function ProgressBar({ value = 0, label, tone = 'brand', showPercent = true }) {
  const percent = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="progress-block">
      {(label || showPercent) && (
        <div className="progress-label">
          <span>{label}</span>
          {showPercent && <strong>{percent}%</strong>}
        </div>
      )}
      <div
        className={`progress progress-${tone}`}
        role="progressbar"
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="progress-bar" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

const badgeTones = {
  Active: 'green',
  Completed: 'indigo',
  Open: 'green',
  Closed: 'slate',
  Running: 'green',
  Upcoming: 'amber',
  Ended: 'slate',
  Inactive: 'red',
};

export function Badge({ children, tone }) {
  const resolved = tone || badgeTones[children] || 'slate';
  return <span className={`badge badge-${resolved}`}>{children}</span>;
}

export function StatCard({ icon, label, value, hint }) {
  return (
    <div className="stat-card">
      <div className="stat-icon" aria-hidden="true">
        {icon}
      </div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {children && <p className="muted">{children}</p>}
    </div>
  );
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="loading-state">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function Modal({ open, title, onClose, children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function PageHead({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function DateRange({ start, end }) {
  return (
    <span className="date-range">
      {fmtDate(start)} – {fmtDate(end)}
    </span>
  );
}
