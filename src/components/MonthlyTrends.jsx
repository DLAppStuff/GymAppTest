import React from 'react';
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { SEMANTIC, chartChrome } from '../lib/palette';
import { axisProps, TipBox, TipRow, Chip } from './charts/parts';

// Light blue for the km line, so it reads as "running" next to the run bars.
const KM = '#7dd3fc';

// Month-over-month comparison: workouts, runs and other activities as slim
// rounded bars (left axis, sessions) and run distance as a glowing line
// (hidden right axis, km). `data` comes from getMonthlyTrends() in App.js:
// [{ label, workouts, runs, km, activities }].
export default function MonthlyTrends({ data, isDarkMode = true }) {
  const c = chartChrome(isDarkMode);
  const hasData = data.some((d) => d.workouts || d.runs || d.km || d.activities);
  const now = data[data.length - 1] || {};

  return (
    <Card className={isDarkMode ? 'bg-zinc-800 border-zinc-700' : ''}>
      <CardHeader className="py-3">
        <CardTitle className={`text-base ${isDarkMode ? 'text-zinc-100' : ''}`}>
          Monthly Trends
        </CardTitle>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data} margin={{ top: 8, right: 4, left: -22, bottom: 0 }} barGap={2} barCategoryGap="22%">
                  <CartesianGrid stroke={c.grid} vertical={false} />
                  <XAxis dataKey="label" {...axisProps(c)} />
                  <YAxis yAxisId="n" {...axisProps(c)} allowDecimals={false} width={40} />
                  <YAxis yAxisId="km" orientation="right" hide domain={[0, (max) => Math.max(1, max * 1.15)]} />
                  <Tooltip content={<Tip c={c} />} cursor={{ fill: 'rgba(244,195,90,0.06)' }} />
                  <Bar yAxisId="n" dataKey="workouts" fill={SEMANTIC.strength} radius={[4, 4, 0, 0]} maxBarSize={12} isAnimationActive={false} />
                  <Bar yAxisId="n" dataKey="runs" fill={SEMANTIC.run} radius={[4, 4, 0, 0]} maxBarSize={12} isAnimationActive={false} />
                  <Bar yAxisId="n" dataKey="activities" fill={SEMANTIC.activity} radius={[4, 4, 0, 0]} maxBarSize={12} isAnimationActive={false} />
                  <Line
                    yAxisId="km"
                    type="monotone"
                    dataKey="km"
                    stroke={KM}
                    strokeWidth={2.5}
                    className="gg-km-line"
                    dot={{ r: 2.5, fill: KM, strokeWidth: 0 }}
                    activeDot={{ r: 4.5, fill: KM, stroke: c.tooltipBg, strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              <Chip color={SEMANTIC.strength} label="Workouts" value={now.workouts || 0} />
              <Chip color={SEMANTIC.run} label="Runs" value={now.runs || 0} />
              <Chip color={SEMANTIC.activity} label="Activities" value={now.activities || 0} />
              <Chip color={KM} label="km" value={(now.km || 0).toFixed(1)} />
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Log workouts, runs and activities to see your month-over-month comparison.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Tip({ active, payload, c }) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <TipBox c={c}>
      <p className="mb-1 font-semibold">{r.label}</p>
      <TipRow color={SEMANTIC.strength} label="Workouts" value={r.workouts || 0} />
      <TipRow color={SEMANTIC.run} label="Runs" value={r.runs || 0} />
      <TipRow color={SEMANTIC.activity} label="Activities" value={r.activities || 0} />
      <TipRow color={KM} label="Distance" value={`${(r.km || 0).toFixed(1)} km`} bold />
    </TipBox>
  );
}
