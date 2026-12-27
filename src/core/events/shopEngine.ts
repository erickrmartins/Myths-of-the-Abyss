import type { RngState } from '../rng/seededRng';
import { nextInt, shuffle } from '../rng/seededRng';
import type {
  CardDefinition,
  CharacterState,
  GameCatalogs,
  MythDefinition,
  ShopOfferCard,
  ShopOfferRelic,
  ShopState,
} from '../types';
import { rollUniqueRelic } from './relicPool';

export const SHOP_CARD_PRICE_MIN = 25;
export const SHOP_CARD_PRICE_MAX = 55;
export const SHOP_RELIC_PRICE = 75;
export const SHOP_CARD_REMOVAL_PRICE = 40;
export const SHOP_CARD_OFFER_COUNT = 4;

/**
 * Generates deterministic Shop inventory (4 cards, 1 unique relic, 1 card removal option).
 */
export function createShopState(
  myth: MythDefinition,
  character: CharacterState,
  usedRelicEffectIds: readonly string[],
  catalogs: GameCatalogs,
  rng: RngState
): { shopState: ShopState; nextRng: RngState } {
  const mythCards = myth.cardPoolIds
    .map((id) => catalogs.cards[id])
    .filter((c): c is CardDefinition => Boolean(c));

  const shuffledCards = shuffle(mythCards, rng);
  let nextRng = shuffledCards.nextRng;
  const selectedCards = shuffledCards.items.slice(0, SHOP_CARD_OFFER_COUNT);

  const cardOffers: ShopOfferCard[] = selectedCards.map((card, index) => {
    const priceRoll = nextInt(nextRng, SHOP_CARD_PRICE_MIN, SHOP_CARD_PRICE_MAX);
    nextRng = priceRoll.nextRng;
    const price =
      card.price !== undefined
        ? Math.min(
            SHOP_CARD_PRICE_MAX,
            Math.max(SHOP_CARD_PRICE_MIN, card.price)
          )
        : priceRoll.value;

    return {
      offerId: `shop-card-${index}-${card.id}`,
      card,
      price,
      sold: false,
    };
  });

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
      price: SHOP_RELIC_PRICE,
      sold: false,
    });
  }

  return {
    shopState: {
      cardOffers,
      relicOffers,
      cardRemovalPrice: SHOP_CARD_REMOVAL_PRICE,
      cardRemoved: false,
    },
    nextRng,
  };
}

/**
 * Purchases a card from the shop if affordable and unsold.
 */
export function buyShopCard(
  character: CharacterState,
  shopState: ShopState,
  offerId: string
): { character: CharacterState; shopState: ShopState } | null {
  const offer = shopState.cardOffers.find((o) => o.offerId === offerId);
  if (!offer || offer.sold || character.gold < offer.price) {
    return null;
  }

  return {
    character: {
      ...character,
      gold: character.gold - offer.price,
      deck: [...character.deck, offer.card],
    },
    shopState: {
      ...shopState,
      cardOffers: shopState.cardOffers.map((o) =>
        o.offerId === offerId ? { ...o, sold: true } : o
      ),
    },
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
  deckIndex: number
): { character: CharacterState; shopState: ShopState } | null {
  if (
    shopState.cardRemoved ||
    character.gold < shopState.cardRemovalPrice ||
    character.deck.length <= 1 ||
    deckIndex < 0 ||
    deckIndex >= character.deck.length
  ) {
    return null;
  }

  return {
    character: {
      ...character,
      gold: character.gold - shopState.cardRemovalPrice,
      deck: character.deck.filter((_, idx) => idx !== deckIndex),
    },
    shopState: {
      ...shopState,
      cardRemoved: true,
    },
  };
}
