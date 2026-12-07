import React, { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Trash2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { round1 } from '../../lib/lifts';

export const setLabel = (s, isBw) => (isBw ? `${s.reps} reps` : `${round1(s.weight)} × ${s.reps}`);

/** Sets as tappable chips; tapping one opens the editor. sets carry `idx` (index in exercise.sets). */
export function SetChips({ sets, isBw, onEdit, numbered = true }) {
  if (!sets.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {sets.map((s, i) => (
        <button
          key={s.id || `${s.idx}-${i}`}
          type="button"
          onClick={() => onEdit(s.idx)}
          className="fx-setchip flex items-center gap-1.5 rounded-lg border border-border bg-black/25 px-2.5 py-1.5 text-sm tabular-nums"
        >
          {numbered && <span className="text-[10px] text-muted-foreground">{i + 1}</span>}
          <span className="font-semibold">{setLabel(s, isBw)}</span>
        </button>
      ))}
    </div>
  );
}

/** Edit or delete any set, from any day. */
export function EditSetDialog({ open, set, isBw, onSave, onDelete, onClose }) {
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [date, setDate] = useState('');

  useEffect(() => {
    if (set) {
      setWeight(String(round1(set.weight)));
      setReps(String(set.reps));
      setDate(set.date);
    }
  }, [set]);

  const w = parseFloat(String(weight).replace(',', '.'));
  const r = parseInt(reps, 10);
  const valid = r > 0 && (isBw || w > 0) && /^\d{4}-\d{2}-\d{2}$/.test(date);

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[71] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border p-5 shadow-2xl">
          <Dialog.Title className="fx-display text-base font-semibold">Edit set</Dialog.Title>
          <Dialog.Description className="sr-only">Change or delete this set</Dialog.Description>
          <div className={`mt-4 grid gap-2 ${isBw ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {!isBw && (
              <div>
                <Label htmlFor="edit-weight">Weight (kg)</Label>
                <Input id="edit-weight" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
              </div>
            )}
            <div>
              <Label htmlFor="edit-reps">Reps</Label>
              <Input id="edit-reps" inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="edit-date">Date</Label>
              <Input id="edit-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-1.5" />
            </div>
          </div>
          <div className="mt-5 flex items-center gap-2">
            <Button variant="ghost" onClick={onDelete} className="text-[#ef5a6f] hover:text-[#ef5a6f]">
              <Trash2 size={16} className="mr-1.5" /> Delete
            </Button>
            <div className="flex-1" />
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button className="bg-brand text-white" disabled={!valid} onClick={() => onSave({ weight: isBw ? 0 : w, reps: r, date })}>
              Save
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
