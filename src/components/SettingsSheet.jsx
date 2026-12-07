import React, { useRef } from 'react';
import { Download, Upload, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from './ui/sheet';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import SyncBadge, { syncText } from './SyncBadge';
import { todayISO } from '../lib/dates';
import { totalSets } from '../lib/stats';

function download(state, filename) {
  const { exercises, bodyWeights, runs, activities, settings } = state;
  const blob = new Blob([JSON.stringify({ exercises, bodyWeights, runs, activities, settings }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function SettingsSheet({ open, onOpenChange, data, actions, syncStatus, onRetrySync, onSignOut, confirm }) {
  const fileRef = useRef(null);

  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      let parsed;
      try {
        parsed = JSON.parse(reader.result);
      } catch {
        toast.error('That file is not valid JSON.');
        return;
      }
      if (!parsed || typeof parsed.exercises !== 'object' || Array.isArray(parsed.exercises)) {
        toast.error('This doesn\'t look like a Gym Genius backup (no exercises found).');
        return;
      }
      const n = Object.keys(parsed.exercises).length;
      const ok = await confirm({
        title: 'Replace all data?',
        body: (
          <>
            The file has {n} exercises, {totalSets(parsed.exercises).toLocaleString('de-CH')} sets, {(parsed.runs || []).length} runs and {(parsed.activities || []).length} activities.
            It replaces everything in the app, on all your devices. A backup of your current data downloads first.
          </>
        ),
        confirmLabel: 'Import',
        danger: true,
      });
      if (!ok) return;
      download(data, `gym-genius-before-import-${todayISO()}.json`);
      actions.replaceAll(parsed);
      toast.success('Data imported');
    };
    reader.readAsText(file);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Settings</SheetTitle>
          <SheetDescription className="sr-only">Data, sync and account</SheetDescription>
        </SheetHeader>
        <div className="mt-6 space-y-4">
          <Card>
            <CardHeader className="p-4 pb-2"><CardTitle className="text-base">Sync</CardTitle></CardHeader>
            <CardContent className="flex items-center justify-between p-4 pt-0 text-sm">
              <span className="text-muted-foreground">{syncText(syncStatus)}</span>
              <SyncBadge status={syncStatus} onRetry={onRetrySync} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="p-4 pb-2"><CardTitle className="text-base">Backup</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-2 p-4 pt-0">
              <Button variant="outline" className="justify-start" onClick={() => download(data, `gym-genius-${todayISO()}.json`)}>
                <Download size={16} className="mr-2" /> Export
              </Button>
              <Button variant="outline" className="justify-start" onClick={() => fileRef.current?.click()}>
                <Upload size={16} className="mr-2" /> Import
              </Button>
              <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={onFile} />
            </CardContent>
          </Card>
          {onSignOut && (
            <Card>
              <CardHeader className="p-4 pb-2"><CardTitle className="text-base">Account</CardTitle></CardHeader>
              <CardContent className="p-4 pt-0">
                <Button variant="outline" className="w-full justify-start" onClick={onSignOut}>
                  <LogOut size={16} className="mr-2" /> Sign out
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
