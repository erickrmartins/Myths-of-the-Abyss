import { useEffect, useRef } from 'react';
import {
  playCombatSfx,
  resolveBgmTrack,
  resolvePhaseTransitionCues,
  stopAllOneShots,
  stopOneShotSample,
  syncBgmTrack,
  unlockAudioPlayback,
  type PhaseAudioSnapshot,
} from './ui/audio/soundEngine';
import { DeckModal } from './ui/components/DeckModal';
import { ErrorBoundary } from './ui/components/ErrorBoundary';
import { GlobalModals } from './ui/components/GlobalModals';
import { HudBar } from './ui/components/HudBar';
import { LimboAtmosphere } from './ui/components/LimboAtmosphere';
import { MobileLandscapeGuard } from './ui/components/MobileLandscapeGuard';
import { GameProvider, useGame } from './ui/context/GameContext';
import { CombatScreen } from './ui/screens/CombatScreen';
import { DivineChoiceScreen } from './ui/screens/DivineChoiceScreen';
import { EndRunScreen } from './ui/screens/EndRunScreen';
import { EventScreen } from './ui/screens/EventScreen';
import { MapScreen } from './ui/screens/MapScreen';
import { PreparationScreen } from './ui/screens/PreparationScreen';
import { RewardScreen } from './ui/screens/RewardScreen';
import { ShopScreen } from './ui/screens/ShopScreen';
import { StartScreen } from './ui/screens/StartScreen';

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
    const onUnlock = () => unlockAudioPlayback();
    window.addEventListener('pointerdown', onUnlock, { passive: true });
    window.addEventListener('keydown', onUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onUnlock);
      window.removeEventListener('keydown', onUnlock);
    };
  }, []);

  return null;
}

export function App() {
  return (
    <ErrorBoundary>
      <GameProvider>
        <AudioDirector />
        <div className="app-shell">
          <HudBar />
          <ActiveScreenRouter />
          <DeckModal />
          <GlobalModals />
          <MobileLandscapeGuard />
          <LimboAtmosphere />
        </div>
      </GameProvider>
    </ErrorBoundary>
  );
}

export default App;
