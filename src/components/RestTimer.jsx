import React from 'react';
import { createPortal } from 'react-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { Timer, Square, Plus, Minus } from 'lucide-react';
import { useRestTimer, REST_PRESETS } from '../hooks/useRestTimer';
import { formatClock } from '../lib/dates';
import { Button } from './ui/button';

function Ring({ fraction, size, stroke, done, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={done ? '#34c77b' : '#f97316'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - fraction)}
          style={{ transition: 'stroke-dashoffset 0.25s linear', filter: `drop-shadow(0 0 6px ${done ? 'rgba(52,199,123,.7)' : 'rgba(249,115,22,.7)'})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/** Floating countdown pill at the top while a rest is running. */
export function RestChip({ onOpen, raised = false }) {
  const t = useRestTimer();
  if (!t.active) return null;
  const frac = t.duration ? t.remaining / t.duration : 0;
  return createPortal(
    <button
      type="button"
      onClick={onOpen}
      className={`fx-rest-chip fixed left-4 z-[65] flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm font-semibold tabular-nums shadow-xl ${t.finished ? 'fx-rest-done border-[#34c77b]' : 'border-[rgba(249,115,22,0.5)]'}`}
      style={{ bottom: `calc(${raised ? '9rem' : '5.5rem'} + env(safe-area-inset-bottom, 0px))` }}
    >
      <Ring fraction={t.finished ? 1 : frac} size={28} stroke={3} done={t.finished}>
        <Timer size={12} />
      </Ring>
      {t.finished ? <span className="text-[#6fd39b]">Go! +{formatClock(t.overtime)}</span> : formatClock(t.remaining)}
    </button>,
    document.body
  );
}

/** Rest timer controls: presets, +/- 15 s, stop, and the auto-start setting. */
export function RestSheet({ open, onClose, settings, onSettings }) {
  const t = useRestTimer();
  const frac = t.active && t.duration ? t.remaining / t.duration : 0;
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm" />
        <Dialog.Content
          className="fixed inset-x-0 bottom-0 z-[71] mx-auto max-w-md rounded-t-3xl border border-b-0 border-border p-5"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.25rem)' }}
        >
          <Dialog.Title className="fx-display text-center text-base font-bold">Rest timer</Dialog.Title>
          <Dialog.Description className="sr-only">Start, extend or stop the rest countdown</Dialog.Description>
          <div className="mt-4 flex justify-center">
            <Ring fraction={t.active ? (t.finished ? 1 : frac) : 0} size={170} stroke={8} done={t.finished}>
              <p className={`fx-display text-5xl font-bold tabular-nums ${t.finished ? 'text-[#6fd39b]' : ''}`}>
                {t.active ? (t.finished ? 'Go!' : formatClock(t.remaining)) : formatClock(settings.restSeconds)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t.active ? (t.finished ? `over by ${formatClock(t.overtime)}` : 'resting') : 'ready'}
              </p>
            </Ring>
          </div>
          {t.active && (
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="outline" onClick={() => t.add(-15)}><Minus size={15} className="mr-1" />15 s</Button>
              <Button variant="outline" onClick={() => t.add(15)}><Plus size={15} className="mr-1" />15 s</Button>
              <Button variant="outline" onClick={t.stop} className="text-[#ef5a6f]"><Square size={14} className="mr-1.5" />Stop</Button>
            </div>
          )}
          <p className="mb-2 mt-5 text-center text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Start a rest</p>
          <div className="grid grid-cols-4 gap-2">
            {REST_PRESETS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { t.start(s); onSettings({ restSeconds: s }); }}
                className={`rounded-xl border py-3 text-base font-bold tabular-nums ${settings.restSeconds === s ? 'border-[#f97316] bg-[rgba(249,115,22,0.15)] text-[#ffe3c2]' : 'border-border'}`}
              >
                {s < 60 ? `${s}s` : formatClock(s)}
              </button>
            ))}
          </div>
          <label className="mt-4 flex items-center justify-between rounded-xl border border-border bg-black/20 px-3 py-2.5 text-sm">
            <span>
              Start automatically after each set
              <span className="block text-xs text-muted-foreground">uses the last time you picked ({formatClock(settings.restSeconds)})</span>
            </span>
            <input
              type="checkbox"
              checked={!!settings.autoRest}
              onChange={(e) => onSettings({ autoRest: e.target.checked })}
              className="h-5 w-5 accent-[#f97316]"
            />
          </label>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
