import React from 'react';
import { cn } from '../../lib/utils';

/** Pill switch: options = [{ value, label, icon? }]. */
export default function Segmented({ options, value, onChange, className, size = 'md' }) {
  return (
    <div className={cn('fx-seg flex gap-1 rounded-xl border border-border bg-black/25 p-1', className)} role="tablist">
      {options.map(({ value: v, label, icon: Icon }) => {
        const active = v === value;
        return (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(v)}
            className={cn(
              'flex flex-1 items-center justify-center gap-1.5 rounded-lg font-medium transition-colors',
              size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm',
              active ? 'fx-seg-active text-[#ffe3c2]' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {Icon && <Icon size={size === 'sm' ? 13 : 15} />}
            {label}
          </button>
        );
      })}
    </div>
  );
}
