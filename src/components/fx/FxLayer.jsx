import React, { useEffect, useMemo } from 'react';
import { installTapMagic } from './magic';

// Ambient embers drifting up behind the app, plus the global tap effect.
// Renders nothing when the fantasy theme is off.
export default function FxLayer({ enabled }) {
  useEffect(() => {
    if (!enabled) return undefined;
    return installTapMagic();
  }, [enabled]);

  const embers = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        duration: `${11 + ((i * 7) % 9)}s`,
        delay: `${-((i * 1.7) % 12)}s`,
        size: i % 4 === 0 ? 4 : 3,
      })),
    [],
  );

  if (!enabled) return null;
  return (
    <div className="fx-embers" aria-hidden="true">
      {embers.map((e, i) => (
        <span
          key={i}
          className="fx-ember"
          style={{ left: e.left, animationDuration: e.duration, animationDelay: e.delay, width: e.size, height: e.size }}
        />
      ))}
    </div>
  );
}
