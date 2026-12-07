import React, { useState } from 'react';
import { Trophy, ArrowDown, Route, Gauge, Activity, Timer, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { CATEGORIES } from '../lib/stats';
import { SEMANTIC } from '../lib/palette';
import { formatClock, monthName, relativeDay } from '../lib/dates';
import { round1 } from '../lib/lifts';

const Section = ({ title, children, right }) => (
  <div className="border-t border-border pt-3 first:border-0 first:pt-0">
    <div className="mb-2 flex items-center justify-between">
      <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">{title}</p>
      {right}
    </div>
    {children}
  </div>
);

const Mini = ({ icon: Icon, value, label, color }) => (
  <div className="min-w-0 rounded-xl bg-black/25 px-2.5 py-2">
    <Icon size={14} style={{ color }} className="mb-0.5" />
    <p className="truncate text-base font-bold tabular-nums leading-tight">{value}</p>
    <p className="text-[10px] text-muted-foreground">{label}</p>
  </div>
);

/** One card for the month: records, Push/Pull/Legs balance, running and other activities. */
export default function ThisMonth({ metrics, today, onOpenExercise }) {
  const [showAll, setShowAll] = useState(false);
  const { prsThisMonth, prsLastMonth, setsByCategory, running, activities, month } = metrics;

  const values = CATEGORIES.map((c) => setsByCategory[c] || 0);
  const total = values.reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...values);
  const min = Math.min(...values);
  const prs = showAll ? prsThisMonth : prsThisMonth.slice(0, 4);

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-bold">This month</h3>
          <span className="text-xs text-muted-foreground">{monthName(month.start)}</span>
        </div>

        <Section title="Records">
          <div className="flex items-center gap-4">
            <p className="gg-record flex items-center gap-2 text-3xl font-bold tabular-nums" style={{ color: SEMANTIC.record }}>
              <Trophy size={22} /> {prsThisMonth.length}
            </p>
            <p className="text-xs text-muted-foreground">
              {prsThisMonth.length === 1 ? 'lift beat its best' : 'lifts beat their best'}
              <br />
              last month: <span className="font-semibold text-foreground">{prsLastMonth.length}</span>
            </p>
          </div>
          {prsThisMonth.length > 0 && (
            <div className="mt-2 space-y-1">
              {prs.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => onOpenExercise(p.name)}
                  className="flex w-full items-center justify-between rounded-lg px-1 py-1 text-left text-sm hover:bg-white/5"
                >
                  <span className="min-w-0 truncate">{p.name}</span>
                  <span className="flex shrink-0 items-center gap-2 tabular-nums">
                    <span className="text-[11px] text-muted-foreground">{relativeDay(p.date, today)}</span>
                    <span className="font-semibold">{round1(p.value)} {p.unit}</span>
                    {p.previous ? <span style={{ color: SEMANTIC.growth }}>+{round1(p.value - p.previous)}</span> : null}
                  </span>
                </button>
              ))}
              {prsThisMonth.length > 4 && (
                <button type="button" onClick={() => setShowAll((v) => !v)} className="flex w-full items-center justify-center gap-1 py-1 text-xs text-[#f5b98a]">
                  {showAll ? <>Less <ChevronUp size={14} /></> : <>All {prsThisMonth.length} <ChevronDown size={14} /></>}
                </button>
              )}
            </div>
          )}
        </Section>

        <Section title="Training balance">
          {total === 0 ? (
            <p className="text-sm text-muted-foreground">No sets logged this month yet.</p>
          ) : (
            <div className="space-y-2">
              {CATEGORIES.map((cat, i) => {
                const n = values[i];
                const lagging = max - min > 0 && n === min;
                return (
                  <div key={cat} className="flex items-center gap-2 text-sm">
                    <span className="w-10 shrink-0 font-medium">{cat}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/40">
                      <div
                        className={`h-full rounded-full ${lagging ? 'bg-loss' : 'bg-brand'}`}
                        style={{ width: `${Math.max((n / max) * 100, n > 0 ? 6 : 0)}%` }}
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                      {lagging && <ArrowDown size={11} className="mr-0.5 inline text-loss" />}
                      {n} · {Math.round((n / total) * 100)}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Section>

        <Section title="Running">
          {running.runs === 0 ? (
            <p className="text-sm text-muted-foreground">No runs this month yet.</p>
          ) : (
            <div className="grid grid-cols-4 gap-1.5">
              <Mini icon={Route} value={running.km.toFixed(1)} label="km" color={SEMANTIC.run} />
              <Mini icon={Activity} value={running.runs} label={running.runs === 1 ? 'run' : 'runs'} color={SEMANTIC.run} />
              <Mini icon={Gauge} value={running.avgPace ? formatClock(running.avgPace) : '–'} label="avg /km" color={SEMANTIC.run} />
              <Mini icon={Timer} value={running.bestPace ? formatClock(running.bestPace) : '–'} label="best /km" color={SEMANTIC.run} />
            </div>
          )}
        </Section>

        {activities.count > 0 && (
          <Section title="Other activities">
            <p className="flex items-center gap-2 text-sm">
              <Sparkles size={15} style={{ color: SEMANTIC.activity }} />
              <span className="font-semibold">{activities.count}</span> {activities.count === 1 ? 'session' : 'sessions'} ·
              <span className="font-semibold">{activities.minutes}</span> min
            </p>
          </Section>
        )}
      </CardContent>
    </Card>
  );
}
