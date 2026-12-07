import React, { useMemo } from 'react';
import { Swords, Play, ChevronRight } from 'lucide-react';
import StatsHero from '../components/StatsHero';
import WorkoutHeatmap from '../components/WorkoutHeatmap';
import ThisMonth from '../components/ThisMonth';
import MonthlyTrends from '../components/MonthlyTrends';
import { Card, CardContent } from '../components/ui/card';
import { MilestoneIcon } from '../components/moments/MilestoneMoment';
import { overviewMetrics, monthlyTrends, calendarDates } from '../lib/stats';
import { nextMilestones } from '../lib/milestones';
import { formatClock } from '../lib/dates';

export default function Home({ data, today, workout, onStartWorkout, onResumeWorkout, onOpenExercise, onOpenTrophies }) {
  const metrics = useMemo(() => overviewMetrics(data, today), [data, today]);
  const trends = useMemo(() => monthlyTrends(data, today), [data, today]);
  const next = useMemo(() => nextMilestones(data).slice(0, 3), [data]);
  const prevCal = calendarDates(data, metrics.prev);
  const curCal = calendarDates(data, metrics.month);
  const templates = (data.settings.templates || []).filter((t) => t.exercises.some((n) => data.exercises[n]));

  return (
    <div className="space-y-4">
      <StatsHero metrics={metrics}>
        {workout ? (
          <button type="button" onClick={onResumeWorkout} className="fx-cta flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-base font-semibold">
            <Swords size={18} /> Resume workout · {formatClock((Date.now() - workout.startedAt) / 1000)}
          </button>
        ) : (
          <>
            <button type="button" onClick={() => onStartWorkout(null)} className="fx-cta flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-base font-semibold">
              <Swords size={18} /> Start workout
            </button>
            {templates.length > 0 && (
              <div className="no-scrollbar -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onStartWorkout(t)}
                    className="flex shrink-0 items-center gap-1.5 rounded-full border border-[rgba(249,115,22,0.35)] bg-black/25 px-3 py-1.5 text-sm text-[#ffe3c2]"
                  >
                    <Play size={12} className="text-[#f59e4b]" /> {t.name}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </StatsHero>

      <div className="grid grid-cols-2 gap-3">
        <WorkoutHeatmap startDate={metrics.prev.date} workoutDates={prevCal.gym} runDates={prevCal.runs} activityDates={prevCal.activities} />
        <WorkoutHeatmap startDate={metrics.month.date} workoutDates={curCal.gym} runDates={curCal.runs} activityDates={curCal.activities} />
      </div>

      <ThisMonth metrics={metrics} today={today} onOpenExercise={onOpenExercise} />

      <MonthlyTrends data={trends} />

      {next.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <button type="button" onClick={onOpenTrophies} className="mb-2 flex w-full items-center justify-between">
              <h3 className="text-base font-bold">Next milestones</h3>
              <span className="flex items-center text-xs text-[#f5b98a]">Trophy hall <ChevronRight size={14} /></span>
            </button>
            <div className="space-y-2.5">
              {next.map((m) => (
                <div key={m.key} className="flex items-center gap-3">
                  <MilestoneIcon name={m.icon} size={16} className="shrink-0 text-[#f4c35a]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-xs">
                      <span>{m.title}</span>
                      <span className="tabular-nums text-muted-foreground">{m.value.toLocaleString('de-CH')} / {m.target.toLocaleString('de-CH')}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#c99a45] to-[#f4c35a]"
                        style={{ width: `${Math.min(100, Math.max(3, ((m.value - m.prevTarget) / (m.target - m.prevTarget)) * 100))}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
