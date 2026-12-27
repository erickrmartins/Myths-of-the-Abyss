import type { CardDefinition } from './cards';
import type { RelicInstance } from './relics';
import type { Stats } from './stats';

/**
 * Rewards, Shops, Preparation (Hex 9), and Narrative Events.
 */
export interface PendingReward {
  gold: number;
  goldClaimed: boolean;
  cardChoices: CardDefinition[];
  cardClaimed: boolean;
  relicChoice?: RelicInstance;
  relicClaimed: boolean;
  isElite: boolean;
  isBoss: boolean;
  grantsDivineChoice: boolean;
}

export interface ShopOfferCard {
  offerId: string;
  card: CardDefinition;
  price: number;
  sold: boolean;
}

export interface ShopOfferRelic {
  offerId: string;
  relic: RelicInstance;
  price: number;
  sold: boolean;
}

export interface ShopState {
  cardOffers: ShopOfferCard[];
  relicOffers: ShopOfferRelic[];
  cardRemovalPrice: number;
  cardRemoved: boolean;
  rerollPrice?: number;
  rerolled?: boolean;
}

export interface GachaFeedback {
  resolved: true;
  wonCard?: CardDefinition;
  discardedCardName: string;
}

export interface PreparationState {
  healUsed: boolean;
  gachaUsed: boolean;
  gachaFeedback?: GachaFeedback;
}

export interface EventChoiceOutcome {
  id: string;
  description: string;
  hpDelta?: number;
  maxHpDelta?: number;
  goldDelta?: number;
  addCardId?: string;
  removeCard?: boolean;
  statModifiers?: Partial<Stats>;
  addRelic?: boolean;
  triggerCombatEnemyIds?: string[];
  applyModifierId?: string;
}

export interface EventChoice {
  id: string;
  label: string;
  description: string;
  requiresGold?: number;
  requiresDeckCard?: boolean;
  outcome: EventChoiceOutcome;
}

export interface EventDefinition {
  id: string;
  mythId: string;
  title: string;
  narrative: string;
  artworkPath?: string;
  choices: EventChoice[];
}

export interface EventState {
  event: EventDefinition;
  selectedChoiceId?: string;
  outcomeText?: string;
  pendingCombatEnemyIds?: string[];
}
