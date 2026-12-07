import { gymDates, totalSets, longestWeekStreak } from './stats';
import { allPrEvents, liftRecords } from './lifts';

// Achievable milestones. Each track has a ladder of thresholds; reaching one
// shows a celebration once (ids are remembered in settings.milestonesSeen).
const TRACKS = [
  { key: 'days', icon: 'calendar', steps: [1, 10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000],
    title: (n) => (n === 1 ? 'First workout' : `${n} training days`),
    sub: (n) => (n === 1 ? 'The forge is lit.' : `${n} days in the gym.`) },
  { key: 'sets', icon: 'flame', steps: [100, 250, 500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000],
    title: (n) => `${n.toLocaleString('de-CH')} sets`,
    sub: (n) => `${n.toLocaleString('de-CH')} sets logged in total.` },
  { key: 'prs', icon: 'trophy', steps: [1, 5, 10, 25, 50, 75, 100, 150, 200, 300],
    title: (n) => (n === 1 ? 'First record' : `${n} records`),
    sub: (n) => (n === 1 ? 'You beat your own best.' : `You've beaten your own best ${n} times.`) },
  { key: 'streak', icon: 'shield', steps: [2, 4, 8, 12, 26, 52],
    title: (n) => `${n}-week streak`,
    sub: (n) => `${n} weeks in a row with 2+ training days.` },
  { key: 'km', icon: 'route', steps: [10, 25, 50, 100, 250, 500, 1000],
    title: (n) => `${n} km run`,
    sub: (n) => `${n} km on foot, all logged.` },
];

const PLATES = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200];
const BW_REPS = [10, 15, 20, 30, 50];

/** Current values for each track (used for progress bars too). */
export function milestoneValues(data) {
  const events = allPrEvents(data.exercises);
  return {
    days: gymDates(data.exercises).size,
    sets: totalSets(data.exercises),
    prs: events.length,
    streak: longestWeekStreak(data, 2),
    km: Math.floor((data.runs || []).reduce((s, r) => s + (Number(r.distanceKm) || 0), 0)),
  };
}

/** Every milestone reached so far: [{ id, icon, title, sub, rank }]. Higher rank = bigger. */
export function achievedMilestones(data) {
  const values = milestoneValues(data);
  const out = [];
  TRACKS.forEach((t) => {
    t.steps.forEach((n, i) => {
      if (values[t.key] >= n) out.push({ id: `${t.key}:${n}`, icon: t.icon, title: t.title(n), sub: t.sub(n), rank: i });
    });
  });
  Object.entries(data.exercises || {}).forEach(([name, ex]) => {
    const rec = liftRecords(ex);
    if (ex.isBodyweight) {
      BW_REPS.forEach((n, i) => {
        if ((rec.bestReps?.reps || 0) >= n) out.push({ id: `bw:${name}:${n}`, icon: 'dumbbell', title: `${n} reps`, sub: `${name}: ${n} reps in one set.`, rank: i });
      });
    } else {
      PLATES.forEach((n, i) => {
        if ((rec.heaviest?.weight || 0) >= n) out.push({ id: `lift:${name}:${n}`, icon: 'dumbbell', title: `${n} kg`, sub: `${name}: ${n} kg lifted.`, rank: i });
      });
    }
  });
  return out;
}

/** Next target per track, for the trophy hall: [{ key, icon, title, value, target, prevTarget }]. */
export function nextMilestones(data) {
  const values = milestoneValues(data);
  return TRACKS.map((t) => {
    const target = t.steps.find((n) => values[t.key] < n);
    const prevTarget = [...t.steps].reverse().find((n) => values[t.key] >= n) || 0;
    return target ? { key: t.key, icon: t.icon, title: t.title(target), value: values[t.key], target, prevTarget } : null;
  }).filter(Boolean);
}
