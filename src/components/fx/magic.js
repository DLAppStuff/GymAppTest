// Magic effects for the dark fantasy "forge" theme.
// Everything here is decorative: it only adds short-lived DOM nodes on top of
// the page and never touches app state or data.

const isOn = () =>
  typeof document !== 'undefined' &&
  document.documentElement.classList.contains('fx') &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const vibrate = (pattern) => {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    /* not supported */
  }
};

const spawn = (className, style, ttl) => {
  const el = document.createElement('span');
  el.className = className;
  Object.assign(el.style, style);
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ttl);
  return el;
};

/** Where the user just tapped: the centre of the focused button, if any. */
export function originOfActive() {
  const el = document.activeElement;
  if (el && el !== document.body && el.getBoundingClientRect) {
    const r = el.getBoundingClientRect();
    if (r.width && r.height) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight * 0.6 };
}

/** Ember ripple and a few sparks at a screen point. */
export function tapMagic(x, y, { sparks = 5 } = {}) {
  if (!isOn()) return;
  spawn('fx-ripple', { left: `${x}px`, top: `${y}px` }, 600);
  for (let i = 0; i < sparks; i++) {
    const a = (Math.PI * 2 * i) / sparks + Math.random() * 0.8;
    const d = 18 + Math.random() * 16;
    const el = spawn('fx-spark', { left: `${x}px`, top: `${y}px` }, 650);
    el.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    el.style.setProperty('--dy', `${Math.sin(a) * d}px`);
  }
}

const TAPPABLE = 'button, [role="tab"], [role="option"], [cmdk-item], [role="checkbox"], a[href], label[for]';

/** Installs the document-wide tap effect. Returns a cleanup function. */
export function installTapMagic() {
  const onDown = (e) => {
    if (!isOn()) return;
    const target = e.target instanceof Element ? e.target.closest(TAPPABLE) : null;
    if (!target || target.hasAttribute('disabled')) return;
    tapMagic(e.clientX, e.clientY);
    vibrate(8);
  };
  document.addEventListener('pointerdown', onDown, { passive: true });
  return () => document.removeEventListener('pointerdown', onDown);
}

/**
 * Hammer-on-anvil: a shower of embers flies up from a point and falls back.
 * Used when a set, run, activity or weigh-in is logged.
 */
export function forgeStrike({ from, embers = 16, gold = false } = {}) {
  if (!isOn()) return;
  vibrate(gold ? [20, 40, 30] : 15);
  const start = from || originOfActive();
  spawn('fx-ripple fx-ripple-big', { left: `${start.x}px`, top: `${start.y}px` }, 700);
  for (let i = 0; i < embers; i++) {
    const el = spawn(gold ? 'fx-ember-shot fx-gold' : 'fx-ember-shot', { left: `${start.x}px`, top: `${start.y}px` }, 1300);
    const dx = (Math.random() - 0.5) * 180;
    const up = -50 - Math.random() * 110;
    el.animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.6}px, ${up}px) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx}px, ${up + 90}px) scale(0.3)`, opacity: 0 },
      ],
      { duration: 800 + Math.random() * 400, delay: i * 12, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' },
    );
  }
  window.dispatchEvent(new CustomEvent('fx:forge'));
}

/** New personal record: golden strike + banner. */
export function newRecord(exerciseName, { from } = {}) {
  if (!isOn()) return;
  forgeStrike({ from, embers: 26, gold: true });
  showBanner('New Record', exerciseName);
}

/** Big centred text that rises and fades: for real milestones. */
export function showBanner(text, sub) {
  if (!isOn()) return;
  const el = spawn('fx-burst-banner', {}, 2100);
  el.textContent = text;
  if (sub) {
    const s = document.createElement('span');
    s.className = 'fx-burst-sub';
    s.textContent = sub;
    el.appendChild(s);
  }
}
