import {
  determineTurnOrder,
  resolveCharacterCombatAgility,
} from '../combat/combatEngine';
import type {
  ChallengePactId,
  CharacterState,
  CombatEnemyState,
  EnemyDefinition,
  GameCatalogs,
  MapNode,
  MythDefinition,
  NodeType,
  RunState,
  TurnOrder,
} from '../types';
import { type RngState, nextInt, pickOne, shuffle } from '../rng/seededRng';

const LANES = [0, 1, 2] as const;
export const MIN_BATTLES_FOR_PURE_BOSS = 5;

export interface MapNodeEncounterPreview {
  enemies: Array<{
    definition: EnemyDefinition;
    effectiveAgility: number;
  }>;
  playerAgility: number;
  maxEnemyAgility: number;
  turnOrder: TurnOrder;
  enemyActsFirst: boolean;
  hasBossEscort: boolean;
  bossEscortIds: string[];
  minBattlesForPureBoss: number;
}

export function resolveMinBattlesForPureBoss(
  challengePactIds?: readonly ChallengePactId[],
  catalogs?: GameCatalogs
): number {
  let required = MIN_BATTLES_FOR_PURE_BOSS;
  const pactsCatalog = catalogs?.challengePacts;
  if (!pactsCatalog || !challengePactIds) {
    return required;
  }
  for (const pactId of challengePactIds) {
    const pact = Object.prototype.hasOwnProperty.call(pactsCatalog, pactId)
      ? pactsCatalog[pactId]
      : undefined;
    if (pact?.minBattlesForPureBoss !== undefined) {
      required = Math.max(required, pact.minBattlesForPureBoss);
    }
  }
  return required;
}

export function resolveEnemyAgilityBonus(
  challengePactIds?: readonly ChallengePactId[],
  catalogs?: GameCatalogs
): number {
  if (!challengePactIds || challengePactIds.length === 0) {
    return 0;
  }
  const pactsCatalog = catalogs?.challengePacts;
  const uniquePacts = new Set(challengePactIds);
  if (!pactsCatalog) {
    return uniquePacts.has('PACT_HASTE') ? 1 : 0;
  }
  let bonus = 0;
  for (const pactId of uniquePacts) {
    const pact = Object.prototype.hasOwnProperty.call(pactsCatalog, pactId)
      ? pactsCatalog[pactId]
      : undefined;
    if (pact?.enemyAgilityBonus) {
      bonus += pact.enemyAgilityBonus;
    }
  }
  return bonus;
}

/**
 * Resolves Boss escort enemy IDs (1 Elite + 1 Basic) whenever battles cleared in current Myth
 * are strictly below the required minimum (#45, #118, #121). Shared SSOT between combat start & map preview.
 */
export function resolveBossEscortEnemyIds(
  myth: MythDefinition | undefined,
  battlesInCurrentMyth: number,
  challengePactIds?: readonly ChallengePactId[],
  catalogs?: GameCatalogs
): string[] {
  if (!myth) {
    return [];
  }
  const minBattles = resolveMinBattlesForPureBoss(challengePactIds, catalogs);
  if (battlesInCurrentMyth >= minBattles) {
    return [];
  }
  const eliteId = myth.eliteEnemyIds[0];
  const basicId = myth.basicEnemyIds[0];
  return [eliteId, basicId].filter((id): id is string => Boolean(id));
}

/**
 * Computes pure SSOT preview data (effective enemies, Boss escort, adjusted agility, TurnOrder)
 * consumed by MapNodeView without duplicating combat formulas in React (#118).
 */
export function previewMapNodeEncounter(
  node: MapNode,
  state: Pick<RunState, 'character' | 'battlesInCurrentMyth' | 'challengePactIds'>,
  catalogs: GameCatalogs
): MapNodeEncounterPreview {
  const myth = catalogs.myths[node.mythId];
  const agilityBonus = resolveEnemyAgilityBonus(state.challengePactIds, catalogs);
  const minBattlesForPureBoss = resolveMinBattlesForPureBoss(
    state.challengePactIds,
    catalogs
  );
  const isBoss = node.type === 'BOSS';
  const baseEnemyIds =
    node.enemyIds && node.enemyIds.length > 0
      ? node.enemyIds
      : isBoss && myth
      ? [myth.bossEnemyId]
      : [];
  const bossEscortIds = isBoss
    ? resolveBossEscortEnemyIds(
        myth,
        state.battlesInCurrentMyth,
        state.challengePactIds,
        catalogs
      )
    : [];
  const previewIds =
    bossEscortIds.length > 0 ? [...baseEnemyIds, ...bossEscortIds] : baseEnemyIds;

  const enemies = previewIds
    .map((id) => catalogs.enemies[id])
    .filter((def): def is EnemyDefinition => Boolean(def))
    .map((definition) => ({
      definition,
      effectiveAgility: definition.agility + agilityBonus,
    }));

  const playerAgility = resolveCharacterCombatAgility(
    state.character,
    catalogs.divineElements,
    catalogs.mutations
  );
  const maxEnemyAgility = enemies.reduce(
    (max, item) => Math.max(max, item.effectiveAgility),
    0
  );
  const mockCombatEnemies: CombatEnemyState[] = enemies.map((item, idx) => ({
    instanceId: `preview-${idx}-${item.definition.id}`,
    definitionId: item.definition.id,
    name: item.definition.name,
    category: item.definition.category,
    hp: item.definition.maxHp,
    maxHp: item.definition.maxHp,
    agility: item.effectiveAgility,
    block: 0,
    spritePath: item.definition.spritePath,
    statuses: { POISON: 0, BURN: 0, STRENGTH: 0, WEAK: 0 },
    intents: item.definition.intents,
    currentIntentIndex: 0,
  }));
  const turnOrder = determineTurnOrder(playerAgility, mockCombatEnemies);

  return {
    enemies,
    playerAgility,
    maxEnemyAgility,
    turnOrder,
    enemyActsFirst: enemies.length > 0 && turnOrder === 'ENEMY_FIRST',
    hasBossEscort: bossEscortIds.length > 0,
    bossEscortIds,
    minBattlesForPureBoss,
  };
}

function buildProceduralMythMapNodes(
  myth: MythDefinition,
  rng: RngState,
  catalogs?: Pick<GameCatalogs, 'events' | 'enemies'>,
  options?: { enableMutationEvents?: boolean }
): { nodes: MapNode[]; nextRng: RngState } {
  const edges = new Map<number, Map<number, Set<number>>>();
  const activeNodes = new Set<string>();
  const key = (f: number, l: number) => `${f}-${l}`;

  for (let f = 1; f <= 8; f++) {
    edges.set(f, new Map());
  }

  let currentRng = rng;
  let firstStartLane = -1;
  for (let p = 0; p < 4; p++) {
    const startRoll = nextInt(currentRng, 0, 2);
    currentRng = startRoll.nextRng;
    let lane = startRoll.value;
    if (p === 1 && lane === firstStartLane) {
      lane = (lane + 1) % 3;
    }
    if (p === 0) firstStartLane = lane;

    activeNodes.add(key(1, lane));
    for (let f = 1; f < 8; f++) {
      const candidates = [lane - 1, lane, lane + 1].filter((nl) => nl >= 0 && nl <= 2);
      const valid = candidates.filter((nl) => {
        if (nl < lane) {
          const leftNeighbors = edges.get(f)?.get(lane - 1);
          if (leftNeighbors && [...leftNeighbors].some((target) => target > nl)) return false;
        }
        if (nl > lane) {
          const rightNeighbors = edges.get(f)?.get(lane + 1);
          if (rightNeighbors && [...rightNeighbors].some((target) => target < nl)) return false;
        }
        return true;
      });
      let nextLane = lane;
      if (valid.length > 0) {
        const picked = pickOne(valid, currentRng);
        currentRng = picked.nextRng;
        nextLane = picked.item;
      }
      const floorEdges = edges.get(f)!;
      if (!floorEdges.has(lane)) floorEdges.set(lane, new Set());
      floorEdges.get(lane)!.add(nextLane);
      lane = nextLane;
      activeNodes.add(key(f + 1, lane));
    }
  }

  const middleKeys: string[] = [];
  for (let f = 2; f <= 8; f++) {
    for (const l of LANES) {
      if (activeNodes.has(key(f, l))) {
        middleKeys.push(key(f, l));
      }
    }
  }

  const totalMiddle = middleKeys.length;
  const shopCount = Math.max(1, Math.round(totalMiddle * 0.1));
  const eliteCount = Math.max(1, Math.round(totalMiddle * 0.14));
  const eventCount = 1;

  // Place special non-COMBAT rooms first (most constrained -> least constrained)
  // so sibling uniqueness applies only to specials and never drops bucket entries (#68).
  const orderedSpecials: NodeType[] = [];
  for (let i = 0; i < eliteCount; i++) orderedSpecials.push('ELITE');
  for (let i = 0; i < shopCount; i++) orderedSpecials.push('SHOP');
  for (let i = 0; i < eventCount; i++) orderedSpecials.push('EVENT');

  const shuffledSlotsResult = shuffle(middleKeys, currentRng);
  currentRng = shuffledSlotsResult.nextRng;
  const candidateSlots = shuffledSlotsResult.items;

  const assignedType = new Map<string, NodeType>();
  for (const l of LANES) {
    if (activeNodes.has(key(1, l))) assignedType.set(key(1, l), 'COMBAT');
  }

  const parentsOf = new Map<string, string[]>();
  const childrenOf = new Map<string, string[]>();
  for (let f = 1; f < 8; f++) {
    for (const [l, targets] of edges.get(f)!.entries()) {
      const pk = key(f, l);
      if (!childrenOf.has(pk)) childrenOf.set(pk, []);
      for (const nl of targets) {
        const ck = key(f + 1, nl);
        childrenOf.get(pk)!.push(ck);
        if (!parentsOf.has(ck)) parentsOf.set(ck, []);
        parentsOf.get(ck)!.push(pk);
      }
    }
  }

  const isSpecialAllowed = (
    nodeKey: string,
    candidate: NodeType,
    strictSibling: boolean,
    strictParentChild: boolean,
    enforceShopFloor = true
  ): boolean => {
    const [fStr] = nodeKey.split('-');
    const floor = Number(fStr);
    if (candidate === 'ELITE' && floor < 4) return false;
    if (candidate === 'SHOP' && enforceShopFloor && floor < 4) return false;
    const parents = parentsOf.get(nodeKey) ?? [];
    const children = childrenOf.get(nodeKey) ?? [];

    if (strictParentChild && (candidate === 'ELITE' || candidate === 'SHOP')) {
      if (
        parents.some((pk) => assignedType.get(pk) === candidate) ||
        children.some((ck) => assignedType.get(ck) === candidate)
      ) {
        return false;
      }
    }

    if (strictSibling) {
      for (const pk of parents) {
        const siblings = childrenOf.get(pk) ?? [];
        if (siblings.some((sk) => sk !== nodeKey && assignedType.get(sk) === candidate)) {
          return false;
        }
      }
    }
    return true;
  };

  for (const special of orderedSpecials) {
    const chosenSlot =
      candidateSlots.find(
        (k) => !assignedType.has(k) && isSpecialAllowed(k, special, true, true, true)
      ) ??
      candidateSlots.find(
        (k) => !assignedType.has(k) && isSpecialAllowed(k, special, true, false, true)
      ) ??
      candidateSlots.find(
        (k) => !assignedType.has(k) && isSpecialAllowed(k, special, false, false, true)
      ) ??
      candidateSlots.find(
        (k) => !assignedType.has(k) && isSpecialAllowed(k, special, false, false, false)
      );

    // Guarantee 100% bucket placement even in tight layouts (#6): if ELITE needs a >=4 floor
    // slot taken by SHOP/EVENT, relocate that non-ELITE entry to an open <4 slot.
    if (!chosenSlot && special === 'ELITE') {
      const lowerFree = candidateSlots.find(
        (k) => !assignedType.has(k) && Number(k.split('-')[0]) < 4
      );
      const upperSwappable = candidateSlots.find((k) => {
        const existing = assignedType.get(k);
        return Number(k.split('-')[0]) >= 4 && (existing === 'SHOP' || existing === 'EVENT');
      });
      if (lowerFree && upperSwappable) {
        assignedType.set(lowerFree, assignedType.get(upperSwappable)!);
        assignedType.set(upperSwappable, 'ELITE');
        continue;
      }
    }

    if (chosenSlot) {
      assignedType.set(chosenSlot, special);
    }
  }

  for (const nodeKey of middleKeys) {
    if (!assignedType.has(nodeKey)) {
      assignedType.set(nodeKey, 'COMBAT');
    }
  }

  const combatTemplates = myth.hexes.filter((h) => h.type === 'COMBAT' && h.enemyIds?.length);
  const soloTemplates = combatTemplates.filter((h) => (h.enemyIds?.length ?? 0) === 1);
  const doubleTemplates = combatTemplates.filter((h) => (h.enemyIds?.length ?? 0) > 1);
  const entryTemplate = myth.hexes.find((h) => h.hexNumber === 1);
  const eliteTemplate = myth.hexes.find((h) => h.type === 'ELITE');
  const shopTemplate = myth.hexes.find((h) => h.type === 'SHOP');
  const eventTemplate = myth.hexes.find((h) => h.type === 'EVENT');
  const prepTemplate =
    myth.hexes.find((h) => h.type === 'PREPARATION' && h.hexNumber === 9) ??
    myth.hexes.find((h) => h.type === 'PREPARATION');
  const bossTemplate = myth.hexes.find((h) => h.type === 'BOSS');

  const nodes: MapNode[] = [];
  for (let f = 1; f <= 8; f++) {
    const floorPool =
      f <= 4
        ? soloTemplates.length > 0
          ? soloTemplates
          : combatTemplates
        : f >= 7
        ? doubleTemplates.length > 0
          ? doubleTemplates
          : combatTemplates
        : combatTemplates;

    for (const l of LANES) {
      const k = key(f, l);
      if (!activeNodes.has(k)) continue;
      const type = assignedType.get(k) ?? 'COMBAT';
      const id = `${myth.id}-f${f}-l${l}`;
      const nextNodeIds =
        f < 8
          ? [...(edges.get(f)?.get(l) ?? [])].map((nl) => `${myth.id}-f${f + 1}-l${nl}`)
          : [`${myth.id}-prep`];

      let combatPick: (typeof combatTemplates)[number] | undefined;
      if (type === 'COMBAT' && floorPool.length > 0) {
        const picked = pickOne(floorPool, currentRng);
        currentRng = picked.nextRng;
        combatPick = picked.item;
      }

      let rolledEliteEnemyIds: string[] | undefined;
      if (type === 'ELITE') {
        if (myth.eliteEnemyIds.length > 0) {
          const pickedElite = pickOne(myth.eliteEnemyIds, currentRng);
          currentRng = pickedElite.nextRng;
          rolledEliteEnemyIds = [pickedElite.item];
        } else if (eliteTemplate?.enemyIds) {
          rolledEliteEnemyIds = [...eliteTemplate.enemyIds];
        }
      }

      let rolledEventId: string | undefined;
      if (type === 'EVENT') {
        const eventPool = [...myth.eventIds];
        if (myth.category !== 'MINOR' && catalogs?.events) {
          for (const ev of Object.values(catalogs.events)) {
            if (ev.isMutationEvent) {
              if (options?.enableMutationEvents && !eventPool.includes(ev.id)) {
                eventPool.push(ev.id);
              }
              continue;
            }
            if (ev.mythId === 'shared_key' && !eventPool.includes(ev.id)) {
              eventPool.push(ev.id);
            }
          }
        }
        if (eventPool.length > 0) {
          const pickedEvent = pickOne(eventPool, currentRng);
          currentRng = pickedEvent.nextRng;
          rolledEventId = pickedEvent.item;
        } else {
          rolledEventId = eventTemplate?.eventId;
        }
      }

      const rolledEventDef =
        rolledEventId && catalogs?.events
          ? catalogs.events[rolledEventId]
          : undefined;

      nodes.push({
        id,
        mythId: myth.id,
        hexNumber: f,
        lane: l,
        type,
        label:
          type === 'COMBAT'
            ? combatPick?.label ?? 'Combate'
            : type === 'ELITE'
            ? catalogs?.enemies && rolledEliteEnemyIds?.[0]
              ? catalogs.enemies[rolledEliteEnemyIds[0]]?.name ??
                eliteTemplate?.label ??
                'Guardião Elite'
              : eliteTemplate?.label ?? 'Guardião Elite'
            : type === 'SHOP'
            ? 'Mercador'
            : rolledEventDef?.title ?? eventTemplate?.label ?? 'Encontro Misterioso',
        completed: false,
        unlocked: f === 1,
        nextNodeIds,
        enemyIds:
          type === 'COMBAT'
            ? combatPick?.enemyIds
              ? [...combatPick.enemyIds]
              : undefined
            : type === 'ELITE'
            ? rolledEliteEnemyIds
            : undefined,
        eventId: rolledEventId,
        narrativeText:
          type === 'COMBAT'
            ? (f === 1 ? entryTemplate?.narrativeText : undefined) ?? combatPick?.narrativeText
            : type === 'ELITE'
            ? eliteTemplate?.narrativeText
            : type === 'SHOP'
            ? shopTemplate?.narrativeText
            : eventTemplate?.narrativeText ?? rolledEventDef?.narrative,
      });
    }
  }

  nodes.push({
    id: `${myth.id}-prep`,
    mythId: myth.id,
    hexNumber: 9,
    lane: 1,
    type: 'PREPARATION',
    label: prepTemplate?.label ?? 'Santuário de Preparação',
    completed: false,
    unlocked: false,
    nextNodeIds: [`${myth.id}-boss`],
    narrativeText: prepTemplate?.narrativeText,
  });

  nodes.push({
    id: `${myth.id}-boss`,
    mythId: myth.id,
    hexNumber: 10,
    lane: 1,
    type: 'BOSS',
    label: bossTemplate?.label ?? 'Chefe do Mito',
    completed: false,
    unlocked: false,
    nextNodeIds: [],
    enemyIds: bossTemplate?.enemyIds ? [...bossTemplate.enemyIds] : undefined,
    narrativeText: bossTemplate?.narrativeText,
  });

  return { nodes, nextRng: currentRng };
}

export function buildMythMapWithRng(
  myth: MythDefinition,
  rng: RngState,
  catalogs?: Pick<GameCatalogs, 'events' | 'enemies'>,
  options?: { enableMutationEvents?: boolean }
): { nodes: MapNode[]; nextRng: RngState } {
  return buildProceduralMythMapNodes(myth, rng, catalogs, options);
}

/**
 * Instantiates a 10-hex map sequence for a myth.
 * Uses procedural StS-style generation when `rng` is provided, or falls back to `myth.hexes`.
 */
export function buildMythMapNodes(
  myth: MythDefinition,
  rng?: RngState,
  catalogs?: Pick<GameCatalogs, 'events' | 'enemies'>
): MapNode[] {
  if (rng) {
    return buildProceduralMythMapNodes(myth, rng, catalogs).nodes;
  }
  const orderedHexes = [...myth.hexes].sort((a, b) => a.hexNumber - b.hexNumber);

  return orderedHexes.map((hex, index) => {
    const id = hex.id ? `${myth.id}-${hex.id}` : `${myth.id}-hex-${hex.hexNumber}`;
    const nextHex = orderedHexes[index + 1];
    const nextIds = hex.nextIds
      ? hex.nextIds.map((nid) => `${myth.id}-${nid}`)
      : nextHex
      ? [nextHex.id ? `${myth.id}-${nextHex.id}` : `${myth.id}-hex-${nextHex.hexNumber}`]
      : [];
    return {
      id,
      mythId: myth.id,
      hexNumber: hex.hexNumber,
      lane: hex.lane ?? 1,
      type: hex.type,
      label: hex.label,
      completed: false,
      unlocked: hex.hexNumber === 1,
      nextNodeIds: nextIds,
      enemyIds: hex.enemyIds ? [...hex.enemyIds] : undefined,
      eventId: hex.eventId,
      narrativeText: hex.narrativeText,
    };
  });
}

/**
 * Returns true if the player has at least one MAP_BYPASS relic with remaining uses > 0.
 */
export function hasAvailableMapBypass(character: CharacterState): boolean {
  return character.relics.some(
    (relic) =>
      relic.hookType === 'MAP_BYPASS' && (relic.remainingUses ?? 0) > 0
  );
}

/**
 * Consumes 1 charge from the first available MAP_BYPASS relic.
 */
export function consumeMapBypassUse(character: CharacterState): CharacterState {
  let consumed = false;
  const nextRelics = character.relics.map((relic) => {
    if (
      !consumed &&
      relic.hookType === 'MAP_BYPASS' &&
      (relic.remainingUses ?? 0) > 0
    ) {
      consumed = true;
      return {
        ...relic,
        remainingUses: (relic.remainingUses ?? 1) - 1,
      };
    }
    return relic;
  });

  return consumed ? { ...character, relics: nextRelics } : character;
}

/**
 * Checks whether a target node can be entered normally (unlocked) or via MAP_BYPASS.
 * Target must not already be completed and must be >= highest completed hexNumber.
 */
export function canSelectMapNode(
  nodes: readonly MapNode[],
  targetNodeId: string,
  character: CharacterState,
  useBypass = false
): boolean {
  const target = nodes.find((node) => node.id === targetNodeId);
  if (!target || target.completed) {
    return false;
  }
  if (!useBypass) {
    return target.unlocked;
  }
  if (target.unlocked || !hasAvailableMapBypass(character)) {
    return false;
  }
  const highestCompletedHex = nodes.reduce(
    (max, node) => (node.completed ? Math.max(max, node.hexNumber) : max),
    0
  );
  // Cannot jump backward; jumping forward requires an uncompleted, not-yet-unlocked ahead node (#56).
  return target.hexNumber > highestCompletedHex;
}

/**
 * Marks the specified node complete and unlocks its `nextNodeIds`,
 * locking parallel/previous unchosen branches.
 */
export function completeMapNode(
  nodes: readonly MapNode[],
  completedNodeId: string
): MapNode[] {
  const completedNode = nodes.find((n) => n.id === completedNodeId);
  if (!completedNode) {
    return [...nodes];
  }

  const nextToUnlock = new Set(completedNode.nextNodeIds);

  return nodes.map((node) => {
    if (node.id === completedNodeId) {
      return { ...node, completed: true, unlocked: false };
    }
    if (nextToUnlock.has(node.id)) {
      return { ...node, unlocked: true };
    }
    // Lock any parallel/previous unchosen unlocked nodes when advancing
    return node.unlocked ? { ...node, unlocked: false } : node;
  });
}
