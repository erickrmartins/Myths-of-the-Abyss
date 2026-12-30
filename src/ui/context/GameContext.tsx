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
import { collectTransitionDomainEvents } from '../../core/meta/eventTracker';
import { resolveActiveMetaStatBonuses } from '../../core/meta/metaEngine';
import { createInitialRunState, runReducer } from '../../core/run/runReducer';
import type {
  AchievementDefinition,
  DictionarySectionId,
  GameCatalogs,
  GameDomainEvent,
  MetaProgressionState,
  RunAction,
  RunEndMetaRewardBreakdown,
  RunPhase,
  RunState,
  StatKey,
  Stats,
} from '../../core/types';
import { ACHIEVEMENTS_BY_ID, GAME_CATALOGS } from '../../data';
import { playUiSfx } from '../audio/soundEngine';
import {
  applyEventsToPersistedMeta,
  clearSavedRun,
  exportSaveArchiveJson,
  finalizePersistedRunMetaRewards,
  importSaveArchiveJson,
  loadRunHistory,
  loadSavedRun,
  purchasePersistedMetaUpgrade,
  recordCodexDiscovery,
  recordCompletedRun,
  refundPersistedMetaUpgrades,
  type CodexDiscoveryPatch,
  type RunHistoryState,
  syncRunPersistence,
  togglePersistedMetaAttribute,
} from '../hooks/storageAdapter';

export type GlobalOverlay =
  | 'NONE'
  | 'DECK'
  | 'DRAW'
  | 'DISCARD'
  | 'MAP_PEEK'
  | 'PAUSE'
  | 'DICTIONARY';

interface GameContextValue {
  state: RunState;
  catalogs: GameCatalogs;
  dispatch: React.Dispatch<RunAction>;
  savedRun: RunState | null;
  runHistory: RunHistoryState;
  meta: MetaProgressionState;
  activeMetaBonuses: Stats;
  purchaseMetaUpgrade: (stat: StatKey) => boolean;
  refundMetaUpgrades: () => number;
  toggleMetaAttribute: (stat: StatKey) => void;
  achievementToasts: AchievementDefinition[];
  dismissAchievementToast: (achievementId: string) => void;
  lastRunRewardBreakdown: RunEndMetaRewardBreakdown | null;
  runUnlockedAchievementIds: string[];
  exportSaveArchive: () => string;
  importSaveArchive: (rawJson: string) => boolean;
  activeOverlay: GlobalOverlay;
  dictionarySection: DictionarySectionId;
  dictionaryFocusId?: string;
  openOverlay: (overlay: Exclude<GlobalOverlay, 'NONE'>) => void;
  openDictionary: (section?: DictionarySectionId, focusId?: string) => void;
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

interface RunEnvelope {
  run: RunState;
  pendingEvents: GameDomainEvent[];
}

type EnvelopeAction =
  | RunAction
  | { type: '__DRAIN_META_EVENTS'; upToIndex: number };

function envelopeReducer(
  envelope: RunEnvelope,
  action: EnvelopeAction
): RunEnvelope {
  if (action.type === '__DRAIN_META_EVENTS') {
    return {
      ...envelope,
      pendingEvents: envelope.pendingEvents.slice(action.upToIndex),
    };
  }
  const nextRun = runReducer(envelope.run, action, GAME_CATALOGS);
  const events = collectTransitionDomainEvents(
    envelope.run,
    action,
    nextRun,
    GAME_CATALOGS
  );
  return {
    run: nextRun,
    pendingEvents:
      events.length > 0
        ? [...envelope.pendingEvents, ...events]
        : envelope.pendingEvents,
  };
}

interface CodexSetsCache {
  sourceRef: RunHistoryState;
  encountered: Set<string>;
  defeated: Set<string>;
  cards: Set<string>;
  relics: Set<string>;
  divines: Set<string>;
  visitedMyths: Set<string>;
  seenEvents: Set<string>;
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
    visitedMyths: new Set(history.visitedMythIds ?? []),
    seenEvents: new Set(history.seenEventIds ?? []),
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
  const [envelope, rawEnvelopeDispatch] = useReducer(
    envelopeReducer,
    GAME_CATALOGS,
    (cats) => ({
      run: createInitialRunState(cats, 'shadow', 1),
      pendingEvents: [],
    })
  );
  const state = envelope.run;
  const [savedRun, setSavedRun] = useState<RunState | null>(() => loadSavedRun(GAME_CATALOGS));
  const [runHistory, setRunHistory] = useState<RunHistoryState>(() => loadRunHistory());
  const [activeOverlay, setActiveOverlay] = useState<GlobalOverlay>('NONE');
  const [dictionarySection, setDictionarySection] =
    useState<DictionarySectionId>('HOW_TO_PLAY');
  const [dictionaryFocusId, setDictionaryFocusId] = useState<string | undefined>(
    undefined
  );
  const [pausedToStart, setPausedToStart] = useState(false);
  const [achievementToasts, setAchievementToasts] = useState<AchievementDefinition[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const [runUnlockedAchievementIds, setRunUnlockedAchievementIds] = useState<string[]>([]);
  const [lastRunRewardBreakdown, setLastRunRewardBreakdown] =
    useState<RunEndMetaRewardBreakdown | null>(null);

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
  const runUnlockedRef = useRef<string[]>([]);
  const runAchCoinsRef = useRef<number>(0);

  const dispatch: React.Dispatch<RunAction> = useCallback((action) => {
    if (action.type === 'START_RUN') {
      setPausedToStart(false);
      setActiveOverlay('NONE');
      setSavedRun(null);
      runUnlockedRef.current = [];
      runAchCoinsRef.current = 0;
      setRunUnlockedAchievementIds([]);
      setLastRunRewardBreakdown(null);
      const activeBonuses =
        action.metaStatBonuses ??
        resolveActiveMetaStatBonuses(
          runHistoryRef.current.meta,
          GAME_CATALOGS.metaUpgrades
        );
      rawEnvelopeDispatch({
        ...action,
        metaStatBonuses: activeBonuses,
        runToken:
          action.runToken ??
          `run_${action.seed ?? 1}_${Date.now().toString(36)}_${Math.random()
            .toString(36)
            .slice(2, 6)}`,
      });
      return;
    } else if (action.type === 'LOAD_SAVED_RUN') {
      setPausedToStart(false);
      setActiveOverlay('NONE');
      runUnlockedRef.current = [];
      runAchCoinsRef.current = 0;
      setRunUnlockedAchievementIds([]);
      setLastRunRewardBreakdown(null);
    } else if (action.type === 'EXIT_END_RUN') {
      setPausedToStart(false);
      setActiveOverlay('NONE');
      clearSavedRun();
      setSavedRun(null);
      setLastRunRewardBreakdown(null);
    }
    rawEnvelopeDispatch(action);
  }, []);

  useEffect(() => {
    if (envelope.pendingEvents.length === 0) {
      return;
    }
    const eventsToProcess = envelope.pendingEvents;
    const patchedEvents = eventsToProcess.map((ev) =>
      ev.type === 'RUN_COMPLETED' && ev.victory
        ? {
            ...ev,
            wonMythIdsCount: new Set([
              ...runHistoryRef.current.wonMythIds,
              ...state.mythOrder,
            ]).size,
          }
        : ev
    );
    const achCatalog = GAME_CATALOGS.achievements ?? ACHIEVEMENTS_BY_ID;
    const applied = applyEventsToPersistedMeta(
      patchedEvents,
      runHistoryRef.current,
      achCatalog
    );
    if (applied.history !== runHistoryRef.current) {
      runHistoryRef.current = applied.history;
      setRunHistory(applied.history);
    }
    if (applied.newlyUnlockedIds.length > 0) {
      const mergedRunIds = Array.from(
        new Set([...runUnlockedRef.current, ...applied.newlyUnlockedIds])
      );
      runUnlockedRef.current = mergedRunIds;
      setRunUnlockedAchievementIds(mergedRunIds);
      runAchCoinsRef.current += applied.coinsGranted;

      const defs = applied.newlyUnlockedIds
        .map((id) => achCatalog[id])
        .filter((d): d is AchievementDefinition => Boolean(d));
      if (defs.length > 0) {
        playUiSfx('DIVINE_CHOOSE');
        setAchievementToasts((curr) => {
          const existing = new Set(curr.map((c) => c.id));
          return [...curr, ...defs.filter((d) => !existing.has(d.id))];
        });
        for (const def of defs) {
          if (!toastTimersRef.current.has(def.id) && typeof window !== 'undefined') {
            const timerId = window.setTimeout(() => {
              toastTimersRef.current.delete(def.id);
              setAchievementToasts((curr) => curr.filter((a) => a.id !== def.id));
            }, 5200);
            toastTimersRef.current.set(def.id, timerId);
          }
        }
      }
    }
    rawEnvelopeDispatch({
      type: '__DRAIN_META_EVENTS',
      upToIndex: eventsToProcess.length,
    });
  }, [envelope.pendingEvents, state.mythOrder]);

  useEffect(() => {
    const timersMap = toastTimersRef.current;
    return () => {
      for (const timerId of timersMap.values()) {
        window.clearTimeout(timerId);
      }
      timersMap.clear();
    };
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
      recordedSummaryRef.current !== state.runSummary &&
      envelope.pendingEvents.length === 0
    ) {
      recordedSummaryRef.current = state.runSummary;
      const recorded = recordCompletedRun(state.runSummary);
      const finalized = finalizePersistedRunMetaRewards(state.runSummary, {
        runState: state,
        baseHistory: recorded,
        catalogs: GAME_CATALOGS,
        recentPendingUnlockIds: runUnlockedRef.current,
        recentPendingAchievementCoins: runAchCoinsRef.current,
      });
      const finalHistory = finalized.history;
      runHistoryRef.current = finalHistory;
      codexCacheRef.current = createCodexSetsCache(finalHistory);
      setRunHistory(finalHistory);
      if (finalized.breakdown) {
        setLastRunRewardBreakdown(finalized.breakdown);
      }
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

    const newVisitedMyths: string[] = [];
    const currentMythId = state.mythOrder[state.currentMythIndex];
    if (currentMythId && !cache.visitedMyths.has(currentMythId)) {
      cache.visitedMyths.add(currentMythId);
      newVisitedMyths.push(currentMythId);
    }

    const newSeenEvents: string[] = [];
    const activeEventId = state.eventState?.event.id;
    if (activeEventId && !cache.seenEvents.has(activeEventId)) {
      cache.seenEvents.add(activeEventId);
      newSeenEvents.push(activeEventId);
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
      newVisitedMyths.length === 0 &&
      newSeenEvents.length === 0 &&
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
      visitedMythIds: newVisitedMyths,
      seenEventIds: newSeenEvents,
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

  const openDictionary = useCallback(
    (section: DictionarySectionId = 'HOW_TO_PLAY', focusId?: string) => {
      setDictionarySection(section);
      setDictionaryFocusId(focusId);
      setActiveOverlay('DICTIONARY');
    },
    []
  );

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
      rawEnvelopeDispatch({ type: 'LOAD_SAVED_RUN', savedState: savedRunRef.current });
    }
  }, []);

  const abandonCurrentRun = useCallback(() => {
    setActiveOverlay('NONE');
    setPausedToStart(false);
    clearSavedRun();
    setSavedRun(null);
    rawEnvelopeDispatch({ type: 'EXIT_END_RUN' });
  }, []);

  const purchaseMetaUpgrade = useCallback((stat: StatKey): boolean => {
    const res = purchasePersistedMetaUpgrade(stat, GAME_CATALOGS, runHistoryRef.current);
    if (res.purchased) {
      runHistoryRef.current = res.history;
      setRunHistory(res.history);
    }
    return res.purchased;
  }, []);

  const refundMetaUpgrades = useCallback((): number => {
    const res = refundPersistedMetaUpgrades(GAME_CATALOGS, runHistoryRef.current);
    if (res.refundedCoins > 0) {
      runHistoryRef.current = res.history;
      setRunHistory(res.history);
    }
    return res.refundedCoins;
  }, []);

  const toggleMetaAttribute = useCallback((stat: StatKey): void => {
    const next = togglePersistedMetaAttribute(stat, runHistoryRef.current);
    if (next !== runHistoryRef.current) {
      runHistoryRef.current = next;
      setRunHistory(next);
    }
  }, []);

  const dismissAchievementToast = useCallback((achievementId: string) => {
    const existingTimer = toastTimersRef.current.get(achievementId);
    if (existingTimer !== undefined && typeof window !== 'undefined') {
      window.clearTimeout(existingTimer);
      toastTimersRef.current.delete(achievementId);
    }
    setAchievementToasts((curr) => curr.filter((a) => a.id !== achievementId));
  }, []);

  const exportSaveArchive = useCallback(
    () => exportSaveArchiveJson(GAME_CATALOGS),
    []
  );

  const importSaveArchive = useCallback((rawJson: string): boolean => {
    const res = importSaveArchiveJson(rawJson, GAME_CATALOGS);
    if (!res) {
      return false;
    }
    runHistoryRef.current = res.history;
    codexCacheRef.current = createCodexSetsCache(res.history);
    setRunHistory(res.history);
    setSavedRun(res.savedRun);
    return true;
  }, []);

  const activeMetaBonuses = useMemo(
    () =>
      resolveActiveMetaStatBonuses(
        runHistory.meta,
        GAME_CATALOGS.metaUpgrades
      ),
    [runHistory.meta]
  );

  const contextValue = useMemo<GameContextValue>(
    () => ({
      state,
      catalogs: GAME_CATALOGS,
      dispatch,
      savedRun,
      runHistory,
      meta: runHistory.meta,
      activeMetaBonuses,
      purchaseMetaUpgrade,
      refundMetaUpgrades,
      toggleMetaAttribute,
      achievementToasts,
      dismissAchievementToast,
      lastRunRewardBreakdown,
      runUnlockedAchievementIds,
      exportSaveArchive,
      importSaveArchive,
      activeOverlay,
      dictionarySection,
      dictionaryFocusId,
      openOverlay,
      openDictionary,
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
      activeMetaBonuses,
      purchaseMetaUpgrade,
      refundMetaUpgrades,
      toggleMetaAttribute,
      achievementToasts,
      dismissAchievementToast,
      lastRunRewardBreakdown,
      runUnlockedAchievementIds,
      exportSaveArchive,
      importSaveArchive,
      activeOverlay,
      dictionarySection,
      dictionaryFocusId,
      openOverlay,
      openDictionary,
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
