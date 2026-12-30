import {
  applyDomainEventsToMeta,
  finalizeRunMetaRewards,
  purchaseMetaStatUpgrade,
  refundAllMetaUpgrades,
  toggleMetaStatDisabled,
} from '../../core/meta/metaEngine';
import {
  type CodexDiscoveryPatch,
  createEmptyRunHistory,
  HISTORY_SCHEMA_VERSION,
  isChallengePactId,
  isFiniteNumber,
  isPlainRecord,
  isStringArray,
  isSupportedSchemaVersion,
  MAX_RECENT_RUNS,
  mergeCodexDiscovery,
  migrateRunHistory,
  migrateSavedRun,
  parseAndMigrateSaveArchive,
  type RunHistoryEntry,
  type RunHistoryState,
  SAVE_SCHEMA_VERSION,
  serializeSaveArchive,
} from '../../core/persistence/migrations';
import type {
  GameCatalogs,
  GameDomainEvent,
  MetaProgressionState,
  NodeType,
  RunEndMetaRewardBreakdown,
  RunPhase,
  RunState,
  RunSummary,
  StatKey,
} from '../../core/types';
import { ACHIEVEMENTS_BY_ID, GAME_CATALOGS } from '../../data';
import {
  safeGetStorageItem,
  safeRemoveStorageItem,
  safeSetStorageItem,
} from './safeStorage';

export const SAVE_STORAGE_KEY = 'shadow_myths_run_v1';
export const HISTORY_STORAGE_KEY = 'shadow_myths_history_v1';

export {
  createEmptyRunHistory,
  HISTORY_SCHEMA_VERSION,
  mergeCodexDiscovery,
  SAVE_SCHEMA_VERSION,
  type CodexDiscoveryPatch,
  type RunHistoryEntry,
  type RunHistoryState,
};

const PERSISTABLE_PHASES: ReadonlySet<RunPhase> = new Set<RunPhase>([
  'MAP',
  'REWARD',
  'SHOP',
  'PREPARATION',
  'DIVINE_CHOICE',
  'EVENT',
]);

const VALID_NODE_TYPES: ReadonlySet<NodeType> = new Set<NodeType>([
  'COMBAT',
  'ELITE',
  'BOSS',
  'SHOP',
  'PREPARATION',
  'EVENT',
]);

const VALID_STAT_KEYS: ReadonlySet<StatKey> = new Set<StatKey>([
  'strength',
  'agility',
  'intellect',
  'constitution',
]);

function isValidCardDef(card: unknown): boolean {
  return (
    isPlainRecord(card) &&
    typeof card.id === 'string' &&
    card.id.length > 0 &&
    typeof card.name === 'string' &&
    isFiniteNumber(card.cost, 0) &&
    typeof card.type === 'string' &&
    Array.isArray(card.effects)
  );
}

function isValidDeckCardInstance(
  card: unknown,
  cardsCatalog: GameCatalogs['cards'] = GAME_CATALOGS.cards
): boolean {
  return (
    isPlainRecord(card) &&
    typeof card.uid === 'string' &&
    card.uid.length > 0 &&
    typeof card.cardId === 'string' &&
    card.cardId.length > 0 &&
    Object.prototype.hasOwnProperty.call(cardsCatalog, card.cardId) &&
    (card.upgraded === undefined || typeof card.upgraded === 'boolean')
  );
}

function isValidRelic(relic: unknown): boolean {
  return (
    isPlainRecord(relic) &&
    typeof relic.id === 'string' &&
    relic.id.length > 0 &&
    typeof relic.effectId === 'string' &&
    relic.effectId.length > 0 &&
    typeof relic.visualId === 'string' &&
    typeof relic.name === 'string' &&
    relic.name.length > 0 &&
    typeof relic.description === 'string' &&
    typeof relic.loreText === 'string' &&
    typeof relic.iconPath === 'string' &&
    (relic.hookType === 'COMBAT_HOOK' || relic.hookType === 'MAP_BYPASS') &&
    (relic.remainingUses === undefined || isFiniteNumber(relic.remainingUses, 0))
  );
}

/**
 * Full structural validator for persisted RunState checkpoints (#17, #115) including
 * schemaVersion compatibility, nested character fields, RNG cursor, map nodes, and
 * phase-specific non-null substates.
 */
export function isValidSavedRun(
  raw: unknown,
  catalogs: GameCatalogs = GAME_CATALOGS
): raw is RunState {
  if (!isPlainRecord(raw)) return false;
  if (!isSupportedSchemaVersion(raw.schemaVersion, SAVE_SCHEMA_VERSION)) {
    return false;
  }
  if (typeof raw.phase !== 'string' || !PERSISTABLE_PHASES.has(raw.phase as RunPhase)) {
    return false;
  }
  if (
    !isFiniteNumber(raw.seed) ||
    !isFiniteNumber(raw.currentMythIndex, 0) ||
    !isFiniteNumber(raw.battlesInCurrentMyth, 0) ||
    !isFiniteNumber(raw.totalBattlesWon, 0) ||
    !isFiniteNumber(raw.eliteWins, 0) ||
    !isFiniteNumber(raw.bossWins, 0) ||
    !isFiniteNumber(raw.goldEarned, 0)
  ) {
    return false;
  }
  if (!isPlainRecord(raw.rng) || !isFiniteNumber(raw.rng.state)) return false;
  if (raw.currentNodeId !== null && typeof raw.currentNodeId !== 'string') return false;
  if (!isStringArray(raw.mythOrder) || raw.mythOrder.length === 0) return false;
  if ((raw.currentMythIndex as number) >= raw.mythOrder.length) return false;
  if (!isStringArray(raw.usedRelicEffectIds) || !isStringArray(raw.modifierIds)) return false;
  if (
    raw.preparedOfferingId !== undefined &&
    (typeof raw.preparedOfferingId !== 'string' ||
      !Object.prototype.hasOwnProperty.call(
        catalogs.preparedOfferings ?? {},
        raw.preparedOfferingId
      ))
  ) {
    return false;
  }
  if (
    raw.challengePactIds !== undefined &&
    (!Array.isArray(raw.challengePactIds) ||
      !raw.challengePactIds.every((id) =>
        isChallengePactId(id, catalogs.challengePacts)
      ))
  ) {
    return false;
  }
  if (
    raw.allowMutationEvents !== undefined &&
    typeof raw.allowMutationEvents !== 'boolean'
  ) {
    return false;
  }
  if (raw.runToken !== undefined && typeof raw.runToken !== 'string') {
    return false;
  }
  if (raw.metaStatBonuses !== undefined) {
    if (!isPlainRecord(raw.metaStatBonuses)) return false;
    for (const k of ['strength', 'agility', 'intellect', 'constitution'] as const) {
      if (
        raw.metaStatBonuses[k] !== undefined &&
        !isFiniteNumber(raw.metaStatBonuses[k], 0)
      ) {
        return false;
      }
    }
  }
  if (!Array.isArray(raw.currentMapNodes)) return false;

  for (const node of raw.currentMapNodes) {
    if (
      !isPlainRecord(node) ||
      typeof node.id !== 'string' ||
      typeof node.mythId !== 'string' ||
      typeof node.type !== 'string' ||
      !VALID_NODE_TYPES.has(node.type as NodeType) ||
      typeof node.label !== 'string' ||
      !isFiniteNumber(node.hexNumber, 1) ||
      typeof node.completed !== 'boolean' ||
      typeof node.unlocked !== 'boolean' ||
      !isStringArray(node.nextNodeIds)
    ) {
      return false;
    }
  }

  if (!isPlainRecord(raw.character)) return false;
  const char = raw.character;
  if (
    typeof char.raceId !== 'string' ||
    !isFiniteNumber(char.maxHp, 1) ||
    !isFiniteNumber(char.hp, 1) ||
    (char.hp as number) > (char.maxHp as number) ||
    !isFiniteNumber(char.gold, 0) ||
    !isStringArray(char.divineElementIds) ||
    !isStringArray(char.mutationIds) ||
    !Array.isArray(char.relics) ||
    !char.relics.every(isValidRelic) ||
    (char.keyCharges !== undefined && !isFiniteNumber(char.keyCharges, 0)) ||
    !Array.isArray(char.deck) ||
    char.deck.length === 0 ||
    !char.deck.every((entry) => isValidDeckCardInstance(entry, catalogs.cards))
  ) {
    return false;
  }
  if (
    !isPlainRecord(char.stats) ||
    !isFiniteNumber(char.stats.strength, 0) ||
    !isFiniteNumber(char.stats.agility, 0) ||
    !isFiniteNumber(char.stats.intellect, 0) ||
    !isFiniteNumber(char.stats.constitution, 0)
  ) {
    return false;
  }

  switch (raw.phase) {
    case 'REWARD':
      return (
        isPlainRecord(raw.pendingReward) &&
        isFiniteNumber(raw.pendingReward.gold, 0) &&
        typeof raw.pendingReward.goldClaimed === 'boolean' &&
        Array.isArray(raw.pendingReward.cardChoices) &&
        raw.pendingReward.cardChoices.every(isValidCardDef) &&
        typeof raw.pendingReward.cardClaimed === 'boolean' &&
        (raw.pendingReward.relicChoice === undefined ||
          isValidRelic(raw.pendingReward.relicChoice)) &&
        typeof raw.pendingReward.relicClaimed === 'boolean' &&
        typeof raw.pendingReward.isElite === 'boolean' &&
        typeof raw.pendingReward.isBoss === 'boolean' &&
        typeof raw.pendingReward.grantsDivineChoice === 'boolean'
      );
    case 'SHOP':
      return (
        isPlainRecord(raw.shopState) &&
        typeof raw.shopState.cardRemoved === 'boolean' &&
        isFiniteNumber(raw.shopState.cardRemovalPrice, 0) &&
        (raw.shopState.rerollPrice === undefined ||
          isFiniteNumber(raw.shopState.rerollPrice, 0)) &&
        (raw.shopState.rerolled === undefined ||
          typeof raw.shopState.rerolled === 'boolean') &&
        (raw.shopState.cardUpgradePrice === undefined ||
          isFiniteNumber(raw.shopState.cardUpgradePrice, 0)) &&
        (raw.shopState.cardUpgraded === undefined ||
          typeof raw.shopState.cardUpgraded === 'boolean') &&
        (raw.shopState.offeringOffer === undefined ||
          (isPlainRecord(raw.shopState.offeringOffer) &&
            typeof raw.shopState.offeringOffer.offerId === 'string' &&
            typeof raw.shopState.offeringOffer.sold === 'boolean' &&
            isFiniteNumber(raw.shopState.offeringOffer.price, 0) &&
            isPlainRecord(raw.shopState.offeringOffer.offering) &&
            typeof raw.shopState.offeringOffer.offering.id === 'string')) &&
        Array.isArray(raw.shopState.cardOffers) &&
        raw.shopState.cardOffers.every(
          (o) =>
            isPlainRecord(o) &&
            typeof o.offerId === 'string' &&
            typeof o.sold === 'boolean' &&
            isFiniteNumber(o.price, 0) &&
            isValidCardDef(o.card)
        ) &&
        Array.isArray(raw.shopState.relicOffers) &&
        raw.shopState.relicOffers.every(
          (o) =>
            isPlainRecord(o) &&
            typeof o.offerId === 'string' &&
            typeof o.sold === 'boolean' &&
            isFiniteNumber(o.price, 0) &&
            isValidRelic(o.relic)
        )
      );
    case 'PREPARATION':
      return (
        isPlainRecord(raw.preparationState) &&
        typeof raw.preparationState.healUsed === 'boolean' &&
        typeof raw.preparationState.gachaUsed === 'boolean' &&
        (raw.preparationState.upgradeUsed === undefined ||
          typeof raw.preparationState.upgradeUsed === 'boolean') &&
        (raw.preparationState.gachaFeedback === undefined ||
          (isPlainRecord(raw.preparationState.gachaFeedback) &&
            raw.preparationState.gachaFeedback.resolved === true &&
            typeof raw.preparationState.gachaFeedback.discardedCardName === 'string' &&
            (raw.preparationState.gachaFeedback.wonCard === undefined ||
              isValidCardDef(raw.preparationState.gachaFeedback.wonCard)))) &&
        (raw.preparationState.upgradeFeedback === undefined ||
          (isPlainRecord(raw.preparationState.upgradeFeedback) &&
            raw.preparationState.upgradeFeedback.resolved === true &&
            typeof raw.preparationState.upgradeFeedback.cardName === 'string' &&
            isValidCardDef(raw.preparationState.upgradeFeedback.upgradedCard)))
      );
    case 'EVENT':
      return (
        isPlainRecord(raw.eventState) &&
        isPlainRecord(raw.eventState.event) &&
        typeof raw.eventState.event.id === 'string' &&
        raw.eventState.event.id.length > 0 &&
        typeof raw.eventState.event.title === 'string' &&
        raw.eventState.event.title.length > 0 &&
        typeof raw.eventState.event.narrative === 'string' &&
        Array.isArray(raw.eventState.event.choices) &&
        raw.eventState.event.choices.length > 0 &&
        raw.eventState.event.choices.every(
          (c) => isPlainRecord(c) && typeof c.id === 'string' && isPlainRecord(c.outcome)
        )
      );
    case 'DIVINE_CHOICE':
      return (
        Array.isArray(raw.divineChoices) &&
        raw.divineChoices.length > 0 &&
        raw.divineChoices.every(
          (d) =>
            isPlainRecord(d) &&
            typeof d.id === 'string' &&
            typeof d.mythId === 'string' &&
            typeof d.deityName === 'string' &&
            typeof d.elementName === 'string' &&
            typeof d.primaryStat === 'string' &&
            VALID_STAT_KEYS.has(d.primaryStat as StatKey)
        )
      );
    case 'MAP':
      return true;
    default:
      return false;
  }
}

/**
 * Persists safe node/phase checkpoints to localStorage with explicit `schemaVersion`
 * without saving mid-combat turn state or terminal states. Clears storage automatically
 * on VICTORY and DEFEAT (preserving saves on START).
 */
export function syncRunPersistence(state: RunState): boolean {
  if (
    state.phase === 'VICTORY' ||
    state.phase === 'DEFEAT' ||
    (state.phase === 'COMBAT' && state.activeCombat?.outcome === 'DEFEAT')
  ) {
    return safeRemoveStorageItem(SAVE_STORAGE_KEY);
  }
  if (PERSISTABLE_PHASES.has(state.phase)) {
    try {
      const persistedRunState: RunState = {
        ...state,
        activeCombat: null,
      };
      return safeSetStorageItem(
        SAVE_STORAGE_KEY,
        JSON.stringify({
          ...persistedRunState,
          schemaVersion: SAVE_SCHEMA_VERSION,
        })
      );
    } catch {
      return false;
    }
  }
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return Boolean(window.localStorage);
  } catch {
    return false;
  }
}

/**
 * Loads, migrates (`v1 -> v2`), and validates an interrupted run snapshot from localStorage.
 */
export function loadSavedRun(catalogs: GameCatalogs = GAME_CATALOGS): RunState | null {
  const raw = safeGetStorageItem(SAVE_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    const migrated = migrateSavedRun(parsed, catalogs);
    return isValidSavedRun(migrated, catalogs) ? migrated : null;
  } catch {
    return null;
  }
}

/**
 * Clears saved run explicitly (e.g., on abandoning an active checkpoint).
 */
export function clearSavedRun(): void {
  safeRemoveStorageItem(SAVE_STORAGE_KEY);
}

/**
 * Loads and migrates persistent victory and cleared-myths chronicle safely (#36, #115).
 */
export function loadRunHistory(): RunHistoryState {
  const raw = safeGetStorageItem(HISTORY_STORAGE_KEY);
  if (!raw) {
    return createEmptyRunHistory();
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return migrateRunHistory(parsed);
  } catch {
    return createEmptyRunHistory();
  }
}

/**
 * Appends a completed run summary to persistent chronicle without storing any power progression.
 */
export function recordCompletedRun(summary: RunSummary): RunHistoryState {
  const current = loadRunHistory();
  const clearedSet = new Set(current.clearedMythIds);
  const wonSet = new Set(current.wonMythIds);
  const visitedSet = new Set(current.visitedMythIds ?? []);

  for (const mythId of summary.clearedMythIds ?? []) {
    clearedSet.add(mythId);
    visitedSet.add(mythId);
    if (summary.victory) {
      wonSet.add(mythId);
    }
  }

  const nextEntry: RunHistoryEntry = {
    seed: summary.seed,
    victory: summary.victory,
    mythOrder: summary.mythOrder ?? [],
    clearedMythIds: summary.clearedMythIds ?? [],
    challengePactIds: summary.challengePactIds ?? [],
    ...(summary.mutationIds && summary.mutationIds.length > 0
      ? { mutationIds: summary.mutationIds }
      : {}),
    mythsCleared: summary.mythsCleared,
    battlesWon: summary.battlesWon,
  };

  const clearedMythWithMutation =
    Boolean(current.hasClearedMythWithMutation) ||
    ((summary.clearedMythIds?.length ?? 0) > 0 &&
      (summary.mutationIds?.length ?? 0) > 0);

  const nextHistory: RunHistoryState = {
    ...current,
    victories: current.victories + (summary.victory ? 1 : 0),
    defeats: current.defeats + (summary.victory ? 0 : 1),
    clearedMythIds: Array.from(clearedSet),
    wonMythIds: Array.from(wonSet),
    visitedMythIds: Array.from(visitedSet),
    hasClearedMythWithMutation: clearedMythWithMutation,
    recentRuns: [nextEntry, ...current.recentRuns].slice(0, MAX_RECENT_RUNS),
  };

  try {
    safeSetStorageItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify({
        ...nextHistory,
        schemaVersion: HISTORY_SCHEMA_VERSION,
      })
    );
  } catch {
    // Ignore serialization errors cleanly
  }

  return nextHistory;
}

/**
 * Incrementally records newly discovered Bestiary creatures, Cards, Relics, and Divine Blessings
 * directly into HISTORY_STORAGE_KEY without bloating saved RunState snapshots (#109).
 */
export function recordCodexDiscovery(
  patch: CodexDiscoveryPatch,
  baseHistory?: RunHistoryState
): RunHistoryState {
  const current = baseHistory ?? loadRunHistory();
  const next = mergeCodexDiscovery(current, patch);
  if (next === current) {
    return current;
  }
  try {
    safeSetStorageItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify({
        ...next,
        schemaVersion: HISTORY_SCHEMA_VERSION,
      })
    );
  } catch {
    // Ignore serialization errors cleanly
  }
  return next;
}

function saveRunHistory(history: RunHistoryState): boolean {
  try {
    return safeSetStorageItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify({
        ...history,
        schemaVersion: HISTORY_SCHEMA_VERSION,
      })
    );
  } catch {
    return false;
  }
}

/**
 * Applies domain events cleanly onto persisted MetaProgressionState and saves immediately.
 */
export function applyEventsToPersistedMeta(
  events: readonly GameDomainEvent[],
  baseHistory?: RunHistoryState,
  achievementsCatalog = ACHIEVEMENTS_BY_ID
): {
  history: RunHistoryState;
  newlyUnlockedIds: string[];
  coinsGranted: number;
} {
  const current = baseHistory ?? loadRunHistory();
  if (events.length === 0) {
    return { history: current, newlyUnlockedIds: [], coinsGranted: 0 };
  }
  const applied = applyDomainEventsToMeta(
    current.meta,
    events,
    achievementsCatalog
  );
  if (applied.meta === current.meta) {
    return {
      history: current,
      newlyUnlockedIds: applied.newlyUnlockedIds,
      coinsGranted: applied.coinsGranted,
    };
  }
  const nextHistory: RunHistoryState = {
    ...current,
    meta: applied.meta,
  };
  saveRunHistory(nextHistory);
  return {
    history: nextHistory,
    newlyUnlockedIds: applied.newlyUnlockedIds,
    coinsGranted: applied.coinsGranted,
  };
}

/**
 * Grants end-of-run Abyssal Coins once per runToken and persists updated balance.
 */
export function finalizePersistedRunMetaRewards(
  summary: RunSummary,
  options: {
    runState?: RunState;
    baseHistory?: RunHistoryState;
    catalogs?: GameCatalogs;
    recentPendingUnlockIds?: readonly string[];
    recentPendingAchievementCoins?: number;
  } = {}
): {
  history: RunHistoryState;
  breakdown: RunEndMetaRewardBreakdown | null;
} {
  const current = options.baseHistory ?? loadRunHistory();
  const catalogs = options.catalogs ?? GAME_CATALOGS;
  const runToken =
    options.runState?.runToken ??
    `run_${summary.seed}_${summary.battlesWon}_${summary.bossWins}`;
  const res = finalizeRunMetaRewards(current.meta, summary, {
    runToken,
    eventsResolved: options.runState?.metaTracker?.eventsResolved ?? 0,
    bossCategoriesCleared: options.runState?.metaTracker?.bossCategoriesCleared,
    mythsCatalog: catalogs.myths,
    achievementsCatalog: catalogs.achievements ?? ACHIEVEMENTS_BY_ID,
    wonMythIdsCount: current.wonMythIds.length,
    recentPendingUnlockIds: options.recentPendingUnlockIds,
    recentPendingAchievementCoins: options.recentPendingAchievementCoins,
  });
  if (!res.breakdown) {
    return { history: current, breakdown: null };
  }
  const nextHistory: RunHistoryState = {
    ...current,
    meta: res.meta,
  };
  saveRunHistory(nextHistory);
  return { history: nextHistory, breakdown: res.breakdown };
}

/**
 * Purchases a permanent attribute upgrade tier in the Meta Shop and persists immediately.
 */
export function purchasePersistedMetaUpgrade(
  stat: StatKey,
  catalogs: GameCatalogs = GAME_CATALOGS,
  baseHistory?: RunHistoryState
): { history: RunHistoryState; purchased: boolean } {
  const current = baseHistory ?? loadRunHistory();
  const bought = purchaseMetaStatUpgrade(
    current.meta,
    stat,
    catalogs.metaUpgrades,
    current.victories
  );
  if (!bought) {
    return { history: current, purchased: false };
  }
  const nextHistory: RunHistoryState = {
    ...current,
    meta: bought.meta,
  };
  saveRunHistory(nextHistory);
  return { history: nextHistory, purchased: true };
}

/**
 * Refunds all permanent upgrades back to Abyssal Coins (100% return).
 */
export function refundPersistedMetaUpgrades(
  catalogs: GameCatalogs = GAME_CATALOGS,
  baseHistory?: RunHistoryState
): { history: RunHistoryState; refundedCoins: number } {
  const current = baseHistory ?? loadRunHistory();
  const res = refundAllMetaUpgrades(current.meta, catalogs.metaUpgrades);
  if (res.refundedCoins === 0) {
    return { history: current, refundedCoins: 0 };
  }
  const nextHistory: RunHistoryState = {
    ...current,
    meta: res.meta,
  };
  saveRunHistory(nextHistory);
  return { history: nextHistory, refundedCoins: res.refundedCoins };
}

/**
 * Toggles an already-purchased attribute bonus ON or OFF without refunding.
 */
export function togglePersistedMetaAttribute(
  stat: StatKey,
  baseHistory?: RunHistoryState
): RunHistoryState {
  const current = baseHistory ?? loadRunHistory();
  const nextMeta: MetaProgressionState = toggleMetaStatDisabled(
    current.meta,
    stat
  );
  if (nextMeta === current.meta) {
    return current;
  }
  const nextHistory: RunHistoryState = {
    ...current,
    meta: nextMeta,
  };
  saveRunHistory(nextHistory);
  return nextHistory;
}

/**
 * Exports persistent chronicle, meta progression, achievements, and active checkpoint as JSON.
 */
export function exportSaveArchiveJson(
  catalogs: GameCatalogs = GAME_CATALOGS
): string {
  const history = loadRunHistory();
  const savedRun = loadSavedRun(catalogs);
  return serializeSaveArchive(history, savedRun);
}

/**
 * Validates, migrates, and restores an exported save archive JSON without overwriting on error.
 */
export function importSaveArchiveJson(
  rawJson: string,
  catalogs: GameCatalogs = GAME_CATALOGS
): { history: RunHistoryState; savedRun: RunState | null } | null {
  const parsed = parseAndMigrateSaveArchive(rawJson, catalogs);
  if (!parsed) {
    return null;
  }
  saveRunHistory(parsed.history);
  let validSavedRun: RunState | null = null;
  if (parsed.savedRun && isValidSavedRun(parsed.savedRun, catalogs)) {
    syncRunPersistence(parsed.savedRun);
    validSavedRun = parsed.savedRun;
  }
  return { history: parsed.history, savedRun: validSavedRun };
}
