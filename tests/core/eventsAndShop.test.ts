import { describe, expect, it } from 'vitest';
import {
  applyPreparationGacha,
  applyPreparationHeal,
} from '../../src/core/events/preparationEngine';
import { rollUniqueRelic } from '../../src/core/events/relicPool';
import {
  buyShopCard,
  buyShopRelic,
  createShopState,
  removeShopCard,
} from '../../src/core/events/shopEngine';
import { createRng } from '../../src/core/rng/seededRng';
import type { CharacterState } from '../../src/core/types';
import { CARDS, GAME_CATALOGS, MYTHS, RELIC_EFFECTS } from '../../src/data';

function makeRichChar(): CharacterState {
  return {
    raceId: 'shadow',
    hp: 10,
    maxHp: 20,
    gold: 200,
    stats: { strength: 2, agility: 2, intellect: 2, constitution: 2 },
    deck: [CARDS.starter_strike, CARDS.starter_defend, CARDS.starter_potion],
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

  it('handles Preparation Gacha: permanent discard, 10% nothing roll, and empty-deck block', () => {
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

    // Find a seed hitting < 0.10 for 10% nothing branch, and one >= 0.10 for winning a card
    let nothingSeed = 0;
    let winSeed = 0;
    for (let s = 1; s < 500; s++) {
      const r = applyPreparationGacha(
        makeRichChar(),
        0,
        MYTHS.myth_daedalus,
        GAME_CATALOGS,
        createRng(s)
      )!;
      if (!r.feedback.wonCard && nothingSeed === 0) nothingSeed = s;
      if (r.feedback.wonCard && winSeed === 0) winSeed = s;
      if (nothingSeed > 0 && winSeed > 0) break;
    }

    expect(nothingSeed).toBeGreaterThan(0);
    expect(winSeed).toBeGreaterThan(0);

    const loseRes = applyPreparationGacha(
      makeRichChar(),
      0,
      MYTHS.myth_daedalus,
      GAME_CATALOGS,
      createRng(nothingSeed)
    )!;
    expect(loseRes.character.deck.length).toBe(2);
    expect(loseRes.feedback.wonCard).toBeUndefined();

    const winRes = applyPreparationGacha(
      makeRichChar(),
      0,
      MYTHS.myth_daedalus,
      GAME_CATALOGS,
      createRng(winSeed)
    )!;
    expect(winRes.character.deck.length).toBe(3);
    expect(winRes.feedback.wonCard).toBeDefined();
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
    const oneCardChar = { ...makeRichChar(), deck: [CARDS.starter_strike] };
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
  });
});
