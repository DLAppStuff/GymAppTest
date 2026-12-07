import { format } from 'date-fns';

// All dates in the app are plain "YYYY-MM-DD" strings in the user's LOCAL time.
// Never use toISOString() for "today": that is UTC, so in Switzerland a set
// logged between midnight and 1-2 am would land on the previous day.
// Comparing these strings directly also sorts and range-checks correctly.

export const pad2 = (n) => String(n).padStart(2, '0');

export function toISODate(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export const todayISO = () => toISODate(new Date());

/** "2026-12-07" (or a full timestamp) -> Date at local midnight. */
export function parseISODate(s) {
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Strip any time part: "2026-12-07T10:00:00Z" -> "2026-12-07". */
export const normalizeDate = (s) => String(s || '').slice(0, 10);

export function addDays(iso, n) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function daysBetween(fromIso, toIso) {
  return Math.round((parseISODate(toIso) - parseISODate(fromIso)) / 86400000);
}

/** Monday of the week containing iso. */
export function weekStart(iso) {
  const d = parseISODate(iso);
  const day = d.getDay();
  d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  return toISODate(d);
}

/** First and last day of the month `offset` months from the month of iso. */
export function monthRange(iso = todayISO(), offset = 0) {
  const base = parseISODate(iso);
  const first = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  return { start: toISODate(first), end: toISODate(last), key: toISODate(first).slice(0, 7), date: first };
}

export const inRange = (iso, start, end) => iso >= start && iso <= end;

export const fmtDate = (iso, pattern = 'd MMM yyyy') => format(parseISODate(iso), pattern);

export const monthName = (iso, style = 'long') =>
  parseISODate(iso).toLocaleString('en-GB', { month: style });

/** "Today", "Yesterday", "3 days ago", or a date for anything older than a week. */
export function relativeDay(iso, today = todayISO()) {
  const n = daysBetween(iso, today);
  if (n === 0) return 'Today';
  if (n === 1) return 'Yesterday';
  if (n > 1 && n < 7) return `${n} days ago`;
  return fmtDate(iso, n < 300 ? 'd MMM' : 'd MMM yyyy');
}

export function formatClock(totalSec) {
  const s = Math.max(0, Math.round(totalSec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h ? `${h}:${pad2(m)}:${pad2(sec)}` : `${m}:${pad2(sec)}`;
}

export function formatPace(distanceKm, durationSec) {
  if (!distanceKm || distanceKm <= 0 || !durationSec) return '–';
  return `${formatClock(durationSec / distanceKm)} /km`;
}
