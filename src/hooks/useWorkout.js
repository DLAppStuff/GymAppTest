import { useCallback, useEffect, useState } from 'react';

// The workout in progress lives on this device only (like a timer):
// { startedAt, date, name, templateId, exercises: [name], records: [{ name, kinds }] }.
// The sets themselves are normal sets, saved and synced like any other.
const LS = 'gymActiveWorkout';

export default function useWorkout() {
  const [workout, setWorkout] = useState(() => {
    try { return JSON.parse(localStorage.getItem(LS)) || null; } catch { return null; }
  });

  useEffect(() => {
    try {
      if (workout) localStorage.setItem(LS, JSON.stringify(workout));
      else localStorage.removeItem(LS);
    } catch { /* ignore */ }
  }, [workout]);

  const start = useCallback(({ name = 'Workout', templateId = null, exercises = [], date }) => {
    setWorkout({ startedAt: Date.now(), date, name, templateId, exercises: [...new Set(exercises)], records: [] });
  }, []);
  const addExercise = useCallback((n) => setWorkout((w) => (w && !w.exercises.includes(n) ? { ...w, exercises: [...w.exercises, n] } : w)), []);
  const removeExercise = useCallback((n) => setWorkout((w) => (w ? { ...w, exercises: w.exercises.filter((x) => x !== n) } : w)), []);
  const renameExercise = useCallback((from, to) => setWorkout((w) => (w ? { ...w, exercises: w.exercises.map((x) => (x === from ? to : x)) } : w)), []);
  const setExercises = useCallback((list) => setWorkout((w) => (w ? { ...w, exercises: list } : w)), []);
  const noteRecord = useCallback((name, kinds) => setWorkout((w) => (w ? { ...w, records: [...w.records, { name, kinds }] } : w)), []);
  const end = useCallback(() => setWorkout(null), []);

  return { workout, start, addExercise, removeExercise, renameExercise, setExercises, noteRecord, end };
}
