export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');
}

export function formatFileSize(bytes = 0) {
  if (!bytes) return 'PDF';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getDownloadHref(fileUrl, fileName) {
  if (!fileUrl) return '#';
  const base = fileUrl.split('/').pop();
  return `/api/files/download/${encodeURIComponent(base)}?name=${encodeURIComponent(fileName || base)}`;
}

/**
 * Returns the active academic year string (e.g. "2026-27") using an August admission cycle.
 * From August (month 8) onward, the new academic year starts (e.g. Aug 2027 -> "2027-28").
 */
export function getCurrentAcademicYear(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const startYear = month >= 8 ? year : year - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

/**
 * Returns the list of active academic batches up to the current August-cycle academic year.
 */
export function getAcademicBatches(date = new Date(), count = 5) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const latestStartYear = month >= 8 ? year : year - 1;
  const batches = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const start = latestStartYear - i;
    batches.push(`${start}-${String((start + 1) % 100).padStart(2, '0')}`);
  }
  return batches;
}
