import React, { useMemo, useState } from 'react';
import { Plus, Trophy, ArrowUpCircle, Repeat, PauseCircle, Sparkles, Check, Search, X } from 'lucide-react';
import Sparkline from '../components/lift/Sparkline';
import { sessionsOf, liftRecords, overloadHint, round1 } from '../lib/lifts';
import { relativeDay, monthRange, inRange } from '../lib/dates';
import { SEMANTIC } from '../lib/palette';

const HINT_CHIP = {
  weight: { icon: ArrowUpCircle, color: SEMANTIC.growth, text: (h) => `${round1(h.target.weight)} kg` },
  reps: { icon: Repeat, color: SEMANTIC.strength, text: () => '+1 rep' },
  deload: { icon: PauseCircle, color: SEMANTIC.record, text: () => 'Plateau' },
  new: { icon: Sparkles, color: SEMANTIC.activity, text: () => 'New' },
};

function ExerciseTile({ name, exercise, today, onOpen }) {
  const isBw = !!exercise.isBodyweight;
  const info = useMemo(() => {
    const sessions = sessionsOf(exercise);
    const rec = liftRecords(exercise);
    return {
      spark: sessions.slice(-10).map((s) => (isBw ? s.maxReps : s.topWeight)),
      last: sessions.length ? sessions[sessions.length - 1].date : null,
      todaySets: sessions.find((s) => s.date === today)?.sets.length || 0,
      best: isBw ? rec.bestReps && `${rec.bestReps.reps} reps` : rec.heaviest && `${round1(rec.heaviest.weight)} kg`,
      hint: overloadHint(exercise, today),
    };
  }, [exercise, today, isBw]);
  const chip = HINT_CHIP[info.hint.tone];
  const ChipIcon = chip.icon;

  return (
    <button type="button" onClick={onOpen} className="fx-card fx-tile relative flex flex-col rounded-xl border p-3 text-left">
      <p className="fx-display line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-tight">{name}</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">{info.last ? relativeDay(info.last, today) : 'Not started'}</p>
      <div className="my-2">
        <Sparkline values={info.spark} />
      </div>
      <div className="mt-auto flex items-center justify-between gap-1 text-xs">
        {info.best ? (
          <span className="flex items-center gap-1 font-semibold tabular-nums" style={{ color: SEMANTIC.record }}>
            <Trophy size={12} /> {info.best}
          </span>
        ) : <span />}
        {info.todaySets > 0 ? (
          <span className="flex items-center gap-1 rounded-full bg-[rgba(52,199,123,0.15)] px-1.5 py-0.5 text-[10px] font-semibold text-[#6fd39b]">
            <Check size={11} /> {info.todaySets}
          </span>
        ) : (
          <span className="flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold" style={{ color: chip.color, background: `${chip.color}1c` }}>
            <ChipIcon size={11} /> {chip.text(info.hint)}
          </span>
        )}
      </div>
    </button>
  );
}

/** Push / Pull / Legs: every exercise of the category as a card, most recent first. */
export default function LiftCategory({ category, data, today, onOpen, onAdd }) {
  const list = useMemo(() => Object.entries(data.exercises)
    .filter(([, e]) => e.category === category)
    .map(([n, e]) => ({ name: n, exercise: e, last: e.sets.length ? e.sets[e.sets.length - 1].date : '' }))
    .sort((a, b) => b.last.localeCompare(a.last) || a.name.localeCompare(b.name)), [data.exercises, category]);

  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = words.length ? list.filter(({ name }) => words.every((w) => name.toLowerCase().includes(w))) : list;

  const month = monthRange(today);
  const setsThisMonth = list.reduce((n, { exercise }) => n + exercise.sets.filter((s) => inRange(s.date, month.start, month.end)).length, 0);

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-2xl font-bold">{category}</h2>
        <p className="text-xs text-muted-foreground">
          {list.length} exercise{list.length === 1 ? '' : 's'} · {setsThisMonth} sets this month
        </p>
      </div>
      {list.length > 0 && (
        <div className="fx-search relative mb-3">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
            placeholder={`Search ${category.toLowerCase()} exercises`}
            aria-label={`Search ${category} exercises`}
            autoComplete="off"
            enterKeyHint="search"
            className="h-9 w-full rounded-full border border-border bg-black/25 pl-9 pr-9 text-sm outline-none placeholder:text-muted-foreground focus:border-[rgba(249,115,22,0.6)] [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
            >
              <X size={15} />
            </button>
          )}
        </div>
      )}
      {words.length > 0 && !shown.length && (
        <p className="mb-3 text-center text-sm text-muted-foreground">No {category.toLowerCase()} exercise matches “{query.trim()}”.</p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {shown.map(({ name, exercise }) => (
          <ExerciseTile key={name} name={name} exercise={exercise} today={today} onOpen={() => onOpen(name)} />
        ))}
        <button
          type="button"
          onClick={onAdd}
          className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[rgba(249,115,22,0.4)] text-sm text-[#f5b98a]"
        >
          <Plus size={22} /> New exercise
        </button>
      </div>
    </div>
  );
}
