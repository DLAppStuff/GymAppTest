import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Plus, X, Trophy, Flag, ChevronRight, ArrowUp, ArrowDown } from 'lucide-react';
import FullScreen from '../components/FullScreen';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { undoToast } from '../components/ui/confirm';
import SetLogger from '../components/lift/SetLogger';
import { SetChips, EditSetDialog } from '../components/lift/SetChips';
import { HintCard, RECORD_NAMES } from '../components/lift/Records';
import { ExercisePicker, ExerciseFormDialog } from '../components/lift/ExerciseDialogs';
import { overloadHint, liftRecords, round1 } from '../lib/lifts';
import { formatClock } from '../lib/dates';

function useElapsed(startedAt) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return Math.floor((now - startedAt) / 1000);
}

function ExerciseBlock({ name, exercise, today, onLog, onEditSet, onOpen, onRemove, onMove, first, last }) {
  const isBw = !!exercise.isBodyweight;
  const hint = useMemo(() => overloadHint(exercise, today), [exercise, today]);
  const rec = useMemo(() => liftRecords(exercise), [exercise]);
  const todays = exercise.sets.map((s, idx) => ({ ...s, idx })).filter((s) => s.date === today);
  const best = isBw ? rec.bestReps && `${rec.bestReps.reps} reps` : rec.heaviest && `${round1(rec.heaviest.weight)} kg`;

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center gap-1">
          <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-1 text-left">
            <span className="fx-display truncate text-base font-bold">{name}</span>
            <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
          </button>
          {best && (
            <span className="flex shrink-0 items-center gap-1 text-xs text-[#f4c35a]">
              <Trophy size={13} /> {best}
            </span>
          )}
          <div className="ml-1 flex shrink-0">
            <button type="button" disabled={first} onClick={() => onMove(-1)} aria-label="Move up" className="rounded p-1 text-muted-foreground disabled:opacity-20"><ArrowUp size={15} /></button>
            <button type="button" disabled={last} onClick={() => onMove(1)} aria-label="Move down" className="rounded p-1 text-muted-foreground disabled:opacity-20"><ArrowDown size={15} /></button>
            <button type="button" onClick={onRemove} aria-label="Remove from workout" className="rounded p-1 text-muted-foreground"><X size={16} /></button>
          </div>
        </div>
        <HintCard hint={hint} today={today} compact />
        <SetLogger name={name} exercise={exercise} hint={hint} today={today} onLog={(v) => onLog(name, v)} compact />
        {todays.length > 0 && <SetChips sets={todays} isBw={isBw} onEdit={(idx) => onEditSet(name, idx)} />}
      </CardContent>
    </Card>
  );
}

/** Guided session: your exercises in a list, each with today's target and one-tap logging. */
export default function Workout({ open, workout, api, data, actions, today, onLog, onOpenExercise, onClose }) {
  const elapsed = useElapsed(workout?.startedAt || Date.now());
  const [picking, setPicking] = useState(false);
  const [creating, setCreating] = useState(false);
  const [edit, setEdit] = useState(null); // { name, idx }
  const [finishing, setFinishing] = useState(false);
  const [templateName, setTemplateName] = useState('');

  const names = (workout?.exercises || []).filter((n) => data.exercises[n]);

  const summary = useMemo(() => {
    let sets = 0;
    let volume = 0;
    names.forEach((n) => data.exercises[n].sets.forEach((s) => {
      if (s.date === (workout?.date || today)) { sets += 1; volume += s.weight * s.reps; }
    }));
    return { sets, volume };
  }, [names, data.exercises, workout, today]);

  if (!workout) return null;
  const template = (data.settings.templates || []).find((t) => t.id === workout.templateId);
  const changedFromTemplate = !template || template.exercises.join('|') !== names.join('|');

  const move = (i, d) => {
    const list = [...workout.exercises];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    api.setExercises(list);
  };

  const editSet = edit ? data.exercises[edit.name]?.sets[edit.idx] : null;

  const finish = () => {
    api.end();
    setFinishing(false);
    onClose();
  };

  return (
    <FullScreen
      open={open}
      onClose={onClose}
      kicker={`Workout · ${formatClock(elapsed)}`}
      title={workout.name}
      z={56}
      actions={(
        <Button size="sm" className="bg-brand text-white" onClick={() => { setTemplateName(template ? template.name : workout.name === 'Workout' ? '' : workout.name); setFinishing(true); }}>
          <Flag size={14} className="mr-1.5" /> Finish
        </Button>
      )}
    >
      <div className="space-y-3">
        {names.map((n, i) => (
          <ExerciseBlock
            key={n}
            name={n}
            exercise={data.exercises[n]}
            today={today}
            onLog={onLog}
            onOpen={() => onOpenExercise(n)}
            onEditSet={(name, idx) => setEdit({ name, idx })}
            onRemove={() => api.removeExercise(n)}
            onMove={(d) => move(workout.exercises.indexOf(n), d)}
            first={i === 0}
            last={i === names.length - 1}
          />
        ))}
        {!names.length && (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Add the exercises you're doing today. Each one shows what to beat from last time.
          </div>
        )}
        <Button variant="outline" className="h-11 w-full border-dashed" onClick={() => setPicking(true)}>
          <Plus size={16} className="mr-1.5" /> Add exercise
        </Button>
      </div>

      <ExercisePicker
        open={picking}
        onClose={() => setPicking(false)}
        exercises={data.exercises}
        selected={workout.exercises}
        onPick={(n) => api.addExercise(n)}
        onCreate={() => { setPicking(false); setCreating(true); }}
      />
      <ExerciseFormDialog
        open={creating}
        onClose={() => setCreating(false)}
        onSubmit={(v) => {
          const err = actions.addExercise(v);
          if (!err) api.addExercise(v.name.trim().replace(/\s+/g, ' '));
          return err;
        }}
      />
      <EditSetDialog
        open={!!editSet}
        set={editSet}
        isBw={!!data.exercises[edit?.name]?.isBodyweight}
        onClose={() => setEdit(null)}
        onDelete={() => {
          const undo = actions.deleteSet(edit.name, edit.idx);
          setEdit(null);
          undoToast('Set deleted', undo);
        }}
        onSave={(patch) => { actions.updateSet(edit.name, edit.idx, patch); setEdit(null); }}
      />

      <Dialog.Root open={finishing} onOpenChange={setFinishing}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-[71] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border p-5 shadow-2xl">
            <Dialog.Title className="fx-display text-center text-lg font-bold">Workout complete</Dialog.Title>
            <Dialog.Description className="text-center text-xs text-muted-foreground">{workout.name}</Dialog.Description>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                ['Time', formatClock(elapsed)],
                ['Sets', summary.sets],
                ['Volume', `${Math.round(summary.volume).toLocaleString('de-CH')} kg`],
              ].map(([l, v]) => (
                <div key={l} className="rounded-xl border border-border bg-black/25 px-2 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{l}</p>
                  <p className="mt-0.5 font-bold tabular-nums">{v}</p>
                </div>
              ))}
            </div>
            {workout.records.length > 0 && (
              <div className="mt-3 rounded-xl border border-[rgba(244,195,90,0.4)] bg-[rgba(244,195,90,0.08)] px-3 py-2">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#f4c35a]"><Trophy size={13} /> Records today</p>
                {[...new Map(workout.records.map((r) => [r.name, r])).values()].map((r) => (
                  <p key={r.name} className="text-xs text-muted-foreground">
                    <span className="text-foreground">{r.name}</span> · {r.kinds.map((k) => RECORD_NAMES[k]).join(', ')}
                  </p>
                ))}
              </div>
            )}
            {changedFromTemplate && names.length > 0 && (
              <div className="mt-4">
                <p className="mb-1 text-xs text-muted-foreground">{template ? 'Update the template with today\'s exercises, or save a new one:' : 'Save these exercises as a template for next time:'}</p>
                <div className="flex gap-2">
                  <Input value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder="Template name, e.g. Push A" />
                  <Button
                    variant="outline"
                    disabled={!templateName.trim()}
                    onClick={() => {
                      const sameName = template && template.name === templateName.trim();
                      actions.saveTemplate({ id: sameName ? template.id : undefined, name: templateName, exercises: names });
                      finish();
                    }}
                  >
                    Save
                  </Button>
                </div>
              </div>
            )}
            <div className="mt-5 flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setFinishing(false)}>Keep going</Button>
              <Button className="bg-brand flex-1 text-white" onClick={finish}>Finish</Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </FullScreen>
  );
}
