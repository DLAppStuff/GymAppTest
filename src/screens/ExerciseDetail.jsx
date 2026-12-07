import React, { useMemo, useState } from 'react';
import { Pencil } from 'lucide-react';
import FullScreen from '../components/FullScreen';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import Segmented from '../components/ui/segmented';
import { undoToast } from '../components/ui/confirm';
import ExerciseCharts from '../components/ExerciseCharts';
import SetLogger from '../components/lift/SetLogger';
import { SetChips, EditSetDialog } from '../components/lift/SetChips';
import { RecordsPanel, HintCard } from '../components/lift/Records';
import { ExerciseFormDialog } from '../components/lift/ExerciseDialogs';
import { sessionsOf, liftRecords, overloadHint, round1 } from '../lib/lifts';
import { relativeDay } from '../lib/dates';

/** Everything about one exercise: today's target, quick logging, records, charts, history. */
export default function ExerciseDetail({ name, data, actions, today, onClose, onLog, onRenamed, confirm }) {
  const exercise = name ? data.exercises[name] : null;
  const isBw = !!exercise?.isBodyweight;
  const [chart, setChart] = useState('top');
  const [editIdx, setEditIdx] = useState(null);
  const [editingExercise, setEditingExercise] = useState(false);
  const [historyCount, setHistoryCount] = useState(8);

  const sessions = useMemo(() => (exercise ? sessionsOf(exercise) : []), [exercise]);
  const records = useMemo(() => (exercise ? liftRecords(exercise) : null), [exercise]);
  const hint = useMemo(() => (exercise ? overloadHint(exercise, today) : null), [exercise, today]);
  const todays = sessions.find((s) => s.date === today);

  const chartData = useMemo(() => {
    if (isBw) {
      return {
        primary: sessions.map((s) => ({ date: s.date, v: s.maxReps })),
        secondary: sessions.map((s) => ({ date: s.date, v: s.totalReps })),
      };
    }
    return {
      primary: sessions
        .filter((s) => chart === 'top' || s.bestE1rm != null)
        .map((s) => ({ date: s.date, v: chart === 'top' ? s.topWeight : s.bestE1rm })),
      secondary: sessions.map((s) => ({ date: s.date, v: s.volume })),
    };
  }, [sessions, chart, isBw]);

  if (!exercise) return null;
  const editSet = editIdx != null ? exercise.sets[editIdx] : null;

  const removeSet = (idx) => {
    const s = exercise.sets[idx];
    const undo = actions.deleteSet(name, idx);
    setEditIdx(null);
    undoToast('Set deleted', undo, { description: `${name}: ${isBw ? `${s.reps} reps` : `${round1(s.weight)} kg × ${s.reps}`}` });
  };

  const removeExercise = async () => {
    const ok = await confirm({
      title: `Delete ${name}?`,
      body: `This removes the exercise and all ${exercise.sets.length} of its sets. You can undo right after.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    setEditingExercise(false);
    const undo = actions.deleteExercise(name);
    onClose();
    undoToast(`${name} deleted`, undo);
  };

  return (
    <FullScreen
      open={!!exercise}
      onClose={onClose}
      title={name}
      kicker={`${exercise.category} · ${isBw ? 'bodyweight' : 'weighted'}`}
      actions={(
        <button type="button" onClick={() => setEditingExercise(true)} aria-label="Edit exercise" className="rounded-full p-2 text-muted-foreground hover:bg-white/5">
          <Pencil size={18} />
        </button>
      )}
    >
      <div className="space-y-4">
        <HintCard hint={hint} today={today} />

        <Card>
          <CardContent className="space-y-3 p-4">
            <SetLogger name={name} exercise={exercise} hint={hint} today={today} onLog={(v) => onLog(name, v)} />
            <div>
              <p className="mb-1.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Today</p>
              {todays ? (
                <SetChips sets={todays.sets} isBw={isBw} onEdit={setEditIdx} />
              ) : (
                <p className="text-sm text-muted-foreground">No sets yet today.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <RecordsPanel records={records} isBw={isBw} today={today} />

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 p-4 pb-2">
            <CardTitle className="text-base">Progress</CardTitle>
            {!isBw && (
              <Segmented
                size="sm"
                className="w-48"
                options={[{ value: 'top', label: 'Top set' }, { value: 'e1rm', label: 'Est. 1RM' }]}
                value={chart}
                onChange={setChart}
              />
            )}
          </CardHeader>
          <CardContent className="h-72 p-4 pt-0">
            <ExerciseCharts
              weightData={chartData.primary.map((r) => ({ date: r.date, p: r.v }))}
              volumeData={chartData.secondary.map((r) => ({ date: r.date, s: r.v }))}
              primaryKey="p"
              secondaryKey="s"
              primaryLabel={isBw ? 'Best set' : chart === 'top' ? 'Top set' : 'Est. 1RM'}
              primaryAxisLabel={isBw ? 'reps' : 'kg'}
              secondaryLabel={isBw ? 'Total reps' : 'Volume'}
              secondaryAxisLabel={isBw ? 'reps' : 'kg'}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-base">History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-4 pt-0">
            {!sessions.length && <p className="text-sm text-muted-foreground">Nothing logged yet.</p>}
            {[...sessions].reverse().slice(0, historyCount).map((s) => (
              <div key={s.date} className="border-b border-border pb-3 last:border-0 last:pb-0">
                <div className="mb-1.5 flex items-baseline justify-between text-xs">
                  <span className="font-semibold text-foreground">{relativeDay(s.date, today)}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {s.sets.length} sets · {isBw ? `${s.totalReps} reps` : `${Math.round(s.volume).toLocaleString('de-CH')} kg`}
                  </span>
                </div>
                <SetChips sets={s.sets} isBw={isBw} onEdit={setEditIdx} numbered={false} />
              </div>
            ))}
            {sessions.length > historyCount && (
              <button type="button" onClick={() => setHistoryCount((n) => n + 12)} className="w-full rounded-lg py-2 text-sm text-[#f5b98a] hover:bg-white/5">
                Show more ({sessions.length - historyCount} older days)
              </button>
            )}
          </CardContent>
        </Card>
      </div>

      <EditSetDialog
        open={editSet != null}
        set={editSet}
        isBw={isBw}
        onClose={() => setEditIdx(null)}
        onDelete={() => removeSet(editIdx)}
        onSave={(patch) => { actions.updateSet(name, editIdx, patch); setEditIdx(null); }}
      />
      <ExerciseFormDialog
        open={editingExercise}
        onClose={() => setEditingExercise(false)}
        initial={{ name, category: exercise.category, isBodyweight: isBw }}
        onSubmit={(v) => {
          const err = actions.editExercise(name, v);
          if (!err) onRenamed(v.name.trim().replace(/\s+/g, ' '));
          return err;
        }}
        onDelete={removeExercise}
      />
    </FullScreen>
  );
}
