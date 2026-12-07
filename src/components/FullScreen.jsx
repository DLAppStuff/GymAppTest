import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft } from 'lucide-react';

// Open pages, top last. Each one adds a browser-history entry so the phone's
// back gesture closes the top page instead of leaving the app.
const stack = [];
let ignorePops = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ignorePops > 0) {
      ignorePops -= 1;
      return;
    }
    const top = stack[stack.length - 1];
    if (top) {
      top.popped = true;
      top.close();
    }
  });
}

/**
 * A full-screen page that slides over the app (exercise detail, workout).
 * Back gesture / Escape closes the top-most page.
 */
export default function FullScreen({ open, onClose, title, kicker, actions, children, z = 55 }) {
  const closeRef = React.useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const entry = { popped: false, close: () => closeRef.current() };
    stack.push(entry);
    window.history.pushState({ fullscreen: true }, '');
    const onKey = (e) => {
      if (e.key === 'Escape' && stack[stack.length - 1] === entry) closeRef.current();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(entry), 1);
      if (!stack.length) document.body.style.overflow = '';
      if (!entry.popped) {
        ignorePops += 1;
        window.history.back();
      }
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="fx-page app-bg-dark fixed inset-0 overflow-y-auto overscroll-contain" style={{ zIndex: z }}>
      <div className="mx-auto max-w-3xl px-4 pb-28">
        <header
          className="fx-page-head sticky top-0 z-10 -mx-4 mb-3 flex items-center gap-2 px-2 pb-2"
          style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.5rem)' }}
        >
          <button type="button" onClick={onClose} aria-label="Back" className="rounded-full p-2 text-[#f5b98a] hover:bg-white/5">
            <ChevronLeft size={22} />
          </button>
          <div className="min-w-0 flex-1">
            {kicker && <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">{kicker}</p>}
            <h2 className="truncate text-lg font-bold">{title}</h2>
          </div>
          {actions}
        </header>
        {children}
      </div>
    </div>,
    document.body
  );
}
