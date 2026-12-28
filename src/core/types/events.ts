import type { CardDefinition } from './cards';
import type { PassiveHookDescriptor, RelicInstance } from './relics';
import type { StatKey, Stats } from './stats';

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

export interface PreparedOfferingDefinition {
  id: string;
  name: string;
  description: string;
  price: number;
  combatHooks: PassiveHookDescriptor[];
}

export interface ShopOfferOffering {
  offerId: string;
  offering: PreparedOfferingDefinition;
  price: number;
  sold: boolean;
}

export interface ShopState {
  cardOffers: ShopOfferCard[];
  relicOffers: ShopOfferRelic[];
  offeringOffer?: ShopOfferOffering;
  cardRemovalPrice: number;
  cardRemoved: boolean;
  cardUpgradePrice?: number;
  cardUpgraded?: boolean;
  rerollPrice?: number;
  rerolled?: boolean;
}

export interface GachaFeedback {
  resolved: true;
  wonCard?: CardDefinition;
  discardedCardName: string;
}

export interface UpgradeFeedback {
  resolved: true;
  cardName: string;
  upgradedCard: CardDefinition;
}

export interface PreparationState {
  healUsed: boolean;
  gachaUsed: boolean;
  upgradeUsed?: boolean;
  gachaFeedback?: GachaFeedback;
  upgradeFeedback?: UpgradeFeedback;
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
  addMutationId?: string;
}

export interface EventCondition {
  minStat?: { stat: StatKey; value: number };
  minDivineElements?: number;
  requiresCardId?: string;
  requiresKeyCharge?: boolean;
  maxMutations?: number;
  label?: string;
}

export interface EventChoice {
  id: string;
  label: string;
  description: string;
  requiresGold?: number;
  requiresDeckCard?: boolean;
  requiresCondition?: EventCondition;
  outcome: EventChoiceOutcome;
}

export interface EventDefinition {
  id: string;
  mythId: string;
  title: string;
  narrative: string;
  artworkPath?: string;
  isMutationEvent?: boolean;
  choices: EventChoice[];
}

export interface EventState {
  event: EventDefinition;
  selectedChoiceId?: string;
  outcomeText?: string;
  pendingCombatEnemyIds?: string[];
}
