import type { CharacterState, MapNode, MythDefinition, NodeType } from '../types';
import { type RngState, nextInt, pickOne, shuffle } from '../rng/seededRng';

const LANES = [0, 1, 2] as const;

function buildProceduralMythMapNodes(
  myth: MythDefinition,
  rng: RngState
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
            ? eliteTemplate?.label ?? 'Guardião Elite'
            : type === 'SHOP'
            ? 'Mercador'
            : eventTemplate?.label ?? 'Encontro Misterioso',
        completed: false,
        unlocked: f === 1,
        nextNodeIds,
        enemyIds:
          type === 'COMBAT'
            ? combatPick?.enemyIds
              ? [...combatPick.enemyIds]
              : undefined
            : type === 'ELITE'
            ? eliteTemplate?.enemyIds
              ? [...eliteTemplate.enemyIds]
              : undefined
            : undefined,
        eventId: type === 'EVENT' ? eventTemplate?.eventId : undefined,
        narrativeText:
          type === 'COMBAT'
            ? (f === 1 ? entryTemplate?.narrativeText : undefined) ?? combatPick?.narrativeText
            : type === 'ELITE'
            ? eliteTemplate?.narrativeText
            : type === 'SHOP'
            ? shopTemplate?.narrativeText
            : eventTemplate?.narrativeText,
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
  rng: RngState
): { nodes: MapNode[]; nextRng: RngState } {
  return buildProceduralMythMapNodes(myth, rng);
}

/**
 * Instantiates a 10-hex map sequence for a myth.
 * Uses procedural StS-style generation when `rng` is provided, or falls back to `myth.hexes`.
 */
export function buildMythMapNodes(myth: MythDefinition, rng?: RngState): MapNode[] {
  if (rng) {
    return buildProceduralMythMapNodes(myth, rng).nodes;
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
