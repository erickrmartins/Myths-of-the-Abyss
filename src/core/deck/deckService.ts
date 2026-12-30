import type { CardDefinition, DeckCardInstance } from '../types';

/**
 * Formats deterministic per-run instance UID for a deck card (#117).
 */
export function formatDeckCardUid(counter: number, cardId: string): string {
  return `c-${counter}-${cardId}`;
}

/**
 * Validates lightweight persisted DeckCardInstance records.
 */
export function isDeckCardInstance(value: unknown): value is DeckCardInstance {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const rec = value as Record<string, unknown>;
  return (
    typeof rec.uid === 'string' &&
    rec.uid.length > 0 &&
    typeof rec.cardId === 'string' &&
    rec.cardId.length > 0 &&
    (rec.upgraded === undefined || typeof rec.upgraded === 'boolean')
  );
}

function isLegacyCardDefinition(value: unknown): value is CardDefinition {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const rec = value as Record<string, unknown>;
  return (
    typeof rec.id === 'string' &&
    rec.id.length > 0 &&
    Array.isArray(rec.effects)
  );
}

/**
 * Computes the next sequential deterministic UID cursor from existing deck entries.
 */
export function computeNextCardUid(
  deck: readonly DeckCardInstance[],
  currentNextUid?: unknown
): number {
  let maxSeen = 0;
  for (const entry of deck) {
    const match = /^c-(\d+)-/.exec(entry.uid);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isInteger(parsed) && parsed > maxSeen) {
        maxSeen = parsed;
      }
    }
  }
  const cursor =
    typeof currentNextUid === 'number' &&
    Number.isInteger(currentNextUid) &&
    currentNextUid >= 1
      ? currentNextUid
      : 1;
  return Math.max(cursor, maxSeen + 1, deck.length + 1);
}

/**
 * Resolves a lightweight DeckCardInstance against the canonical Cards catalog,
 * declaratively applying `CardDefinition.upgrade` overrides when `upgraded === true`.
 */
export function resolveDeckCard(
  entry: DeckCardInstance | CardDefinition,
  cardsCatalog?: Readonly<Record<string, CardDefinition>>
): CardDefinition | undefined {
  if (isDeckCardInstance(entry)) {
    const catalogCard =
      cardsCatalog && Object.prototype.hasOwnProperty.call(cardsCatalog, entry.cardId)
        ? cardsCatalog[entry.cardId]
        : undefined;
    if (!catalogCard) {
      return undefined;
    }
    if (!entry.upgraded) {
      return catalogCard;
    }
    const up = catalogCard.upgrade;
    if (!up) {
      return {
        ...catalogCard,
        name: catalogCard.name.endsWith('+')
          ? catalogCard.name
          : `${catalogCard.name}+`,
      };
    }
    return {
      ...catalogCard,
      name:
        up.name ??
        (catalogCard.name.endsWith('+')
          ? catalogCard.name
          : `${catalogCard.name}+`),
      cost: up.cost ?? catalogCard.cost,
      costType: up.costType ?? catalogCard.costType,
      description: up.description ?? catalogCard.description,
      exhaust: up.exhaust ?? catalogCard.exhaust,
      effects: up.effects ?? catalogCard.effects,
      powerHooks: up.powerHooks ?? catalogCard.powerHooks,
    };
  }

  if (isLegacyCardDefinition(entry)) {
    const catalogCard =
      cardsCatalog && Object.prototype.hasOwnProperty.call(cardsCatalog, entry.id)
        ? cardsCatalog[entry.id]
        : undefined;
    return catalogCard ?? entry;
  }

  return undefined;
}

/**
 * Resolves all DeckCardInstance entries in order against the catalog.
 */
export function resolveDeckDefinitions(
  deck: readonly (DeckCardInstance | CardDefinition)[],
  cardsCatalog: Readonly<Record<string, CardDefinition>>
): CardDefinition[] {
  return deck
    .map((entry) => resolveDeckCard(entry, cardsCatalog))
    .filter((card): card is CardDefinition => Boolean(card));
}

/**
 * Builds deterministic starter DeckCardInstance[] with sequential per-run UIDs.
 */
export function createStarterDeck(
  cardIds: readonly string[],
  cardsCatalog: Readonly<Record<string, CardDefinition>>,
  startingCounter = 1
): { deck: DeckCardInstance[]; nextCardUid: number } {
  const deck: DeckCardInstance[] = [];
  let counter = startingCounter;
  for (const cardId of cardIds) {
    if (!Object.prototype.hasOwnProperty.call(cardsCatalog, cardId)) {
      continue;
    }
    deck.push({
      uid: formatDeckCardUid(counter, cardId),
      cardId,
    });
    counter += 1;
  }
  return { deck, nextCardUid: counter };
}

/**
 * Finds index of a target deck entry by `uid` (preferred) or positional `deckIndex`.
 */
export function findDeckCardTarget(
  deck: readonly DeckCardInstance[],
  target: { uid?: string; deckIndex?: number }
): number {
  if (target.uid !== undefined) {
    const idx = deck.findIndex((entry) => entry.uid === target.uid);
    if (idx !== -1) {
      return idx;
    }
  }
  if (
    target.deckIndex !== undefined &&
    Number.isInteger(target.deckIndex) &&
    target.deckIndex >= 0 &&
    target.deckIndex < deck.length
  ) {
    return target.deckIndex;
  }
  return -1;
}

/**
 * Appends a card instance deterministically to the deck and returns incremented `nextCardUid`.
 */
export function addCardToDeck(
  deck: readonly DeckCardInstance[],
  cardId: string,
  nextCardUid?: number,
  options?: { upgraded?: boolean }
): { deck: DeckCardInstance[]; nextCardUid: number; added: DeckCardInstance } {
  const uidCounter = computeNextCardUid(deck, nextCardUid);
  const added: DeckCardInstance = {
    uid: formatDeckCardUid(uidCounter, cardId),
    cardId,
    ...(options?.upgraded ? { upgraded: true } : {}),
  };
  return {
    deck: [...deck, added],
    nextCardUid: uidCounter + 1,
    added,
  };
}

/**
 * Removes 1 targeted card instance from deck while strictly enforcing `deck.length >= 1` (#53, #117).
 */
export function removeCardFromDeck(
  deck: readonly DeckCardInstance[],
  target: { uid?: string; deckIndex?: number }
): { deck: DeckCardInstance[]; removed: DeckCardInstance; removedIndex: number } | null {
  if (deck.length <= 1) {
    return null;
  }
  const idx = findDeckCardTarget(deck, target);
  if (idx === -1) {
    return null;
  }
  const removed = deck[idx];
  return {
    deck: deck.filter((_, i) => i !== idx),
    removed,
    removedIndex: idx,
  };
}

/**
 * Marks a target card instance as upgraded (`upgraded: true`). Returns `null` if invalid or already upgraded.
 */
export function upgradeCardInDeck(
  deck: readonly DeckCardInstance[],
  target: { uid?: string; deckIndex?: number }
): { deck: DeckCardInstance[]; upgradedIndex: number } | null {
  const idx = findDeckCardTarget(deck, target);
  if (idx === -1 || deck[idx].upgraded) {
    return null;
  }
  return {
    deck: deck.map((entry, i) =>
      i === idx ? { ...entry, upgraded: true } : entry
    ),
    upgradedIndex: idx,
  };
}

/**
 * Atomically sacrifices 1 card and appends a replacement card while enforcing `deck.length >= 1`.
 */
export function transmuteCardInDeck(
  deck: readonly DeckCardInstance[],
  target: { uid?: string; deckIndex?: number },
  replacementCardId: string,
  nextCardUid?: number
): {
  deck: DeckCardInstance[];
  nextCardUid: number;
  removed: DeckCardInstance;
  added: DeckCardInstance;
} | null {
  const uidBefore = computeNextCardUid(deck, nextCardUid);
  const removedRes = removeCardFromDeck(deck, target);
  if (!removedRes) {
    return null;
  }
  const addedRes = addCardToDeck(removedRes.deck, replacementCardId, uidBefore);
  return {
    deck: addedRes.deck,
    nextCardUid: addedRes.nextCardUid,
    removed: removedRes.removed,
    added: addedRes.added,
  };
}

/**
 * Normalizes legacy persisted `CardDefinition[]` or mixed stubs into lightweight `DeckCardInstance[]`
 * during persistence hydration (#115, #117). Preserves malformed entries unchanged so validation can reject them.
 */
export function migrateLegacyDeckEntry(
  rawCard: unknown,
  cardsCatalog: Readonly<Record<string, CardDefinition>>,
  fallbackCounter: number
): DeckCardInstance | unknown {
  if (typeof rawCard !== 'object' || rawCard === null || Array.isArray(rawCard)) {
    return rawCard;
  }
  const rec = rawCard as Record<string, unknown>;
  const rawCardId =
    typeof rec.cardId === 'string'
      ? rec.cardId
      : typeof rec.id === 'string'
      ? rec.id
      : null;
  if (
    !rawCardId ||
    !Object.prototype.hasOwnProperty.call(cardsCatalog, rawCardId)
  ) {
    return rawCard;
  }
  if (
    (rec.uid !== undefined && (typeof rec.uid !== 'string' || rec.uid.length === 0)) ||
    (rec.upgraded !== undefined && typeof rec.upgraded !== 'boolean')
  ) {
    return rawCard;
  }
  const uid =
    typeof rec.uid === 'string'
      ? rec.uid
      : formatDeckCardUid(fallbackCounter, rawCardId);
  return {
    uid,
    cardId: rawCardId,
    ...(rec.upgraded === true ? { upgraded: true } : {}),
  };
}
