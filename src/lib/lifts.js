// Pure functions over one exercise: { category, isBodyweight, sets: [{ weight, reps, date, id? }] }.
// Records are always DERIVED from the sets, so deleting or fixing a typo'd set
// fixes the record too.

export const REP_PR_TARGETS = [1, 3, 5, 8, 10, 12];
const E1RM_MAX_REPS = 12; // the estimate gets unreliable beyond this

export const round1 = (n) => Math.round(n * 10) / 10;
/** Nearest 0.25 kg so suggestions match real plates. */
const roundPlate = (n) => Math.round(n * 4) / 4;

/** Estimated one-rep max (Epley). null when reps are too high to estimate. */
export function e1rm(weight, reps) {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (w <= 0 || r <= 0 || r > E1RM_MAX_REPS) return null;
  return r === 1 ? w : round1(w * (1 + r / 30));
}

/** Sets grouped per day, oldest first. Each set keeps its index in exercise.sets. */
export function sessionsOf(exercise) {
  const byDate = new Map();
  (exercise?.sets || []).forEach((set, idx) => {
    const date = set.date;
    if (!byDate.has(date)) byDate.set(date, []);
    byDate.get(date).push({ ...set, weight: Number(set.weight) || 0, reps: Number(set.reps) || 0, idx });
  });
  return [...byDate.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([date, sets]) => summarizeSession(date, sets));
}

function summarizeSession(date, sets) {
  let topWeight = 0;
  let maxReps = 0;
  let volume = 0;
  let totalReps = 0;
  let bestE1rm = null;
  sets.forEach((s) => {
    topWeight = Math.max(topWeight, s.weight);
    maxReps = Math.max(maxReps, s.reps);
    volume += s.weight * s.reps;
    totalReps += s.reps;
    const est = e1rm(s.weight, s.reps);
    if (est != null && (bestE1rm == null || est > bestE1rm)) bestE1rm = est;
  });
  const repsAtTop = Math.max(0, ...sets.filter((s) => s.weight === topWeight).map((s) => s.reps));
  return { date, sets, topWeight, repsAtTop, maxReps, volume, totalReps, bestE1rm };
}

/** All-time records for one exercise. */
export function liftRecords(exercise) {
  const isBw = !!exercise?.isBodyweight;
  const rec = { heaviest: null, e1rm: null, repPRs: [], bestReps: null, bestTotalReps: null };
  const sessions = sessionsOf(exercise);
  sessions.forEach((sess) => {
    sess.sets.forEach((s) => {
      if (isBw) {
        if (!rec.bestReps || s.reps > rec.bestReps.reps) rec.bestReps = { reps: s.reps, date: sess.date };
        return;
      }
      if (!rec.heaviest || s.weight > rec.heaviest.weight || (s.weight === rec.heaviest.weight && s.reps > rec.heaviest.reps)) {
        rec.heaviest = { weight: s.weight, reps: s.reps, date: sess.date };
      }
      const est = e1rm(s.weight, s.reps);
      if (est != null && (!rec.e1rm || est > rec.e1rm.value)) {
        rec.e1rm = { value: est, weight: s.weight, reps: s.reps, date: sess.date };
      }
    });
    if (isBw && (!rec.bestTotalReps || sess.totalReps > rec.bestTotalReps.reps)) {
      rec.bestTotalReps = { reps: sess.totalReps, date: sess.date };
    }
  });
  if (!isBw) {
    // Rep PR for N = heaviest weight moved for at least N reps.
    REP_PR_TARGETS.forEach((n) => {
      let best = null;
      sessions.forEach((sess) => sess.sets.forEach((s) => {
        if (s.reps >= n && s.weight > 0 && (!best || s.weight > best.weight)) best = { reps: n, weight: s.weight, date: sess.date };
      }));
      if (best) rec.repPRs.push(best);
    });
  }
  return rec;
}

/**
 * Which records would this new set break, given the exercise's earlier sets?
 * An exercise's very first session never counts as a record.
 * Returns e.g. ['weight', 'e1rm'] or ['reps'] (empty when none).
 */
export function recordsBrokenBy(exercise, set) {
  const prior = (exercise?.sets || []).filter((s) => s.date <= set.date);
  const earlierDays = prior.filter((s) => s.date < set.date);
  if (!earlierDays.length) return [];
  const w = Number(set.weight) || 0;
  const r = Number(set.reps) || 0;
  if (exercise.isBodyweight) {
    const best = Math.max(...prior.map((s) => Number(s.reps) || 0));
    return r > best ? ['reps'] : [];
  }
  const kinds = [];
  const heaviest = Math.max(...prior.map((s) => Number(s.weight) || 0));
  if (w > heaviest) kinds.push('weight');
  const est = e1rm(w, r);
  const bestEst = Math.max(0, ...prior.map((s) => e1rm(s.weight, s.reps) || 0));
  if (est != null && est > bestEst) kinds.push('e1rm');
  if (!kinds.length) {
    // Rep record: more weight than ever before for at least this many reps.
    const bestAtReps = Math.max(0, ...prior.filter((s) => Number(s.reps) >= r).map((s) => Number(s.weight) || 0));
    if (w > bestAtReps && bestAtReps > 0) kinds.push('reps');
  }
  return kinds;
}

/**
 * PR events: days on which an exercise beat its earlier best (heaviest weight
 * or estimated 1RM; best single-set reps for bodyweight). The first session
 * sets the baseline and is not an event.
 */
export function prEvents(name, exercise) {
  const events = [];
  const isBw = !!exercise?.isBodyweight;
  let bestW = null;
  let bestE = null;
  let bestR = null;
  sessionsOf(exercise).forEach((sess, i) => {
    if (isBw) {
      if (i > 0 && sess.maxReps > bestR) {
        events.push({ name, date: sess.date, kinds: ['reps'], value: sess.maxReps, previous: bestR, unit: 'reps' });
      }
      bestR = Math.max(bestR ?? 0, sess.maxReps);
      return;
    }
    if (i > 0) {
      const kinds = [];
      if (sess.topWeight > bestW) kinds.push('weight');
      if (sess.bestE1rm != null && sess.bestE1rm > (bestE ?? 0)) kinds.push('e1rm');
      if (kinds.length) {
        const byWeight = kinds.includes('weight');
        events.push({
          name,
          date: sess.date,
          kinds,
          value: byWeight ? sess.topWeight : sess.bestE1rm,
          previous: byWeight ? bestW : bestE,
          unit: 'kg',
        });
      }
    }
    bestW = Math.max(bestW ?? 0, sess.topWeight);
    if (sess.bestE1rm != null) bestE = Math.max(bestE ?? 0, sess.bestE1rm);
  });
  return events;
}

export function allPrEvents(exercises) {
  return Object.entries(exercises || {}).flatMap(([name, ex]) => prEvents(name, ex));
}

/**
 * The legacy `prs` map ({ name: { weight, date, previousWeight } }), rebuilt
 * from the sets. Still saved so older copies of the app keep working.
 */
export function buildPrsCache(exercises) {
  const out = {};
  Object.entries(exercises || {}).forEach(([name, ex]) => {
    const isBw = !!ex.isBodyweight;
    let best = null;
    let previous = 0;
    sessionsOf(ex).forEach((sess) => {
      const v = isBw ? sess.maxReps : sess.topWeight;
      if (best == null || v > best.weight) {
        previous = best ? best.weight : 0;
        best = { weight: round1(v), date: sess.date };
      }
    });
    if (best) out[name] = { ...best, previousWeight: round1(previous) };
  });
  return out;
}

const describeSets = (sets, isBw) =>
  sets.map((s) => (isBw ? `${s.reps}` : `${round1(s.weight)}×${s.reps}`)).join(', ');

/**
 * Progressive-overload hint from the sessions BEFORE `today`.
 * Returns { tone: 'new'|'reps'|'weight'|'deload', title, detail, last, target: { weight, reps } }.
 */
export function overloadHint(exercise, today) {
  const isBw = !!exercise?.isBodyweight;
  const past = sessionsOf(exercise).filter((s) => s.date < today);
  if (!past.length) {
    return {
      tone: 'new',
      title: 'First session',
      detail: isBw ? 'Do as many clean reps as you can. That becomes your baseline.' : 'Pick a weight you can lift for 8–10 clean reps.',
      last: null,
      target: null,
    };
  }
  const last = past[past.length - 1];
  const lastText = describeSets(last.sets, isBw);
  const recent = past.slice(-3);

  if (isBw) {
    const R = last.maxReps;
    const stalled = recent.length === 3 && recent.every((s) => s.maxReps <= recent[0].maxReps);
    if (stalled) {
      return { tone: 'deload', title: 'Plateau', detail: `Stuck at ${R} reps for 3 sessions. Add one extra set today, or slow the reps down.`, last: { date: last.date, text: lastText }, target: { weight: 0, reps: R } };
    }
    return { tone: 'reps', title: `Aim for ${R + 1} reps`, detail: `Your best set last time was ${R} reps. Beat it by one.`, last: { date: last.date, text: lastText }, target: { weight: 0, reps: R + 1 } };
  }

  const W = last.topWeight;
  const R = last.repsAtTop;
  const step = W >= 20 ? 2.5 : 1;
  const sameStall =
    recent.length === 3 &&
    recent.every((s) => s.topWeight === W) &&
    recent[2].repsAtTop <= recent[0].repsAtTop;
  if (sameStall) {
    const deload = roundPlate(Math.max(step, W * 0.9));
    return {
      tone: 'deload',
      title: 'Plateau',
      detail: `${round1(W)} kg × ${R} for 3 sessions. Drop to ${round1(deload)} kg for a session, then build back up.`,
      last: { date: last.date, text: lastText },
      target: { weight: deload, reps: R },
    };
  }
  if (R >= 12) {
    const next = roundPlate(W + step);
    return {
      tone: 'weight',
      title: `Go up to ${round1(next)} kg`,
      detail: `You hit ${round1(W)} kg × ${R}. Time for more weight, aim for 8+ reps.`,
      last: { date: last.date, text: lastText },
      target: { weight: next, reps: 8 },
    };
  }
  return {
    tone: 'reps',
    title: `${round1(W)} kg × ${R + 1}`,
    detail: `Beat last time by one rep, or try ${round1(roundPlate(W + step))} kg × ${R}.`,
    last: { date: last.date, text: lastText },
    target: { weight: W, reps: R + 1 },
  };
}
