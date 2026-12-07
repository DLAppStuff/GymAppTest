import { buildPrsCache } from './lifts';

// Combines two copies of the data (this device + the cloud) when both changed
// since they last synced, e.g. the app was open on the phone and the PC.
// It is a union: nothing logged on either side is lost. (The rare downside:
// something deleted on one side while the other side also changed can come back.)

const setSig = (s) => `${s.date}|${Number(s.weight) || 0}|${Number(s.reps) || 0}`;
const runSig = (r) => `${r.date}|${Number(r.distanceKm) || 0}|${Number(r.durationSec) || 0}`;
const actSig = (a) => `${a.date}|${a.type}|${a.label}|${Number(a.durationSec) || 0}`;

/** Stable keys: the item's id, or its content plus how often that content occurred so far. */
function keysOf(list, sig) {
  const seen = {};
  return list.map((item) => {
    if (item && item.id != null) return `id:${item.id}`;
    const s = sig(item);
    seen[s] = (seen[s] || 0) + 1;
    return `${s}#${seen[s]}`;
  });
}

export function unionList(local = [], remote = [], sig) {
  const have = new Set(keysOf(local, sig));
  const rk = keysOf(remote, sig);
  return [...local, ...remote.filter((_, i) => !have.has(rk[i]))];
}

const byDateAsc = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
const byDateDesc = (a, b) => -byDateAsc(a, b);

function mergeExercises(local = {}, remote = {}) {
  const out = {};
  new Set([...Object.keys(remote), ...Object.keys(local)]).forEach((name) => {
    const l = local[name];
    const r = remote[name];
    if (!l || !r) {
      out[name] = l || r;
      return;
    }
    // Array.prototype.sort is stable, so same-day sets keep their order.
    const sets = unionList(l.sets || [], r.sets || [], setSig).sort(byDateAsc);
    out[name] = { ...r, ...l, sets };
  });
  return out;
}

function mergeById(local = [], remote = []) {
  const ids = new Set(local.map((x) => x.id));
  return [...local, ...remote.filter((x) => !ids.has(x.id))];
}

function mergeSettings(local = {}, remote = {}) {
  return {
    ...remote,
    ...local,
    templates: mergeById(local.templates || [], remote.templates || []),
    milestonesSeen: [...new Set([...(remote.milestonesSeen || []), ...(local.milestonesSeen || [])])],
    milestonesInit: !!(local.milestonesInit || remote.milestonesInit),
  };
}

export function mergeStates(local, remote) {
  if (!remote) return local;
  if (!local) return remote;
  const exercises = mergeExercises(local.exercises, remote.exercises);
  const weights = new Map((remote.bodyWeights || []).map((w) => [w.date, w]));
  (local.bodyWeights || []).forEach((w) => weights.set(w.date, w)); // this device wins per day
  return {
    exercises,
    prs: buildPrsCache(exercises),
    bodyWeights: [...weights.values()].sort(byDateAsc),
    runs: unionList(local.runs || [], remote.runs || [], runSig).sort(byDateDesc),
    activities: unionList(local.activities || [], remote.activities || [], actSig).sort(byDateDesc),
    settings: mergeSettings(local.settings, remote.settings),
  };
}
