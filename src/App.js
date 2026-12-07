import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Settings, Swords, Timer, ChevronRight } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { Tabs, TabsContent } from './components/ui/tabs';
import { Button } from './components/ui/button';
import { useConfirm } from './components/ui/confirm';
import BottomNav from './components/BottomNav';
import FxLayer from './components/fx/FxLayer';
import { forgeStrike, newRecord } from './components/fx/magic';
import SyncBadge from './components/SyncBadge';
import SettingsSheet from './components/SettingsSheet';
import { RestChip, RestSheet } from './components/RestTimer';
import MilestoneMoment from './components/moments/MilestoneMoment';
import { ExerciseFormDialog } from './components/lift/ExerciseDialogs';
import { RECORD_NAMES } from './components/lift/Records';
import Auth from './components/Auth';
import Home from './screens/Home';
import LiftCategory from './screens/LiftCategory';
import ExerciseDetail from './screens/ExerciseDetail';
import Workout from './screens/Workout';
import Runs from './screens/Runs';
import More from './screens/More';
import useGymData from './hooks/useGymData';
import useToday from './hooks/useToday';
import useWorkout from './hooks/useWorkout';
import { RestTimerProvider, useRestTimer } from './hooks/useRestTimer';
import { achievedMilestones } from './lib/milestones';
import { formatClock } from './lib/dates';
import { CATEGORIES } from './lib/stats';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import './styles/globals.css';
import './styles/fantasy.css';
import '@fontsource/cinzel/500.css';
import '@fontsource/cinzel/700.css';

const Crest = () => (
  <svg width="26" height="28" viewBox="0 0 26 28" aria-hidden="true">
    <path d="M13 1 24 5v9c0 7-5 11.5-11 13C7 25.5 2 21 2 14V5z" fill="rgba(249,115,22,.12)" stroke="#c99a45" strokeWidth="1.4" />
    <path d="M8.5 9.5 17.5 18.5M17.5 9.5 8.5 18.5" stroke="#f59e4b" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M6.5 8.5l3-1 1 3-3 1zM19.5 8.5l-3-1-1 3 3 1z" fill="#f4c35a" />
  </svg>
);

/** Celebrates milestones reached since last time (silently records existing ones on first run). */
function useMilestones(data, actions) {
  const [moment, setMoment] = useState(null);
  useEffect(() => {
    if (!data) return;
    const achieved = achievedMilestones(data);
    const seen = new Set(data.settings.milestonesSeen || []);
    if (!data.settings.milestonesInit) {
      actions.updateSettings({ milestonesInit: true, milestonesSeen: achieved.map((m) => m.id) });
      return;
    }
    const fresh = achieved.filter((m) => !seen.has(m.id));
    if (!fresh.length) return;
    actions.updateSettings({ milestonesSeen: [...seen, ...fresh.map((m) => m.id)] });
    const biggest = fresh.reduce((a, b) => (b.rank > a.rank ? b : a));
    setMoment({ milestone: biggest, extra: fresh.length - 1 });
  }, [data, actions]);
  return [moment, () => setMoment(null)];
}

function GymApp({ userId, onSignOut }) {
  const { data, actions, syncStatus, syncNow } = useGymData(userId);
  const today = useToday();
  const rest = useRestTimer();
  const wk = useWorkout();
  const [confirm, confirmDialog] = useConfirm();
  const [tab, setTab] = useState('Overview');
  const [moreSection, setMoreSection] = useState('activities');
  const [openExercise, setOpenExercise] = useState(null);
  const [workoutOpen, setWorkoutOpen] = useState(false);
  const [addingIn, setAddingIn] = useState(null); // category of the "new exercise" dialog
  const [restOpen, setRestOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [moment, closeMoment] = useMilestones(data, actions);

  const logSet = useCallback((name, values) => {
    const kinds = actions.addSet(name, values);
    if (kinds.length) {
      newRecord(name);
      toast.success(`New record · ${name}`, { description: kinds.map((k) => RECORD_NAMES[k]).join(' + ') });
      if (wk.workout) wk.noteRecord(name, kinds);
    } else {
      forgeStrike();
    }
    if (data?.settings.autoRest && values.date === today) rest.start(data.settings.restSeconds);
  }, [actions, wk, data, today, rest]);

  const startWorkout = (template) => {
    if (!wk.workout) {
      wk.start({
        name: template?.name || 'Workout',
        templateId: template?.id || null,
        exercises: (template?.exercises || []).filter((n) => data.exercises[n]),
        date: today,
      });
    }
    setWorkoutOpen(true);
  };

  if (!data) {
    return (
      <div className="app-bg-dark flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Stoking the forge…
      </div>
    );
  }

  const isLiftTab = CATEGORIES.includes(tab);
  const showBar = wk.workout && !workoutOpen;
  const fabBottom = `calc(${showBar ? '8.5rem' : '5.25rem'} + env(safe-area-inset-bottom, 0px))`;

  return (
    <div className="app-bg-dark relative mx-auto min-h-screen max-w-3xl p-4 content-pad-bottom">
      <FxLayer enabled />
      <header className="relative z-[1] mb-4 flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight">
          <Crest />
          Gym<span className="text-brand" style={{ textShadow: '0 0 18px rgba(249,115,22,.55)' }}>Genius</span>
        </h1>
        <div className="flex items-center gap-1">
          {userId && <SyncBadge status={syncStatus} onRetry={syncNow} />}
          <Button variant="ghost" size="icon" aria-label="Settings" onClick={() => setSettingsOpen(true)}>
            <Settings size={20} />
          </Button>
        </div>
      </header>

      <Tabs value={tab} onValueChange={setTab} className="relative z-[1] w-full">
        <TabsContent value="Overview">
          <Home
            data={data}
            today={today}
            workout={wk.workout}
            onStartWorkout={startWorkout}
            onResumeWorkout={() => setWorkoutOpen(true)}
            onOpenExercise={setOpenExercise}
            onOpenTrophies={() => { setMoreSection('trophies'); setTab('Activities'); }}
          />
        </TabsContent>
        {CATEGORIES.map((c) => (
          <TabsContent key={c} value={c}>
            <LiftCategory category={c} data={data} today={today} onOpen={setOpenExercise} onAdd={() => setAddingIn(c)} />
          </TabsContent>
        ))}
        <TabsContent value="Runs">
          <Runs data={data} actions={actions} today={today} />
        </TabsContent>
        <TabsContent value="Activities">
          <More
            section={moreSection}
            onSection={setMoreSection}
            data={data}
            actions={actions}
            today={today}
            onStartWorkout={(t) => { setTab('Overview'); startWorkout(t); }}
          />
        </TabsContent>
      </Tabs>

      {/* Floating buttons: rest timer, and the screen's main action */}
      {(tab === 'Overview' || isLiftTab) && (
        <div className="fixed right-4 z-40 flex flex-col items-center gap-3" style={{ bottom: fabBottom }}>
          <Button size="icon" className="bg-brand h-12 w-12 rounded-full text-white shadow-lg" onClick={() => setRestOpen(true)} aria-label="Rest timer">
            <Timer size={20} />
          </Button>
          {isLiftTab ? (
            <Button size="icon" className="bg-brand h-14 w-14 rounded-full text-white shadow-xl" onClick={() => setAddingIn(tab)} aria-label={`New ${tab} exercise`}>
              <Plus size={24} />
            </Button>
          ) : !wk.workout && (
            <Button size="icon" className="bg-brand h-14 w-14 rounded-full text-white shadow-xl" onClick={() => startWorkout(null)} aria-label="Start workout">
              <Swords size={22} />
            </Button>
          )}
        </div>
      )}

      {showBar && (
        <button
          type="button"
          onClick={() => setWorkoutOpen(true)}
          className="fx-workout-bar fixed inset-x-3 z-40 mx-auto flex max-w-3xl items-center gap-3 rounded-2xl border px-4 py-3 text-left"
          style={{ bottom: 'calc(4.75rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <Swords size={18} className="text-[#f59e4b]" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{wk.workout.name} in progress</span>
            <WorkoutClock startedAt={wk.workout.startedAt} />
          </span>
          <span className="flex items-center text-sm text-[#f5b98a]">Resume <ChevronRight size={16} /></span>
        </button>
      )}

      <BottomNav currentTab={tab} onChange={setTab} />

      <Workout
        open={workoutOpen && !!wk.workout}
        workout={wk.workout}
        api={wk}
        data={data}
        actions={actions}
        today={today}
        onLog={logSet}
        onOpenExercise={setOpenExercise}
        onClose={() => setWorkoutOpen(false)}
      />
      {openExercise && data.exercises[openExercise] && (
        <ExerciseDetail
          name={openExercise}
          data={data}
          actions={actions}
          today={today}
          confirm={confirm}
          onLog={logSet}
          onClose={() => setOpenExercise(null)}
          onRenamed={(n) => { wk.renameExercise(openExercise, n); setOpenExercise(n); }}
        />
      )}

      <ExerciseFormDialog
        open={!!addingIn}
        onClose={() => setAddingIn(null)}
        initial={{ category: addingIn || 'Push' }}
        onSubmit={(v) => {
          const err = actions.addExercise(v);
          if (!err) {
            if (v.category !== tab && CATEGORIES.includes(tab)) setTab(v.category);
            setTimeout(() => setOpenExercise(v.name.trim().replace(/\s+/g, ' ')), 0);
          }
          return err;
        }}
      />
      <RestChip onOpen={() => setRestOpen(true)} raised={showBar && !openExercise} />
      <RestSheet open={restOpen} onClose={() => setRestOpen(false)} settings={data.settings} onSettings={actions.updateSettings} />
      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        data={data}
        actions={actions}
        syncStatus={syncStatus}
        onRetrySync={syncNow}
        onSignOut={onSignOut}
        confirm={confirm}
      />
      <MilestoneMoment milestone={moment?.milestone} extra={moment?.extra} onClose={closeMoment} />
      {confirmDialog}
    </div>
  );
}

function WorkoutClock({ startedAt }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="text-xs tabular-nums text-muted-foreground">{formatClock((Date.now() - startedAt) / 1000)}</span>;
}

// Top level: manages the Supabase session and decides between the login screen
// and the app. Without Supabase env vars it runs in local-only mode.
export default function App() {
  const [session, setSession] = useState(undefined); // undefined = still loading

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setSession(null);
      return undefined;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  const toaster = (
    <Toaster
      theme="dark"
      position="top-center"
      toastOptions={{ className: 'fx-toast' }}
    />
  );

  let content;
  if (!isSupabaseConfigured) content = <GymApp userId={null} onSignOut={null} />;
  else if (session === undefined) content = <div className="app-bg-dark flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading…</div>;
  else if (!session) content = <Auth />;
  else content = <GymApp key={session.user.id} userId={session.user.id} onSignOut={() => supabase.auth.signOut()} />;

  return (
    <RestTimerProvider>
      {content}
      {toaster}
    </RestTimerProvider>
  );
}
