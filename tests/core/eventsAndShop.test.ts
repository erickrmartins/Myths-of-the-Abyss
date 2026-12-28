import { describe, expect, it } from 'vitest';
import {
  applyPreparationGacha,
  applyPreparationHeal,
  PREPARATION_GACHA_NOTHING_CHANCE,
} from '../../src/core/events/preparationEngine';
import { rollUniqueRelic } from '../../src/core/events/relicPool';
import {
  buyShopCard,
  buyShopRelic,
  createShopState,
  removeShopCard,
  rerollShopCards,
  SHOP_REROLL_PRICE,
} from '../../src/core/events/shopEngine';
import { createRng } from '../../src/core/rng/seededRng';
import type { CharacterState, DeckCardInstance } from '../../src/core/types';
import { CARDS, GAME_CATALOGS, MYTHS, RELIC_EFFECTS } from '../../src/data';

function toDeck(...cards: { id: string }[]): DeckCardInstance[] {
  return cards.map((c, idx) => ({ uid: `sh-${idx + 1}-${c.id}`, cardId: c.id }));
}

function makeRichChar(): CharacterState {
  return {
    raceId: 'shadow',
    hp: 10,
    maxHp: 20,
    gold: 200,
    stats: { strength: 2, agility: 2, intellect: 2, constitution: 2 },
    deck: toDeck(CARDS.starter_strike, CARDS.starter_defend, CARDS.starter_potion),
    divineElementIds: [],
    relics: [],
    mutationIds: [],
  };
}

describe('preparation, shop & hybrid relic pools', () => {
  it('heals 25% rounded up (Math.ceil) in Preparation', () => {
    const c = makeRichChar();
    c.hp = 5;
    c.maxHp = 10; // 25% = 2.5 => ceil = 3
    const res = applyPreparationHeal(c);
    expect(res.healedAmount).toBe(3);
    expect(res.character.hp).toBe(8);
  });

  it('handles Preparation Altar Transmutation: permanent discard, 0% nothing roll, distinct myth card, and 1-card floor (#75)', () => {
    expect(PREPARATION_GACHA_NOTHING_CHANCE).toBe(0);

    const emptyDeckChar = { ...makeRichChar(), deck: [] };
    expect(
      applyPreparationGacha(
        emptyDeckChar,
        0,
        MYTHS.myth_daedalus,
        GAME_CATALOGS,
        createRng(1)
      )
    ).toBeNull();

    const singleCardChar = { ...makeRichChar(), deck: toDeck(CARDS.starter_strike) };
    expect(
      applyPreparationGacha(
        singleCardChar,
        0,
        MYTHS.myth_daedalus,
        GAME_CATALOGS,
        createRng(1)
      )
    ).toBeNull();

    // Across 100 seeds, sacrificing a card ALWAYS returns a distinct myth card (0% nothing)
    for (let s = 1; s <= 100; s++) {
      const charWithMythCard = {
        ...makeRichChar(),
        deck: toDeck(
          CARDS.daedalus_bronze_slash,
          CARDS.starter_defend,
          CARDS.starter_potion
        ),
      };
      const res = applyPreparationGacha(
        charWithMythCard,
        0,
        MYTHS.myth_daedalus,
        GAME_CATALOGS,
        createRng(s)
      )!;
      expect(res.character.deck.length).toBe(3);
      expect(res.feedback.resolved).toBe(true);
      expect(res.feedback.wonCard).toBeDefined();
      expect(res.feedback.wonCard!.id).not.toBe('daedalus_bronze_slash');
      expect(MYTHS.myth_daedalus.cardPoolIds).toContain(res.feedback.wonCard!.id);
    }
  });

  it('prevents duplicate relic abilities in usedRelicEffectIds across run', () => {
    const allEffectIds = Object.keys(RELIC_EFFECTS);
    expect(allEffectIds.length).toBe(18);

    // Exclude 17 effects => always gets the 18th
    const partialExcluded = allEffectIds.slice(0, 17);
    const rolled = rollUniqueRelic(
      MYTHS.myth_daedalus,
      partialExcluded,
      [],
      GAME_CATALOGS,
      createRng(5)
    );
    expect(rolled).not.toBeNull();
    expect(rolled!.relic.effectId).toBe(allEffectIds[17]);

    // Exclude all 18 => null
    const exhausted = rollUniqueRelic(
      MYTHS.myth_daedalus,
      allEffectIds,
      [],
      GAME_CATALOGS,
      createRng(5)
    );
    expect(exhausted).toBeNull();
  });

  it('handles Shop purchases (cards, relics, 40g removal) cleanly', () => {
    const char = makeRichChar();
    const { shopState } = createShopState(
      MYTHS.myth_daedalus,
      char,
      [],
      GAME_CATALOGS,
      createRng(12)
    );

    expect(shopState.cardOffers.length).toBe(4);
    expect(shopState.relicOffers.length).toBe(1);
    expect(shopState.cardRemovalPrice).toBe(40);

    const cardBuy = buyShopCard(char, shopState, shopState.cardOffers[0].offerId)!;
    expect(cardBuy.character.deck.length).toBe(4);
    expect(cardBuy.character.gold).toBe(200 - shopState.cardOffers[0].price);

    const relicBuy = buyShopRelic(
      cardBuy.character,
      cardBuy.shopState,
      shopState.relicOffers[0].offerId,
      []
    )!;
    expect(relicBuy.character.relics.length).toBe(1);
    expect(relicBuy.usedRelicEffectIds.length).toBe(1);

    const removal = removeShopCard(relicBuy.character, relicBuy.shopState, 0)!;
    expect(removal.character.deck.length).toBe(3);
    expect(removal.shopState.cardRemoved).toBe(true);
    // Cannot remove a second time in the same shop
    expect(removeShopCard(removal.character, removal.shopState, 0)).toBeNull();

    // #53: Cannot remove sole remaining card in Shop or Preparation Gacha
    const oneCardChar = { ...makeRichChar(), deck: toDeck(CARDS.starter_strike) };
    expect(removeShopCard(oneCardChar, shopState, 0)).toBeNull();
    expect(
      applyPreparationGacha(
        oneCardChar,
        0,
        MYTHS.myth_daedalus,
        GAME_CATALOGS,
        createRng(1)
      )
    ).toBeNull();

    // #73: Paid Shop card reroll refreshes offers once and enforces Gold cost
    const lowGoldChar = { ...makeRichChar(), gold: SHOP_REROLL_PRICE - 1 };
    expect(
      rerollShopCards(
        MYTHS.myth_daedalus,
        lowGoldChar,
        shopState,
        GAME_CATALOGS,
        createRng(9)
      )
    ).toBeNull();

    const richBeforeReroll = makeRichChar();
    const rerolled = rerollShopCards(
      MYTHS.myth_daedalus,
      richBeforeReroll,
      shopState,
      GAME_CATALOGS,
      createRng(9)
    )!;
    expect(rerolled.character.gold).toBe(richBeforeReroll.gold - SHOP_REROLL_PRICE);
    expect(rerolled.shopState.rerolled).toBe(true);
    expect(rerolled.shopState.cardOffers.length).toBe(4);
    expect(
      rerollShopCards(
        MYTHS.myth_daedalus,
        rerolled.character,
        rerolled.shopState,
        GAME_CATALOGS,
        rerolled.nextRng
      )
    ).toBeNull();
  });
});
