import {
  addCardToDeck,
  removeCardFromDeck,
  upgradeCardInDeck,
} from '../deck/deckService';
import type { RngState } from '../rng/seededRng';
import { nextInt, pickOne, shuffle } from '../rng/seededRng';
import type {
  CardDefinition,
  ChallengePactId,
  CharacterState,
  GameCatalogs,
  MythDefinition,
  ShopOfferCard,
  ShopOfferOffering,
  ShopOfferRelic,
  ShopState,
} from '../types';
import { rollUniqueRelic } from './relicPool';

export const SHOP_CARD_PRICE_MIN = 25;
export const SHOP_CARD_PRICE_MAX = 55;
export const SHOP_RELIC_PRICE = 75;
export const SHOP_CARD_REMOVAL_PRICE = 40;
export const SHOP_CARD_UPGRADE_PRICE = 60;
export const SHOP_REROLL_PRICE = 15;
export const SHOP_CARD_OFFER_COUNT = 4;

/**
 * Resolves effective Shop price multiplier from active Challenge Pacts (#121 PACT_TAX)
 * and Abyssal Mutations (#113 Eco da Avareza).
 */
export function resolveShopPriceMultiplier(
  challengePactIds?: readonly ChallengePactId[],
  catalogs?: Pick<GameCatalogs, 'challengePacts' | 'mutations'>,
  mutationIds?: readonly string[]
): number {
  const pactCatalog = catalogs?.challengePacts;
  let multiplier = 1;
  for (const id of challengePactIds ?? []) {
    const pact =
      pactCatalog && Object.prototype.hasOwnProperty.call(pactCatalog, id)
        ? pactCatalog[id]
        : undefined;
    if (pact?.shopPriceMultiplier !== undefined) {
      multiplier *= pact.shopPriceMultiplier;
    } else if (!pactCatalog && id === 'PACT_TAX') {
      multiplier *= 1.25;
    }
  }
  const mutCatalog = catalogs?.mutations;
  if (mutCatalog) {
    for (const mutId of mutationIds ?? []) {
      const mut = Object.prototype.hasOwnProperty.call(mutCatalog, mutId)
        ? mutCatalog[mutId]
        : undefined;
      if (mut?.shopPriceMultiplier !== undefined) {
        multiplier *= mut.shopPriceMultiplier;
      }
    }
  }
  return multiplier;
}

function scaleShopPrice(basePrice: number, multiplier: number): number {
  return multiplier === 1 ? basePrice : Math.round(basePrice * multiplier);
}

function rollShopCardOffers(
  myth: MythDefinition,
  catalogs: GameCatalogs,
  rng: RngState,
  offerIdPrefix: string,
  excludeCardIds: readonly string[] = [],
  priceMultiplier = 1
): { cardOffers: ShopOfferCard[]; nextRng: RngState } {
  const mythCards = myth.cardPoolIds
    .map((id) => catalogs.cards[id])
    .filter((c): c is CardDefinition => Boolean(c));

  const preferredCards =
    excludeCardIds.length > 0
      ? mythCards.filter((c) => !excludeCardIds.includes(c.id))
      : mythCards;
  const sourcePool =
    preferredCards.length >= SHOP_CARD_OFFER_COUNT ? preferredCards : mythCards;

  const shuffledCards = shuffle(sourcePool, rng);
  let nextRng = shuffledCards.nextRng;
  const selectedCards = shuffledCards.items.slice(0, SHOP_CARD_OFFER_COUNT);

  const cardOffers: ShopOfferCard[] = selectedCards.map((card, index) => {
    const priceRoll = nextInt(nextRng, SHOP_CARD_PRICE_MIN, SHOP_CARD_PRICE_MAX);
    nextRng = priceRoll.nextRng;
    const rawPrice =
      card.price !== undefined
        ? Math.min(
            SHOP_CARD_PRICE_MAX,
            Math.max(SHOP_CARD_PRICE_MIN, card.price)
          )
        : priceRoll.value;

    return {
      offerId: `${offerIdPrefix}-${index}-${card.id}`,
      card,
      price: scaleShopPrice(rawPrice, priceMultiplier),
      sold: false,
    };
  });

  return { cardOffers, nextRng };
}

/**
 * Generates deterministic Shop inventory (4 cards, 1 unique relic, 1 prepared offering, card removal/upgrade).
 */
export function createShopState(
  myth: MythDefinition,
  character: CharacterState,
  usedRelicEffectIds: readonly string[],
  catalogs: GameCatalogs,
  rng: RngState,
  allowCardUpgrade = false,
  priceMultiplier = 1
): { shopState: ShopState; nextRng: RngState } {
  const { cardOffers, nextRng: postCardsRng } = rollShopCardOffers(
    myth,
    catalogs,
    rng,
    'shop-card',
    [],
    priceMultiplier
  );
  let nextRng = postCardsRng;

  const relicOffers: ShopOfferRelic[] = [];
  const ownedVisualIds = character.relics.map((r) => r.visualId);
  const rolledRelic = rollUniqueRelic(
    myth,
    usedRelicEffectIds,
    ownedVisualIds,
    catalogs,
    nextRng
  );

  if (rolledRelic) {
    nextRng = rolledRelic.nextRng;
    relicOffers.push({
      offerId: `shop-relic-0-${rolledRelic.relic.effectId}`,
      relic: rolledRelic.relic,
      price: scaleShopPrice(SHOP_RELIC_PRICE, priceMultiplier),
      sold: false,
    });
  }

  let offeringOffer: ShopOfferOffering | undefined;
  const offeringsPool = Object.values(catalogs.preparedOfferings ?? {});
  if (offeringsPool.length > 0) {
    const pickedOffering = pickOne(offeringsPool, nextRng);
    nextRng = pickedOffering.nextRng;
    offeringOffer = {
      offerId: `shop-offering-0-${pickedOffering.item.id}`,
      offering: pickedOffering.item,
      price: scaleShopPrice(pickedOffering.item.price, priceMultiplier),
      sold: false,
    };
  }

  return {
    shopState: {
      cardOffers,
      relicOffers,
      ...(offeringOffer ? { offeringOffer } : {}),
      cardRemovalPrice: scaleShopPrice(SHOP_CARD_REMOVAL_PRICE, priceMultiplier),
      cardRemoved: false,
      ...(allowCardUpgrade
        ? {
            cardUpgradePrice: scaleShopPrice(
              SHOP_CARD_UPGRADE_PRICE,
              priceMultiplier
            ),
            cardUpgraded: false,
          }
        : {}),
      rerollPrice: scaleShopPrice(SHOP_REROLL_PRICE, priceMultiplier),
      rerolled: false,
    },
    nextRng,
  };
}

/**
 * Spends Gold once per Shop visit to reroll all 4 card offers from the current myth pool (#73).
 */
export function rerollShopCards(
  myth: MythDefinition,
  character: CharacterState,
  shopState: ShopState,
  catalogs: GameCatalogs,
  rng: RngState,
  priceMultiplier = 1
): { character: CharacterState; shopState: ShopState; nextRng: RngState } | null {
  const price = shopState.rerollPrice ?? SHOP_REROLL_PRICE;
  if (shopState.rerolled || character.gold < price) {
    return null;
  }

  const currentCardIds = shopState.cardOffers.map((o) => o.card.id);
  const rolled = rollShopCardOffers(
    myth,
    catalogs,
    rng,
    'shop-reroll-card',
    currentCardIds,
    priceMultiplier
  );

  return {
    character: {
      ...character,
      gold: character.gold - price,
    },
    shopState: {
      ...shopState,
      cardOffers: rolled.cardOffers,
      rerolled: true,
    },
    nextRng: rolled.nextRng,
  };
}

/**
 * Purchases a card from the shop if affordable and unsold.
 */
export function buyShopCard(
  character: CharacterState,
  shopState: ShopState,
  offerId: string,
  nextCardUid?: number
): { character: CharacterState; shopState: ShopState; nextCardUid: number } | null {
  const offer = shopState.cardOffers.find((o) => o.offerId === offerId);
  if (!offer || offer.sold || character.gold < offer.price) {
    return null;
  }

  const added = addCardToDeck(character.deck, offer.card.id, nextCardUid);
  return {
    character: {
      ...character,
      gold: character.gold - offer.price,
      deck: added.deck,
    },
    shopState: {
      ...shopState,
      cardOffers: shopState.cardOffers.map((o) =>
        o.offerId === offerId ? { ...o, sold: true } : o
      ),
    },
    nextCardUid: added.nextCardUid,
  };
}

/**
 * Purchases a unique relic from the shop if affordable, unsold, and ability is not already owned.
 */
export function buyShopRelic(
  character: CharacterState,
  shopState: ShopState,
  offerId: string,
  usedRelicEffectIds: readonly string[]
): {
  character: CharacterState;
  shopState: ShopState;
  usedRelicEffectIds: string[];
} | null {
  const offer = shopState.relicOffers.find((o) => o.offerId === offerId);
  if (
    !offer ||
    offer.sold ||
    character.gold < offer.price ||
    usedRelicEffectIds.includes(offer.relic.effectId)
  ) {
    return null;
  }

  return {
    character: {
      ...character,
      gold: character.gold - offer.price,
      relics: [...character.relics, offer.relic],
    },
    shopState: {
      ...shopState,
      relicOffers: shopState.relicOffers.map((o) =>
        o.offerId === offerId ? { ...o, sold: true } : o
      ),
    },
    usedRelicEffectIds: [...usedRelicEffectIds, offer.relic.effectId],
  };
}

/**
 * Removes 1 card permanently from player deck for 40 Gold (once per Shop visit).
 * Blocked when `character.deck.length <= 1` to prevent zero-card combat soft-lock (#53).
 */
export function removeShopCard(
  character: CharacterState,
  shopState: ShopState,
  deckTarget: number | { uid?: string; deckIndex?: number }
): { character: CharacterState; shopState: ShopState } | null {
  if (shopState.cardRemoved || character.gold < shopState.cardRemovalPrice) {
    return null;
  }
  const targetObj =
    typeof deckTarget === 'number' ? { deckIndex: deckTarget } : deckTarget;
  const removedRes = removeCardFromDeck(character.deck, targetObj);
  if (!removedRes) {
    return null;
  }

  return {
    character: {
      ...character,
      gold: character.gold - shopState.cardRemovalPrice,
      deck: removedRes.deck,
    },
    shopState: {
      ...shopState,
      cardRemoved: true,
    },
  };
}

/**
 * Purchases a single-combat Prepared Offering (#112), filling/replacing the run's 1-slot buffer.
 */
export function buyShopOffering(
  character: CharacterState,
  shopState: ShopState,
  offerId: string
): {
  character: CharacterState;
  shopState: ShopState;
  preparedOfferingId: string;
} | null {
  const offer = shopState.offeringOffer;
  if (!offer || offer.offerId !== offerId || offer.sold || character.gold < offer.price) {
    return null;
  }

  return {
    character: {
      ...character,
      gold: character.gold - offer.price,
    },
    shopState: {
      ...shopState,
      offeringOffer: { ...offer, sold: true },
    },
    preparedOfferingId: offer.offering.id,
  };
}

/**
 * Upgrades 1 non-upgraded card permanently in the Shop for Act 2-3 gold sink (#105).
 */
export function upgradeShopCard(
  character: CharacterState,
  shopState: ShopState,
  deckTarget: number | { uid?: string; deckIndex?: number }
): { character: CharacterState; shopState: ShopState } | null {
  const price = shopState.cardUpgradePrice;
  if (
    price === undefined ||
    shopState.cardUpgraded ||
    character.gold < price
  ) {
    return null;
  }
  const targetObj =
    typeof deckTarget === 'number' ? { deckIndex: deckTarget } : deckTarget;
  const upgradedRes = upgradeCardInDeck(character.deck, targetObj);
  if (!upgradedRes) {
    return null;
  }

  return {
    character: {
      ...character,
      gold: character.gold - price,
      deck: upgradedRes.deck,
    },
    shopState: {
      ...shopState,
      cardUpgraded: true,
    },
  };
}
