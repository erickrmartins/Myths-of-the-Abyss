import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  resolveCharacterCombatAgility,
} from '../../core/combat/combatEngine';
import {
  canPlayCardWithEnergy,
  computeTotalEnemyThreat,
  previewCardDamageOnEnemy,
} from '../../core/combat/resolveCardValue';
import type { CombatCardInstance } from '../../core/types';
import { playCombatSfx, playUiSfx, type CombatSfxKind } from '../audio/soundEngine';
import { CardView } from '../components/CardView';
import { HexActionBtn, PileStackBtn } from '../components/DiegeticUi';
import { EnemyStageView, type FloatingPopup } from '../components/EnemyStageView';
import { EntityHealthBar } from '../components/EntityHealthBar';
import { AncestralKeyIcon, HUD_UI_ASSETS } from '../components/GameIcons';
import { ShadowLayeredSprite } from '../components/ShadowLayeredSprite';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';
import styles from './CombatScreen.module.css';

/**
 * 100vh Slay-the-Spire combat layout (>= 90% visual parity):
 * - Visible 3-plane myth backdrop behind free-standing A Sombra & Enemies.
 * - Borderless floating Enemy Intents + 4 corner targeting brackets.
 * - Segmented crimson targeting arrow on hovering single-target Attack cards.
 * - Energy Orb + physical Draw Stack bottom-left; Fan Hand bottom-center; Hex End Turn + Discard Stack bottom-right.
 */
export function CombatScreen() {
  const { state, catalogs, dispatch, openOverlay, activeOverlay } = useGame();
  const { viewportHeight, isCompactHeight, isTouchDevice } = useMobileEnvironment();
  const combat = state.activeCombat;
  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];

  const firstLiving = combat?.enemies.find((e) => e.hp > 0)?.instanceId;
  const [selectedEnemyId, setSelectedEnemyId] = useState<string | undefined>(
    firstLiving
  );
  const [previewCardId, setPreviewCardId] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');
  const handFanRef = useRef<HTMLDivElement>(null);
  const [handZoneWidth, setHandZoneWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? Math.max(320, window.innerWidth - 360) : 920
  );
  const [targetArc, setTargetArc] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [showKeyMenu, setShowKeyMenu] = useState(false);
  const [playerLunge, setPlayerLunge] = useState(false);
  const [playerHurt, setPlayerHurt] = useState(false);
  const [stageShake, setStageShake] = useState(false);
  const [hurtEnemyIds, setHurtEnemyIds] = useState<Record<string, boolean>>({});
  const [lungingEnemyIds, setLungingEnemyIds] = useState<Record<string, boolean>>({});
  const [playerPopups, setPlayerPopups] = useState<FloatingPopup[]>([]);
  const [enemyPopups, setEnemyPopups] = useState<Record<string, FloatingPopup[]>>({});

  const popupCounterRef = useRef(0);
  const ambushShownKeyRef = useRef<string | null>(null);
  const ambushLungeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playerLungeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visualResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearPopupsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const secondarySfxTimerRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const attackSfxHandledOnClickRef = useRef(false);
  const lastSubmittedEndTurnRef = useRef<number | null>(null);
  const pendingPlayedCardIdsRef = useRef<Set<string>>(new Set());
  const prevSnapshotRef = useRef<{
    hp: number;
    block: number;
    playerStatusesSum: number;
    enemies: Record<string, { hp: number; statusesSum: number }>;
    turn: number;
    outcome: string;
    handIds: string[];
  } | null>(null);

  useEffect(() => {
    return () => {
      if (ambushLungeTimerRef.current) clearTimeout(ambushLungeTimerRef.current);
      if (playerLungeTimerRef.current) clearTimeout(playerLungeTimerRef.current);
      if (visualResetTimerRef.current) clearTimeout(visualResetTimerRef.current);
      if (clearPopupsTimerRef.current) clearTimeout(clearPopupsTimerRef.current);
      secondarySfxTimerRef.current.forEach((id) => clearTimeout(id));
      secondarySfxTimerRef.current = [];
    };
  }, []);

  useEffect(() => {
    const el = handFanRef.current;
    if (!el || typeof window === 'undefined') {
      return;
    }
    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setHandZoneWidth(el.clientWidth);
      }
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [combat?.outcome]);

  useEffect(() => {
    if (!combat) {
      prevSnapshotRef.current = null;
      ambushShownKeyRef.current = null;
      attackSfxHandledOnClickRef.current = false;
      lastSubmittedEndTurnRef.current = null;
      pendingPlayedCardIdsRef.current.clear();
      setLungingEnemyIds({});
      setPreviewCardId(null);
      setSelectedCardId(null);
      return;
    }
    pendingPlayedCardIdsRef.current.clear();
    if (
      lastSubmittedEndTurnRef.current !== null &&
      lastSubmittedEndTurnRef.current !== combat.turn
    ) {
      lastSubmittedEndTurnRef.current = null;
    }
    if (selectedCardId && !combat.hand.some((c) => c.instanceId === selectedCardId)) {
      setSelectedCardId(null);
    }
    const stillAlive = combat.enemies.some(
      (e) => e.instanceId === selectedEnemyId && e.hp > 0
    );
    if (!stillAlive) {
      setSelectedEnemyId(combat.enemies.find((e) => e.hp > 0)?.instanceId);
    }
  }, [combat, selectedEnemyId, selectedCardId]);

  useEffect(() => {
    if (!combat) return;

    const nextEnemiesMap: Record<string, { hp: number; statusesSum: number }> = {};
    for (const e of combat.enemies) {
      const sum = e.statuses.BURN + e.statuses.POISON + e.statuses.WEAK + e.statuses.STRENGTH;
      nextEnemiesMap[e.instanceId] = { hp: e.hp, statusesSum: sum };
    }
    const playerStatusesSum =
      combat.playerStatuses.BURN +
      combat.playerStatuses.POISON +
      combat.playerStatuses.WEAK +
      combat.playerStatuses.STRENGTH;

    const ambushKey = `${state.currentNodeId}-${combat.enemies.map((e) => e.instanceId).join(',')}`;
    const hasAmbush =
      combat.turn === 1 &&
      Boolean(combat.openingAmbush) &&
      (combat.openingAmbush!.totalHpLost > 0 || playerStatusesSum > 0 || combat.outcome === 'DEFEAT');
    const hasOpeningStrike =
      combat.turn === 1 &&
      Boolean(combat.openingPlayerStrike) &&
      combat.openingPlayerStrike!.totalDamage > 0;

    if ((hasAmbush || hasOpeningStrike) && ambushShownKeyRef.current !== ambushKey) {
      ambushShownKeyRef.current = ambushKey;
      secondarySfxTimerRef.current.forEach((id) => clearTimeout(id));
      secondarySfxTimerRef.current = [];

      if (hasAmbush && combat.openingAmbush) {
        const ambushPopups: FloatingPopup[] = [];
        if (combat.openingAmbush.totalHpLost > 0) {
          ambushPopups.push({
            id: ++popupCounterRef.current,
            text: `-${combat.openingAmbush.totalHpLost} HP (Emboscada!)`,
            color: '#f2958b',
          });
        } else {
          ambushPopups.push({
            id: ++popupCounterRef.current,
            text: 'Emboscada!',
            color: '#d4ab73',
          });
        }
        setPlayerHurt(true);
        setStageShake(true);
        setPlayerPopups(ambushPopups);
        const attackersSet: Record<string, boolean> = {};
        combat.enemies.forEach((e) => {
          if (combat.openingAmbush?.attackers.includes(e.name)) {
            attackersSet[e.instanceId] = true;
          }
        });
        setLungingEnemyIds(attackersSet);
        if (combat.outcome !== 'DEFEAT') {
          playCombatSfx('HIT_PLAYER');
        }
      }

      if (hasOpeningStrike && combat.openingPlayerStrike) {
        const strikePopups: Record<string, FloatingPopup[]> = {};
        const struckEnemies: Record<string, boolean> = {};
        for (const [enemyId, dmg] of Object.entries(combat.openingPlayerStrike.enemyDamages)) {
          if (dmg > 0) {
            struckEnemies[enemyId] = true;
            strikePopups[enemyId] = [
              {
                id: ++popupCounterRef.current,
                text: `-${dmg} (Inicial)`,
                color: '#e6d1a4',
              },
            ];
          }
        }
        if (Object.keys(struckEnemies).length > 0) {
          setHurtEnemyIds(struckEnemies);
          setEnemyPopups(strikePopups);
          setStageShake(true);
          if (!hasAmbush && combat.outcome !== 'DEFEAT') {
            playCombatSfx('ATTACK');
          }
        }
      }

      if (combat.outcome !== 'DEFEAT' && combat.hand.length > 0) {
        secondarySfxTimerRef.current.push(setTimeout(() => playCombatSfx('DRAW_CARD'), 220));
      }
      if (ambushLungeTimerRef.current) clearTimeout(ambushLungeTimerRef.current);
      ambushLungeTimerRef.current = setTimeout(() => {
        setPlayerHurt(false);
        setHurtEnemyIds({});
        setStageShake(false);
        setLungingEnemyIds({});
      }, 360);
      if (clearPopupsTimerRef.current) clearTimeout(clearPopupsTimerRef.current);
      clearPopupsTimerRef.current = setTimeout(() => {
        setPlayerPopups([]);
        setEnemyPopups({});
      }, 1250);
      prevSnapshotRef.current = {
        hp: state.character.hp,
        block: combat.playerBlock,
        playerStatusesSum,
        enemies: nextEnemiesMap,
        turn: combat.turn,
        outcome: combat.outcome,
        handIds: combat.hand.map((c) => c.instanceId),
      };
      return;
    }

    const prev = prevSnapshotRef.current;
    if (prev) {
      const hpDiff = state.character.hp - prev.hp;
      const blockDiff = combat.playerBlock - prev.block;
      const playerStatusGain = playerStatusesSum - prev.playerStatusesSum;
      const nextPlayerPopups: FloatingPopup[] = [];
      const sfxQueue: CombatSfxKind[] = [];

      if (hpDiff < 0) {
        setPlayerHurt(true);
        setStageShake(true);
        nextPlayerPopups.push({
          id: ++popupCounterRef.current,
          text: `${hpDiff} HP`,
          color: '#f2958b',
        });
        sfxQueue.push('HIT_PLAYER');
      } else if (hpDiff > 0) {
        nextPlayerPopups.push({
          id: ++popupCounterRef.current,
          text: `+${hpDiff} HP`,
          color: '#9ea882',
        });
        sfxQueue.push('HEAL');
      }

      if (blockDiff > 0) {
        nextPlayerPopups.push({
          id: ++popupCounterRef.current,
          text: `+${blockDiff} Defesa`,
          color: '#9ab4b8',
        });
        sfxQueue.push('BLOCK');
      }

      if (playerStatusGain > 0 && hpDiff >= 0) {
        nextPlayerPopups.push({
          id: ++popupCounterRef.current,
          text: `+${playerStatusGain} Efeito`,
          color: '#d4ab73',
        });
        if (!sfxQueue.includes('STATUS')) sfxQueue.push('STATUS');
      }

      if (nextPlayerPopups.length > 0) {
        setPlayerPopups(nextPlayerPopups);
      }

      const newlyHurt: Record<string, boolean> = {};
      const newPopups: Record<string, FloatingPopup[]> = {};
      let anyEnemyDamaged = false;
      let anyEnemyDied = false;
      let anyStatusApplied = false;

      for (const e of combat.enemies) {
        const prevE = prev.enemies[e.instanceId];
        if (!prevE) continue;
        const dmgTaken = prevE.hp - e.hp;
        const statusGain = nextEnemiesMap[e.instanceId].statusesSum - prevE.statusesSum;
        const list: FloatingPopup[] = [];
        if (dmgTaken > 0) {
          newlyHurt[e.instanceId] = true;
          list.push({
            id: ++popupCounterRef.current,
            text: `-${dmgTaken}`,
            color: '#f2958b',
          });
          anyEnemyDamaged = true;
        }
        if (prevE.hp > 0 && e.hp <= 0) {
          anyEnemyDied = true;
        }
        if (statusGain > 0) {
          list.push({
            id: ++popupCounterRef.current,
            text: `+${statusGain} Efeito`,
            color: '#d4ab73',
          });
          anyStatusApplied = true;
        }
        if (list.length > 0) {
          newPopups[e.instanceId] = list;
        }
      }

      const consumedClickAttack = attackSfxHandledOnClickRef.current;
      attackSfxHandledOnClickRef.current = false;
      if (anyEnemyDamaged) {
        setHurtEnemyIds(newlyHurt);
        if (!consumedClickAttack) {
          sfxQueue.push('ATTACK');
        }
      }
      if (anyEnemyDied) {
        sfxQueue.push('ENEMY_DEATH');
      }
      if (anyStatusApplied) {
        sfxQueue.push('STATUS');
      }
      if (Object.keys(newPopups).length > 0) {
        setEnemyPopups((curr) => ({ ...curr, ...newPopups }));
      }

      const drewNewCards =
        combat.outcome === 'ONGOING' &&
        combat.hand.some((c) => !prev.handIds.includes(c.instanceId));
      if (drewNewCards) {
        sfxQueue.push('DRAW_CARD');
      }

      if (combat.turn > prev.turn && sfxQueue.length === 0) {
        sfxQueue.push('TURN_END');
      }

      if (combat.outcome !== prev.outcome) {
        if (combat.outcome === 'VICTORY') sfxQueue.push('VICTORY');
        if (combat.outcome === 'DEFEAT') sfxQueue.push('DEFEAT');
      }

      if (sfxQueue.length > 0) {
        secondarySfxTimerRef.current.forEach((id) => clearTimeout(id));
        secondarySfxTimerRef.current = [];
        const uniqueQueue = sfxQueue.filter((kind, index) => sfxQueue.indexOf(kind) === index);
        playCombatSfx(uniqueQueue[0]);
        uniqueQueue.slice(1, 3).forEach((queuedKind, idx) => {
          secondarySfxTimerRef.current.push(
            setTimeout(() => playCombatSfx(queuedKind), (idx + 1) * 125)
          );
        });
      }

      if (visualResetTimerRef.current) clearTimeout(visualResetTimerRef.current);
      visualResetTimerRef.current = setTimeout(() => {
        setPlayerHurt(false);
        setStageShake(false);
        setHurtEnemyIds({});
      }, 260);

      if (clearPopupsTimerRef.current) clearTimeout(clearPopupsTimerRef.current);
      clearPopupsTimerRef.current = setTimeout(() => {
        setPlayerPopups([]);
        setEnemyPopups({});
      }, 880);
    } else if (
      combat.outcome === 'ONGOING' &&
      combat.hand.length > 0 &&
      ambushShownKeyRef.current !== ambushKey
    ) {
      ambushShownKeyRef.current = ambushKey;
      playCombatSfx('DRAW_CARD');
    }

    prevSnapshotRef.current = {
      hp: state.character.hp,
      block: combat.playerBlock,
      playerStatusesSum,
      enemies: nextEnemiesMap,
      turn: combat.turn,
      outcome: combat.outcome,
      handIds: combat.hand.map((c) => c.instanceId),
    };
  }, [combat, state.character.hp, state.currentNodeId]);

  const handleEndTurn = useCallback(() => {
    const combat = latestCombatRef.current;
    if (
      !combat ||
      combat.outcome !== 'ONGOING' ||
      lastSubmittedEndTurnRef.current === combat.turn
    ) {
      return;
    }
    lastSubmittedEndTurnRef.current = combat.turn;
    setPreviewCardId(null);
    setSelectedCardId(null);
    setTargetArc(null);
    dispatch({ type: 'END_PLAYER_TURN', expectedTurn: combat.turn });
  }, [dispatch]);

  const handlePlayCard = useCallback(
    (cardInstance: CombatCardInstance) => {
      const combat = latestCombatRef.current;
      if (
        !combat ||
        combat.outcome !== 'ONGOING' ||
        lastSubmittedEndTurnRef.current === combat.turn ||
        pendingPlayedCardIdsRef.current.has(cardInstance.instanceId)
      ) {
        return;
      }
      pendingPlayedCardIdsRef.current.add(cardInstance.instanceId);
      setPreviewCardId(null);
      setSelectedCardId(null);
      setTargetArc(null);
      if (cardInstance.definition.type === 'ATTACK') {
        setPlayerLunge(true);
        if (playerLungeTimerRef.current) clearTimeout(playerLungeTimerRef.current);
        playerLungeTimerRef.current = setTimeout(() => setPlayerLunge(false), 200);
      }
      if (cardInstance.definition.effects.some((ef) => ef.type === 'DAMAGE')) {
        attackSfxHandledOnClickRef.current = true;
        playCombatSfx('ATTACK');
      }
      dispatch({
        type: 'PLAY_CARD',
        cardInstanceId: cardInstance.instanceId,
        targetEnemyInstanceId: latestSelectedEnemyIdRef.current,
      });
    },
    [dispatch]
  );

  const latestCombatRef = useRef(combat);
  latestCombatRef.current = combat;
  const latestSelectedEnemyIdRef = useRef(selectedEnemyId);
  latestSelectedEnemyIdRef.current = selectedEnemyId;

  useEffect(() => {
    if (!combat || combat.outcome !== 'ONGOING' || activeOverlay !== 'NONE' || showLog) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const activeCombat = latestCombatRef.current;
      if (
        !activeCombat ||
        activeCombat.outcome !== 'ONGOING' ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }
      const targetEl = event.target as HTMLElement | null;
      if (
        targetEl &&
        targetEl.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return;
      }

      if (event.key >= '0' && event.key <= '9') {
        const index = event.key === '0' ? 9 : Number(event.key) - 1;
        const card = activeCombat.hand[index];
        if (card && canPlayCardWithEnergy(card.definition, activeCombat.energy)) {
          event.preventDefault();
          handlePlayCard(card);
        }
        return;
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        const livingIds = activeCombat.enemies.filter((e) => e.hp > 0).map((e) => e.instanceId);
        if (livingIds.length <= 1) {
          return;
        }
        event.preventDefault();
        const currEnemy = latestSelectedEnemyIdRef.current;
        const currentIdx = currEnemy ? livingIds.indexOf(currEnemy) : 0;
        const baseIdx = currentIdx >= 0 ? currentIdx : 0;
        const step = event.key === 'ArrowRight' ? 1 : -1;
        const nextIdx = (baseIdx + step + livingIds.length) % livingIds.length;
        setSelectedEnemyId(livingIds[nextIdx]);
        return;
      }

      if (event.key === 'e' || event.key === 'E') {
        event.preventDefault();
        handleEndTurn();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [combat?.outcome, activeOverlay, showLog, handlePlayCard, handleEndTurn]);

  const effectivePlayerAgility = useMemo(
    () =>
      resolveCharacterCombatAgility(
        state.character,
        catalogs.divineElements,
        catalogs.mutations
      ),
    [state.character, catalogs.divineElements, catalogs.mutations]
  );

  const { livingEnemiesCount, highestLivingAgility } = useMemo(() => {
    if (!combat) return { livingEnemiesCount: 0, highestLivingAgility: 0 };
    let living = 0;
    let maxAgi = 0;
    for (const enemy of combat.enemies) {
      if (enemy.hp > 0) {
        living++;
        if (enemy.agility > maxAgi) maxAgi = enemy.agility;
      }
    }
    return { livingEnemiesCount: living, highestLivingAgility: maxAgi };
  }, [combat]);

  const { totalThreat, netHpLoss } = useMemo(
    () =>
      combat
        ? computeTotalEnemyThreat(combat.enemies, combat.playerBlock)
        : { totalThreat: 0, netHpLoss: 0 },
    [combat]
  );

  const showTargetArcForElement = useCallback(
    (cardEl: HTMLElement, enemyIdOverride?: string) => {
      const resolvedEnemyId = enemyIdOverride ?? latestSelectedEnemyIdRef.current;
      if (!resolvedEnemyId) {
        return;
      }
      const cardRect = cardEl.getBoundingClientRect();
      const enemyEl = document.querySelector(`[data-testid="enemy-${resolvedEnemyId}"]`);
      const enemyRect = enemyEl?.getBoundingClientRect();
      setTargetArc({
        x1: cardRect.left + cardRect.width / 2,
        y1: cardRect.top + 8,
        x2: enemyRect
          ? enemyRect.left + enemyRect.width * 0.35
          : window.innerWidth * 0.78,
        y2: enemyRect
          ? enemyRect.top + enemyRect.height * 0.45
          : window.innerHeight * 0.42,
      });
    },
    []
  );

  if (!combat) {
    return null;
  }

  const keyCharges = state.character.keyCharges ?? 1;
  const isDefeated = combat.outcome === 'DEFEAT';
  const anyPlayableCard =
    !isDefeated && combat.hand.some((card) => canPlayCardWithEnergy(card.definition, combat.energy));
  const midIndex = (combat.hand.length - 1) / 2;
  const handCount = combat.hand.length;
  const handScale = viewportHeight <= 375 ? 0.62 : isCompactHeight ? 0.67 : 1;
  const effectiveZoneWidth = handZoneWidth / handScale;
  const baseFanGap =
    handCount >= 6
      ? -Math.min(54, 18 + (handCount - 5) * 8)
      : handCount > 4
      ? -12
      : 4;
  const fitOverlap =
    handCount > 1
      ? Math.floor((effectiveZoneWidth - 28 - handCount * 172) / (handCount - 1))
      : baseFanGap;
  const fanOverlap =
    handCount > 1 ? Math.max(-112, Math.min(baseFanGap, fitOverlap)) : baseFanGap;

  const activePreviewCardId = previewCardId ?? selectedCardId;
  const previewCard = combat.hand.find(
    (c) => c.instanceId === activePreviewCardId && canPlayCardWithEnergy(c.definition, combat.energy)
  )?.definition;

  return (
    <main
      className={`${styles.combatRoot} ${stageShake ? styles.stageShake : ''}`}
      onClick={(e) => {
        if (selectedCardId && !(e.target as HTMLElement).closest('button')) {
          setSelectedCardId(null);
          setPreviewCardId(null);
          setTargetArc(null);
        }
      }}
      style={{
        backgroundImage: currentMyth
          ? `linear-gradient(rgba(5, 6, 8, 0.04), rgba(5, 6, 8, 0.12) 68%, rgba(5, 6, 8, 0.48) 100%), url(${currentMyth.backdropPath})`
          : undefined,
      }}
    >
      {/* Top Turn Meta, Agilidade Initiative, and Discrete Combat Log Trigger */}
      <div className={styles.topMetaBar}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="badge" data-testid="combat-turn">
            Turno {combat.turn}
          </span>
          <span
            className="badge"
            title="Quem tiver maior Agilidade age primeiro neste turno. Em caso de empate, A Sombra age primeiro."
            style={{
              color:
                combat.activeTurnOrder === 'PLAYER_FIRST'
                  ? 'var(--ancient-life)'
                  : '#f2958b',
              borderColor:
                combat.activeTurnOrder === 'PLAYER_FIRST'
                  ? 'rgba(164, 168, 120, 0.45)'
                  : 'rgba(184, 79, 67, 0.55)',
            }}
            data-testid="turn-order-badge"
          >
            Iniciativa T{combat.turn} (AGI {effectivePlayerAgility} vs {highestLivingAgility}):{' '}
            {combat.activeTurnOrder === 'PLAYER_FIRST'
              ? 'A Sombra age primeiro'
              : 'Inimigo age primeiro'}
          </span>
          {combat.forceNextTurnPlayerFirst && (
            <span
              className="badge"
              data-testid="key-rift-active-badge"
              style={{
                color: '#e6d1a4',
                borderColor: 'rgba(158, 125, 74, 0.72)',
                background: 'rgba(20, 16, 10, 0.88)',
              }}
              title="Fenda do Portal ativa: A Sombra garante iniciativa no próximo turno."
            >
              Fenda: Iniciativa Próximo Turno
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn-secondary"
          style={{ padding: '3px 10px', fontSize: '0.76rem' }}
          onClick={() => {
            playUiSfx('CLICK');
            setShowLog((prev) => !prev);
          }}
          data-testid="toggle-combat-log-btn"
        >
          Registro ({combat.log.length})
        </button>
      </div>

      {combat.turn === 1 &&
        combat.openingAmbush &&
        combat.openingAmbush.attackers.length > 0 && (
          <div className={styles.ambushBanner} data-testid="opening-ambush-banner">
            {isDefeated ? 'Emboscada fatal: ' : 'Emboscada inicial: '}
            {combat.openingAmbush.attackers.join(', ')} (Agilidade inimiga{' '}
            {combat.openingAmbush.highestEnemyAgility} &gt; Sombra{' '}
            {combat.openingAmbush.playerAgility}) agiu primeiro no Turno 1 (
            {combat.openingAmbush.totalHpLost > 0
              ? `-${combat.openingAmbush.totalHpLost} HP`
              : 'sem perda direta de HP'}
            ).
          </div>
        )}

      {combat.turn === 1 &&
        combat.openingPlayerStrike &&
        combat.openingPlayerStrike.totalDamage > 0 && (
          <div
            className={styles.ambushBanner}
            data-testid="opening-player-strike-banner"
            style={{
              borderColor: 'rgba(158, 125, 74, 0.58)',
              background: 'rgba(22, 18, 12, 0.88)',
              color: '#e6d1a4',
            }}
          >
            Ataque inicial (Relíquia):{' '}
            {combat.openingPlayerStrike.sources.length > 0
              ? combat.openingPlayerStrike.sources.join(' ')
              : `-${combat.openingPlayerStrike.totalDamage} HP aplicados aos inimigos antes do Turno 1.`}
          </div>
        )}

      {combat.turn === 1 &&
        (() => {
          const escortLog = combat.log.find((entry) =>
            entry.includes('guardam a passagem')
          );
          if (!escortLog) return null;
          return (
            <div
              className={styles.ambushBanner}
              data-testid="boss-escort-banner"
              style={{
                borderColor: 'rgba(158, 125, 74, 0.55)',
                color: '#d4ab73',
              }}
            >
              O domínio sente sua passagem apressada: {escortLog}
            </div>
          );
        })()}

      {showLog && (
        <div className={styles.logPopover}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <strong style={{ fontSize: '0.85rem', color: 'var(--accent-amber)' }}>
              Registro de Combate
            </strong>
            <button
              type="button"
              style={{ padding: '1px 6px', fontSize: '0.75rem' }}
              onClick={() => setShowLog(false)}
            >
              ×
            </button>
          </div>
          <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.78rem', color: 'var(--text-bone)' }}>
            {combat.log.slice(-10).map((line, i) => (
              <li key={i} style={{ marginBottom: 3 }}>
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Segmented Crimson Targeting Chevron Arc sprouting from hovered card to active enemy */}
      {targetArc && (
        <div className={styles.targetingOverlay} aria-hidden="true">
          {(() => {
            const p0x = targetArc.x1;
            const p0y = targetArc.y1;
            const p1x = (targetArc.x1 + targetArc.x2) / 2;
            const p1y = Math.min(targetArc.y1, targetArc.y2) - 110;
            const p2x = targetArc.x2;
            const p2y = targetArc.y2;

            const evalPoint = (t: number) => {
              const mt = 1 - t;
              const x = mt * mt * p0x + 2 * mt * t * p1x + t * t * p2x;
              const y = mt * mt * p0y + 2 * mt * t * p1y + t * t * p2y;
              const dx = 2 * mt * (p1x - p0x) + 2 * t * (p2x - p1x);
              const dy = 2 * mt * (p1y - p0y) + 2 * t * (p2y - p1y);
              const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
              return { x, y, deg };
            };

            const segments = [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84].map((t) =>
              evalPoint(t)
            );
            const tip = evalPoint(0.97);

            return (
              <>
                {segments.map((pt, i) => (
                  <img
                    key={i}
                    src={HUD_UI_ASSETS.targetArrowSegment}
                    alt=""
                    decoding="async"
                    style={{
                      position: 'absolute',
                      left: pt.x - 12,
                      top: pt.y - 12,
                      width: 24,
                      height: 24,
                      objectFit: 'contain',
                      transform: `rotate(${pt.deg}deg)`,
                      pointerEvents: 'none',
                    }}
                  />
                ))}
                <img
                  src={HUD_UI_ASSETS.targetArrowHead}
                  alt=""
                  decoding="async"
                  style={{
                    position: 'absolute',
                    left: tip.x - 19,
                    top: tip.y - 19,
                    width: 38,
                    height: 38,
                    objectFit: 'contain',
                    transform: `rotate(${tip.deg}deg)`,
                    pointerEvents: 'none',
                  }}
                />
              </>
            );
          })()}
        </div>
      )}

      {/* 3-Plane Battlefield: A Sombra (left) vs Enemies (right) */}
      <section className={styles.stageArea}>
        <div className={styles.playerColumn}>
          <div
            className={`${styles.playerSpriteWrap} ${
              playerLunge ? styles.playerLunge : ''
            } ${playerHurt ? styles.playerHurt : ''}`}
          >
            {playerPopups.length > 0 && (
              <div className={styles.popupStack}>
                {playerPopups.map((popup) => (
                  <span
                    key={popup.id}
                    className={styles.floatingPopup}
                    style={{ color: popup.color }}
                  >
                    {popup.text}
                  </span>
                ))}
              </div>
            )}
            <ShadowLayeredSprite
              baseSpritePath={catalogs.races[state.character.raceId].baseSpritePath}
              wispFramePaths={catalogs.races[state.character.raceId].shadowWispFrames}
              equippedDivineIds={state.character.divineElementIds}
              divineCatalog={catalogs.divineElements}
              size={isCompactHeight ? 104 : 200}
              className="shadow-idle"
            />
          </div>

          <div
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: isCompactHeight ? '0.72rem' : '0.86rem',
              fontWeight: 700,
              color: '#b2b8ba',
              textShadow: '0 2px 4px rgba(0, 0, 0, 0.95)',
            }}
          >
            A Sombra{' '}
            <span style={{ fontSize: isCompactHeight ? '0.64rem' : '0.72rem', color: 'var(--text-bone)', fontWeight: 600 }}>
              (AGI {effectivePlayerAgility})
            </span>
          </div>

          <EntityHealthBar
            hp={state.character.hp}
            maxHp={state.character.maxHp}
            block={combat.playerBlock}
            statuses={combat.playerStatuses}
            width={isCompactHeight ? 136 : 196}
            compactHeight={isCompactHeight}
            testId="player-stage-hp"
            belowStatusesSlot={
              <>
                {totalThreat > 0 && !isDefeated && (
                  <div
                    data-testid="incoming-threat-preview"
                    style={{
                      padding: isCompactHeight ? '1px 6px' : '2px 8px',
                      borderRadius: 3,
                      fontSize: isCompactHeight ? '0.6rem' : '0.72rem',
                      fontWeight: 700,
                      background: 'rgba(10, 12, 15, 0.88)',
                      border:
                        netHpLoss >= state.character.hp
                          ? '1px solid #cf746d'
                          : netHpLoss > 0
                          ? '1px solid rgba(163, 73, 66, 0.5)'
                          : '1px solid rgba(118, 145, 148, 0.45)',
                      color:
                        netHpLoss >= state.character.hp
                          ? '#f2958b'
                          : netHpLoss > 0
                          ? '#d99891'
                          : '#9ab4b8',
                    }}
                    title={`Soma dos ataques inimigos neste turno (${totalThreat}) após sua Defesa (${combat.playerBlock}).`}
                  >
                    Ameaça: {totalThreat}
                    {combat.playerBlock > 0
                      ? netHpLoss > 0
                        ? ` (→ -${netHpLoss} HP)`
                        : ' (Defendido)'
                      : ''}
                    {netHpLoss >= state.character.hp ? ' • Letal' : ''}
                  </div>
                )}

                {combat.activePowers && combat.activePowers.length > 0 && (
                  <div
                    data-testid="active-powers-tray"
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'center',
                      gap: 4,
                      maxWidth: isCompactHeight ? 196 : 236,
                    }}
                  >
                    {combat.activePowers.map((power) => (
                      <span
                        key={power.instanceId}
                        className="badge"
                        data-testid={`active-power-${power.definition.id}`}
                        title={power.definition.description}
                        style={{
                          fontSize: isCompactHeight ? '0.58rem' : '0.66rem',
                          padding: '2px 6px',
                          color: '#e6d1a4',
                          borderColor: 'rgba(158, 125, 74, 0.58)',
                          background: 'rgba(12, 11, 9, 0.88)',
                          textAlign: 'left',
                          whiteSpace: 'normal',
                        }}
                      >
                        ◈ {power.definition.name}:{' '}
                        {power.definition.description.split('Poder: ')[1] ?? power.definition.description}
                      </span>
                    ))}
                  </div>
                )}
              </>
            }
          />
        </div>

        <div className={styles.enemiesRow}>
          {combat.enemies.map((enemy) => {
            const dmgPreview = previewCard
              ? previewCardDamageOnEnemy(
                  previewCard,
                  enemy,
                  enemy.instanceId === selectedEnemyId,
                  state.character.stats,
                  combat.playerStatuses,
                  combat.energy
                )
              : null;
            return (
              <EnemyStageView
                key={enemy.instanceId}
                enemy={enemy}
                selected={enemy.instanceId === selectedEnemyId}
                showTargetHint={livingEnemiesCount > 1}
                compact={combat.enemies.length >= 3}
                compactHeight={isCompactHeight}
                hurt={Boolean(hurtEnemyIds[enemy.instanceId])}
                lunging={Boolean(lungingEnemyIds[enemy.instanceId])}
                popups={enemyPopups[enemy.instanceId]}
                damagePreview={dmgPreview}
                onSelect={() => {
                  setSelectedEnemyId(enemy.instanceId);
                  if (selectedCardId) {
                    const selectedInst = combat.hand.find(
                      (c) => c.instanceId === selectedCardId
                    );
                    const selectedCardEl = handFanRef.current?.querySelector(
                      `[data-card-instance="${selectedCardId}"]`
                    ) as HTMLElement | null;
                    if (
                      selectedInst &&
                      selectedInst.definition.effects.some((ef) => ef.target === 'ENEMY') &&
                      selectedCardEl
                    ) {
                      showTargetArcForElement(selectedCardEl, enemy.instanceId);
                    }
                  }
                }}
              />
            );
          })}
        </div>
      </section>

      {/* Bottom Tactical Zone: Energy Orb + Draw Stack | Fanned Hand | Hex End Turn + Discard Stack */}
      <section className={styles.bottomDock}>
        <div className={styles.cornerControls}>
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {showKeyMenu && keyCharges > 0 && !isDefeated && (
              <div
                data-testid="ancestral-key-menu"
                style={{
                  position: 'absolute',
                  bottom: 'calc(100% + 8px)',
                  left: 0,
                  width: 248,
                  padding: '10px',
                  borderRadius: 4,
                  background: 'rgba(10, 12, 15, 0.97)',
                  border: '1px solid rgba(158, 125, 74, 0.72)',
                  boxShadow: '0 10px 26px rgba(0, 0, 0, 0.95)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  zIndex: 30,
                }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#e6d1a4',
                  }}
                >
                  Chave Ancestral ({keyCharges}/1)
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  data-testid="key-seal-btn"
                  style={{
                    padding: '6px 8px',
                    fontSize: '0.74rem',
                    textAlign: 'left',
                    lineHeight: 1.3,
                  }}
                  onClick={() => {
                    playCombatSfx('STATUS');
                    playCombatSfx('BLOCK');
                    dispatch({ type: 'USE_ANCESTRAL_KEY', mode: 'SEAL' });
                    setShowKeyMenu(false);
                  }}
                >
                  <strong>Selo de Limiar</strong> — Limpa 2 debuffs, +6 Defesa e compra 2 cartas.
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  data-testid="key-rift-btn"
                  style={{
                    padding: '6px 8px',
                    fontSize: '0.74rem',
                    textAlign: 'left',
                    lineHeight: 1.3,
                  }}
                  onClick={() => {
                    playCombatSfx('STATUS');
                    dispatch({ type: 'USE_ANCESTRAL_KEY', mode: 'RIFT' });
                    setShowKeyMenu(false);
                  }}
                >
                  <strong>Fenda do Portal</strong> — +2 Força no combate e garante iniciativa no próximo turno.
                </button>
              </div>
            )}
            <button
              type="button"
              className="btn-secondary"
              disabled={isDefeated || keyCharges <= 0}
              data-testid="ancestral-key-btn"
              onClick={() => {
                playUiSfx('CLICK');
                setShowKeyMenu((prev) => !prev);
              }}
              title={
                keyCharges > 0
                  ? 'Girar a Chave Ancestral (custo 0 de Energia, 1 uso por Mito)'
                  : 'Chave Ancestral sem carga neste Mito'
              }
              style={{
                padding: isCompactHeight ? '2px 6px' : '4px 9px',
                fontSize: isCompactHeight ? '0.66rem' : '0.72rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                color: keyCharges > 0 ? '#e6d1a4' : '#6c7377',
                borderColor:
                  keyCharges > 0 ? 'rgba(158, 125, 74, 0.72)' : 'rgba(137, 143, 146, 0.25)',
                background: 'rgba(12, 11, 9, 0.9)',
                opacity: keyCharges > 0 ? 1 : 0.55,
              }}
            >
              <AncestralKeyIcon size={isCompactHeight ? 13 : 15} color={keyCharges > 0 ? '#9e7d4a' : '#6c7377'} />
              Chave ({keyCharges}/1)
            </button>
          </div>

          <div className={isCompactHeight ? styles.cornerPairRow : styles.cornerControls}>
            <div
              className={styles.energyOrb}
              data-testid="combat-energy"
              title={`Energia disponível neste turno (${combat.energy}/${combat.maxEnergy})`}
            >
              <img
                src={HUD_UI_ASSETS.energyOrb}
                alt=""
                aria-hidden="true"
                className={styles.energyOrbImg}
              />
              <span className={styles.energyValue}>
                {combat.energy}/{combat.maxEnergy}
              </span>
            </div>

            <PileStackBtn
              kind="DRAW"
              count={combat.drawPile.length}
              onClick={() => openOverlay('DRAW')}
              testId="draw-pile-btn"
              title={`Pilha de Compra (${combat.drawPile.length} cartas)`}
            />
          </div>
        </div>

        <div
          className={styles.handZone}
          style={{ '--hand-scale': handScale } as React.CSSProperties}
        >
          {isDefeated ? (
            <div className={styles.defeatOverlayDock} data-testid="combat-defeat-panel">
              <strong style={{ color: '#f2958b', fontSize: '0.96rem', letterSpacing: '0.04em' }}>
                A Sombra sucumbiu antes de poder agir
              </strong>
              <span style={{ color: 'var(--text-bone)', fontSize: '0.8rem' }}>
                Consulte o Registro acima para revisar o ataque inicial ou prossiga para o resumo da jornada.
              </span>
              <button
                type="button"
                className="btn-danger"
                onClick={() => dispatch({ type: 'ACKNOWLEDGE_COMBAT_DEFEAT' })}
                data-testid="confirm-combat-defeat-btn"
              >
                Fim da Jornada
              </button>
            </div>
          ) : (
            <>
              <div ref={handFanRef} className={styles.handFanWrap}>
                <div
                  className={styles.handFan}
                  style={{ '--hand-overlap': `${fanOverlap}px` } as React.CSSProperties}
                >
                  {combat.hand.map((cardInstance, idx) => (
                    <CombatHandCard
                      key={cardInstance.instanceId}
                      cardInstance={cardInstance}
                      idx={idx}
                      midIndex={midIndex}
                      handLength={combat.hand.length}
                      energy={combat.energy}
                      stats={state.character.stats}
                      statuses={combat.playerStatuses}
                      selectedCardId={selectedCardId}
                      isTouchDevice={isTouchDevice}
                      lastPointerTypeRef={lastPointerTypeRef}
                      setPreviewCardId={setPreviewCardId}
                      setSelectedCardId={setSelectedCardId}
                      setTargetArc={setTargetArc}
                      showTargetArcForElement={showTargetArcForElement}
                      onPlayCard={handlePlayCard}
                    />
                  ))}
                </div>
              </div>
              <span
                style={{
                  fontSize: isCompactHeight ? '0.66rem' : '0.72rem',
                  color: selectedCardId ? '#e6d1a4' : 'var(--muted-moss)',
                  letterSpacing: '0.04em',
                }}
              >
                Mão: {combat.hand.length}/10
                {combat.exhaustPile.length > 0
                  ? ` • Exauridas: ${combat.exhaustPile.length}`
                  : ''}
                {(combat.activePowers?.length ?? 0) > 0
                  ? ` • Poderes: ${combat.activePowers!.length}`
                  : ''}
                {isTouchDevice
                  ? selectedCardId
                    ? ' • Toque novamente na carta para jogar'
                    : ' • Toque na carta para prévia · 2× para jogar'
                  : (
                    <>
                      {' • [1–0] Carta'}
                      {livingEnemiesCount > 1 ? ' · [←/→] Alvo' : ''}
                      {' · [E] Fim'}
                    </>
                  )}
              </span>
            </>
          )}
        </div>

        <div className={styles.cornerControls}>
          <HexActionBtn
            label="Encerrar Turno"
            highlighted={!anyPlayableCard && !isDefeated}
            disabled={isDefeated}
            onClick={handleEndTurn}
            testId="end-turn-btn"
          />

          <PileStackBtn
            kind="DISCARD"
            count={combat.discardPile.length}
            onClick={() => {
              playUiSfx('CLICK');
              openOverlay('DISCARD');
            }}
            testId="discard-pile-btn"
            title={`Pilha de Descarte (${combat.discardPile.length} cartas)`}
          />
        </div>
      </section>
    </main>
  );
}

interface CombatHandCardProps {
  cardInstance: CombatCardInstance;
  idx: number;
  midIndex: number;
  handLength: number;
  energy: number;
  stats: import('../../core/types').Stats;
  statuses: Record<import('../../core/types').StatusId, number>;
  selectedCardId: string | null;
  isTouchDevice: boolean;
  lastPointerTypeRef: React.MutableRefObject<string>;
  setPreviewCardId: React.Dispatch<React.SetStateAction<string | null>>;
  setSelectedCardId: React.Dispatch<React.SetStateAction<string | null>>;
  setTargetArc: React.Dispatch<
    React.SetStateAction<{ x1: number; y1: number; x2: number; y2: number } | null>
  >;
  showTargetArcForElement: (cardEl: HTMLElement, enemyIdOverride?: string) => void;
  onPlayCard: (cardInstance: CombatCardInstance) => void;
}

const CombatHandCard = memo(function CombatHandCard({
  cardInstance,
  idx,
  midIndex,
  handLength,
  energy,
  stats,
  statuses,
  selectedCardId,
  isTouchDevice,
  lastPointerTypeRef,
  setPreviewCardId,
  setSelectedCardId,
  setTargetArc,
  showTargetArcForElement,
  onPlayCard,
}: CombatHandCardProps) {
  const canPlay = canPlayCardWithEnergy(cardInstance.definition, energy);
  const targetsEnemy = useMemo(
    () => cardInstance.definition.effects.some((ef) => ef.target === 'ENEMY'),
    [cardInstance.definition.effects]
  );
  const isTouchSelected = selectedCardId === cardInstance.instanceId;

  const cardStyle = useMemo(() => {
    const offset = idx - midIndex;
    const angle = handLength > 2 ? offset * 2.2 : 0;
    const arcDrop = Math.abs(offset) * Math.abs(offset) * 1.4;
    return {
      '--arc-y': `${arcDrop}px`,
      '--arc-deg': `${angle}deg`,
      zIndex: isTouchSelected ? 42 : idx + 1,
    } as React.CSSProperties;
  }, [idx, midIndex, handLength, isTouchSelected]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      lastPointerTypeRef.current = e.pointerType || 'mouse';
    },
    [lastPointerTypeRef]
  );

  const handleEnterOrFocus = useCallback(
    (e: React.MouseEvent<HTMLButtonElement> | React.FocusEvent<HTMLButtonElement>) => {
      if (canPlay) {
        setPreviewCardId(cardInstance.instanceId);
        if (targetsEnemy) {
          showTargetArcForElement(e.currentTarget);
        }
      }
    },
    [canPlay, targetsEnemy, cardInstance.instanceId, setPreviewCardId, showTargetArcForElement]
  );

  const handleLeaveOrBlur = useCallback(() => {
    setPreviewCardId((curr) => (curr === cardInstance.instanceId ? null : curr));
    if (!selectedCardId) {
      setTargetArc(null);
    }
  }, [cardInstance.instanceId, selectedCardId, setPreviewCardId, setTargetArc]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const isTouchTap =
        lastPointerTypeRef.current === 'touch' ||
        (lastPointerTypeRef.current === '' && isTouchDevice);
      if (isTouchTap && selectedCardId !== cardInstance.instanceId) {
        if (canPlay) {
          setSelectedCardId(cardInstance.instanceId);
          setPreviewCardId(cardInstance.instanceId);
          playUiSfx('CARD_HOVER');
          if (targetsEnemy) {
            showTargetArcForElement(e.currentTarget);
          } else {
            setTargetArc(null);
          }
        }
        return;
      }
      onPlayCard(cardInstance);
    },
    [
      lastPointerTypeRef,
      isTouchDevice,
      selectedCardId,
      cardInstance,
      canPlay,
      targetsEnemy,
      setSelectedCardId,
      setPreviewCardId,
      showTargetArcForElement,
      setTargetArc,
      onPlayCard,
    ]
  );

  return (
    <CardView
      card={cardInstance.definition}
      stats={stats}
      statuses={statuses}
      availableEnergy={energy}
      disabled={!canPlay}
      playable={canPlay}
      selected={isTouchSelected}
      dataCardInstance={cardInstance.instanceId}
      style={cardStyle}
      onPointerDown={handlePointerDown}
      onMouseEnter={handleEnterOrFocus}
      onMouseLeave={handleLeaveOrBlur}
      onFocus={handleEnterOrFocus}
      onBlur={handleLeaveOrBlur}
      onClick={handleClick}
    />
  );
});
