// Shared display helpers

export const CATEGORIES = ['MUSIC', 'SPORTS', 'CONFERENCE', 'FESTIVAL', 'ARTS'];

export const CATEGORY_LABELS = {
  MUSIC: 'Music',
  SPORTS: 'Sports',
  CONFERENCE: 'Conference',
  FESTIVAL: 'Festival',
  ARTS: 'Arts',
};

// Dates are stored as midnight UTC, so format them in UTC to avoid
// showing the previous day in time zones behind UTC
const dateFmt = { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' };

export function formatDate(value) {
  return value ? new Date(value).toLocaleDateString('en-GB', dateFmt) : '—';
}

// "12 – 14 Mar 2027", or one date for a one-day event
export function formatDateRange(start, end) {
  if (!end || formatDate(start) === formatDate(end)) return formatDate(start);
  const s = new Date(start);
  const e = new Date(end);
  const sameMonth =
    s.getUTCMonth() === e.getUTCMonth() && s.getUTCFullYear() === e.getUTCFullYear();
  const startText = sameMonth
    ? s.toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'UTC' })
    : s.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${startText} – ${formatDate(end)}`;
}

// Day and short month for the date badge on event cards
export function dateBadge(value) {
  const d = new Date(value);
  return {
    day: d.toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'UTC' }),
    month: d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }),
  };
}

export function formatKes(amount) {
  return `KES ${Number(amount).toLocaleString('en-KE')}`;
}
