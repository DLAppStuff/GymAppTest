import { todayISO, toISODate, monthRange, weekStart, addDays } from './dates';
import { e1rm, recordsBrokenBy, prEvents, buildPrsCache, overloadHint, liftRecords } from './lifts';
import { weightMetrics, overviewMetrics, longestWeekStreak } from './stats';
import { mergeStates } from './merge';
import { createSync, normalizeState, readLocal } from './storage';
import { achievedMilestones } from './milestones';

const ex = (sets, extra = {}) => ({ category: 'Push', isBodyweight: false, sets, ...extra });
const s = (date, weight, reps, id) => ({ date, weight, reps, ...(id ? { id } : {}) });

describe('dates', () => {
  test('today uses local time, not UTC', () => {
    const d = new Date(2026, 11, 7, 0, 30); // 00:30 local
    expect(toISODate(d)).toBe('2026-12-07');
    expect(todayISO()).toBe(toISODate(new Date()));
  });
  test('ranges', () => {
    expect(monthRange('2026-12-07', -1)).toMatchObject({ start: '2026-11-01', end: '2026-11-30' });
    expect(monthRange('2026-03-15', -1)).toMatchObject({ start: '2026-02-01', end: '2026-02-28' });
    expect(weekStart('2026-12-13')).toBe('2026-12-07'); // Sunday -> Monday
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('lifts', () => {
  test('e1rm', () => {
    expect(e1rm(100, 1)).toBe(100);
    expect(e1rm(100, 5)).toBeCloseTo(116.7, 1);
    expect(e1rm(100, 20)).toBeNull();
  });

  test('records are derived, so deleting a typo fixes the PR', () => {
    const withTypo = { Bench: ex([s('2026-11-01', 60, 8), s('2026-11-03', 600, 8)]) };
    expect(buildPrsCache(withTypo).Bench.weight).toBe(600);
    const fixed = { Bench: ex([s('2026-11-01', 60, 8)]) };
    expect(buildPrsCache(fixed).Bench.weight).toBe(60);
  });

  test('first session is never a record; later ones are', () => {
    const e = ex([s('2026-11-01', 60, 8)]);
    expect(recordsBrokenBy(ex([]), s('2026-11-01', 60, 8))).toEqual([]);
    expect(recordsBrokenBy(e, s('2026-11-05', 62.5, 8))).toEqual(['weight', 'e1rm']);
    expect(recordsBrokenBy(e, s('2026-11-05', 60, 10))).toEqual(['e1rm']);
    expect(recordsBrokenBy(e, s('2026-11-05', 50, 5))).toEqual([]);
  });

  test('pr events and rep PRs', () => {
    const e = ex([s('2026-10-01', 60, 8), s('2026-11-01', 60, 10), s('2026-11-08', 65, 6)]);
    const ev = prEvents('Bench', e);
    expect(ev.map((x) => x.date)).toEqual(['2026-11-01', '2026-11-08']);
    const rec = liftRecords(e);
    expect(rec.heaviest.weight).toBe(65);
    expect(rec.repPRs.find((r) => r.reps === 8).weight).toBe(60);
  });

  test('overload hints', () => {
    expect(overloadHint(ex([]), '2026-12-07').tone).toBe('new');
    const reps = overloadHint(ex([s('2026-12-01', 60, 8), s('2026-12-01', 60, 7)]), '2026-12-07');
    expect(reps.tone).toBe('reps');
    expect(reps.target).toEqual({ weight: 60, reps: 9 });
    const up = overloadHint(ex([s('2026-12-01', 60, 12)]), '2026-12-07');
    expect(up.target).toEqual({ weight: 62.5, reps: 8 });
    const stall = overloadHint(ex([s('2026-11-20', 60, 8), s('2026-11-25', 60, 8), s('2026-12-01', 60, 8)]), '2026-12-07');
    expect(stall.tone).toBe('deload');
    expect(stall.target.weight).toBe(54);
    // Today's sets don't change the hint.
    const today = overloadHint(ex([s('2026-12-01', 60, 8), s('2026-12-07', 80, 8)]), '2026-12-07');
    expect(today.target).toEqual({ weight: 60, reps: 9 });
  });
});

describe('stats', () => {
  test('14-day change compares with ~14 days ago, not the first entry ever', () => {
    const m = weightMetrics([
      { date: '2026-01-01', weight: 90 },
      { date: '2026-11-20', weight: 80 },
      { date: '2026-12-07', weight: 79 },
    ]);
    expect(m.change14).toBe(-1);
    expect(m.avg7).toBe(79);
  });

  test('overview counts PRs per exercise per month', () => {
    const data = {
      exercises: {
        Bench: ex([s('2026-10-01', 60, 8), s('2026-12-02', 62.5, 8), s('2026-12-05', 65, 8)]),
        Squat: ex([s('2026-11-01', 80, 5), s('2026-11-10', 85, 5)], { category: 'Legs' }),
      },
      runs: [], activities: [],
    };
    const m = overviewMetrics(data, '2026-12-07');
    expect(m.prsThisMonth.map((p) => p.name)).toEqual(['Bench']);
    expect(m.prsLastMonth.map((p) => p.name)).toEqual(['Squat']);
    expect(m.workoutsThisWeek).toBe(0);
    expect(m.workoutsThisMonth).toBe(2);
  });

  test('week streak', () => {
    const data = { exercises: { A: ex([s('2026-11-02', 1, 1), s('2026-11-03', 1, 1), s('2026-11-09', 1, 1), s('2026-11-10', 1, 1), s('2026-11-23', 1, 1), s('2026-11-24', 1, 1)]) } };
    expect(longestWeekStreak(data, 2)).toBe(2);
  });

  test('milestones are reachable', () => {
    const data = { exercises: { Bench: ex([s('2026-11-01', 40, 8), s('2026-11-08', 60, 8)]) }, runs: [{ date: '2026-11-02', distanceKm: 10.4, durationSec: 3000 }] };
    const ids = achievedMilestones(data).map((m) => m.id);
    expect(ids).toEqual(expect.arrayContaining(['days:1', 'prs:1', 'km:10', 'lift:Bench:60']));
  });
});

describe('merge', () => {
  test('keeps work from both devices without duplicating shared history', () => {
    const shared = [s('2026-12-01', 60, 8), s('2026-12-01', 60, 8)];
    const local = normalizeState({ exercises: { Bench: ex([...shared, s('2026-12-07', 62.5, 8, 'a')]) }, runs: [] });
    const remote = normalizeState({
      exercises: { Bench: ex([...shared, s('2026-12-06', 61, 8, 'b')]), Row: ex([s('2026-12-06', 50, 10)], { category: 'Pull' }) },
      runs: [{ date: '2026-12-05', distanceKm: 5, durationSec: 1500 }],
    });
    const m = mergeStates(local, remote);
    expect(m.exercises.Bench.sets.map((x) => x.weight)).toEqual([60, 60, 61, 62.5]);
    expect(Object.keys(m.exercises).sort()).toEqual(['Bench', 'Row']);
    expect(m.runs).toHaveLength(1);
    expect(m.prs.Bench.weight).toBe(62.5);
  });
});

// Minimal in-memory stand-in for the Supabase client.
function fakeClient(row) {
  const db = { row, fail: false, upserts: 0, n: 1 };
  db.client = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => (db.fail ? { error: { message: 'network' } } : { data: db.row ? { ...db.row } : null, error: null }),
        }),
      }),
      upsert: (r) => ({
        select: () => ({
          single: async () => {
            if (db.fail) return { error: { message: 'network' } };
            db.upserts += 1;
            db.n += 1;
            db.row = { ...db.row, ...r, updated_at: `t${db.n}` };
            return { data: { updated_at: db.row.updated_at }, error: null };
          },
        }),
      }),
    }),
  };
  return db;
}

describe('sync', () => {
  beforeEach(() => localStorage.clear());
  const row = (exercises, t = 't1') => ({ exercises, prs: {}, body_weights: [], runs: [], activities: [], settings: {}, updated_at: t });

  test('writes locally at once, even before the cloud save', async () => {
    const db = fakeClient(row({}));
    const sync = createSync({ client: db.client, userId: 'u', delay: 10000 });
    const st = await sync.load();
    sync.save({ ...st, exercises: { Bench: ex([s('2026-12-07', 60, 8)]) } });
    expect(readLocal().exercises.Bench.sets).toHaveLength(1);
    expect(db.upserts).toBe(0);
    await sync.push();
    expect(db.upserts).toBe(1);
    expect(sync.getStatus()).toBe('synced');
  });

  test('merges instead of overwriting when another device saved meanwhile', async () => {
    const db = fakeClient(row({ Bench: ex([s('2026-12-01', 60, 8)]) }));
    let adopted = null;
    const sync = createSync({ client: db.client, userId: 'u', delay: 10000, onRemote: (x) => { adopted = x; } });
    const st = await sync.load();
    // The other device adds a Row exercise.
    db.row = { ...db.row, exercises: { ...db.row.exercises, Row: ex([s('2026-12-06', 50, 10)]) }, updated_at: 'other' };
    sync.save({ ...st, exercises: { Bench: ex([s('2026-12-01', 60, 8), s('2026-12-07', 62.5, 8)]) } });
    await sync.push();
    expect(Object.keys(db.row.exercises).sort()).toEqual(['Bench', 'Row']);
    expect(db.row.exercises.Bench.sets).toHaveLength(2);
    expect(adopted.exercises.Row).toBeTruthy();
  });

  test('failed save stays pending and is merged in on next load', async () => {
    const db = fakeClient(row({ Bench: ex([s('2026-12-01', 60, 8)]) }));
    const sync = createSync({ client: db.client, userId: 'u', delay: 10000 });
    const st = await sync.load();
    db.fail = true;
    sync.save({ ...st, exercises: { Bench: ex([s('2026-12-01', 60, 8), s('2026-12-07', 70, 5)]) } });
    await sync.push();
    expect(sync.getStatus()).toBe('error');
    db.fail = false;
    const again = await createSync({ client: db.client, userId: 'u' }).load();
    expect(again.exercises.Bench.sets).toHaveLength(2);
    expect(db.row.exercises.Bench.sets).toHaveLength(2);
  });
});
