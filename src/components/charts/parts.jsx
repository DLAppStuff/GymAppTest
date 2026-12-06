import React from 'react';

// Small building blocks shared by the Recharts charts (same look as MoneyGenius).

export const axisProps = (c) => ({ tick: { fontSize: 10, fill: c.axis }, tickLine: false, axisLine: false });

export const TipBox = ({ c, children }) => (
  <div className="rounded-lg px-3 py-2 text-xs shadow-lg" style={{ background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, color: c.text }}>
    {children}
  </div>
);

export const TipRow = ({ color, label, value, bold }) => (
  <div className="flex items-center justify-between gap-4">
    <span className="flex items-center gap-1.5">
      {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
      {label}
    </span>
    <span className={`tabular-nums ${bold ? 'font-semibold' : ''}`}>{value}</span>
  </div>
);

export const Chip = ({ color, label, value }) => (
  <span
    className="flex min-w-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px]"
    style={{ borderColor: `${color}55`, background: `${color}14` }}
  >
    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
    <span className="text-muted-foreground">{label}</span>
    <span className="font-semibold tabular-nums" style={{ color }}>{value}</span>
  </span>
);

export const Empty = ({ text }) => (
  <div className="flex h-full min-h-[120px] items-center justify-center px-4 text-center text-sm text-muted-foreground">{text}</div>
);
