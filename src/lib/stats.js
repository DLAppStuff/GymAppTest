import { addDays, inRange, monthRange, weekStart, parseISODate } from './dates';
import { allPrEvents } from './lifts';

export const CATEGORIES = ['Push', 'Pull', 'Legs'];

/** Unique YYYY-MM-DD dates with at least one gym set. */
export function gymDates(exercises) {
  const set = new Set();
  Object.values(exercises || {}).forEach((ex) => (ex.sets || []).forEach((s) => set.add(s.date)));
  return set;
}

export const totalSets = (exercises) =>
  Object.values(exercises || {}).reduce((n, ex) => n + (ex.sets || []).length, 0);

/** Headline numbers for the Home screen. */
export function overviewMetrics({ exercises, runs, activities }, today) {
  const week = { start: weekStart(today), end: addDays(weekStart(today), 6) };
  const month = monthRange(today, 0);
  const prev = monthRange(today, -1);
  const dates = [...gymDates(exercises)];

  const setsByCategory = { Push: 0, Pull: 0, Legs: 0 };
  Object.values(exercises || {}).forEach((ex) => {
    (ex.sets || []).forEach((s) => {
      if (inRange(s.date, month.start, month.end) && setsByCategory[ex.category] !== undefined) setsByCategory[ex.category] += 1;
    });
  });

  // PRs: exercises that beat their earlier best in a month (one per exercise,
  // keeping the biggest jump), so the count reads as "lifts that improved".
  const events = allPrEvents(exercises);
  const prsIn = (r) => {
    const best = new Map();
    events.filter((e) => inRange(e.date, r.start, r.end)).forEach((e) => {
      const cur = best.get(e.name);
      const gain = (e.value || 0) - (e.previous || 0);
      if (!cur || gain > cur.gain || (gain === cur.gain && e.date > cur.date)) best.set(e.name, { ...e, gain });
    });
    return [...best.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
  };

  const monthRuns = (runs || []).filter((r) => inRange(r.date, month.start, month.end));
  let km = 0;
  let dur = 0;
  let longest = 0;
  let bestPace = null;
  monthRuns.forEach((r) => {
    const d = Number(r.distanceKm) || 0;
    const t = Number(r.durationSec) || 0;
    km += d;
    dur += t;
    longest = Math.max(longest, d);
    if (d > 0 && t > 0 && (bestPace == null || t / d < bestPace)) bestPace = t / d;
  });
  const monthActs = (activities || []).filter((a) => inRange(a.date, month.start, month.end));

  return {
    workoutsThisWeek: dates.filter((d) => inRange(d, week.start, week.end)).length,
    workoutsThisMonth: dates.filter((d) => inRange(d, month.start, month.end)).length,
    totalSets: totalSets(exercises),
    setsByCategory,
    prsThisMonth: prsIn(month),
    prsLastMonth: prsIn(prev),
    running: {
      runs: monthRuns.length,
      km,
      avgPace: km > 0 ? dur / km : null,
      bestPace,
      longest,
    },
    activities: {
      count: monthActs.length,
      minutes: Math.round(monthActs.reduce((s, a) => s + (Number(a.durationSec) || 0), 0) / 60),
    },
    month,
    prev,
  };
}

/** Last `monthsBack` months (oldest first) of training days, runs, km and activities. */
export function monthlyTrends({ exercises, runs, activities }, today, monthsBack = 6) {
  const buckets = [];
  const index = {};
  for (let i = monthsBack - 1; i >= 0; i--) {
    const r = monthRange(today, -i);
    const d = r.date;
    const label = d.getMonth() === 0
      ? `${d.toLocaleString('en-GB', { month: 'short' })} ${d.getFullYear()}`
      : d.toLocaleString('en-GB', { month: 'short' });
    const b = { key: r.key, label, days: new Set(), runs: 0, km: 0, activities: 0 };
    index[r.key] = b;
    buckets.push(b);
  }
  gymDates(exercises).forEach((date) => index[date.slice(0, 7)]?.days.add(date));
  (runs || []).forEach((r) => {
    const b = index[String(r.date).slice(0, 7)];
    if (b) { b.runs += 1; b.km += Number(r.distanceKm) || 0; }
  });
  (activities || []).forEach((a) => {
    const b = index[String(a.date).slice(0, 7)];
    if (b) b.activities += 1;
  });
  return buckets.map((b) => ({ key: b.key, label: b.label, workouts: b.days.size, runs: b.runs, km: Number(b.km.toFixed(1)), activities: b.activities }));
}

/**
 * Body-weight summary. bodyWeights is sorted oldest first.
 *  - avg7: average of the entries in the 7 days up to the latest entry
 *  - change14: latest minus the most recent entry at least 14 days before it
 */
export function weightMetrics(bodyWeights) {
  const list = [...(bodyWeights || [])].sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!list.length) return null;
  const latest = list[list.length - 1];
  const from7 = addDays(latest.date, -6);
  const week = list.filter((w) => w.date >= from7);
  const avg7 = week.reduce((s, w) => s + Number(w.weight), 0) / week.length;
  const cutoff = addDays(latest.date, -14);
  const before = list.filter((w) => w.date <= cutoff);
  const ref = before[before.length - 1];
  return {
    latest: Number(latest.weight),
    latestDate: latest.date,
    avg7: Math.round(avg7 * 10) / 10,
    change14: ref ? Math.round((latest.weight - ref.weight) * 10) / 10 : null,
    refDate: ref?.date || null,
  };
}

/** Dates (within a month range) for the calendar. */
export function calendarDates({ exercises, runs, activities }, range) {
  const pick = (dates) => [...new Set(dates.filter((d) => inRange(d, range.start, range.end)))];
  return {
    gym: pick([...gymDates(exercises)]),
    runs: pick((runs || []).map((r) => String(r.date).slice(0, 10))),
    activities: pick((activities || []).map((a) => String(a.date).slice(0, 10))),
  };
}

/** Longest run of consecutive weeks (Mon-Sun) with at least `perWeek` training days of any kind. */
export function longestWeekStreak({ exercises, runs, activities }, perWeek = 2) {
  const days = new Set([...gymDates(exercises)]);
  (runs || []).forEach((r) => days.add(String(r.date).slice(0, 10)));
  (activities || []).forEach((a) => days.add(String(a.date).slice(0, 10)));
  const perWeekCount = new Map();
  days.forEach((d) => {
    const w = weekStart(d);
    perWeekCount.set(w, (perWeekCount.get(w) || 0) + 1);
  });
  const weeks = [...perWeekCount.entries()].filter(([, n]) => n >= perWeek).map(([w]) => w).sort();
  let best = 0;
  let cur = 0;
  let prev = null;
  weeks.forEach((w) => {
    cur = prev && Math.round((parseISODate(w) - parseISODate(prev)) / 86400000) === 7 ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = w;
  });
  return best;
}
