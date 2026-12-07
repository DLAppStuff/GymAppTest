import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Plus, Search, Trash2, Check } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import Segmented from '../ui/segmented';
import { CATEGORIES } from '../../lib/stats';
import { relativeDay } from '../../lib/dates';

const Shell = ({ open, onClose, title, children, wide }) => (
  <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm" />
      <Dialog.Content
        className={`fixed left-1/2 top-[8vh] z-[71] max-h-[84vh] w-[calc(100%-2rem)] -translate-x-1/2 overflow-y-auto rounded-2xl border border-border p-5 shadow-2xl ${wide ? 'max-w-md' : 'max-w-sm'}`}
      >
        <Dialog.Title className="fx-display text-base font-semibold">{title}</Dialog.Title>
        <Dialog.Description className="sr-only">{title}</Dialog.Description>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);

/**
 * Add a new exercise, or edit one (rename / move category / delete).
 * onSubmit returns an error message or null.
 */
export function ExerciseFormDialog({ open, onClose, initial, onSubmit, onDelete }) {
  const editing = !!initial?.name;
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Push');
  const [isBw, setIsBw] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || '');
    setCategory(initial?.category || 'Push');
    setIsBw(!!initial?.isBodyweight);
    setError(null);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e) => {
    e.preventDefault();
    const err = onSubmit({ name, category, isBodyweight: isBw });
    if (err) setError(err);
    else onClose();
  };

  return (
    <Shell open={open} onClose={onClose} title={editing ? 'Edit exercise' : 'New exercise'}>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <div>
          <Label htmlFor="ex-name">Name</Label>
          <Input id="ex-name" autoFocus={!editing} value={name} onChange={(e) => { setName(e.target.value); setError(null); }} placeholder="e.g. Incline Bench Press" />
        </div>
        <div>
          <Label>Category</Label>
          <Segmented options={CATEGORIES.map((c) => ({ value: c, label: c }))} value={category} onChange={setCategory} className="mt-1" />
        </div>
        {!editing && (
          <div>
            <Label>Type</Label>
            <Segmented
              options={[{ value: 'w', label: 'Weighted' }, { value: 'bw', label: 'Bodyweight' }]}
              value={isBw ? 'bw' : 'w'}
              onChange={(v) => setIsBw(v === 'bw')}
              className="mt-1"
            />
          </div>
        )}
        {error && <p className="text-sm text-[#ef5a6f]">{error}</p>}
        <div className="flex items-center gap-2 pt-2">
          {editing && onDelete && (
            <Button type="button" variant="ghost" onClick={onDelete} className="text-[#ef5a6f] hover:text-[#ef5a6f]">
              <Trash2 size={16} className="mr-1.5" /> Delete
            </Button>
          )}
          <div className="flex-1" />
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" className="bg-brand text-white">{editing ? 'Save' : 'Add'}</Button>
        </div>
      </form>
    </Shell>
  );
}

/**
 * Pick one or more exercises (for a workout or a template).
 * `selected` are already chosen; onPick(name) toggles / adds.
 */
export function ExercisePicker({ open, onClose, exercises, selected = [], onPick, onCreate, title = 'Add exercise', multi = false }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  useEffect(() => { if (open) setQ(''); }, [open]);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return Object.entries(exercises || {})
      .filter(([n, e]) => (cat === 'All' || e.category === cat) && (!query || n.toLowerCase().includes(query)))
      .map(([n, e]) => ({ name: n, category: e.category, last: e.sets.length ? e.sets[e.sets.length - 1].date : null }))
      .sort((a, b) => (b.last || '').localeCompare(a.last || '') || a.name.localeCompare(b.name));
  }, [exercises, q, cat]);

  return (
    <Shell open={open} onClose={onClose} title={title} wide>
      <div className="relative mt-3">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search exercises" className="pl-9" />
      </div>
      <Segmented size="sm" options={['All', ...CATEGORIES].map((c) => ({ value: c, label: c }))} value={cat} onChange={setCat} className="mt-2" />
      <div className="mt-2 space-y-1">
        {list.map((e) => {
          const on = selected.includes(e.name);
          return (
            <button
              key={e.name}
              type="button"
              onClick={() => { onPick(e.name); if (!multi) onClose(); }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${on ? 'bg-[rgba(249,115,22,0.15)]' : 'hover:bg-white/5'}`}
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{e.name}</span>
                <span className="text-[11px] text-muted-foreground">{e.category}{e.last ? ` · ${relativeDay(e.last)}` : ' · never'}</span>
              </span>
              {on && <Check size={16} className="shrink-0 text-[#f4c35a]" />}
            </button>
          );
        })}
        {!list.length && <p className="px-3 py-4 text-center text-sm text-muted-foreground">No exercises found.</p>}
      </div>
      <div className="mt-3 flex gap-2">
        {onCreate && (
          <Button variant="outline" className="flex-1" onClick={onCreate}>
            <Plus size={16} className="mr-1.5" /> New exercise
          </Button>
        )}
        {multi && <Button className="bg-brand flex-1 text-white" onClick={onClose}>Done</Button>}
      </div>
    </Shell>
  );
}
