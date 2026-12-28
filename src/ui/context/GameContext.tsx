import React, { createContext, useContext, useEffect, useReducer, useRef, useState } from 'react';
import { createInitialRunState, runReducer } from '../../core/run/runReducer';
import type { GameCatalogs, RunAction, RunState } from '../../core/types';
import { GAME_CATALOGS } from '../../data';
import {
  clearSavedRun,
  loadRunHistory,
  loadSavedRun,
  recordCompletedRun,
  type RunHistoryState,
  syncRunPersistence,
} from '../hooks/storageAdapter';

export type GlobalOverlay =
  | 'NONE'
  | 'DECK'
  | 'DRAW'
  | 'DISCARD'
  | 'MAP_PEEK'
  | 'PAUSE';

interface GameContextValue {
  state: RunState;
  catalogs: GameCatalogs;
  dispatch: React.Dispatch<RunAction>;
  savedRun: RunState | null;
  runHistory: RunHistoryState;
  refreshSavedRun: () => void;
  activeOverlay: GlobalOverlay;
  openOverlay: (overlay: Exclude<GlobalOverlay, 'NONE'>) => void;
  closeOverlay: () => void;
  isDeckModalOpen: boolean;
  setDeckModalOpen: (open: boolean) => void;
  pausedToStart: boolean;
  saveAndReturnToMenu: () => void;
  resumeFromMenu: () => void;
  abandonCurrentRun: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function reducerWithCatalogs(state: RunState, action: RunAction): RunState {
  return runReducer(state, action, GAME_CATALOGS);
}

/**
 * Top-level React provider connecting pure runReducer state to UI components,
 * global HUD overlays (Deck/Draw/Discard/Map/Pause), and localStorage checkpoints.
 */
export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(
    reducerWithCatalogs,
    GAME_CATALOGS,
    (cats) => createInitialRunState(cats, 'shadow', 1)
  );
  const [savedRun, setSavedRun] = useState<RunState | null>(() => loadSavedRun(GAME_CATALOGS));
  const [runHistory, setRunHistory] = useState<RunHistoryState>(() => loadRunHistory());
  const [activeOverlay, setActiveOverlay] = useState<GlobalOverlay>('NONE');
  const [pausedToStart, setPausedToStart] = useState(false);
  const recordedSummaryRef = useRef<RunState['runSummary']>(null);

  const dispatch: React.Dispatch<RunAction> = (action) => {
    if (action.type === 'START_RUN') {
      setPausedToStart(false);
      setActiveOverlay('NONE');
      setSavedRun(null);
    } else if (action.type === 'LOAD_SAVED_RUN') {
      setPausedToStart(false);
      setActiveOverlay('NONE');
    } else if (action.type === 'EXIT_END_RUN') {
      setPausedToStart(false);
      setActiveOverlay('NONE');
      clearSavedRun();
      setSavedRun(null);
    }
    rawDispatch(action);
  };

  useEffect(() => {
    syncRunPersistence(state);
    if (
      state.phase === 'VICTORY' ||
      state.phase === 'DEFEAT' ||
      (state.phase === 'COMBAT' && state.activeCombat?.outcome === 'DEFEAT')
    ) {
      setSavedRun(loadSavedRun(GAME_CATALOGS));
    }
    if (
      (state.phase === 'VICTORY' || state.phase === 'DEFEAT') &&
      state.runSummary &&
      recordedSummaryRef.current !== state.runSummary
    ) {
      recordedSummaryRef.current = state.runSummary;
      setRunHistory(recordCompletedRun(state.runSummary));
    }
    if (state.phase === 'START') {
      recordedSummaryRef.current = null;
    }
  }, [state]);

  const refreshSavedRun = () => {
    setSavedRun(loadSavedRun(GAME_CATALOGS));
  };

  const openOverlay = (overlay: Exclude<GlobalOverlay, 'NONE'>) => {
    setActiveOverlay(overlay);
  };

  const closeOverlay = () => {
    setActiveOverlay('NONE');
  };

  const setDeckModalOpen = (open: boolean) => {
    setActiveOverlay(open ? 'DECK' : 'NONE');
  };

  const saveAndReturnToMenu = () => {
    setActiveOverlay('NONE');
    syncRunPersistence(state);
    setSavedRun(loadSavedRun(GAME_CATALOGS));
    setPausedToStart(true);
  };

  const resumeFromMenu = () => {
    if (state.phase !== 'START') {
      setPausedToStart(false);
      return;
    }
    if (savedRun) {
      rawDispatch({ type: 'LOAD_SAVED_RUN', savedState: savedRun });
    }
  };

  const abandonCurrentRun = () => {
    setActiveOverlay('NONE');
    setPausedToStart(false);
    clearSavedRun();
    setSavedRun(null);
    rawDispatch({ type: 'EXIT_END_RUN' });
  };

  return (
    <GameContext.Provider
      value={{
        state,
        catalogs: GAME_CATALOGS,
        dispatch,
        savedRun,
        runHistory,
        refreshSavedRun,
        activeOverlay,
        openOverlay,
        closeOverlay,
        isDeckModalOpen: activeOverlay === 'DECK',
        setDeckModalOpen,
        pausedToStart,
        saveAndReturnToMenu,
        resumeFromMenu,
        abandonCurrentRun,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

/**
 * Hook returning current RunState, dispatch, overlay controls, and declarative GameCatalogs.
 */
export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used inside a GameProvider.');
  }
  return ctx;
}
