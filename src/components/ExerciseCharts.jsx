import React, { useMemo } from 'react';
import { ResponsiveContainer, ComposedChart, Area, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { format } from 'date-fns';
import { parseISODate } from '../lib/dates';
import { SEMANTIC, chartChrome, signColor } from '../lib/palette';
import { axisProps, TipBox, TipRow, Chip, Empty } from './charts/parts';

// One clean progress chart per exercise (and for body weight), in the
// MoneyGenius style: a glowing ember line with a soft fill for the main value,
// faint ember bars behind it for the secondary value (volume / total reps),
// and gold dots on every new record. Props are unchanged from the old
// Chart.js version, so App.js needs no changes.
const ExerciseCharts = ({
  weightData,
  volumeData,
  isDarkMode = true,
  hideVolume = false,
  showYear = false,
  primaryKey = 'weight',
  primaryLabel = 'Weight',
  primaryAxisLabel = 'Weight (kg)',
  secondaryKey = 'volume',
  secondaryLabel = 'Volume',
  secondaryAxisLabel = 'Volume (kg)',
}) => {
  const c = chartChrome(isDarkMode);
  const unit = unitOf(primaryAxisLabel);
  const secondaryUnit = unitOf(secondaryAxisLabel);
  // Body weight going up is not a "record", so only lifts get gold PR dots.
  const showRecords = !hideVolume;

  const rows = useMemo(() => {
    // Body-weight history spans years, so append a minimalist 2-digit year (e.g. "Jun 13 '26").
    const fmt = (d) => format(parseISODate(d), showYear ? "MMM d ''yy" : 'MMM d');
    const primary = new Map(weightData.map((d) => [d.date, d[primaryKey]]));
    const secondary = new Map((hideVolume ? [] : volumeData).map((d) => [d.date, d[secondaryKey]]));
    const dates = [...new Set([...primary.keys(), ...secondary.keys()])].sort();
    let best = -Infinity;
    return dates.map((date) => {
      const p = primary.get(date);
      const isRecord = p != null && best !== -Infinity && p > best;
      if (p != null && p > best) best = p;
      return { date: fmt(date), p: p ?? null, s: secondary.get(date) ?? null, isRecord };
    });
  }, [weightData, volumeData, hideVolume, showYear, primaryKey, secondaryKey]);

  const withP = rows.filter((r) => r.p != null);
  if (!withP.length) return <Empty text="Log a few sessions to see your progress." />;

  const first = withP[0].p;
  const latest = withP[withP.length - 1].p;
  const best = Math.max(...withP.map((r) => r.p));
  const change = round1(latest - first);
  const lastIndex = rows.lastIndexOf(withP[withP.length - 1]);

  const dot = (props) => {
    const { cx, cy, index, payload } = props;
    if (cx == null || cy == null || payload.p == null) return <g key={`d-${index}`} />;
    if (index === lastIndex) {
      return <circle key={`d-${index}`} cx={cx} cy={cy} r={4.5} fill={SEMANTIC.strength} stroke={c.tooltipBg} strokeWidth={2} />;
    }
    if (showRecords && payload.isRecord) {
      return <circle key={`d-${index}`} className="gg-record-dot" cx={cx} cy={cy} r={3.5} fill={SEMANTIC.record} stroke={c.tooltipBg} strokeWidth={1.5} />;
    }
    return <g key={`d-${index}`} />;
  };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex flex-wrap gap-1.5">
        <Chip color={SEMANTIC.strength} label="Latest" value={`${fmtNum(latest)} ${unit}`} />
        {showRecords && <Chip color={SEMANTIC.record} label="Best" value={`${fmtNum(best)} ${unit}`} />}
        {withP.length > 1 && (
          <Chip color={signColor(change)} label="Since start" value={`${change > 0 ? '+' : ''}${fmtNum(change)} ${unit}`} />
        )}
      </div>
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id={`gg-fill-${primaryKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={SEMANTIC.strength} stopOpacity={0.42} />
                <stop offset="100%" stopColor={SEMANTIC.strength} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={c.grid} vertical={false} />
            <XAxis dataKey="date" {...axisProps(c)} minTickGap={22} />
            <YAxis yAxisId="p" {...axisProps(c)} width={44} domain={['auto', 'auto']} />
            {!hideVolume && <YAxis yAxisId="s" orientation="right" hide domain={[0, (max) => max * 2.2]} />}
            <Tooltip
              content={<Tip c={c} primaryLabel={primaryLabel} secondaryLabel={secondaryLabel} unit={unit} secondaryUnit={secondaryUnit} showRecords={showRecords} />}
              cursor={{ stroke: c.tooltipBorder }}
            />
            {!hideVolume && (
              <Bar yAxisId="s" dataKey="s" fill={SEMANTIC.strengthSoft} radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
            )}
            <Area
              yAxisId="p"
              type="monotone"
              dataKey="p"
              connectNulls
              stroke={SEMANTIC.strength}
              strokeWidth={2.5}
              fill={`url(#gg-fill-${primaryKey})`}
              className="gg-hero-line"
              dot={dot}
              activeDot={{ r: 5, fill: SEMANTIC.strength, stroke: c.tooltipBg, strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

function Tip({ active, payload, c, primaryLabel, secondaryLabel, unit, secondaryUnit, showRecords }) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <TipBox c={c}>
      <p className="mb-1 font-semibold">{r.date}</p>
      {showRecords && r.isRecord && <p className="mb-1 font-semibold" style={{ color: SEMANTIC.record }}>★ New record</p>}
      {r.p != null && <TipRow color={SEMANTIC.strength} label={primaryLabel} value={`${fmtNum(r.p)} ${unit}`} bold />}
      {r.s != null && <TipRow color={SEMANTIC.strengthSoft} label={secondaryLabel} value={`${fmtNum(r.s)} ${secondaryUnit}`} />}
    </TipBox>
  );
}

const unitOf = (axisLabel) => (/kg/i.test(axisLabel) ? 'kg' : /reps/i.test(axisLabel) ? 'reps' : '');
const round1 = (n) => Math.round(n * 10) / 10;
const fmtNum = (n) => round1(n).toLocaleString('de-CH');

export default ExerciseCharts;
