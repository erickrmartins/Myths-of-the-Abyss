import { describe, expect, it } from 'vitest';
import {
  addCardToDeck,
  createStarterDeck,
  migrateLegacyDeckEntry,
  removeCardFromDeck,
  resolveDeckCard,
  transmuteCardInDeck,
  upgradeCardInDeck,
} from '../../src/core/deck/deckService';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import type { CardDefinition } from '../../src/core/types';
import { CARDS, GAME_CATALOGS } from '../../src/data';

describe('deckService & DeckCardInstance contract (#117)', () => {
  it('generates deterministic sequential UIDs and enforces minimum 1-card deck invariant', () => {
    const startA = createInitialRunState(GAME_CATALOGS, 'shadow', 42);
    const startB = createInitialRunState(GAME_CATALOGS, 'shadow', 42);
    expect(startA.character.deck).toEqual(startB.character.deck);
    expect(startA.nextCardUid).toBe(startA.character.deck.length + 1);
    expect(startA.character.deck[0]).toEqual({
      uid: 'c-1-starter_strike',
      cardId: 'starter_strike',
    });

    const oneCardDeck = startA.character.deck.slice(0, 1);
    expect(removeCardFromDeck(oneCardDeck, { uid: oneCardDeck[0].uid })).toBeNull();
    expect(
      transmuteCardInDeck(
        oneCardDeck,
        { uid: oneCardDeck[0].uid },
        'daedalus_bronze_slash',
        2
      )
    ).toBeNull();

    const added = addCardToDeck(oneCardDeck, 'daedalus_bronze_slash', 2);
    expect(added.deck).toHaveLength(2);
    expect(added.nextCardUid).toBe(3);

    const removed = removeCardFromDeck(added.deck, { uid: oneCardDeck[0].uid });
    expect(removed).not.toBeNull();
    expect(removed!.deck).toHaveLength(1);
    expect(removed!.deck[0].cardId).toBe('daedalus_bronze_slash');
  });

  it('resolves CardDefinition.upgrade declaratively when upgraded === true without mutating catalog SSOT', () => {
    const customCatalog: Record<string, CardDefinition> = {
      ...CARDS,
      starter_strike: {
        ...CARDS.starter_strike,
        upgrade: {
          cost: 0,
          description: 'Causa 8 + Força de dano.',
          effects: [{ type: 'DAMAGE', baseValue: 8, scaleStat: 'strength', scaleRatio: 1 }],
        },
      },
    };

    const { deck } = createStarterDeck(['starter_strike', 'starter_defend'], customCatalog, 1);
    const upgradedRes = upgradeCardInDeck(deck, { uid: deck[0].uid });
    expect(upgradedRes).not.toBeNull();
    expect(upgradedRes!.deck[0].upgraded).toBe(true);
    expect(upgradeCardInDeck(upgradedRes!.deck, { uid: deck[0].uid })).toBeNull();

    const resolvedUpgraded = resolveDeckCard(upgradedRes!.deck[0], customCatalog)!;
    expect(resolvedUpgraded.name).toBe(`${CARDS.starter_strike.name}+`);
    expect(resolvedUpgraded.cost).toBe(0);
    expect(resolvedUpgraded.effects[0].baseValue).toBe(8);
    expect(customCatalog.starter_strike.cost).toBe(1);
  });

  it('migrates legacy CardDefinition payloads cleanly into lightweight DeckCardInstance entries and supports cardUid actions', () => {
    const migrated = migrateLegacyDeckEntry(CARDS.starter_strike, CARDS, 5);
    expect(migrated).toEqual({
      uid: 'c-5-starter_strike',
      cardId: 'starter_strike',
    });
    expect(migrateLegacyDeckEntry({ id: 'non_existent_card' }, CARDS, 1)).toEqual({
      id: 'non_existent_card',
    });

    // Transmute via uid in runReducer -> SHOP removal works using cardUid cleanly
    let state = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77 },
      GAME_CATALOGS
    );
    const targetUid = state.character.deck[2].uid;
    const shopNode = state.currentMapNodes.find((n) => n.type === 'SHOP');
    if (shopNode) {
      state = {
        ...state,
        character: { ...state.character, gold: 100 },
        currentMapNodes: state.currentMapNodes.map((n) =>
          n.id === shopNode.id ? { ...n, unlocked: true } : n
        ),
      };
      state = runReducer(state, { type: 'SELECT_MAP_NODE', nodeId: shopNode.id }, GAME_CATALOGS);
      state = runReducer(state, { type: 'REMOVE_SHOP_CARD', cardUid: targetUid }, GAME_CATALOGS);
      expect(state.character.deck.some((c) => c.uid === targetUid)).toBe(false);
    }
  });
});
