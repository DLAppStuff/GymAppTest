import React from 'react';
import { Trophy, TrendingUp, Repeat, Sparkles, ArrowUpCircle, PauseCircle } from 'lucide-react';
import { round1 } from '../../lib/lifts';
import { relativeDay } from '../../lib/dates';
import { SEMANTIC } from '../../lib/palette';

const Tile = ({ icon: Icon, label, value, sub, color = SEMANTIC.record }) => (
  <div className="rounded-xl border border-border bg-black/25 px-3 py-2.5">
    <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
      <Icon size={12} style={{ color }} /> {label}
    </p>
    <p className="gg-record mt-1 text-xl font-bold tabular-nums leading-none" style={{ color }}>{value}</p>
    {sub && <p className="mt-1 text-[11px] text-muted-foreground">{sub}</p>}
  </div>
);

/** All-time records: heaviest set, estimated 1RM and rep PRs (or reps for bodyweight). */
export function RecordsPanel({ records, isBw, today }) {
  if (isBw) {
    if (!records.bestReps) return null;
    return (
      <div className="grid grid-cols-2 gap-2">
        <Tile icon={Trophy} label="Best set" value={`${records.bestReps.reps} reps`} sub={relativeDay(records.bestReps.date, today)} />
        <Tile icon={Repeat} label="Best session" value={`${records.bestTotalReps.reps} reps`} sub={relativeDay(records.bestTotalReps.date, today)} color={SEMANTIC.strength} />
      </div>
    );
  }
  if (!records.heaviest) return null;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Tile
          icon={Trophy}
          label="Heaviest"
          value={`${round1(records.heaviest.weight)} kg`}
          sub={`× ${records.heaviest.reps} · ${relativeDay(records.heaviest.date, today)}`}
        />
        {records.e1rm && (
          <Tile
            icon={TrendingUp}
            label="Est. 1-rep max"
            value={`${round1(records.e1rm.value)} kg`}
            sub={`from ${round1(records.e1rm.weight)} × ${records.e1rm.reps}`}
            color={SEMANTIC.strength}
          />
        )}
      </div>
      {records.repPRs.length > 1 && (
        <div className="rounded-xl border border-border bg-black/25 px-3 py-2">
          <p className="mb-1.5 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Best weight for at least…</p>
          <div className="grid grid-cols-6 gap-1 text-center">
            {records.repPRs.map((p) => (
              <div key={p.reps}>
                <p className="text-[10px] text-muted-foreground">{p.reps} rep{p.reps > 1 ? 's' : ''}</p>
                <p className="text-sm font-semibold tabular-nums">{round1(p.weight)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const TONE = {
  new: { icon: Sparkles, color: SEMANTIC.activity },
  reps: { icon: Repeat, color: SEMANTIC.strength },
  weight: { icon: ArrowUpCircle, color: SEMANTIC.growth },
  deload: { icon: PauseCircle, color: SEMANTIC.record },
};

/** Progressive-overload suggestion for today's session. */
export function HintCard({ hint, today, compact = false }) {
  if (!hint) return null;
  const t = TONE[hint.tone] || TONE.reps;
  const Icon = t.icon;
  return (
    <div className="fx-hint rounded-xl border px-3 py-2.5" style={{ borderColor: `${t.color}55`, background: `${t.color}12` }}>
      <div className="flex items-start gap-2.5">
        <Icon size={18} className="mt-0.5 shrink-0" style={{ color: t.color }} />
        <div className="min-w-0">
          <p className="text-sm font-semibold" style={{ color: t.color }}>
            {hint.tone === 'new' ? hint.title : `Today: ${hint.title}`}
          </p>
          {!compact && <p className="text-xs text-muted-foreground">{hint.detail}</p>}
          {hint.last && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              Last time ({lowerRelative(relativeDay(hint.last.date, today))}): <span className="tabular-nums text-foreground/80">{hint.last.text}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

const lowerRelative = (s) => (/^(Today|Yesterday|\d+ days)/.test(s) ? s.toLowerCase() : s);

export const RECORD_NAMES = { weight: 'Heaviest lift', e1rm: 'Est. 1-rep max', reps: 'Rep record' };
