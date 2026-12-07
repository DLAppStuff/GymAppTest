import { mergeStates } from './merge';
import { buildPrsCache } from './lifts';
import { normalizeDate } from './dates';

// localStorage keys are the original app's, so data already on a device is kept.
const LS_PROGRESS = 'gymProgress_v3';
const LS_WEIGHTS = 'bodyWeights';
const LS_RUNS = 'runs';
const LS_ACTIVITIES = 'activities';
const LS_SETTINGS = 'gymSettings';
const LS_META = 'gymSyncMeta'; // { userId, base (cloud updated_at we last saw), dirty }

export const DEFAULT_SETTINGS = {
  templates: [], // [{ id, name, exercises: [exerciseName] }]
  milestonesSeen: [],
  milestonesInit: false,
  restSeconds: 90,
  autoRest: true,
};

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** Fills defaults and cleans up dates/numbers so the rest of the app can trust the shape. */
export function normalizeState(raw = {}) {
  const exercises = {};
  Object.entries(raw.exercises || {}).forEach(([name, ex]) => {
    if (!ex || typeof ex !== 'object') return;
    exercises[name] = {
      ...ex,
      category: ex.category || 'Push',
      isBodyweight: !!ex.isBodyweight,
      sets: (ex.sets || []).filter(Boolean).map((s) => ({ ...s, date: normalizeDate(s.date), weight: num(s.weight), reps: num(s.reps) })),
    };
  });
  return {
    exercises,
    prs: raw.prs || buildPrsCache(exercises),
    bodyWeights: (raw.bodyWeights || []).filter(Boolean).map((w) => ({ ...w, date: normalizeDate(w.date), weight: num(w.weight) })),
    runs: (raw.runs || []).filter(Boolean).map((r) => ({ ...r, date: normalizeDate(r.date) })),
    activities: (raw.activities || []).filter(Boolean).map((a) => ({ ...a, date: normalizeDate(a.date) })),
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings || {}) },
  };
}

export function hasData(s) {
  return !!s && (
    Object.keys(s.exercises || {}).length > 0 ||
    (s.bodyWeights || []).length > 0 ||
    (s.runs || []).length > 0 ||
    (s.activities || []).length > 0
  );
}

const readJSON = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};

export function readLocal() {
  const progress = readJSON(LS_PROGRESS, {});
  return normalizeState({
    exercises: progress.exercises,
    prs: progress.prs,
    bodyWeights: readJSON(LS_WEIGHTS, []),
    runs: readJSON(LS_RUNS, []),
    activities: readJSON(LS_ACTIVITIES, []),
    settings: readJSON(LS_SETTINGS, {}),
  });
}

export function writeLocal(state) {
  try {
    localStorage.setItem(LS_PROGRESS, JSON.stringify({ exercises: state.exercises, prs: buildPrsCache(state.exercises) }));
    localStorage.setItem(LS_WEIGHTS, JSON.stringify(state.bodyWeights || []));
    localStorage.setItem(LS_RUNS, JSON.stringify(state.runs || []));
    localStorage.setItem(LS_ACTIVITIES, JSON.stringify(state.activities || []));
    localStorage.setItem(LS_SETTINGS, JSON.stringify(state.settings || DEFAULT_SETTINGS));
  } catch (err) {
    console.error('Failed to write local data:', err);
  }
}

const readMeta = () => readJSON(LS_META, {});
const writeMeta = (meta) => {
  try { localStorage.setItem(LS_META, JSON.stringify(meta)); } catch { /* ignore */ }
};

const COLS = 'exercises, prs, body_weights, runs, activities, updated_at';

function fromRow(row, fallbackSettings) {
  return normalizeState({
    exercises: row.exercises,
    prs: row.prs,
    bodyWeights: row.body_weights,
    runs: row.runs,
    activities: row.activities,
    settings: row.settings || fallbackSettings,
  });
}

/**
 * Keeps this device and the cloud in step.
 *  - every change is written to localStorage at once (nothing lost if the app closes)
 *  - the cloud write is debounced, and flushed when the app is hidden
 *  - before writing, it checks whether another device saved in the meantime;
 *    if so the two copies are merged instead of one overwriting the other
 *  - changes that couldn't reach the cloud stay marked "dirty" and are sent later
 * Status: 'local' | 'synced' | 'pending' | 'saving' | 'offline' | 'error'
 */
export function createSync({ client, userId, onRemote, onStatus, delay = 800 }) {
  const cloud = !!(client && userId);
  let base = null;
  let latest = null;
  let timer = null;
  let pushing = null;
  let supportsSettings = true;
  let status = cloud ? 'saving' : 'local';

  const setStatus = (s) => {
    status = s;
    onStatus?.(s);
  };
  const failed = (err) => {
    console.error('Cloud sync failed (kept on this device):', err);
    setStatus(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error');
  };
  const table = () => client.from('gym_data');

  async function fetchRow() {
    if (supportsSettings) {
      const res = await table().select(`${COLS}, settings`).eq('user_id', userId).maybeSingle();
      // Column missing (migration 0004 not run yet): keep settings on this device only.
      if (res.error && /settings/.test(res.error.message || '')) supportsSettings = false;
      else return res;
    }
    return table().select(COLS).eq('user_id', userId).maybeSingle();
  }

  function toRow(s) {
    const row = {
      user_id: userId,
      exercises: s.exercises,
      prs: buildPrsCache(s.exercises),
      body_weights: s.bodyWeights,
      runs: s.runs,
      activities: s.activities,
    };
    if (supportsSettings) row.settings = s.settings;
    return row;
  }

  async function load() {
    const local = readLocal();
    const meta = readMeta();
    latest = local;
    if (!cloud) {
      setStatus('local');
      return local;
    }
    const { data, error } = await fetchRow();
    if (error) {
      failed(error);
      if (meta.userId === userId) base = meta.base || null;
      return local;
    }
    if (!data) {
      // First sign-in: seed the cloud from this device.
      if (hasData(local)) {
        writeMeta({ userId, base: null, dirty: true });
        await push();
      } else {
        setStatus('synced');
      }
      return latest;
    }
    const remote = fromRow(data, local.settings);
    base = data.updated_at;
    if (meta.dirty && meta.userId === userId && hasData(local)) {
      // This device has changes that never reached the cloud: merge, then send.
      latest = mergeStates(local, remote);
      writeLocal(latest);
      writeMeta({ userId, base, dirty: true });
      await push();
      return latest;
    }
    latest = remote;
    writeLocal(remote);
    writeMeta({ userId, base, dirty: false });
    setStatus('synced');
    return remote;
  }

  function save(state) {
    latest = state;
    writeLocal(state);
    if (!cloud) return;
    writeMeta({ userId, base, dirty: true });
    setStatus('pending');
    clearTimeout(timer);
    timer = setTimeout(push, delay);
  }

  async function doPush() {
    clearTimeout(timer);
    timer = null;
    const sending = latest;
    setStatus('saving');
    try {
      const head = await table().select('updated_at').eq('user_id', userId).maybeSingle();
      if (head.error) throw head.error;
      let toSave = sending;
      if (head.data && head.data.updated_at !== base) {
        // Another device saved since we last synced: merge instead of overwriting.
        const full = await fetchRow();
        if (full.error) throw full.error;
        if (full.data) toSave = mergeStates(sending, fromRow(full.data, sending.settings));
        if (latest === sending) {
          latest = toSave;
          writeLocal(toSave);
          onRemote?.(toSave);
        }
      }
      const res = await table().upsert(toRow(toSave), { onConflict: 'user_id' }).select('updated_at').single();
      if (res.error) throw res.error;
      base = res.data.updated_at;
      const clean = latest === toSave;
      writeMeta({ userId, base, dirty: !clean });
      if (clean) setStatus('synced');
      else {
        setStatus('pending');
        timer = setTimeout(push, delay);
      }
    } catch (err) {
      failed(err);
    }
  }

  function push() {
    if (!cloud || !latest) return Promise.resolve();
    if (pushing) {
      // One push at a time; queue another once this one is done.
      return pushing.then(() => (readMeta().dirty ? push() : undefined));
    }
    pushing = doPush().finally(() => { pushing = null; });
    return pushing;
  }

  /** Send now (app hidden / closing). */
  function flush() {
    if (cloud && (timer || readMeta().dirty)) push();
  }

  /** App came back to the foreground: pick up changes made on another device. */
  async function refresh() {
    if (!cloud) return;
    if (readMeta().dirty) return push();
    const head = await table().select('updated_at').eq('user_id', userId).maybeSingle();
    if (head.error || !head.data || head.data.updated_at === base) return undefined;
    const full = await fetchRow();
    if (full.error || !full.data || readMeta().dirty) return undefined;
    const remote = fromRow(full.data, latest?.settings);
    base = full.data.updated_at;
    latest = remote;
    writeLocal(remote);
    writeMeta({ userId, base, dirty: false });
    onRemote?.(remote);
    setStatus('synced');
    return undefined;
  }

  return { load, save, push, flush, refresh, getStatus: () => status };
}
