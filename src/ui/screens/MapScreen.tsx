import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  canSelectMapNode,
  hasAvailableMapBypass,
  previewMapNodeEncounter,
  resolveMinBattlesForPureBoss,
} from '../../core/map/mapEngine';
import type { MapNode } from '../../core/types';
import { playUiSfx } from '../audio/soundEngine';
import { HUD_UI_ASSETS } from '../components/GameIcons';
import { MapNodeView } from '../components/MapNodeView';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';
import { hasRevealedMyth, markRevealedMyth } from '../state/revealedMyths';
import styles from './MapScreen.module.css';

const MythRouletteOverlay = lazy(() =>
  import('../components/MythRouletteOverlay').then((m) => ({
    default: m.MythRouletteOverlay,
  }))
);

interface MapParchmentContentProps {
  readOnly?: boolean;
}

const LANE_Y: Record<number, number> = {
  0: 17,
  1: 50,
  2: 83,
};

const COMPACT_LANE_Y: Record<number, number> = {
  0: 21,
  1: 50,
  2: 77,
};

function getNodeCoord(node: MapNode, compactHeight: boolean): { x: number; y: number } {
  const lane = node.lane ?? 1;
  const x = 6 + (node.hexNumber - 1) * 9.65;
  const laneTable = compactHeight ? COMPACT_LANE_Y : LANE_Y;
  return { x, y: laneTable[lane] ?? 50 };
}

/**
 * Shared parchment route map reused by MapScreen and MAP_PEEK modal.
 */
export const MapParchmentContent = memo(function MapParchmentContent({
  readOnly = false,
}: MapParchmentContentProps) {
  const { state, catalogs, dispatch } = useGame();
  const { isCompactHeight } = useMobileEnvironment();
  const [bypassMode, setBypassMode] = useState(false);
  const [inspectedNode, setInspectedNode] = useState<MapNode | null>(null);

  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const bypassAvailable = !readOnly && hasAvailableMapBypass(state.character);
  const effectiveBypass = bypassMode && bypassAvailable;
  const activeNarrative = useMemo(
    () =>
      inspectedNode?.narrativeText ??
      state.currentMapNodes.find((n) => n.unlocked && !n.completed && n.narrativeText)
        ?.narrativeText ??
      currentMyth?.description,
    [inspectedNode, state.currentMapNodes, currentMyth]
  );

  const { coordByNodeId, nodeById, previewByNodeId, canBypassByNodeId } = useMemo(() => {
    const coords = new Map<string, { x: number; y: number }>();
    const byId = new Map<string, MapNode>();
    const previews = new Map<string, ReturnType<typeof previewMapNodeEncounter>>();
    const bypasses = new Map<string, boolean>();
    for (const node of state.currentMapNodes) {
      coords.set(node.id, getNodeCoord(node, isCompactHeight));
      byId.set(node.id, node);
      previews.set(node.id, previewMapNodeEncounter(node, state, catalogs));
      bypasses.set(
        node.id,
        canSelectMapNode(state.currentMapNodes, node.id, state.character, true)
      );
    }
    return {
      coordByNodeId: coords,
      nodeById: byId,
      previewByNodeId: previews,
      canBypassByNodeId: bypasses,
    };
  }, [
    state.currentMapNodes,
    state.character,
    state.battlesInCurrentMyth,
    state.challengePactIds,
    catalogs,
    isCompactHeight,
  ]);

  const handleSelectNode = useCallback(
    (nodeId: string, useBypass: boolean) => {
      playUiSfx('CLICK');
      setBypassMode(false);
      dispatch({
        type: 'SELECT_MAP_NODE',
        nodeId,
        useBypass,
      });
    },
    [dispatch]
  );

  const minBattlesRequired = useMemo(
    () => resolveMinBattlesForPureBoss(state.challengePactIds, catalogs),
    [state.challengePactIds, catalogs]
  );

  return (
    <div className={styles.parchmentColumn}>
      <div className={styles.parchmentScroll}>
        <img
          src={HUD_UI_ASSETS.mapParchment}
          alt=""
          aria-hidden="true"
          decoding="async"
          className={styles.scrollBackdrop}
        />
        <div className={styles.scrollHeader}>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: isCompactHeight ? '0.82rem' : '1rem',
                whiteSpace: isCompactHeight ? 'nowrap' : undefined,
                overflow: isCompactHeight ? 'hidden' : undefined,
                textOverflow: isCompactHeight ? 'ellipsis' : undefined,
              }}
            >
              {currentMyth?.name}
              {isCompactHeight && currentMyth?.culture ? (
                <span style={{ fontWeight: 500, fontSize: '0.68rem', opacity: 0.78, marginLeft: 8 }}>
                  • {currentMyth.culture}
                </span>
              ) : null}
            </div>
            {!isCompactHeight && (
              <div style={{ fontSize: '0.76rem', opacity: 0.85 }}>{currentMyth?.culture}</div>
            )}
            {activeNarrative && (
              <div
                data-testid={readOnly ? undefined : 'map-narrative-whisper'}
                style={{
                  fontSize: isCompactHeight ? '0.66rem' : '0.74rem',
                  fontStyle: 'italic',
                  color: 'var(--text-bone)',
                  opacity: 0.9,
                  marginTop: isCompactHeight ? 0 : 2,
                  maxWidth: isCompactHeight ? 360 : 540,
                  whiteSpace: isCompactHeight ? 'nowrap' : undefined,
                  overflow: isCompactHeight ? 'hidden' : undefined,
                  textOverflow: isCompactHeight ? 'ellipsis' : undefined,
                }}
              >
                {activeNarrative}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: isCompactHeight ? 1 : 4, flexShrink: 0 }}>
            <span
              style={{
                fontSize: isCompactHeight ? '0.7rem' : '0.78rem',
                fontWeight: 700,
                color:
                  state.battlesInCurrentMyth >= minBattlesRequired
                    ? 'var(--ancient-life)'
                    : '#d4ab73',
              }}
              title={
                state.battlesInCurrentMyth < minBattlesRequired
                  ? `Chegar ao Chefe com menos de ${minBattlesRequired} batalhas invoca 1 Elite e 1 Básico como guardas!`
                  : `Requisito de ${minBattlesRequired} batalhas cumprido: o Chefe lutará sozinho.`
              }
              data-testid={readOnly ? undefined : 'myth-battles-counter'}
            >
              Batalhas: {state.battlesInCurrentMyth}/{minBattlesRequired} mín.
            </span>
            {state.battlesInCurrentMyth < minBattlesRequired && (
              <span
                style={{ fontSize: isCompactHeight ? '0.64rem' : '0.72rem', color: '#d4ab73', opacity: 0.92 }}
                data-testid={readOnly ? undefined : 'boss-escort-warning'}
              >
                ⚠ &lt; {minBattlesRequired} batalhas: o Chefe virá escoltado (1 Elite + 1 Básico)
              </span>
            )}

            {bypassAvailable && (
              <button
                type="button"
                className={effectiveBypass ? 'btn-primary' : 'btn-secondary'}
                style={{ padding: '3px 9px', fontSize: '0.74rem' }}
                onClick={() => {
                  playUiSfx('CLICK');
                  setBypassMode((prev) => !prev);
                }}
                data-testid="toggle-bypass-btn"
              >
                {effectiveBypass ? 'Atalho Ativo (Escolha Hex)' : 'Usar Relíquia de Atalho'}
              </button>
            )}
          </div>
        </div>

        <div className={styles.scrollViewport}>
          <div className={styles.scrollCanvas}>
            {/* Faint edge parchment sketches + SVG dashed trail from nextNodeIds[] */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
              }}
              aria-hidden="true"
            >
              {state.currentMapNodes.map((node) => {
                const from = coordByNodeId.get(node.id);
                if (!from) return null;
                return node.nextNodeIds.map((nextId) => {
                  const to = coordByNodeId.get(nextId);
                  if (!to) return null;
                  const toNode = nodeById.get(nextId);
                  const isActiveRoute = Boolean(
                    node.completed && toNode && toNode.unlocked && !toNode.completed
                  );
                  return (
                    <line
                      key={`${node.id}->${nextId}`}
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke={isActiveRoute ? '#f5f2e8' : '#181c20'}
                      strokeWidth={isActiveRoute ? '1.05' : '0.72'}
                      strokeDasharray={isActiveRoute ? undefined : '1.8 1.4'}
                      opacity={isActiveRoute ? 0.96 : node.completed ? 0.86 : 0.62}
                    />
                  );
                });
              })}
            </svg>

            {state.currentMapNodes.map((node) => {
              const pos = coordByNodeId.get(node.id) ?? { x: 50, y: 50 };
              const allowBypass = Boolean(canBypassByNodeId.get(node.id));
              const encounterPreview = previewByNodeId.get(node.id);

              return (
                <div
                  key={node.id}
                  style={{
                    position: 'absolute',
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    transform: isCompactHeight
                      ? 'translate(-50%, -50%) scale(0.76)'
                      : 'translate(-50%, -50%)',
                    zIndex: 2,
                  }}
                >
                  <MapNodeView
                    node={node}
                    bypassActive={effectiveBypass}
                    canBypassToNode={allowBypass}
                    encounterPreview={encounterPreview}
                    readOnly={readOnly}
                    onInspect={setInspectedNode}
                    onSelect={handleSelectNode}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
});

/**
 * Full-screen parchment journey view ascending toward Hex 10 Boss over Myth backdrop.
 */
export function MapScreen() {
  const { state, catalogs } = useGame();
  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const revealKey = currentMyth
    ? `${state.seed}:${state.currentMythIndex}:${currentMyth.id}`
    : '';
  const isFreshMyth =
    state.currentMapNodes.length > 0 &&
    state.currentMapNodes.every((n) => !n.completed);

  const [showRoulette, setShowRoulette] = useState(
    () => Boolean(currentMyth && isFreshMyth && !hasRevealedMyth(revealKey))
  );

  useEffect(() => {
    if (currentMyth && isFreshMyth && !hasRevealedMyth(revealKey)) {
      setShowRoulette(true);
    }
  }, [currentMyth, isFreshMyth, revealKey]);

  // Preload myth backdrop + upcoming enemy sprites for hitch-free combat transitions
  useEffect(() => {
    if (!currentMyth || typeof Image === 'undefined') return;
    const urls = new Set<string>([currentMyth.backdropPath]);
    for (const id of [
      ...currentMyth.basicEnemyIds,
      ...currentMyth.eliteEnemyIds,
      currentMyth.bossEnemyId,
    ]) {
      const sp = catalogs.enemies[id]?.spritePath;
      if (sp) urls.add(sp);
    }
    const imgs = [...urls].map((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      return img;
    });
    return () => {
      imgs.length = 0;
    };
  }, [currentMyth, catalogs.enemies]);

  const categoryPool = useMemo(
    () =>
      currentMyth
        ? Object.values(catalogs.myths).filter((m) => m.category === currentMyth.category)
        : [],
    [currentMyth, catalogs.myths]
  );

  const handleCloseRoulette = useCallback(() => {
    if (revealKey) markRevealedMyth(revealKey);
    setShowRoulette(false);
  }, [revealKey]);

  return (
    <main
      className={styles.mapBackdropRoot}
      style={{
        backgroundImage: currentMyth
          ? `linear-gradient(rgba(5, 6, 8, 0.42), rgba(5, 6, 8, 0.72)), url(${currentMyth.backdropPath})`
          : undefined,
      }}
    >
      <MapParchmentContent />
      {showRoulette && currentMyth && (
        <Suspense fallback={null}>
          <MythRouletteOverlay
            categoryPool={categoryPool}
            selectedMyth={currentMyth}
            mythIndex={state.currentMythIndex}
            onComplete={handleCloseRoulette}
          />
        </Suspense>
      )}
    </main>
  );
}
