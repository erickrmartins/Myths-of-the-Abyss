import {
  computeNextCardUid,
  isDeckCardInstance,
  migrateLegacyDeckEntry,
} from '../deck/deckService';
import {
  createEmptyMetaCounters,
  createEmptyMetaProgressionState,
} from '../meta/metaEngine';
import type {
  AchievementProgressEntry,
  MetaCumulativeCounters,
  MetaProgressionState,
} from '../types/meta';
import type { RelicInstance } from '../types/relics';
import type {
  ChallengePactDefinition,
  ChallengePactId,
  GameCatalogs,
  RunState,
} from '../types/run';
import type { StatKey, Stats } from '../types/stats';

/**
 * Schema version constants for client-side persistence payloads (#115).
 * Payloads omitting `schemaVersion` are treated as legacy `v1`.
 */
export const SAVE_SCHEMA_VERSION = 4;
export const HISTORY_SCHEMA_VERSION = 3;
export const ARCHIVE_SCHEMA_VERSION = 1;

export const MAX_RECENT_RUNS = 8;

const FORBIDDEN_RECORD_KEYS: ReadonlySet<string> = new Set([
  '__proto__',
  'constructor',
  'prototype',
]);

function cloneSafeRecord(rec: Record<string, unknown>): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  for (const key of Object.keys(rec)) {
    if (!FORBIDDEN_RECORD_KEYS.has(key)) {
      safe[key] = rec[key];
    }
  }
  return safe;
}

function getOwnCatalogEntry<V>(
  catalog: Readonly<Record<string, V>> | undefined,
  key: string
): V | undefined {
  if (!catalog || !Object.prototype.hasOwnProperty.call(catalog, key)) {
    return undefined;
  }
  return catalog[key];
}

export interface RunHistoryEntry {
  seed: number;
  victory: boolean;
  mythOrder: string[];
  clearedMythIds: string[];
  challengePactIds: ChallengePactId[];
  mutationIds?: string[];
  mythsCleared: number;
  battlesWon: number;
}

export interface RunHistoryState {
  victories: number;
  defeats: number;
  clearedMythIds: string[];
  wonMythIds: string[];
  hasClearedMythWithMutation: boolean;
  recentRuns: RunHistoryEntry[];
  encounteredEnemyIds: string[];
  defeatedEnemyIds: string[];
  seenCardIds: string[];
  seenRelicVisualIds: string[];
  seenDivineElementIds: string[];
  visitedMythIds: string[];
  seenEventIds: string[];
  meta: MetaProgressionState;
}

export interface CodexDiscoveryPatch {
  encounteredEnemyIds?: readonly string[];
  defeatedEnemyIds?: readonly string[];
  seenCardIds?: readonly string[];
  seenRelicVisualIds?: readonly string[];
  seenDivineElementIds?: readonly string[];
  visitedMythIds?: readonly string[];
  seenEventIds?: readonly string[];
  hasClearedMythWithMutation?: boolean;
}

/**
 * Returns a clean empty RunHistoryState for fresh or fallback chronicle recovery.
 */
export function createEmptyRunHistory(): RunHistoryState {
  return {
    victories: 0,
    defeats: 0,
    clearedMythIds: [],
    wonMythIds: [],
    hasClearedMythWithMutation: false,
    recentRuns: [],
    encounteredEnemyIds: [],
    defeatedEnemyIds: [],
    seenCardIds: [],
    seenRelicVisualIds: [],
    seenDivineElementIds: [],
    visitedMythIds: [],
    seenEventIds: [],
    meta: createEmptyMetaProgressionState(),
  };
}

function sanitizeSafeIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return Array.from(
    new Set(
      raw.filter(
        (id): id is string =>
          typeof id === 'string' &&
          id.length > 0 &&
          !FORBIDDEN_RECORD_KEYS.has(id)
      )
    )
  );
}

/**
 * Purely merges newly discovered Bestiary and Archive IDs into RunHistoryState.
 * Returns the exact input reference when nothing new was discovered (#109).
 */
export function mergeCodexDiscovery(
  history: RunHistoryState,
  patch: CodexDiscoveryPatch
): RunHistoryState {
  let changed = false;
  const mergeList = (
    current: readonly string[],
    incoming?: readonly string[]
  ): string[] => {
    if (!incoming || incoming.length === 0) {
      return [...current];
    }
    const nextSet = new Set(current);
    let localChanged = false;
    for (const id of incoming) {
      if (
        typeof id === 'string' &&
        id.length > 0 &&
        !FORBIDDEN_RECORD_KEYS.has(id) &&
        !nextSet.has(id)
      ) {
        nextSet.add(id);
        localChanged = true;
      }
    }
    if (localChanged) {
      changed = true;
      return Array.from(nextSet);
    }
    return [...current];
  };

  const encounteredEnemyIds = mergeList(
    history.encounteredEnemyIds,
    patch.encounteredEnemyIds
  );
  const defeatedEnemyIds = mergeList(
    history.defeatedEnemyIds,
    patch.defeatedEnemyIds
  );
  const seenCardIds = mergeList(history.seenCardIds, patch.seenCardIds);
  const seenRelicVisualIds = mergeList(
    history.seenRelicVisualIds,
    patch.seenRelicVisualIds
  );
  const seenDivineElementIds = mergeList(
    history.seenDivineElementIds,
    patch.seenDivineElementIds
  );
  const visitedMythIds = mergeList(
    history.visitedMythIds ?? [],
    patch.visitedMythIds
  );
  const seenEventIds = mergeList(
    history.seenEventIds ?? [],
    patch.seenEventIds
  );
  const nextMutationCleared =
    Boolean(history.hasClearedMythWithMutation) ||
    Boolean(patch.hasClearedMythWithMutation);
  if (nextMutationCleared && !history.hasClearedMythWithMutation) {
    changed = true;
  }

  if (!changed) {
    return history;
  }

  return {
    ...history,
    hasClearedMythWithMutation: nextMutationCleared,
    encounteredEnemyIds,
    defeatedEnemyIds,
    seenCardIds,
    seenRelicVisualIds,
    seenDivineElementIds,
    visitedMythIds,
    seenEventIds,
  };
}

/**
 * Pure type guard verifying non-null plain object records (`Object.prototype` or `null`).
 */
export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Pure type guard verifying finite numbers optionally bounded by `min`.
 */
export function isFiniteNumber(value: unknown, min = -Infinity): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min;
}

/**
 * Pure type guard verifying arrays containing strictly string elements.
 */
export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

/**
 * Pure type guard for supported challenge pact identifiers.
 * Accepts any cataloged pact key when challengePacts is supplied, or well-formed PACT_* tokens cleanly.
 */
export function isChallengePactId(
  value: unknown,
  challengePacts?: Record<string, ChallengePactDefinition>
): value is ChallengePactId {
  if (typeof value !== 'string') {
    return false;
  }
  if (challengePacts) {
    return Object.prototype.hasOwnProperty.call(challengePacts, value);
  }
  return value === 'PACT_ESCORT' || value === 'PACT_HASTE' || /^PACT_[A-Z0-9_]+$/.test(value);
}

/**
 * Validates optional schemaVersion: `undefined` maps to legacy v1; otherwise requires
 * a finite integer within `[1, maxVersion]`.
 */
export function isSupportedSchemaVersion(
  version: unknown,
  maxVersion: number
): boolean {
  if (version === undefined) {
    return true;
  }
  return (
    typeof version === 'number' &&
    Number.isInteger(version) &&
    version >= 1 &&
    version <= maxVersion
  );
}

function hydrateCard(rawCard: unknown, catalogs: GameCatalogs): unknown {
  if (!isPlainRecord(rawCard) || typeof rawCard.id !== 'string') {
    return isPlainRecord(rawCard) ? cloneSafeRecord(rawCard) : rawCard;
  }
  const safeCard = cloneSafeRecord(rawCard);
  const catalogCard = getOwnCatalogEntry(catalogs.cards, rawCard.id);
  if (!catalogCard) {
    return safeCard;
  }
  if (
    (safeCard.cost !== undefined && !isFiniteNumber(safeCard.cost, 0)) ||
    (safeCard.effects !== undefined && !Array.isArray(safeCard.effects)) ||
    (safeCard.name !== undefined && typeof safeCard.name !== 'string') ||
    (safeCard.type !== undefined && typeof safeCard.type !== 'string')
  ) {
    return safeCard;
  }
  return {
    ...safeCard,
    ...catalogCard,
  };
}

function resolveRelicVisual(
  rawRelic: Record<string, unknown>,
  catalogs: GameCatalogs
) {
  if (typeof rawRelic.visualId === 'string') {
    const byVisualId = getOwnCatalogEntry(catalogs.relicVisuals, rawRelic.visualId);
    if (byVisualId) {
      return byVisualId;
    }
  }
  if (typeof rawRelic.id === 'string' && typeof rawRelic.effectId === 'string') {
    const suffix = `-${rawRelic.effectId}`;
    if (rawRelic.id.startsWith('relic-') && rawRelic.id.endsWith(suffix)) {
      const candidateVisualId = rawRelic.id.slice(
        'relic-'.length,
        rawRelic.id.length - suffix.length
      );
      const byCandidate = getOwnCatalogEntry(catalogs.relicVisuals, candidateVisualId);
      if (byCandidate) {
        return byCandidate;
      }
    }
  }
  if (typeof rawRelic.name === 'string') {
    return Object.values(catalogs.relicVisuals).find(
      (visual) => visual.name === rawRelic.name
    );
  }
  return undefined;
}

function hydrateRelic(rawRelic: unknown, catalogs: GameCatalogs): unknown {
  if (!isPlainRecord(rawRelic)) {
    return rawRelic;
  }
  const safeRelic = cloneSafeRecord(rawRelic);
  const effect =
    typeof safeRelic.effectId === 'string'
      ? getOwnCatalogEntry(catalogs.relicEffects, safeRelic.effectId)
      : undefined;
  const visual = resolveRelicVisual(safeRelic, catalogs);
  if (!effect && !visual) {
    return safeRelic;
  }

  const hydrated: Record<string, unknown> = { ...safeRelic };

  if (typeof hydrated.id !== 'string' && visual && effect) {
    hydrated.id = `relic-${visual.id}-${effect.id}`;
  }
  if (typeof hydrated.effectId !== 'string' && effect) {
    hydrated.effectId = effect.id;
  }
  if (typeof hydrated.visualId !== 'string') {
    hydrated.visualId = visual?.id ?? '';
  }
  if (typeof hydrated.name !== 'string') {
    hydrated.name = visual?.name ?? effect?.name;
  }
  if (typeof hydrated.description !== 'string' || hydrated.description.length === 0) {
    hydrated.description = effect?.description ?? '';
  }
  if (typeof hydrated.loreText !== 'string') {
    hydrated.loreText = visual?.loreText ?? '';
  }
  if (typeof hydrated.iconPath !== 'string') {
    hydrated.iconPath = visual?.iconPath ?? '';
  }
  if (hydrated.hookType !== 'COMBAT_HOOK' && hydrated.hookType !== 'MAP_BYPASS') {
    hydrated.hookType = effect?.hookType ?? 'COMBAT_HOOK';
  }
  if (hydrated.remainingUses === undefined && effect?.maxUses !== undefined) {
    hydrated.remainingUses = effect.maxUses;
  }

  return hydrated as unknown as RelicInstance;
}

function hydrateEventState(
  rawEventState: unknown,
  catalogs: GameCatalogs
): unknown {
  if (!isPlainRecord(rawEventState)) {
    return rawEventState;
  }
  const safeEventState = cloneSafeRecord(rawEventState);
  if (
    !isPlainRecord(safeEventState.event) ||
    typeof safeEventState.event.id !== 'string'
  ) {
    return safeEventState;
  }
  const safeRawEvent = cloneSafeRecord(safeEventState.event);
  const catalogEvent = getOwnCatalogEntry(catalogs.events, safeEventState.event.id);
  if (!catalogEvent) {
    return {
      ...safeEventState,
      event: safeRawEvent,
    };
  }
  if (
    (safeRawEvent.choices !== undefined && !Array.isArray(safeRawEvent.choices)) ||
    (safeRawEvent.title !== undefined && typeof safeRawEvent.title !== 'string')
  ) {
    return {
      ...safeEventState,
      event: safeRawEvent,
    };
  }
  return {
    ...safeEventState,
    event: {
      ...safeRawEvent,
      ...catalogEvent,
    },
  };
}

function hydrateDivineChoice(
  rawChoice: unknown,
  catalogs: GameCatalogs
): unknown {
  if (!isPlainRecord(rawChoice)) {
    return rawChoice;
  }
  const safeChoice = cloneSafeRecord(rawChoice);
  if (typeof safeChoice.id !== 'string') {
    return safeChoice;
  }
  const catalogDivine = getOwnCatalogEntry(catalogs.divineElements, safeChoice.id);
  if (!catalogDivine) {
    return safeChoice;
  }
  return {
    ...safeChoice,
    ...catalogDivine,
  };
}

/**
 * Pure deterministic migration pipeline for persisted RunState checkpoints (`v1 -> v2`).
 * Rejects non-records or unsupported/future `schemaVersion` values (`null`), fills safe
 * collection defaults, hydrates catalog entities, strips dangerous keys and `schemaVersion`.
 */
export function migrateSavedRun(
  raw: unknown,
  catalogs: GameCatalogs
): unknown | null {
  if (!isPlainRecord(raw)) {
    return null;
  }
  if (!isSupportedSchemaVersion(raw.schemaVersion, SAVE_SCHEMA_VERSION)) {
    return null;
  }

  const safeRaw = cloneSafeRecord(raw);
  const { schemaVersion: _schemaVersion, ...rest } = safeRaw;

  const rawChar = isPlainRecord(rest.character)
    ? cloneSafeRecord(rest.character)
    : undefined;
  const migratedDeck = rawChar && Array.isArray(rawChar.deck)
    ? rawChar.deck.map((card, idx) =>
        migrateLegacyDeckEntry(card, catalogs.cards, idx + 1)
      )
    : rawChar?.deck;

  const validDeckEntries = Array.isArray(migratedDeck)
    ? migratedDeck.filter(isDeckCardInstance)
    : [];

  const character = rawChar
    ? {
        ...rawChar,
        stats: isPlainRecord(rawChar.stats)
          ? cloneSafeRecord(rawChar.stats)
          : rawChar.stats,
        divineElementIds: rawChar.divineElementIds ?? [],
        mutationIds: rawChar.mutationIds ?? [],
        relics: Array.isArray(rawChar.relics)
          ? rawChar.relics.map((relic) => hydrateRelic(relic, catalogs))
          : rawChar.relics ?? [],
        keyCharges:
          typeof rawChar.keyCharges === 'number' && Number.isInteger(rawChar.keyCharges)
            ? rawChar.keyCharges
            : 1,
        deck: migratedDeck,
      }
    : rest.character;

  const nextCardUid =
    typeof rest.nextCardUid === 'number' && Number.isInteger(rest.nextCardUid)
      ? Math.max(rest.nextCardUid, computeNextCardUid(validDeckEntries))
      : computeNextCardUid(validDeckEntries);

  const rawReward = isPlainRecord(rest.pendingReward)
    ? cloneSafeRecord(rest.pendingReward)
    : undefined;
  const pendingReward = rawReward
    ? {
        ...rawReward,
        goldClaimed: rawReward.goldClaimed ?? false,
        cardChoices: Array.isArray(rawReward.cardChoices)
          ? rawReward.cardChoices.map((card) => hydrateCard(card, catalogs))
          : rawReward.cardChoices,
        cardClaimed: rawReward.cardClaimed ?? false,
        ...(rawReward.relicChoice !== undefined
          ? {
              relicChoice:
                rawReward.relicChoice === null
                  ? undefined
                  : hydrateRelic(rawReward.relicChoice, catalogs),
            }
          : {}),
        relicClaimed: rawReward.relicClaimed ?? false,
        isElite: rawReward.isElite ?? false,
        isBoss: rawReward.isBoss ?? false,
        grantsDivineChoice: rawReward.grantsDivineChoice ?? false,
      }
    : rest.pendingReward ?? null;

  const rawShop = isPlainRecord(rest.shopState)
    ? cloneSafeRecord(rest.shopState)
    : undefined;
  const shopState = rawShop
    ? {
        ...rawShop,
        cardOffers: Array.isArray(rawShop.cardOffers)
          ? rawShop.cardOffers.map((offer) => {
              if (!isPlainRecord(offer)) return offer;
              const safeOffer = cloneSafeRecord(offer);
              return { ...safeOffer, card: hydrateCard(safeOffer.card, catalogs) };
            })
          : rawShop.cardOffers,
        relicOffers: Array.isArray(rawShop.relicOffers)
          ? rawShop.relicOffers.map((offer) => {
              if (!isPlainRecord(offer)) return offer;
              const safeOffer = cloneSafeRecord(offer);
              return { ...safeOffer, relic: hydrateRelic(safeOffer.relic, catalogs) };
            })
          : rawShop.relicOffers,
        ...(isPlainRecord(rawShop.offeringOffer)
          ? (() => {
              const safeOffOffer = cloneSafeRecord(rawShop.offeringOffer);
              const rawOff = isPlainRecord(safeOffOffer.offering)
                ? cloneSafeRecord(safeOffOffer.offering)
                : undefined;
              const catalogOff =
                rawOff && typeof rawOff.id === 'string'
                  ? getOwnCatalogEntry(catalogs.preparedOfferings, rawOff.id)
                  : undefined;
              return {
                offeringOffer: {
                  ...safeOffOffer,
                  offering: catalogOff ?? safeOffOffer.offering,
                },
              };
            })()
          : {}),
      }
    : rest.shopState ?? null;

  const rawPrep = isPlainRecord(rest.preparationState)
    ? cloneSafeRecord(rest.preparationState)
    : undefined;
  const preparationState = rawPrep
    ? {
        ...rawPrep,
        ...(isPlainRecord(rawPrep.gachaFeedback)
          ? (() => {
              const safeFeedback = cloneSafeRecord(rawPrep.gachaFeedback);
              return {
                gachaFeedback:
                  safeFeedback.wonCard !== undefined
                    ? {
                        ...safeFeedback,
                        wonCard: hydrateCard(safeFeedback.wonCard, catalogs),
                      }
                    : safeFeedback,
              };
            })()
          : {}),
        ...(isPlainRecord(rawPrep.upgradeFeedback)
          ? (() => {
              const safeFeedback = cloneSafeRecord(rawPrep.upgradeFeedback);
              return {
                upgradeFeedback:
                  safeFeedback.upgradedCard !== undefined
                    ? {
                        ...safeFeedback,
                        upgradedCard: hydrateCard(safeFeedback.upgradedCard, catalogs),
                      }
                    : safeFeedback,
              };
            })()
          : {}),
      }
    : rest.preparationState ?? null;

  const eventState =
    rest.eventState !== undefined && rest.eventState !== null
      ? hydrateEventState(rest.eventState, catalogs)
      : null;

  const divineChoices = Array.isArray(rest.divineChoices)
    ? rest.divineChoices.map((choice) => hydrateDivineChoice(choice, catalogs))
    : rest.divineChoices ?? [];

  const challengePactIds = Array.isArray(rest.challengePactIds)
    ? Array.from(
        new Set(
          rest.challengePactIds.filter((id) =>
            isChallengePactId(id, catalogs.challengePacts)
          )
        )
      )
    : rest.challengePactIds ?? [];

  const sanitizedMetaBonuses = isPlainRecord(rest.metaStatBonuses)
    ? (() => {
        const clean: Partial<Stats> = {};
        for (const k of ['strength', 'agility', 'intellect', 'constitution'] as const) {
          const val = rest.metaStatBonuses[k];
          if (typeof val === 'number' && Number.isFinite(val)) {
            clean[k] = Math.max(0, Math.min(3, Math.floor(val)));
          }
        }
        return clean;
      })()
    : rest.metaStatBonuses;

  const sanitizedMetaTracker = isPlainRecord(rest.metaTracker)
    ? cloneSafeRecord(rest.metaTracker)
    : rest.metaTracker;

  return {
    ...rest,
    rng: isPlainRecord(rest.rng) ? cloneSafeRecord(rest.rng) : rest.rng,
    currentMapNodes: Array.isArray(rest.currentMapNodes)
      ? rest.currentMapNodes.map((node) =>
          isPlainRecord(node) ? cloneSafeRecord(node) : node
        )
      : rest.currentMapNodes,
    currentNodeId: rest.currentNodeId ?? null,
    usedRelicEffectIds: rest.usedRelicEffectIds ?? [],
    modifierIds: rest.modifierIds ?? [],
    nextCardUid,
    challengePactIds,
    character,
    activeCombat: rest.phase === 'COMBAT' ? rest.activeCombat ?? null : null,
    pendingReward,
    shopState,
    preparationState,
    eventState,
    divineChoices,
    ...(sanitizedMetaBonuses !== undefined
      ? { metaStatBonuses: sanitizedMetaBonuses }
      : {}),
    ...(typeof rest.runToken === 'string' && rest.runToken.length > 0
      ? { runToken: rest.runToken }
      : {}),
    ...(sanitizedMetaTracker !== undefined
      ? { metaTracker: sanitizedMetaTracker }
      : {}),
    runSummary: rest.runSummary ?? null,
  };
}

function sanitizeRunHistoryEntry(rawEntry: unknown): RunHistoryEntry | null {
  if (!isPlainRecord(rawEntry)) {
    return null;
  }
  if (
    !isFiniteNumber(rawEntry.seed) ||
    typeof rawEntry.victory !== 'boolean' ||
    !isFiniteNumber(rawEntry.mythsCleared, 0) ||
    !isFiniteNumber(rawEntry.battlesWon, 0)
  ) {
    return null;
  }
  if (rawEntry.mythOrder !== undefined && !Array.isArray(rawEntry.mythOrder)) {
    return null;
  }
  if (
    rawEntry.clearedMythIds !== undefined &&
    !Array.isArray(rawEntry.clearedMythIds)
  ) {
    return null;
  }
  if (
    rawEntry.challengePactIds !== undefined &&
    !Array.isArray(rawEntry.challengePactIds)
  ) {
    return null;
  }

  const sanitizedMutations = sanitizeSafeIdList(rawEntry.mutationIds);
  return {
    seed: rawEntry.seed,
    victory: rawEntry.victory,
    mythOrder: (rawEntry.mythOrder ?? []).filter(
      (id): id is string => typeof id === 'string'
    ),
    clearedMythIds: (rawEntry.clearedMythIds ?? []).filter(
      (id): id is string => typeof id === 'string'
    ),
    challengePactIds: Array.from(
      new Set((rawEntry.challengePactIds ?? []).filter((id) => isChallengePactId(id)))
    ),
    ...(sanitizedMutations.length > 0 ? { mutationIds: sanitizedMutations } : {}),
    mythsCleared: Math.floor(rawEntry.mythsCleared),
    battlesWon: Math.floor(rawEntry.battlesWon),
  };
}

function sanitizeNonNegInt(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0
    ? Math.floor(raw)
    : 0;
}

function sanitizeMetaStatLevels(raw: unknown): Stats {
  const rec = isPlainRecord(raw) ? raw : {};
  const clamp = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(0, Math.min(3, Math.floor(v)))
      : 0;
  return {
    strength: clamp(rec.strength),
    agility: clamp(rec.agility),
    intellect: clamp(rec.intellect),
    constitution: clamp(rec.constitution),
  };
}

function sanitizeDisabledAttributes(raw: unknown): Partial<Record<StatKey, boolean>> {
  if (!isPlainRecord(raw)) {
    return {};
  }
  const out: Partial<Record<StatKey, boolean>> = {};
  for (const key of ['strength', 'agility', 'intellect', 'constitution'] as const) {
    if (raw[key] === true) {
      out[key] = true;
    }
  }
  return out;
}

function sanitizeMetaCounters(raw: unknown): MetaCumulativeCounters {
  const empty = createEmptyMetaCounters();
  if (!isPlainRecord(raw)) {
    return empty;
  }
  return {
    runsStarted: sanitizeNonNegInt(raw.runsStarted),
    battlesWon: sanitizeNonNegInt(raw.battlesWon),
    enemiesDefeated: sanitizeNonNegInt(raw.enemiesDefeated),
    elitesDefeated: sanitizeNonNegInt(raw.elitesDefeated),
    bossesDefeated: sanitizeNonNegInt(raw.bossesDefeated),
    quickVictories: sanitizeNonNegInt(raw.quickVictories),
    weakApplied: sanitizeNonNegInt(raw.weakApplied),
    poisonApplied: sanitizeNonNegInt(raw.poisonApplied),
    burnApplied: sanitizeNonNegInt(raw.burnApplied),
    healedTotal: sanitizeNonNegInt(raw.healedTotal),
    eventsResolved: sanitizeNonNegInt(raw.eventsResolved),
    damageDealt: sanitizeNonNegInt(raw.damageDealt),
  };
}

function sanitizeAchievementsMap(
  raw: unknown
): Record<string, AchievementProgressEntry> {
  if (!isPlainRecord(raw)) {
    return {};
  }
  const out: Record<string, AchievementProgressEntry> = {};
  for (const key of Object.keys(raw)) {
    if (FORBIDDEN_RECORD_KEYS.has(key) || !key) continue;
    const entry = raw[key];
    if (!isPlainRecord(entry)) continue;
    const unlocked = Boolean(entry.unlocked);
    const entryObj: AchievementProgressEntry = {
      progress: sanitizeNonNegInt(entry.progress),
      unlocked,
      rewardClaimed: Boolean(entry.rewardClaimed ?? unlocked),
    };
    if (typeof entry.unlockedAt === 'number' && Number.isFinite(entry.unlockedAt)) {
      entryObj.unlockedAt = Math.floor(entry.unlockedAt);
    }
    out[key] = entryObj;
  }
  return out;
}

function seedLegacyAchievements(
  victories: number,
  defeats: number,
  wonMythIds: readonly string[],
  defeatedEnemyIds: readonly string[]
): Record<string, AchievementProgressEntry> {
  const seeded: Record<string, AchievementProgressEntry> = {};
  const mark = (id: string, target = 1) => {
    seeded[id] = { progress: target, unlocked: true, rewardClaimed: true };
  };
  if (victories > 0 || defeats > 0) mark('ach_first_step');
  if (victories > 0) mark('ach_first_victory');
  if (defeats > 0) mark('ach_first_death');
  if (wonMythIds.length > 0) {
    seeded.ach_all_6_myths = {
      progress: Math.min(6, wonMythIds.length),
      unlocked: wonMythIds.length >= 6,
      rewardClaimed: wonMythIds.length >= 6,
    };
  }
  const bossMap: Record<string, string> = {
    minotauro: 'ach_boss_minotauro',
    yamata_no_orochi: 'ach_boss_orochi',
    cila: 'ach_boss_cila',
    fafnir: 'ach_boss_fafnir',
    loki: 'ach_boss_loki',
    tifon: 'ach_boss_tifon',
  };
  let anyBoss = false;
  for (const enemyId of defeatedEnemyIds) {
    const achId = bossMap[enemyId];
    if (achId) {
      mark(achId);
      anyBoss = true;
    }
  }
  if (anyBoss) mark('ach_first_boss');
  return seeded;
}

function sanitizeMetaProgressionState(
  rawMeta: unknown,
  legacyContext: {
    victories: number;
    defeats: number;
    wonMythIds: readonly string[];
    defeatedEnemyIds: readonly string[];
  }
): MetaProgressionState {
  if (!isPlainRecord(rawMeta)) {
    const base = createEmptyMetaProgressionState();
    const seededAchievements = seedLegacyAchievements(
      legacyContext.victories,
      legacyContext.defeats,
      legacyContext.wonMythIds,
      legacyContext.defeatedEnemyIds
    );
    return {
      ...base,
      achievements: seededAchievements,
    };
  }
  return {
    abyssalCoins: sanitizeNonNegInt(rawMeta.abyssalCoins),
    lifetimeCoinsEarned: sanitizeNonNegInt(rawMeta.lifetimeCoinsEarned),
    attributeLevels: sanitizeMetaStatLevels(rawMeta.attributeLevels),
    disabledAttributes: sanitizeDisabledAttributes(rawMeta.disabledAttributes),
    achievements: sanitizeAchievementsMap(rawMeta.achievements),
    counters: sanitizeMetaCounters(rawMeta.counters),
    processedRunTokens: sanitizeSafeIdList(rawMeta.processedRunTokens).slice(-64),
    processedActionKeys: sanitizeSafeIdList(rawMeta.processedActionKeys).slice(-250),
  };
}

/**
 * Pure deterministic migration pipeline for RunHistoryState (`v1 -> v2 -> v3`).
 * Rejects future/invalid schema versions, sanitizes and filters every history field
 * and recentRuns entry, caps history to 8 runs, and strips `schemaVersion`.
 */
export function migrateRunHistory(raw: unknown): RunHistoryState {
  if (!isPlainRecord(raw)) {
    return createEmptyRunHistory();
  }
  if (!isSupportedSchemaVersion(raw.schemaVersion, HISTORY_SCHEMA_VERSION)) {
    return createEmptyRunHistory();
  }
  if (
    !isFiniteNumber(raw.victories, 0) ||
    !isFiniteNumber(raw.defeats, 0)
  ) {
    return createEmptyRunHistory();
  }
  if (raw.clearedMythIds !== undefined && !Array.isArray(raw.clearedMythIds)) {
    return createEmptyRunHistory();
  }
  if (raw.wonMythIds !== undefined && !Array.isArray(raw.wonMythIds)) {
    return createEmptyRunHistory();
  }
  if (raw.recentRuns !== undefined && !Array.isArray(raw.recentRuns)) {
    return createEmptyRunHistory();
  }
  if (
    (raw.encounteredEnemyIds !== undefined && !Array.isArray(raw.encounteredEnemyIds)) ||
    (raw.defeatedEnemyIds !== undefined && !Array.isArray(raw.defeatedEnemyIds)) ||
    (raw.seenCardIds !== undefined && !Array.isArray(raw.seenCardIds)) ||
    (raw.seenRelicVisualIds !== undefined && !Array.isArray(raw.seenRelicVisualIds)) ||
    (raw.seenDivineElementIds !== undefined && !Array.isArray(raw.seenDivineElementIds))
  ) {
    return createEmptyRunHistory();
  }

  const victories = Math.floor(raw.victories);
  const defeats = Math.floor(raw.defeats);
  const clearedMythIds = Array.from(
    new Set(
      (raw.clearedMythIds ?? []).filter(
        (id): id is string => typeof id === 'string'
      )
    )
  );
  const wonMythIds = Array.from(
    new Set(
      (raw.wonMythIds ?? []).filter(
        (id): id is string => typeof id === 'string'
      )
    )
  );
  const recentRuns = (raw.recentRuns ?? [])
    .map(sanitizeRunHistoryEntry)
    .filter((entry): entry is RunHistoryEntry => entry !== null)
    .slice(0, MAX_RECENT_RUNS);
  const defeatedEnemyIds = sanitizeSafeIdList(raw.defeatedEnemyIds);

  return {
    victories,
    defeats,
    clearedMythIds,
    wonMythIds,
    hasClearedMythWithMutation: Boolean(raw.hasClearedMythWithMutation),
    recentRuns,
    encounteredEnemyIds: sanitizeSafeIdList(raw.encounteredEnemyIds),
    defeatedEnemyIds,
    seenCardIds: sanitizeSafeIdList(raw.seenCardIds),
    seenRelicVisualIds: sanitizeSafeIdList(raw.seenRelicVisualIds),
    seenDivineElementIds: sanitizeSafeIdList(raw.seenDivineElementIds),
    visitedMythIds: sanitizeSafeIdList(raw.visitedMythIds),
    seenEventIds: sanitizeSafeIdList(raw.seenEventIds),
    meta: sanitizeMetaProgressionState(raw.meta, {
      victories,
      defeats,
      wonMythIds,
      defeatedEnemyIds,
    }),
  };
}

export interface SaveArchivePayload {
  archiveVersion: number;
  exportedAt: string;
  history: RunHistoryState & { schemaVersion: number };
  savedRun: (RunState & { schemaVersion: number }) | null;
}

/**
 * Pure JSON export helper bundling persistent meta/history progression and optional active checkpoint.
 */
export function serializeSaveArchive(
  history: RunHistoryState,
  savedRun: RunState | null,
  exportedAt = new Date().toISOString()
): string {
  const payload: SaveArchivePayload = {
    archiveVersion: ARCHIVE_SCHEMA_VERSION,
    exportedAt,
    history: {
      ...history,
      schemaVersion: HISTORY_SCHEMA_VERSION,
    },
    savedRun: savedRun
      ? {
          ...savedRun,
          schemaVersion: SAVE_SCHEMA_VERSION,
        }
      : null,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Pure validator & migrator for imported JSON save backups.
 */
export function parseAndMigrateSaveArchive(
  rawJson: string,
  catalogs: GameCatalogs
): { history: RunHistoryState; savedRun: unknown | null } | null {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isPlainRecord(parsed)) {
      return null;
    }
    if (
      parsed.archiveVersion !== ARCHIVE_SCHEMA_VERSION ||
      !isPlainRecord(parsed.history)
    ) {
      return null;
    }
    if (
      !isSupportedSchemaVersion(parsed.history.schemaVersion, HISTORY_SCHEMA_VERSION) ||
      !isFiniteNumber(parsed.history.victories, 0) ||
      !isFiniteNumber(parsed.history.defeats, 0)
    ) {
      return null;
    }
    const history = migrateRunHistory(parsed.history);
    const savedRun =
      parsed.savedRun !== undefined && parsed.savedRun !== null
        ? migrateSavedRun(parsed.savedRun, catalogs)
        : null;
    return { history, savedRun };
  } catch {
    return null;
  }
}
