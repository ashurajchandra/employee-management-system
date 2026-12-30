// Joining dates are plain calendar days (YYYY-MM-DD), so they never shift with the time zone.
export function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatDay(day) {
  const date = new Date(`${day}T00:00:00Z`);
  if (!day || Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function employeeStatus({ status, joiningDate }) {
  if (status === 'left') return { key: 'left', label: 'Left' };
  if (joiningDate > today()) return { key: 'soon', label: 'Joining soon' };
  return { key: 'active', label: 'Active' };
}
