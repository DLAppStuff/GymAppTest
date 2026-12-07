import React, { useMemo, useState } from 'react';
import { Plus, X, Sparkles, Scale, ScrollText, Crown, Pencil, Play, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import Segmented from '../components/ui/segmented';
import { undoToast } from '../components/ui/confirm';
import ExerciseCharts from '../components/ExerciseCharts';
import { ExercisePicker } from '../components/lift/ExerciseDialogs';
import { MilestoneIcon } from '../components/moments/MilestoneMoment';
import { ACTIVITY_TYPES, getActivityType } from '../lib/activityTypes';
import { formatClock, relativeDay, monthRange, inRange, fmtDate } from '../lib/dates';
import { weightMetrics } from '../lib/stats';
import { achievedMilestones, nextMilestones } from '../lib/milestones';
import { signColor } from '../lib/palette';
import { forgeStrike } from '../components/fx/magic';

const Row = ({ children, onDelete, label }) => (
  <div className="flex items-center justify-between rounded-lg border border-border bg-black/20 p-2.5">
    <div className="min-w-0">{children}</div>
    <Button variant="ghost" size="icon" aria-label={label} onClick={onDelete} className="shrink-0 text-muted-foreground hover:text-loss">
      <X size={16} />
    </Button>
  </div>
);

function Activities({ data, actions, today }) {
  const [f, setF] = useState({ type: ACTIVITY_TYPES[0].id, customLabel: '', minutes: '', seconds: '', date: '', notes: '' });
  const [shown, setShown] = useState(15);
  const type = getActivityType(f.type);
  const label = type.custom ? f.customLabel.trim() || 'Other' : type.label;
  const durationSec = (parseInt(f.minutes, 10) || 0) * 60 + (parseInt(f.seconds, 10) || 0);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const month = monthRange(today);
  const thisMonth = data.activities.filter((a) => inRange(a.date, month.start, month.end));
  const byType = {};
  thisMonth.forEach((a) => {
    const k = a.label || getActivityType(a.type).label;
    byType[k] = byType[k] || { count: 0, sec: 0, type: a.type };
    byType[k].count += 1;
    byType[k].sec += Number(a.durationSec) || 0;
  });

  const submit = () => {
    if (durationSec <= 0) return;
    actions.addActivity({ type: f.type, label, date: f.date || today, durationSec, notes: f.notes });
    setF((p) => ({ ...p, minutes: '', seconds: '', notes: '', customLabel: '' }));
    forgeStrike();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="p-4 pb-2"><CardTitle className="text-base">Log an activity</CardTitle></CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_TYPES.map((t) => {
              const Icon = t.icon;
              const on = f.type === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setF((p) => ({ ...p, type: t.id }))}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium ${on ? 'border-activity bg-activity text-white' : 'border-border text-muted-foreground'}`}
                >
                  <Icon size={15} /> {t.label}
                </button>
              );
            })}
          </div>
          {type.custom && (
            <div>
              <Label htmlFor="act-name">Activity name</Label>
              <Input id="act-name" placeholder="e.g. Bouldering" value={f.customLabel} onChange={set('customLabel')} />
            </div>
          )}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label htmlFor="act-date">Date</Label>
              <Input id="act-date" type="date" max={today} value={f.date || today} onChange={set('date')} className="px-1.5" />
            </div>
            <div>
              <Label htmlFor="act-min">Minutes</Label>
              <Input id="act-min" inputMode="numeric" placeholder="45" value={f.minutes} onChange={set('minutes')} />
            </div>
            <div>
              <Label htmlFor="act-sec">Seconds</Label>
              <Input id="act-sec" inputMode="numeric" placeholder="00" value={f.seconds} onChange={set('seconds')} />
            </div>
          </div>
          <div>
            <Label htmlFor="act-notes">Notes (optional)</Label>
            <Input id="act-notes" placeholder="How did it go?" value={f.notes} onChange={set('notes')} />
          </div>
          <Button onClick={submit} disabled={durationSec <= 0} className="bg-brand w-full text-white">
            <Plus size={16} className="mr-1" /> Add {label}
          </Button>
        </CardContent>
      </Card>

      {thisMonth.length > 0 && (
        <Card>
          <CardHeader className="p-4 pb-2"><CardTitle className="text-base">This month</CardTitle></CardHeader>
          <CardContent className="space-y-1.5 p-4 pt-0">
            {Object.entries(byType).sort((a, b) => b[1].sec - a[1].sec).map(([k, v]) => {
              const Icon = getActivityType(v.type).icon;
              return (
                <div key={k} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2"><Icon size={15} className="text-activity" /> {k}</span>
                  <span className="text-muted-foreground">{v.count}× · {Math.round(v.sec / 60)} min</span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="p-4 pb-2"><CardTitle className="text-base">Recent activities</CardTitle></CardHeader>
        <CardContent className="space-y-2 p-4 pt-0">
          {!data.activities.length && <p className="text-sm text-muted-foreground">No activities logged yet.</p>}
          {data.activities.slice(0, shown).map((a) => {
            const Icon = getActivityType(a.type).icon;
            return (
              <Row key={a.id} label="Delete activity" onDelete={() => undoToast(`${a.label} deleted`, actions.deleteActivity(a))}>
                <div className="flex items-center gap-3">
                  <Icon size={18} className="shrink-0 text-activity" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{a.label} · {formatClock(a.durationSec)}</p>
                    <p className="truncate text-xs text-muted-foreground">{relativeDay(a.date, today)}{a.notes ? ` · ${a.notes}` : ''}</p>
                  </div>
                </div>
              </Row>
            );
          })}
          {data.activities.length > shown && (
            <button type="button" onClick={() => setShown((n) => n + 15)} className="w-full py-2 text-sm text-[#f5b98a]">Show more</button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function BodyWeight({ data, actions, today }) {
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState('');
  const m = useMemo(() => weightMetrics(data.bodyWeights), [data.bodyWeights]);
  const w = parseFloat(String(weight).replace(',', '.'));

  const add = () => {
    if (!(w > 0)) return;
    actions.addWeight({ date: date || today, weight: w });
    setWeight('');
    forgeStrike({ embers: 10 });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Label htmlFor="bw">Weight (kg)</Label>
              <Input id="bw" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="e.g. 78.4" />
            </div>
            <div className="min-w-0 flex-[1.3]">
              <Label htmlFor="bw-date">Date</Label>
              <Input id="bw-date" type="date" max={today} value={date || today} onChange={(e) => setDate(e.target.value)} />
            </div>
            <Button onClick={add} disabled={!(w > 0)} className="bg-brand shrink-0 text-white">Add</Button>
          </div>
          {m && (
            <div className="grid grid-cols-3 gap-2">
              {[
                ['Latest', `${m.latest} kg`, null, relativeDay(m.latestDate, today)],
                ['7-day average', `${m.avg7} kg`],
                ['14-day change', m.change14 == null ? '–' : `${m.change14 > 0 ? '+' : ''}${m.change14} kg`, m.change14, m.refDate ? `since ${fmtDate(m.refDate, 'd MMM')}` : 'needs 2 weeks'],
              ].map(([l, v, sign, sub]) => (
                <div key={l} className="rounded-xl border border-border bg-black/25 px-2.5 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{l}</p>
                  <p className="mt-0.5 text-base font-bold tabular-nums" style={sign != null ? { color: signColor(sign) } : undefined}>{v}</p>
                  {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
                </div>
              ))}
            </div>
          )}
          {data.bodyWeights.length > 0 && (
            <div className="h-64">
              <ExerciseCharts weightData={data.bodyWeights.map((x) => ({ date: x.date, weight: x.weight }))} volumeData={[]} hideVolume showYear />
            </div>
          )}
        </CardContent>
      </Card>
      {data.bodyWeights.length > 0 && (
        <Card>
          <CardHeader className="p-4 pb-2"><CardTitle className="text-base">Recent entries</CardTitle></CardHeader>
          <CardContent className="space-y-2 p-4 pt-0">
            {[...data.bodyWeights].reverse().slice(0, 10).map((e) => (
              <Row key={e.date} label="Delete entry" onDelete={() => undoToast('Weigh-in deleted', actions.deleteWeight(e))}>
                <p className="text-sm"><span className="font-semibold tabular-nums">{e.weight} kg</span> <span className="text-muted-foreground">· {fmtDate(e.date)}</span></p>
              </Row>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Templates({ data, actions, onStartWorkout }) {
  const [editing, setEditing] = useState(null); // { id?, name, exercises }
  const [picking, setPicking] = useState(false);
  const templates = data.settings.templates || [];

  const toggle = (n) => setEditing((t) => ({ ...t, exercises: t.exercises.includes(n) ? t.exercises.filter((x) => x !== n) : [...t.exercises, n] }));

  if (editing) {
    return (
      <Card>
        <CardContent className="space-y-3 p-4">
          <div>
            <Label htmlFor="tpl-name">Template name</Label>
            <Input id="tpl-name" value={editing.name} onChange={(e) => setEditing((t) => ({ ...t, name: e.target.value }))} placeholder="e.g. Push A" />
          </div>
          <div className="space-y-1.5">
            {editing.exercises.map((n, i) => (
              <div key={n} className="flex items-center justify-between rounded-lg border border-border bg-black/20 px-3 py-2 text-sm">
                <span><span className="mr-2 text-xs text-muted-foreground">{i + 1}</span>{n}</span>
                <button type="button" onClick={() => toggle(n)} aria-label={`Remove ${n}`} className="text-muted-foreground"><X size={15} /></button>
              </div>
            ))}
            <Button variant="outline" className="w-full border-dashed" onClick={() => setPicking(true)}>
              <Plus size={15} className="mr-1.5" /> Add exercises
            </Button>
          </div>
          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1" onClick={() => setEditing(null)}>Cancel</Button>
            <Button
              className="bg-brand flex-1 text-white"
              disabled={!editing.name.trim() || !editing.exercises.length}
              onClick={() => { actions.saveTemplate(editing); setEditing(null); }}
            >
              Save template
            </Button>
          </div>
          <ExercisePicker
            open={picking}
            multi
            title="Exercises in this template"
            onClose={() => setPicking(false)}
            exercises={data.exercises}
            selected={editing.exercises}
            onPick={toggle}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Templates are your usual workouts. Start one from Home and its exercises are ready to log.</p>
      {templates.map((t) => (
        <Card key={t.id}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold">{t.name}</h3>
              <div className="flex shrink-0 gap-1">
                <Button variant="ghost" size="icon" aria-label="Edit template" onClick={() => setEditing({ ...t })}><Pencil size={16} /></Button>
                <Button variant="ghost" size="icon" aria-label="Delete template" onClick={() => undoToast(`${t.name} deleted`, actions.deleteTemplate(t.id))} className="hover:text-loss"><Trash2 size={16} /></Button>
              </div>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t.exercises.filter((n) => data.exercises[n]).join(' · ')}</p>
            <Button className="bg-brand mt-3 w-full text-white" onClick={() => onStartWorkout(t)}>
              <Play size={15} className="mr-1.5" /> Start
            </Button>
          </CardContent>
        </Card>
      ))}
      <Button variant="outline" className="h-11 w-full border-dashed" onClick={() => setEditing({ name: '', exercises: [] })}>
        <Plus size={16} className="mr-1.5" /> New template
      </Button>
    </div>
  );
}

function Trophies({ data }) {
  const achieved = useMemo(() => achievedMilestones(data), [data]);
  const next = useMemo(() => nextMilestones(data), [data]);
  // Show only the highest step reached per track / lift.
  const top = useMemo(() => {
    const best = new Map();
    achieved.forEach((m) => {
      const track = m.id.split(':').slice(0, -1).join(':');
      if (!best.has(track) || best.get(track).rank < m.rank) best.set(track, m);
    });
    return [...best.values()];
  }, [achieved]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="p-4 pb-2"><CardTitle className="text-base">Next up</CardTitle></CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          {next.map((m) => (
            <div key={m.key} className="flex items-center gap-3">
              <MilestoneIcon name={m.icon} size={18} className="shrink-0 text-[#f4c35a]" />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between text-sm"><span>{m.title}</span><span className="tabular-nums text-muted-foreground">{m.value.toLocaleString('de-CH')} / {m.target.toLocaleString('de-CH')}</span></div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#c99a45] to-[#f4c35a]" style={{ width: `${Math.min(100, Math.max(3, ((m.value - m.prevTarget) / (m.target - m.prevTarget)) * 100))}%` }} />
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="p-4 pb-2"><CardTitle className="text-base">Earned · {achieved.length}</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-2 p-4 pt-0">
          {top.map((m) => (
            <div key={m.id} className="flex items-center gap-2.5 rounded-xl border border-[rgba(244,195,90,0.3)] bg-[rgba(244,195,90,0.06)] px-2.5 py-2">
              <span className="moment-crown flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ animation: 'none' }}>
                <MilestoneIcon name={m.icon} size={16} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{m.title}</p>
                <p className="truncate text-[10px] text-muted-foreground">{m.sub}</p>
              </div>
            </div>
          ))}
          {!top.length && <p className="col-span-2 text-sm text-muted-foreground">Log your first workout to earn your first trophy.</p>}
        </CardContent>
      </Card>
    </div>
  );
}

export const MORE_SECTIONS = [
  { value: 'activities', label: 'Activities', icon: Sparkles },
  { value: 'weight', label: 'Weight', icon: Scale },
  { value: 'templates', label: 'Templates', icon: ScrollText },
  { value: 'trophies', label: 'Trophies', icon: Crown },
];

export default function More({ section, onSection, ...props }) {
  return (
    <div className="space-y-4">
      <Segmented size="sm" options={MORE_SECTIONS} value={section} onChange={onSection} />
      {section === 'activities' && <Activities {...props} />}
      {section === 'weight' && <BodyWeight {...props} />}
      {section === 'templates' && <Templates {...props} />}
      {section === 'trophies' && <Trophies {...props} />}
    </div>
  );
}
