import { lazy, Suspense, useEffect, useRef } from 'react';
import {
  isEffectivelyMuted,
  playCombatSfx,
  resolveBgmTrack,
  resolvePhaseTransitionCues,
  stopAllOneShots,
  stopOneShotSample,
  syncBgmTrack,
  unlockAudioPlayback,
  type PhaseAudioSnapshot,
} from './ui/audio/soundEngine';
import { AchievementToastBanner } from './ui/components/AchievementToastBanner';
import { ErrorBoundary } from './ui/components/ErrorBoundary';
import { HudBar } from './ui/components/HudBar';
import { LimboAtmosphere } from './ui/components/LimboAtmosphere';
import { MobileLandscapeGuard } from './ui/components/MobileLandscapeGuard';
import { GameProvider, useGame } from './ui/context/GameContext';
import { StartScreen } from './ui/screens/StartScreen';

const DeckModal = lazy(() =>
  import('./ui/components/DeckModal').then((m) => ({ default: m.DeckModal }))
);
const GlobalModals = lazy(() =>
  import('./ui/components/GlobalModals').then((m) => ({ default: m.GlobalModals }))
);
const MapScreen = lazy(() =>
  import('./ui/screens/MapScreen').then((m) => ({ default: m.MapScreen }))
);
const CombatScreen = lazy(() =>
  import('./ui/screens/CombatScreen').then((m) => ({ default: m.CombatScreen }))
);
const RewardScreen = lazy(() =>
  import('./ui/screens/RewardScreen').then((m) => ({ default: m.RewardScreen }))
);
const ShopScreen = lazy(() =>
  import('./ui/screens/ShopScreen').then((m) => ({ default: m.ShopScreen }))
);
const PreparationScreen = lazy(() =>
  import('./ui/screens/PreparationScreen').then((m) => ({ default: m.PreparationScreen }))
);
const DivineChoiceScreen = lazy(() =>
  import('./ui/screens/DivineChoiceScreen').then((m) => ({ default: m.DivineChoiceScreen }))
);
const EventScreen = lazy(() =>
  import('./ui/screens/EventScreen').then((m) => ({ default: m.EventScreen }))
);
const EndRunScreen = lazy(() =>
  import('./ui/screens/EndRunScreen').then((m) => ({ default: m.EndRunScreen }))
);

function ActiveScreenRouter() {
  const { state, pausedToStart } = useGame();

  if (pausedToStart) {
    return <StartScreen />;
  }

  switch (state.phase) {
    case 'START':
      return <StartScreen />;
    case 'MAP':
      return <MapScreen />;
    case 'COMBAT':
      return <CombatScreen />;
    case 'REWARD':
      return <RewardScreen />;
    case 'SHOP':
      return <ShopScreen />;
    case 'PREPARATION':
      return <PreparationScreen />;
    case 'DIVINE_CHOICE':
      return <DivineChoiceScreen />;
    case 'EVENT':
      return <EventScreen />;
    case 'VICTORY':
    case 'DEFEAT':
      return <EndRunScreen />;
  }
}

function AudioDirector() {
  const { state, catalogs, pausedToStart } = useGame();
  const combatOutcome = state.activeCombat?.outcome;
  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const isBossCombat =
    state.phase === 'COMBAT' &&
    (state.currentMapNodes.find((n) => n.id === state.currentNodeId)?.type === 'BOSS' ||
      Boolean(state.activeCombat?.enemies.some((e) => e.category === 'BOSS')));
  const prevAudioSnapshotRef = useRef<PhaseAudioSnapshot | null>(null);
  const transitionTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => {
    syncBgmTrack(
      resolveBgmTrack({
        phase: state.phase,
        pausedToStart,
        mythId: currentMyth?.id,
        mythCategory: currentMyth?.category,
        isBossCombat,
        combatOutcome,
      })
    );
  }, [
    state.phase,
    pausedToStart,
    currentMyth?.id,
    currentMyth?.category,
    isBossCombat,
    combatOutcome,
  ]);

  useEffect(() => {
    const nextSnapshot: PhaseAudioSnapshot = {
      phase: state.phase,
      combatOutcome,
    };
    const cues = resolvePhaseTransitionCues(prevAudioSnapshotRef.current, nextSnapshot);
    prevAudioSnapshotRef.current = nextSnapshot;

    const isDefeatedState =
      state.phase === 'DEFEAT' || (state.phase === 'COMBAT' && combatOutcome === 'DEFEAT');
    if (pausedToStart || state.phase === 'START') {
      transitionTimersRef.current.forEach((id) => clearTimeout(id));
      transitionTimersRef.current = [];
      stopAllOneShots();
    } else if (!isDefeatedState && state.phase !== 'VICTORY') {
      transitionTimersRef.current.forEach((id) => clearTimeout(id));
      transitionTimersRef.current = [];
      stopOneShotSample('sfxDeath');
    }

    if (cues.length > 0 && !pausedToStart) {
      transitionTimersRef.current.forEach((id) => clearTimeout(id));
      transitionTimersRef.current = [];
      playCombatSfx(cues[0]);
      cues.slice(1).forEach((cue, idx) => {
        transitionTimersRef.current.push(
          setTimeout(() => playCombatSfx(cue), (idx + 1) * 165)
        );
      });
    }
  }, [state.phase, combatOutcome, pausedToStart]);

  useEffect(() => {
    return () => {
      transitionTimersRef.current.forEach((id) => clearTimeout(id));
      transitionTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    let unlocked = false;
    const detach = () => {
      window.removeEventListener('pointerdown', onUnlock);
      window.removeEventListener('keydown', onUnlock);
    };
    const onUnlock = () => {
      unlockAudioPlayback();
      if (!isEffectivelyMuted()) {
        unlocked = true;
        detach();
      }
    };
    window.addEventListener('pointerdown', onUnlock, { passive: true });
    window.addEventListener('keydown', onUnlock, { passive: true });
    return () => {
      if (!unlocked) detach();
    };
  }, []);

  return null;
}

function GlobalToastOverlay() {
  const { achievementToasts, dismissAchievementToast } = useGame();
  return (
    <AchievementToastBanner
      achievements={achievementToasts}
      onDismiss={dismissAchievementToast}
    />
  );
}

export function App() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefetchCoreScreens = () => {
      void import('./ui/screens/MapScreen');
      void import('./ui/screens/CombatScreen');
      void import('./ui/components/GlobalModals');
      void import('./ui/components/DeckModal');
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(prefetchCoreScreens, { timeout: 1500 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetchCoreScreens, 650);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <ErrorBoundary>
      <GameProvider>
        <AudioDirector />
        <div className="app-shell">
          <HudBar />
          <Suspense fallback={null}>
            <ActiveScreenRouter />
            <DeckModal />
            <GlobalModals />
          </Suspense>
          <MobileLandscapeGuard />
          <GlobalToastOverlay />
          <LimboAtmosphere />
        </div>
      </GameProvider>
    </ErrorBoundary>
  );
}

export default App;
