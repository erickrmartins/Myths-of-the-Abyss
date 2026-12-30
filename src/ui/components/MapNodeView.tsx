import { memo } from 'react';
import {
  previewMapNodeEncounter,
  type MapNodeEncounterPreview,
} from '../../core/map/mapEngine';
import type { MapNode } from '../../core/types';
import { useGame } from '../context/GameContext';
import { HUD_UI_ASSETS } from './GameIcons';

interface MapNodeViewProps {
  node: MapNode;
  bypassActive: boolean;
  canBypassToNode: boolean;
  encounterPreview?: MapNodeEncounterPreview;
  readOnly?: boolean;
  onSelect: (nodeId: string, useBypass: boolean) => void;
  onInspect?: (node: MapNode | null) => void;
}

const NODE_TYPE_LABELS: Record<MapNode['type'], string> = {
  COMBAT: 'Combate',
  ELITE: 'Elite',
  EVENT: 'Evento',
  SHOP: 'Mercador',
  PREPARATION: 'Preparação',
  BOSS: 'Chefe',
};

const GLYPH_SRC: Record<MapNode['type'], string> = {
  COMBAT: HUD_UI_ASSETS.glyphCombat,
  ELITE: HUD_UI_ASSETS.glyphElite,
  EVENT: HUD_UI_ASSETS.glyphEvent,
  SHOP: HUD_UI_ASSETS.glyphShop,
  PREPARATION: HUD_UI_ASSETS.glyphPreparation,
  BOSS: HUD_UI_ASSETS.glyphBoss,
};

/**
 * Renders minimalist Playdead LIMBO dry-chalk etched map node glyph icons.
 */
export const MapTypeGlyph = memo(function MapTypeGlyph({
  type,
  size = 24,
}: {
  type: MapNode['type'];
  size?: number;
}) {
  return (
    <img
      src={GLYPH_SRC[type]}
      alt=""
      aria-hidden="true"
      decoding="async"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        objectFit: 'contain',
        display: 'inline-block',
        flexShrink: 0,
        pointerEvents: 'none',
      }}
    />
  );
});

/**
 * Box-free painted glyph node placed directly onto the parchment scroll.
 * Completed nodes show a hand-brushed dry ink circle; current available node glows clearly.
 */
export const MapNodeView = memo(function MapNodeView({
  node,
  bypassActive,
  canBypassToNode,
  encounterPreview,
  readOnly = false,
  onSelect,
  onInspect,
}: MapNodeViewProps) {
  const { state, catalogs } = useGame();
  const isAvailableNormal = node.unlocked && !node.completed;
  const isAvailableBypass = bypassActive && canBypassToNode;
  const clickable = !readOnly && (isAvailableNormal || isAvailableBypass);

  const isBoss = node.type === 'BOSS';
  const size = isBoss ? 60 : 38;

  const preview = encounterPreview ?? previewMapNodeEncounter(node, state, catalogs);
  const {
    enemies: previewEntries,
    playerAgility,
    maxEnemyAgility,
    enemyActsFirst,
    hasBossEscort,
    minBattlesForPureBoss,
  } = preview;
  const previewEnemies = previewEntries.map((entry) => entry.definition);
  const showWarningTone = enemyActsFirst || hasBossEscort;
  const enemyPreviewLabel =
    previewEntries.length > 0
      ? previewEntries
          .map((e) => `${e.definition.name} (AGI ${e.effectiveAgility})`)
          .join(', ')
      : '';
  const escortNote = hasBossEscort
    ? ` • Escolta ativa (< ${minBattlesForPureBoss} batalhas: +1 Elite + 1 Básico!)`
    : '';
  const narrativeSuffix = node.narrativeText ? ` — "${node.narrativeText}"` : '';
  const tooltipText =
    previewEnemies.length > 0
      ? `Hex ${node.hexNumber} • ${NODE_TYPE_LABELS[node.type]} — ${node.label} | ${enemyPreviewLabel} • ${
          enemyActsFirst
            ? `Inimigo age primeiro (Sua AGI ${playerAgility})`
            : `A Sombra age primeiro (Sua AGI ${playerAgility})`
        }${escortNote}${narrativeSuffix}`
      : `Hex ${node.hexNumber} • ${NODE_TYPE_LABELS[node.type]} — ${node.label}${narrativeSuffix}`;

  return (
    <button
      type="button"
      disabled={!clickable}
      onClick={() => clickable && onSelect(node.id, Boolean(isAvailableBypass && !isAvailableNormal))}
      onMouseEnter={() => onInspect?.(node)}
      onMouseLeave={() => onInspect?.(null)}
      onFocus={() => onInspect?.(node)}
      onBlur={() => onInspect?.(null)}
      data-testid={readOnly ? undefined : `map-hex-${node.hexNumber}`}
      title={tooltipText}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 4,
        minWidth: isBoss ? 72 : 52,
        minHeight: isBoss ? 68 : 48,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        opacity: node.bypassed ? 0.32 : clickable ? 1 : node.completed ? 0.94 : 0.82,
        transform: isAvailableNormal ? 'scale(1.07)' : undefined,
        filter: isAvailableBypass
          ? 'drop-shadow(0 0 8px rgba(120, 154, 155, 0.95))'
          : isAvailableNormal
          ? 'drop-shadow(0 0 7px rgba(255, 248, 224, 0.95))'
          : undefined,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: isBoss ? 68 : 48,
          height: isBoss ? 68 : 48,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(207, 212, 214, 0.14) 0%, rgba(207, 212, 214, 0.04) 56%, transparent 74%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Hand-brushed dark dry ink circle when completed */}
        {node.completed && (
          <img
            src={HUD_UI_ASSETS.mapCompletedRing}
            alt=""
            aria-hidden="true"
            decoding="async"
            style={{
              position: 'absolute',
              width: isBoss ? 66 : 46,
              height: isBoss ? 66 : 46,
              objectFit: 'contain',
              pointerEvents: 'none',
            }}
          />
        )}

        {/* White/amber focus ring centered strictly on the glyph */}
        {(isAvailableNormal || isAvailableBypass) && (
          <svg
            width={isBoss ? 68 : 48}
            height={isBoss ? 68 : 48}
            viewBox="0 0 48 48"
            style={{ position: 'absolute', pointerEvents: 'none' }}
            aria-hidden="true"
          >
            <circle
              cx="24"
              cy="24"
              r="20"
              fill={isAvailableBypass ? 'rgba(120, 154, 155, 0.22)' : 'rgba(255, 250, 235, 0.28)'}
              stroke={isAvailableBypass ? '#789A9B' : '#fff8e8'}
              strokeWidth="2.5"
            />
          </svg>
        )}

        <MapTypeGlyph type={node.type} size={size} />

        {previewEnemies.length > 0 && (
          <span
            data-testid={readOnly ? undefined : `map-node-agi-${node.id}`}
            style={{
              position: 'absolute',
              top: -5,
              right: -10,
              padding: '0 4px',
              borderRadius: 3,
              background: showWarningTone
                ? 'rgba(72, 34, 28, 0.94)'
                : 'rgba(18, 24, 28, 0.92)',
              border: showWarningTone
                ? '1px solid rgba(212, 171, 115, 0.65)'
                : '1px solid rgba(154, 180, 184, 0.4)',
              fontSize: '0.66rem',
              fontWeight: 700,
              lineHeight: 1.25,
              color: showWarningTone ? '#d4ab73' : '#9ab4b8',
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            AGI {maxEnemyAgility}
            {hasBossEscort
              ? ' · 3×!'
              : previewEnemies.length > 1
              ? ` · ${previewEnemies.length}×`
              : ''}
          </span>
        )}
      </div>

      <span
        style={{
          marginTop: 2,
          padding: '1px 3px',
          maxWidth: isBoss ? 124 : 78,
          overflow: 'hidden',
          borderRadius: 3,
          background: 'rgba(8, 10, 12, 0.88)',
          border: '1px solid rgba(207, 212, 214, 0.16)',
          fontSize: isBoss ? '0.72rem' : '0.66rem',
          fontWeight: 700,
          lineHeight: 1.12,
          textAlign: 'center',
          color: '#cfd4d6',
          textShadow: '0 1px 2px rgba(0, 0, 0, 0.9)',
          whiteSpace: 'normal',
        }}
      >
        {node.hexNumber}. {node.label}
      </span>
    </button>
  );
});
