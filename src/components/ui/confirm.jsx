import React, { useCallback, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { toast } from 'sonner';
import { Button } from './button';

// In-app replacement for window.confirm(). Usage:
//   const [confirm, confirmDialog] = useConfirm();
//   if (await confirm({ title, body, confirmLabel, danger })) { ... }
//   ...render {confirmDialog} once.
export function useConfirm() {
  const [opts, setOpts] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback((o) => new Promise((resolve) => {
    resolver.current = resolve;
    setOpts(o);
  }), []);

  const close = (result) => {
    resolver.current?.(result);
    resolver.current = null;
    setOpts(null);
  };

  const dialog = (
    <Dialog.Root open={!!opts} onOpenChange={(open) => { if (!open && resolver.current) close(false); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[81] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border p-5 shadow-2xl">
          <Dialog.Title className="fx-display text-base font-semibold">{opts?.title}</Dialog.Title>
          {opts?.body && (
            <Dialog.Description asChild>
              <div className="mt-2 text-sm text-muted-foreground">{opts.body}</div>
            </Dialog.Description>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={() => close(false)}>{opts?.cancelLabel || 'Cancel'}</Button>
            <Button
              onClick={() => close(true)}
              className={opts?.danger ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-brand text-white'}
            >
              {opts?.confirmLabel || 'Confirm'}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );

  return [confirm, dialog];
}

/** Toast with an Undo button that stays for 8 seconds. */
export function undoToast(message, onUndo, { description } = {}) {
  toast(message, {
    description,
    duration: 8000,
    action: {
      label: 'Undo',
      onClick: () => {
        onUndo();
        toast('Restored');
      },
    },
  });
}
