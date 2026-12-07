import React from 'react';
import { Cloud, CloudOff, Loader2, AlertTriangle, Smartphone } from 'lucide-react';

const LOOK = {
  synced: { icon: Cloud, text: 'Synced', cls: 'text-[#6fd39b]' },
  pending: { icon: Loader2, text: 'Saving…', cls: 'text-muted-foreground', spin: true },
  saving: { icon: Loader2, text: 'Saving…', cls: 'text-muted-foreground', spin: true },
  offline: { icon: CloudOff, text: 'Offline, saved on phone', cls: 'text-[#f4c35a]' },
  error: { icon: AlertTriangle, text: 'Sync failed, saved on phone', cls: 'text-[#ef5a6f]' },
  local: { icon: Smartphone, text: 'On this device', cls: 'text-muted-foreground' },
};

export const syncText = (status) => (LOOK[status] || LOOK.local).text;

/** Small cloud icon in the header; tap to retry when something went wrong. */
export default function SyncBadge({ status, onRetry, withText = false }) {
  const l = LOOK[status] || LOOK.local;
  const Icon = l.icon;
  const problem = status === 'error' || status === 'offline';
  return (
    <button
      type="button"
      onClick={problem ? onRetry : undefined}
      className={`flex items-center gap-1.5 rounded-full px-2 py-1 text-xs ${l.cls}`}
      aria-label={l.text}
      title={l.text}
    >
      <Icon size={16} className={l.spin ? 'animate-spin' : ''} />
      {(withText || problem) && <span>{problem ? (status === 'error' ? 'Retry sync' : 'Offline') : l.text}</span>}
    </button>
  );
}
