import { memo, useEffect, useMemo, useState } from 'react';
import type { DivineElementDefinition } from '../../core/types';

interface ShadowLayeredSpriteProps {
  baseSpritePath: string;
  wispFramePaths?: readonly string[];
  animateWisps?: boolean;
  equippedDivineIds: readonly string[];
  divineCatalog: Record<string, DivineElementDefinition>;
  size?: number;
  className?: string;
}

const WISP_FRAME_INTERVAL_MS = 210;

/**
 * Renders A Sombra side-view sprite with:
 * 1) Optional animated BACK shadow-wisp loop frames (`wispFramePaths`),
 * 2) Equipped Divine Element `BACK` layers,
 * 3) Static `baseSpritePath` core (keeping eye & golden key crisp and jitter-free),
 * 4) Equipped Divine Element `FRONT` layers (never covering neck key).
 */
export const ShadowLayeredSprite = memo(function ShadowLayeredSprite({
  baseSpritePath,
  wispFramePaths = [],
  animateWisps = true,
  equippedDivineIds,
  divineCatalog,
  size = 240,
  className = '',
}: ShadowLayeredSpriteProps) {
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    if (!animateWisps || wispFramePaths.length <= 1) {
      setFrameIndex(0);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setFrameIndex(0);
      return;
    }

    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % wispFramePaths.length);
    }, WISP_FRAME_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [animateWisps, wispFramePaths.length]);

  const { backLayers, frontLayers } = useMemo(() => {
    const resolved = equippedDivineIds
      .map((id) => divineCatalog[id])
      .filter((d): d is DivineElementDefinition => Boolean(d));
    return {
      backLayers: resolved.filter((layer) => layer.layerOrder === 'BACK'),
      frontLayers: resolved.filter((layer) => layer.layerOrder === 'FRONT'),
    };
  }, [equippedDivineIds, divineCatalog]);

  const activeWispIndex = wispFramePaths.length > 0 ? frameIndex % wispFramePaths.length : 0;

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: `${size}px`,
        height: `${size}px`,
        flexShrink: 0,
      }}
    >
      {wispFramePaths.map((framePath, idx) => (
        <img
          key={framePath}
          src={framePath}
          alt=""
          aria-hidden="true"
          decoding="async"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            pointerEvents: 'none',
            filter: 'brightness(0.28) contrast(1.45) saturate(0)',
            opacity: idx === activeWispIndex ? 1 : 0,
            transition: 'opacity 140ms ease-in-out',
            zIndex: 1,
          }}
        />
      ))}

      {backLayers.map((layer) => (
        <img
          key={layer.id}
          src={layer.itemSpriteLayerPath}
          alt={layer.elementName}
          decoding="async"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            pointerEvents: 'none',
            zIndex: 2,
          }}
        />
      ))}

      <img
        src={baseSpritePath}
        alt="A Sombra"
        decoding="async"
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          pointerEvents: 'none',
          zIndex: 3,
        }}
      />

      {frontLayers.map((layer) => (
        <img
          key={layer.id}
          src={layer.itemSpriteLayerPath}
          alt={layer.elementName}
          decoding="async"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            pointerEvents: 'none',
            zIndex: 4,
          }}
        />
      ))}
    </div>
  );
});
