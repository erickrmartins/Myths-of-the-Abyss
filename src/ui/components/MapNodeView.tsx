import type { MapNode } from '../../core/types';
import { HUD_UI_ASSETS } from './GameIcons';

interface MapNodeViewProps {
  node: MapNode;
  bypassActive: boolean;
  canBypassToNode: boolean;
  readOnly?: boolean;
  onSelect: (useBypass: boolean) => void;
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
export function MapTypeGlyph({
  type,
  size = 24,
}: {
  type: MapNode['type'];
  size?: number;
  inkColor?: string;
}) {
  return (
    <img
      src={GLYPH_SRC[type]}
      alt=""
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        objectFit: 'contain',
        display: 'inline-block',
        flexShrink: 0,
        pointerEvents: 'none',
        filter:
          'brightness(1.42) contrast(1.08) drop-shadow(0 0 5px rgba(207, 212, 214, 0.25)) drop-shadow(0 2px 3px rgba(0, 0, 0, 0.9))',
      }}
    />
  );
}

/**
 * Box-free painted glyph node placed directly onto the parchment scroll.
 * Completed nodes show a hand-brushed dry ink circle; current available node glows clearly.
 */
export function MapNodeView({
  node,
  bypassActive,
  canBypassToNode,
  readOnly = false,
  onSelect,
}: MapNodeViewProps) {
  const isAvailableNormal = node.unlocked && !node.completed;
  const isAvailableBypass = bypassActive && canBypassToNode;
  const clickable = !readOnly && (isAvailableNormal || isAvailableBypass);

  const isBoss = node.type === 'BOSS';
  const size = isBoss ? 54 : 36;

  return (
    <button
      type="button"
      disabled={!clickable}
      onClick={() => clickable && onSelect(Boolean(isAvailableBypass && !isAvailableNormal))}
      data-testid={readOnly ? undefined : `map-hex-${node.hexNumber}`}
      title={`Hex ${node.hexNumber} • ${NODE_TYPE_LABELS[node.type]} — ${node.label}`}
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
        transform: isAvailableNormal ? 'scale(1.16)' : undefined,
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
      </div>

      <span
        style={{
          marginTop: 1,
          padding: '0 5px',
          borderRadius: 3,
          background: 'rgba(8, 10, 12, 0.86)',
          border: '1px solid rgba(207, 212, 214, 0.16)',
          fontSize: isBoss ? '0.78rem' : '0.74rem',
          fontWeight: 700,
          color: '#cfd4d6',
          textShadow: '0 1px 2px rgba(0, 0, 0, 0.9)',
          whiteSpace: 'nowrap',
        }}
      >
        {node.hexNumber}. {node.label}
      </span>
    </button>
  );
}
