import React, { useEffect, useState } from 'react';
import { Flame, Dumbbell, Trophy } from 'lucide-react';

// The Forge: this week's training at a glance, with the main call to action below.
export default function StatsHero({ metrics, children }) {
  const { workoutsThisWeek = 0, workoutsThisMonth = 0, prsThisMonth = [], totalSets = 0 } = metrics || {};

  // Flares briefly whenever something is logged (see components/fx/magic.js).
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    const onForge = () => setPulse((n) => n + 1);
    window.addEventListener('fx:forge', onForge);
    return () => window.removeEventListener('fx:forge', onForge);
  }, []);

  const stats = [
    { label: 'This month', value: workoutsThisMonth, icon: Dumbbell },
    { label: 'Records this month', value: prsThisMonth.length, icon: Trophy },
    { label: 'Total sets', value: totalSets.toLocaleString('de-CH'), icon: Flame },
  ];

  return (
    <div
      key={pulse}
      className={`fx-forge relative mb-4 overflow-hidden rounded-3xl border p-5 text-white ${pulse ? 'fx-forge-pulse' : ''}`}
    >
      <div className="fx-forge-glow pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full" />
      <div className="relative">
        <p className="fx-forge-label text-xs font-semibold uppercase">Workouts this week</p>
        <p className="mt-1 text-5xl font-bold tracking-tight tabular-nums">
          <span className="fx-forge-big">{workoutsThisWeek}</span>
          <span className="ml-2 align-middle text-base font-medium text-white/70">
            {workoutsThisWeek === 1 ? 'session' : 'sessions'}
          </span>
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {stats.map(({ label, value, icon: Icon }) => (
            <div key={label} className="fx-forge-stat rounded-2xl px-3 py-2.5">
              <Icon size={16} className="mb-1 text-white/80" />
              <p className="text-xl font-bold tabular-nums leading-none">{value}</p>
              <p className="mt-1 text-[11px] leading-tight text-white/70">{label}</p>
            </div>
          ))}
        </div>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </div>
  );
}
