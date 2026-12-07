import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, CalendarCheck, Flame, Trophy, Shield, Route, Dumbbell, Crown } from 'lucide-react';
import { forgeStrike } from '../fx/magic';

const ICONS = { calendar: CalendarCheck, flame: Flame, trophy: Trophy, shield: Shield, route: Route, dumbbell: Dumbbell };

export function MilestoneIcon({ name, ...props }) {
  const Icon = ICONS[name] || Crown;
  return <Icon {...props} />;
}

/** Full-screen celebration for a milestone. `extra` = how many more were reached at the same time. */
export default function MilestoneMoment({ milestone, extra = 0, onClose }) {
  useEffect(() => {
    if (!milestone) return undefined;
    const t = setTimeout(() => forgeStrike({ from: { x: window.innerWidth / 2, y: window.innerHeight * 0.36 }, embers: 34, gold: true }), 250);
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [milestone, onClose]);

  if (!milestone) return null;
  return createPortal(
    <div
      className="moment-backdrop fixed inset-0 z-[90] flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Milestone reached: ${milestone.title}`}
      onClick={onClose}
    >
      <div className="moment-card relative w-full max-w-sm overflow-hidden rounded-[28px] p-6 text-center" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-full p-1.5 text-[#c9b8a4] hover:bg-white/10" aria-label="Close">
          <X size={18} />
        </button>
        <div className="moment-rays" aria-hidden="true" />
        <div className="moment-crown relative mx-auto mt-2 flex h-20 w-20 items-center justify-center rounded-full">
          <MilestoneIcon name={milestone.icon} size={38} strokeWidth={1.75} />
        </div>
        <p className="fx-display relative mt-4 text-[11px] tracking-[0.35em] text-[#f5d9a8]">✦ MILESTONE REACHED ✦</p>
        <p className="moment-amount fx-display relative mt-2 text-4xl font-bold">{milestone.title}</p>
        <p className="relative mt-2 text-sm text-[#ece4d0]">{milestone.sub}</p>
        {extra > 0 && (
          <p className="relative mt-1 text-xs text-[#c9b8a4]">and {extra} more milestone{extra > 1 ? 's' : ''} at once</p>
        )}
        <button type="button" onClick={onClose} className="moment-btn-gold relative mt-6 w-full rounded-xl px-4 py-2.5 text-sm font-semibold">
          Onward
        </button>
      </div>
    </div>,
    document.body
  );
}
