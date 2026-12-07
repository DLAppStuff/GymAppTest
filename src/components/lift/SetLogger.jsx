import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, CalendarDays, Hammer } from 'lucide-react';
import { fmtDate } from '../../lib/dates';
import { round1 } from '../../lib/lifts';

const parseNum = (v) => {
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};
const show = (n) => (Number.isFinite(n) ? String(round1(n)) : '');

function Stepper({ label, value, onChange, step, unit, min = 0 }) {
  const n = parseNum(value);
  const bump = (d) => onChange(show(Math.max(min, round1((Number.isFinite(n) ? n : 0) + d))));
  return (
    <div className="min-w-0 flex-1">
      <p className="mb-1 text-center text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}{unit ? ` (${unit})` : ''}</p>
      <div className="fx-stepper flex items-stretch overflow-hidden rounded-xl border border-border bg-black/30">
        <button type="button" aria-label={`Less ${label}`} onClick={() => bump(-step)} className="px-3 text-[#f5b98a] active:bg-white/10">
          <Minus size={18} />
        </button>
        <div className="flex min-w-0 flex-1 items-baseline justify-center">
          <input
            type="text"
            inputMode="decimal"
            value={value}
            onChange={(e) => onChange(e.target.value.replace(/[^0-9.,]/g, ''))}
            onFocus={(e) => e.target.select()}
            aria-label={label}
            className="!border-0 !bg-transparent !shadow-none w-full min-w-0 py-2.5 text-center text-2xl font-bold tabular-nums outline-none"
          />
        </div>
        <button type="button" aria-label={`More ${label}`} onClick={() => bump(step)} className="px-3 text-[#f5b98a] active:bg-white/10">
          <Plus size={18} />
        </button>
      </div>
    </div>
  );
}

/**
 * Quick set entry: big steppers pre-filled from today's last set, else the
 * overload target, else the last set ever. Values stay after logging so the
 * next set is one tap.
 */
export default function SetLogger({ name, exercise, hint, today, onLog, compact = false }) {
  const isBw = !!exercise?.isBodyweight;
  const prefill = useMemo(() => {
    const sets = exercise?.sets || [];
    const todays = sets.filter((s) => s.date === today);
    const lastToday = todays[todays.length - 1];
    if (lastToday) return { weight: lastToday.weight, reps: lastToday.reps };
    if (hint?.target) return hint.target;
    const last = sets[sets.length - 1];
    return last ? { weight: last.weight, reps: last.reps } : { weight: '', reps: '' };
  }, [exercise, hint, today]);

  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [date, setDate] = useState('');
  const [showDate, setShowDate] = useState(false);

  // Reset when switching exercise (not after every logged set).
  useEffect(() => {
    setWeight(show(Number(prefill.weight)));
    setReps(show(Number(prefill.reps)));
    setDate('');
    setShowDate(false);
  }, [name]); // eslint-disable-line react-hooks/exhaustive-deps

  const w = parseNum(weight);
  const r = parseNum(reps);
  const valid = r > 0 && Number.isInteger(r) && (isBw || w > 0);
  const step = !isBw && Number.isFinite(w) && w < 20 ? 1 : 2.5;
  const logDate = date || today;

  const submit = () => {
    if (!valid) return;
    onLog({ weight: isBw ? 0 : w, reps: r, date: logDate });
  };

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      <div className="flex gap-2">
        {!isBw && <Stepper label="Weight" unit="kg" value={weight} onChange={setWeight} step={step} />}
        <Stepper label="Reps" value={reps} onChange={setReps} step={1} />
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowDate((v) => !v)}
          className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs ${date && date !== today ? 'border-[#f4c35a] text-[#f4c35a]' : 'border-border text-muted-foreground'}`}
        >
          <CalendarDays size={15} />
          {logDate === today ? 'Today' : fmtDate(logDate, 'd MMM')}
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={!valid}
          className="bg-brand flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-base font-semibold text-white disabled:opacity-40"
        >
          <Hammer size={18} /> Log set
        </button>
      </div>
      {showDate && (
        <input
          type="date"
          value={logDate}
          max={today}
          onChange={(e) => setDate(e.target.value)}
          className="h-10 w-full rounded-xl border px-3 text-sm"
        />
      )}
    </div>
  );
}
