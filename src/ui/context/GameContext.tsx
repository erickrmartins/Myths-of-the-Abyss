import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { createInitialRunState, runReducer } from '../../core/run/runReducer';
import type { GameCatalogs, RunAction, RunPhase, RunState } from '../../core/types';
import { GAME_CATALOGS } from '../../data';
import {
  clearSavedRun,
  loadRunHistory,
  loadSavedRun,
  recordCodexDiscovery,
  recordCompletedRun,
  type CodexDiscoveryPatch,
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
  activeOverlay: GlobalOverlay;
  openOverlay: (overlay: Exclude<GlobalOverlay, 'NONE'>) => void;
  closeOverlay: () => void;
  pausedToStart: boolean;
  saveAndReturnToMenu: () => void;
  resumeFromMenu: () => void;
  abandonCurrentRun: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

const PERSISTABLE_RUN_PHASES: ReadonlySet<RunPhase> = new Set<RunPhase>([
  'MAP',
  'REWARD',
  'SHOP',
  'PREPARATION',
  'DIVINE_CHOICE',
  'EVENT',
]);

function reducerWithCatalogs(state: RunState, action: RunAction): RunState {
  return runReducer(state, action, GAME_CATALOGS);
}

interface CodexSetsCache {
  sourceRef: RunHistoryState;
  encountered: Set<string>;
  defeated: Set<string>;
  cards: Set<string>;
  relics: Set<string>;
  divines: Set<string>;
  hasMutWin: boolean;
}

function createCodexSetsCache(history: RunHistoryState): CodexSetsCache {
  return {
    sourceRef: history,
    encountered: new Set(history.encounteredEnemyIds),
    defeated: new Set(history.defeatedEnemyIds),
    cards: new Set(history.seenCardIds),
    relics: new Set(history.seenRelicVisualIds),
    divines: new Set(history.seenDivineElementIds),
    hasMutWin: Boolean(history.hasClearedMythWithMutation),
  };
}

function pushNewUnique(
  source: readonly string[],
  known: Set<string>,
  out: string[]
): void {
  for (let i = 0; i < source.length; i++) {
    const id = source[i];
    if (!known.has(id)) {
      known.add(id);
      out.push(id);
    }
  }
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

  const stateRef = useRef(state);
  stateRef.current = state;
  const savedRunRef = useRef(savedRun);
  savedRunRef.current = savedRun;
  const runHistoryRef = useRef(runHistory);
  runHistoryRef.current = runHistory;
  const codexCacheRef = useRef<CodexSetsCache | null>(null);

  const recordedSummaryRef = useRef<RunState['runSummary']>(null);
  const prevPhaseRef = useRef<RunState['phase']>(state.phase);
  const combatEnemyIdsRef = useRef<string[]>([]);

  const dispatch: React.Dispatch<RunAction> = useCallback((action) => {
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
  }, []);

  useEffect(() => {
    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = state.phase;

    const isCombatDefeat = state.phase === 'COMBAT' && state.activeCombat?.outcome === 'DEFEAT';
    if (
      state.phase === 'VICTORY' ||
      state.phase === 'DEFEAT' ||
      isCombatDefeat ||
      PERSISTABLE_RUN_PHASES.has(state.phase)
    ) {
      syncRunPersistence(state);
    }

    if (state.phase === 'VICTORY' || state.phase === 'DEFEAT' || isCombatDefeat) {
      setSavedRun((prev) => (prev === null ? null : null));
    }

    if (
      (state.phase === 'VICTORY' || state.phase === 'DEFEAT') &&
      state.runSummary &&
      recordedSummaryRef.current !== state.runSummary
    ) {
      recordedSummaryRef.current = state.runSummary;
      const recorded = recordCompletedRun(state.runSummary);
      runHistoryRef.current = recorded;
      codexCacheRef.current = createCodexSetsCache(recorded);
      setRunHistory(recorded);
    }

    if (state.phase === 'START') {
      recordedSummaryRef.current = null;
      combatEnemyIdsRef.current = [];
      return;
    }

    const currentHistory = runHistoryRef.current;
    if (!codexCacheRef.current || codexCacheRef.current.sourceRef !== currentHistory) {
      codexCacheRef.current = createCodexSetsCache(currentHistory);
    }
    const cache = codexCacheRef.current;

    const newEncountered: string[] = [];
    const newDefeated: string[] = [];

    if (state.phase === 'COMBAT' && state.activeCombat) {
      const enemies = state.activeCombat.enemies;
      const ids: string[] = [];
      for (let i = 0; i < enemies.length; i++) {
        const enemy = enemies[i];
        ids.push(enemy.definitionId);
        if (!cache.encountered.has(enemy.definitionId)) {
          cache.encountered.add(enemy.definitionId);
          newEncountered.push(enemy.definitionId);
        }
        if (enemy.hp <= 0 && !cache.defeated.has(enemy.definitionId)) {
          cache.defeated.add(enemy.definitionId);
          newDefeated.push(enemy.definitionId);
        }
      }
      combatEnemyIdsRef.current = ids;
    } else if (
      prevPhase === 'COMBAT' &&
      (state.phase === 'REWARD' ||
        state.phase === 'DIVINE_CHOICE' ||
        state.phase === 'VICTORY') &&
      combatEnemyIdsRef.current.length > 0
    ) {
      pushNewUnique(combatEnemyIdsRef.current, cache.encountered, newEncountered);
      pushNewUnique(combatEnemyIdsRef.current, cache.defeated, newDefeated);
      combatEnemyIdsRef.current = [];
    } else if (state.phase === 'DEFEAT') {
      combatEnemyIdsRef.current = [];
    }

    const newCards: string[] = [];
    for (let i = 0; i < state.character.deck.length; i++) {
      const cid = state.character.deck[i].cardId;
      if (!cache.cards.has(cid)) {
        cache.cards.add(cid);
        newCards.push(cid);
      }
    }
    if (state.pendingReward) {
      for (let i = 0; i < state.pendingReward.cardChoices.length; i++) {
        const cid = state.pendingReward.cardChoices[i].id;
        if (!cache.cards.has(cid)) {
          cache.cards.add(cid);
          newCards.push(cid);
        }
      }
    }
    if (state.shopState) {
      for (let i = 0; i < state.shopState.cardOffers.length; i++) {
        const cid = state.shopState.cardOffers[i].card.id;
        if (!cache.cards.has(cid)) {
          cache.cards.add(cid);
          newCards.push(cid);
        }
      }
    }

    const newRelics: string[] = [];
    for (let i = 0; i < state.character.relics.length; i++) {
      const vid = state.character.relics[i].visualId;
      if (!cache.relics.has(vid)) {
        cache.relics.add(vid);
        newRelics.push(vid);
      }
    }
    if (state.pendingReward?.relicChoice) {
      const vid = state.pendingReward.relicChoice.visualId;
      if (!cache.relics.has(vid)) {
        cache.relics.add(vid);
        newRelics.push(vid);
      }
    }
    if (state.shopState) {
      for (let i = 0; i < state.shopState.relicOffers.length; i++) {
        const vid = state.shopState.relicOffers[i].relic.visualId;
        if (!cache.relics.has(vid)) {
          cache.relics.add(vid);
          newRelics.push(vid);
        }
      }
    }

    const newDivines: string[] = [];
    pushNewUnique(state.character.divineElementIds, cache.divines, newDivines);
    for (let i = 0; i < state.divineChoices.length; i++) {
      const did = state.divineChoices[i].id;
      if (!cache.divines.has(did)) {
        cache.divines.add(did);
        newDivines.push(did);
      }
    }

    const clearedMythWithMutation =
      !cache.hasMutWin && state.bossWins > 0 && state.character.mutationIds.length > 0;
    if (clearedMythWithMutation) {
      cache.hasMutWin = true;
    }

    if (
      newEncountered.length === 0 &&
      newDefeated.length === 0 &&
      newCards.length === 0 &&
      newRelics.length === 0 &&
      newDivines.length === 0 &&
      !clearedMythWithMutation
    ) {
      return;
    }

    const patch: CodexDiscoveryPatch = {
      encounteredEnemyIds: newEncountered,
      defeatedEnemyIds: newDefeated,
      seenCardIds: newCards,
      seenRelicVisualIds: newRelics,
      seenDivineElementIds: newDivines,
      hasClearedMythWithMutation: clearedMythWithMutation,
    };
    const nextHistory = recordCodexDiscovery(patch, currentHistory);
    if (nextHistory !== currentHistory) {
      runHistoryRef.current = nextHistory;
      cache.sourceRef = nextHistory;
      setRunHistory(nextHistory);
    }
  }, [state]);

  const openOverlay = useCallback((overlay: Exclude<GlobalOverlay, 'NONE'>) => {
    setActiveOverlay(overlay);
  }, []);

  const closeOverlay = useCallback(() => {
    setActiveOverlay('NONE');
  }, []);

  const saveAndReturnToMenu = useCallback(() => {
    setActiveOverlay('NONE');
    const latestState = stateRef.current;
    syncRunPersistence(latestState);
    if (PERSISTABLE_RUN_PHASES.has(latestState.phase)) {
      setSavedRun({ ...latestState, activeCombat: null });
    } else if (latestState.phase !== 'COMBAT') {
      setSavedRun(null);
    }
    setPausedToStart(true);
  }, []);

  const resumeFromMenu = useCallback(() => {
    if (stateRef.current.phase !== 'START') {
      setPausedToStart(false);
      return;
    }
    if (savedRunRef.current) {
      rawDispatch({ type: 'LOAD_SAVED_RUN', savedState: savedRunRef.current });
    }
  }, []);

  const abandonCurrentRun = useCallback(() => {
    setActiveOverlay('NONE');
    setPausedToStart(false);
    clearSavedRun();
    setSavedRun(null);
    rawDispatch({ type: 'EXIT_END_RUN' });
  }, []);

  const contextValue = useMemo<GameContextValue>(
    () => ({
      state,
      catalogs: GAME_CATALOGS,
      dispatch,
      savedRun,
      runHistory,
      activeOverlay,
      openOverlay,
      closeOverlay,
      pausedToStart,
      saveAndReturnToMenu,
      resumeFromMenu,
      abandonCurrentRun,
    }),
    [
      state,
      dispatch,
      savedRun,
      runHistory,
      activeOverlay,
      openOverlay,
      closeOverlay,
      pausedToStart,
      saveAndReturnToMenu,
      resumeFromMenu,
      abandonCurrentRun,
    ]
  );

  return (
    <GameContext.Provider value={contextValue}>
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
