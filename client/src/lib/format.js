export function fmtDate(value) {
  if (!value) return '—';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function fmtDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function fmtKm(value) {
  const num = Number(value || 0);
  return `${Number.isInteger(num) ? num : num.toFixed(1)} km`;
}

export function fmtNumber(value) {
  return Number(value || 0).toLocaleString();
}

export function timeAgo(value) {
  if (!value) return '';
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return fmtDate(value);
}

export const todayInput = () => new Date().toISOString().slice(0, 10);

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function daysLeft(endDate) {
  const end = new Date(`${endDate}T23:59:59`);
  const diff = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
  if (diff < 0) return 'Ended';
  if (diff === 0) return 'Ends today';
  return `${diff} day${diff === 1 ? '' : 's'} left`;
}
