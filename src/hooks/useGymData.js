import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { createSync, normalizeState } from '../lib/storage';
import { recordsBrokenBy } from '../lib/lifts';
import { normalizeDate } from '../lib/dates';

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
const byDateAsc = (a, b) => -byDateDesc(a, b);

/** Case/space-insensitive lookup of an existing exercise name. */
export const findExerciseName = (exercises, name) => {
  const key = name.trim().toLowerCase();
  return Object.keys(exercises || {}).find((n) => n.trim().toLowerCase() === key);
};

/**
 * All app data plus every action that changes it. Changes are saved through
 * the sync engine (local at once, cloud debounced, flushed when hidden).
 * Delete actions return an `undo` function.
 */
export default function useGymData(userId) {
  const [state, setState] = useState(null); // null until loaded
  const [syncStatus, setSyncStatus] = useState('saving');
  const syncRef = useRef(null);
  const skipSave = useRef(false);
  const stateRef = useRef(null);
  stateRef.current = state;

  useEffect(() => {
    let active = true;
    const sync = createSync({
      client: supabase,
      userId,
      onStatus: (s) => active && setSyncStatus(s),
      onRemote: (s) => {
        if (!active) return;
        skipSave.current = true;
        setState(s);
      },
    });
    syncRef.current = sync;
    sync.load().then((s) => {
      if (!active) return;
      skipSave.current = true;
      setState(s);
    });
    const onVisibility = () => (document.visibilityState === 'hidden' ? sync.flush() : sync.refresh());
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', sync.flush);
    window.addEventListener('online', sync.flush);
    return () => {
      active = false;
      sync.flush();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', sync.flush);
      window.removeEventListener('online', sync.flush);
    };
  }, [userId]);

  useEffect(() => {
    if (!state) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    syncRef.current?.save(state);
  }, [state]);

  const update = useCallback((fn) => setState((prev) => (prev ? fn(prev) : prev)), []);

  const actions = useMemo(() => {
    const patchExercise = (name, fn) => update((s) => {
      if (!s.exercises[name]) return s;
      return { ...s, exercises: { ...s.exercises, [name]: fn(s.exercises[name]) } };
    });
    const renameInSettings = (settings, from, to) => ({
      ...settings,
      templates: (settings.templates || []).map((t) => ({
        ...t,
        exercises: t.exercises.map((n) => (n === from ? to : n)),
      })),
    });

    return {
      /** Returns an error message, or null when added. */
      addExercise({ name, category, isBodyweight }) {
        const clean = name.trim().replace(/\s+/g, ' ');
        if (!clean) return 'Give the exercise a name.';
        const existing = findExerciseName(stateRef.current?.exercises, clean);
        if (existing) return `"${existing}" already exists.`;
        update((s) => ({ ...s, exercises: { ...s.exercises, [clean]: { category, isBodyweight: !!isBodyweight, sets: [] } } }));
        return null;
      },

      /** Rename and/or move to another category. Returns an error message or null. */
      editExercise(oldName, { name, category }) {
        const clean = name.trim().replace(/\s+/g, ' ');
        if (!clean) return 'Give the exercise a name.';
        const existing = findExerciseName(stateRef.current?.exercises, clean);
        if (existing && existing !== oldName) return `"${existing}" already exists.`;
        update((s) => {
          const ex = s.exercises[oldName];
          if (!ex) return s;
          const exercises = {};
          Object.entries(s.exercises).forEach(([n, e]) => {
            if (n === oldName) exercises[clean] = { ...e, category };
            else exercises[n] = e;
          });
          return { ...s, exercises, settings: clean === oldName ? s.settings : renameInSettings(s.settings, oldName, clean) };
        });
        return null;
      },

      deleteExercise(name) {
        const ex = stateRef.current?.exercises[name];
        if (!ex) return () => {};
        update((s) => {
          const exercises = { ...s.exercises };
          delete exercises[name];
          return { ...s, exercises };
        });
        return () => update((s) => (s.exercises[name] ? s : { ...s, exercises: { ...s.exercises, [name]: ex } }));
      },

      /** Logs a set; returns the records it broke (e.g. ['weight', 'e1rm']). */
      addSet(name, { weight, reps, date }) {
        const ex = stateRef.current?.exercises[name];
        if (!ex) return [];
        const set = { id: uid(), weight: ex.isBodyweight ? 0 : Number(weight) || 0, reps: Number(reps) || 0, date: normalizeDate(date) };
        const kinds = recordsBrokenBy(ex, set);
        patchExercise(name, (e) => ({ ...e, sets: [...e.sets, set].sort(byDateAsc) }));
        return kinds;
      },

      updateSet(name, index, patch) {
        patchExercise(name, (e) => ({
          ...e,
          sets: e.sets.map((s, i) => (i === index ? { ...s, ...patch, date: normalizeDate(patch.date || s.date) } : s)).sort(byDateAsc),
        }));
      },

      deleteSet(name, index) {
        const set = stateRef.current?.exercises[name]?.sets[index];
        if (!set) return () => {};
        patchExercise(name, (e) => ({ ...e, sets: e.sets.filter((_, i) => i !== index) }));
        return () => patchExercise(name, (e) => {
          const sets = [...e.sets];
          sets.splice(Math.min(index, sets.length), 0, set);
          return { ...e, sets };
        });
      },

      addRun({ date, distanceKm, durationSec }) {
        const run = { id: uid(), date: normalizeDate(date), distanceKm: Number(Number(distanceKm).toFixed(2)), durationSec: Math.round(Number(durationSec)) };
        update((s) => ({ ...s, runs: [...s.runs, run].sort(byDateDesc) }));
      },

      deleteRun(run) {
        update((s) => ({ ...s, runs: s.runs.filter((r) => r !== run) }));
        return () => update((s) => ({ ...s, runs: [...s.runs, run].sort(byDateDesc) }));
      },

      addActivity({ type, label, date, durationSec, notes }) {
        const entry = { id: Date.now(), type, label, date: normalizeDate(date), durationSec: Math.round(Number(durationSec)), notes: (notes || '').trim() };
        update((s) => ({ ...s, activities: [...s.activities, entry].sort(byDateDesc) }));
      },

      deleteActivity(entry) {
        update((s) => ({ ...s, activities: s.activities.filter((a) => a !== entry) }));
        return () => update((s) => ({ ...s, activities: [...s.activities, entry].sort(byDateDesc) }));
      },

      addWeight({ date, weight }) {
        const d = normalizeDate(date);
        update((s) => ({
          ...s,
          bodyWeights: [...s.bodyWeights.filter((w) => w.date !== d), { date: d, weight: Number(weight) }].sort(byDateAsc),
        }));
      },

      deleteWeight(entry) {
        update((s) => ({ ...s, bodyWeights: s.bodyWeights.filter((w) => w !== entry) }));
        return () => update((s) => ({
          ...s,
          bodyWeights: [...s.bodyWeights.filter((w) => w.date !== entry.date), entry].sort(byDateAsc),
        }));
      },

      saveTemplate(template) {
        const t = { id: template.id || uid(), name: template.name.trim() || 'Workout', exercises: [...template.exercises] };
        update((s) => {
          const list = s.settings.templates || [];
          const templates = list.some((x) => x.id === t.id) ? list.map((x) => (x.id === t.id ? t : x)) : [...list, t];
          return { ...s, settings: { ...s.settings, templates } };
        });
        return t;
      },

      deleteTemplate(id) {
        const t = (stateRef.current?.settings.templates || []).find((x) => x.id === id);
        update((s) => ({ ...s, settings: { ...s.settings, templates: s.settings.templates.filter((x) => x.id !== id) } }));
        return () => t && update((s) => ({ ...s, settings: { ...s.settings, templates: [...s.settings.templates, t] } }));
      },

      updateSettings(patch) {
        update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
      },

      /** Replace everything (import). Keeps this device's settings unless the file has some. */
      replaceAll(raw) {
        update((s) => normalizeState({ ...raw, settings: raw.settings || s.settings }));
      },
    };
  }, [update]);

  return { data: state, actions, syncStatus, syncNow: () => syncRef.current?.push() };
}
