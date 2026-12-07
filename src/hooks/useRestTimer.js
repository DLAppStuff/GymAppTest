import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

// Rest countdown based on a clock time (endsAt), not on counting ticks, so it
// stays correct while the screen is locked or the app is in the background.
// Saved in localStorage so a reload doesn't lose it.
const LS = 'gymRestTimer';
const Ctx = createContext(null);

export const REST_PRESETS = [45, 60, 90, 120];

function beep() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    [0, 0.22, 0.44].forEach((t, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = i === 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.18);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.2);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch {
    /* audio not available */
  }
}

export function RestTimerProvider({ children }) {
  const [timer, setTimer] = useState(() => {
    try {
      const t = JSON.parse(localStorage.getItem(LS));
      return t && t.endsAt > Date.now() - 60000 ? t : null;
    } catch {
      return null;
    }
  });
  const [now, setNow] = useState(Date.now());
  const done = useRef(timer && timer.endsAt <= Date.now());

  useEffect(() => {
    try {
      if (timer) localStorage.setItem(LS, JSON.stringify(timer));
      else localStorage.removeItem(LS);
    } catch { /* ignore */ }
  }, [timer]);

  useEffect(() => {
    if (!timer) return undefined;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (!done.current && t >= timer.endsAt) {
        done.current = true;
        try { navigator.vibrate?.([220, 120, 220, 120, 320]); } catch { /* ignore */ }
        beep();
        toast('Rest done. Next set!', { duration: 4000 });
      }
    };
    tick();
    const id = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [timer]);

  const start = useCallback((seconds) => {
    done.current = false;
    setTimer({ duration: seconds, endsAt: Date.now() + seconds * 1000 });
  }, []);
  const add = useCallback((seconds) => {
    setTimer((t) => {
      if (!t) return t;
      const base = Math.max(t.endsAt, Date.now());
      done.current = false;
      return { duration: t.duration + seconds, endsAt: Math.max(Date.now() + 1000, base + seconds * 1000) };
    });
  }, []);
  const stop = useCallback(() => setTimer(null), []);

  const remaining = timer ? Math.max(0, Math.ceil((timer.endsAt - now) / 1000)) : 0;
  const overtime = timer ? Math.max(0, Math.floor((now - timer.endsAt) / 1000)) : 0;
  const value = { active: !!timer, duration: timer?.duration || 0, remaining, overtime, finished: !!timer && remaining === 0, start, add, stop };
  return React.createElement(Ctx.Provider, { value }, children);
}

export const useRestTimer = () => useContext(Ctx);
