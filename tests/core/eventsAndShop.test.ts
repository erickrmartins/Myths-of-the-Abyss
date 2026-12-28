import { describe, expect, it } from 'vitest';
import {
  applyPreparationGacha,
  applyPreparationHeal,
  applyPreparationUpgrade,
  PREPARATION_GACHA_NOTHING_CHANCE,
} from '../../src/core/events/preparationEngine';
import { rollUniqueRelic } from '../../src/core/events/relicPool';
import {
  buyShopCard,
  buyShopOffering,
  buyShopRelic,
  createShopState,
  removeShopCard,
  rerollShopCards,
  SHOP_CARD_UPGRADE_PRICE,
  SHOP_REROLL_PRICE,
  upgradeShopCard,
} from '../../src/core/events/shopEngine';
import { createRng } from '../../src/core/rng/seededRng';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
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

  it('handles Shop Offering purchases, Shop card upgrades (#112, #105), and Preparation Temperar na Névoa (#105)', () => {
    const rich = makeRichChar();
    const { shopState: act1Shop } = createShopState(
      MYTHS.myth_daedalus,
      rich,
      [],
      GAME_CATALOGS,
      createRng(45),
      false
    );
    expect(act1Shop.cardUpgradePrice).toBeUndefined();

    const { shopState } = createShopState(
      MYTHS.myth_odyssey,
      rich,
      [],
      GAME_CATALOGS,
      createRng(45),
      true
    );
    expect(shopState.offeringOffer).toBeDefined();
    expect(shopState.cardUpgradePrice).toBe(SHOP_CARD_UPGRADE_PRICE);

    // Buy offering in Shop Reducer (single offering slot cap enforced)
    let runState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77 },
      GAME_CATALOGS
    );
    const shopNode = runState.currentMapNodes.find((n) => n.type === 'SHOP')!;
    runState = {
      ...runState,
      character: { ...runState.character, gold: 200 },
      currentMapNodes: runState.currentMapNodes.map((n) =>
        n.id === shopNode.id ? { ...n, unlocked: true } : n
      ),
    };
    runState = runReducer(runState, { type: 'SELECT_MAP_NODE', nodeId: shopNode.id }, GAME_CATALOGS);
    const offerId = runState.shopState!.offeringOffer!.offerId;
    const boughtOfferingState = runReducer(
      runState,
      { type: 'BUY_SHOP_OFFERING', offerId },
      GAME_CATALOGS
    );
    expect(boughtOfferingState.preparedOfferingId).toBe(
      runState.shopState!.offeringOffer!.offering.id
    );
    expect(boughtOfferingState.shopState!.offeringOffer!.sold).toBe(true);
    // Cannot buy already-sold offering a second time in the same shop
    expect(
      buyShopOffering(
        boughtOfferingState.character,
        boughtOfferingState.shopState!,
        boughtOfferingState.shopState!.offeringOffer!.offerId
      )
    ).toBeNull();
    // Buying another offering in a new shop replaces the single preparedOfferingId slot
    const replaced = buyShopOffering(
      boughtOfferingState.character,
      { ...shopState, offeringOffer: { ...shopState.offeringOffer!, sold: false } },
      shopState.offeringOffer!.offerId
    );
    expect(replaced).not.toBeNull();
    expect(replaced!.preparedOfferingId).toBe(shopState.offeringOffer!.offering.id);

    // Upgrade card in Shop: costs 60g, blocks double upgrade and second upgrade in same visit
    const upg1 = upgradeShopCard(rich, shopState, { uid: rich.deck[0].uid })!;
    expect(upg1.character.gold).toBe(200 - SHOP_CARD_UPGRADE_PRICE);
    expect(upg1.character.deck[0].upgraded).toBe(true);
    expect(upg1.shopState.cardUpgraded).toBe(true);
    expect(upgradeShopCard(upg1.character, upg1.shopState, { uid: rich.deck[1].uid })).toBeNull();
    expect(upgradeShopCard(upg1.character, shopState, { uid: rich.deck[0].uid })).toBeNull();

    // Hex 9 Temperar na Névoa: upgrades once and rejects double-upgrade
    const prepUp = applyPreparationUpgrade(rich, { uid: rich.deck[1].uid }, GAME_CATALOGS)!;
    expect(prepUp.character.deck[1].upgraded).toBe(true);
    expect(prepUp.feedback.upgradedCard.name).toBe(`${CARDS.starter_defend.name}+`);
    expect(applyPreparationUpgrade(prepUp.character, { uid: rich.deck[1].uid }, GAME_CATALOGS)).toBeNull();

    // Eco da Avareza (#113) applies +30% Shop pricing on top of base shop prices
    const avariceShop = createShopState(
      MYTHS.myth_odyssey,
      { ...rich, mutationIds: ['mut_avarice_echo'] },
      [],
      GAME_CATALOGS,
      createRng(45),
      true,
      1.3
    ).shopState;
    expect(avariceShop.cardOffers[0].price).toBe(Math.round(shopState.cardOffers[0].price * 1.3));
  });
});
