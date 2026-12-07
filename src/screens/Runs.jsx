import React, { useState } from 'react';
import { Plus, Activity, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { undoToast } from '../components/ui/confirm';
import { formatClock, formatPace, relativeDay } from '../lib/dates';
import { forgeStrike } from '../components/fx/magic';

export default function Runs({ data, actions, today }) {
  const [form, setForm] = useState({ distanceKm: '', minutes: '', seconds: '', date: '' });
  const [shown, setShown] = useState(20);
  const distanceKm = parseFloat(String(form.distanceKm).replace(',', '.'));
  const durationSec = (parseInt(form.minutes, 10) || 0) * 60 + (parseInt(form.seconds, 10) || 0);
  const canAdd = distanceKm > 0 && durationSec > 0;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = () => {
    if (!canAdd) return;
    actions.addRun({ date: form.date || today, distanceKm, durationSec });
    setForm((f) => ({ ...f, distanceKm: '', minutes: '', seconds: '' }));
    forgeStrike();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Runs</h2>
      <Card>
        <CardHeader className="p-4 pb-2"><CardTitle className="text-base">Log a run</CardTitle></CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="run-distance">Distance (km)</Label>
              <Input id="run-distance" inputMode="decimal" placeholder="5.0" value={form.distanceKm} onChange={set('distanceKm')} />
            </div>
            <div>
              <Label htmlFor="run-date">Date</Label>
              <Input id="run-date" type="date" max={today} value={form.date || today} onChange={set('date')} />
            </div>
            <div>
              <Label htmlFor="run-min">Minutes</Label>
              <Input id="run-min" inputMode="numeric" placeholder="25" value={form.minutes} onChange={set('minutes')} />
            </div>
            <div>
              <Label htmlFor="run-sec">Seconds</Label>
              <Input id="run-sec" inputMode="numeric" placeholder="00" value={form.seconds} onChange={set('seconds')} />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Pace: <span className="font-semibold text-run">{canAdd ? formatPace(distanceKm, durationSec) : '–'}</span>
            </span>
            <Button onClick={submit} disabled={!canAdd} className="bg-brand text-white">
              <Plus size={16} className="mr-1" /> Add run
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-4 pb-2"><CardTitle className="text-base">Recent runs</CardTitle></CardHeader>
        <CardContent className="space-y-2 p-4 pt-0">
          {!data.runs.length && <p className="text-sm text-muted-foreground">No runs logged yet.</p>}
          {data.runs.slice(0, shown).map((run, i) => (
            <div key={run.id || `${run.date}-${i}`} className="flex items-center justify-between rounded-lg border border-border bg-black/20 p-2.5">
              <div className="flex items-center gap-3">
                <Activity size={18} className="text-run" />
                <div>
                  <p className="text-sm font-semibold tabular-nums">{run.distanceKm} km · {formatClock(run.durationSec)}</p>
                  <p className="text-xs text-muted-foreground">{relativeDay(run.date, today)} · {formatPace(run.distanceKm, run.durationSec)}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Delete run"
                onClick={() => undoToast('Run deleted', actions.deleteRun(run), { description: `${run.distanceKm} km on ${run.date}` })}
                className="text-muted-foreground hover:text-loss"
              >
                <X size={16} />
              </Button>
            </div>
          ))}
          {data.runs.length > shown && (
            <button type="button" onClick={() => setShown((n) => n + 20)} className="w-full py-2 text-sm text-[#f5b98a]">Show more</button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
