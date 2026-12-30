import { memo } from 'react';

let cachedGrainDataUrl: string | null = null;

function getGrainTextureUrl(): string | undefined {
  if (cachedGrainDataUrl !== null) {
    return cachedGrainDataUrl || undefined;
  }
  if (typeof document === 'undefined') {
    return undefined;
  }
  try {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      cachedGrainDataUrl = '';
      return undefined;
    }
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;
    // Deterministic 32-bit PRNG matching 35mm monochrome grain without live SVG feTurbulence
    let seed = 0x9e3779b9;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      const val = ((t ^ (t >>> 14)) >>> 24) & 0xff;
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
      data[i + 3] = val > 128 ? 28 : 10;
    }
    ctx.putImageData(imgData, 0, 0);
    cachedGrainDataUrl = canvas.toDataURL('image/png');
    return cachedGrainDataUrl;
  } catch {
    cachedGrainDataUrl = '';
    return undefined;
  }
}

/**
 * Global Playdead LIMBO post-processing veil:
 * - Cached 128x128 tileable film grain (zero live SVG feTurbulence / mix-blend-mode passes)
 * - Heavy optical camera lens vignette
 */
export const LimboAtmosphere = memo(function LimboAtmosphere() {
  const grainUrl = getGrainTextureUrl();

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 48,
      }}
    >
      {/* Optical camera vignette pulling focus into lonely center */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 48%, rgba(2, 3, 4, 0.72) 100%)',
        }}
      />

      {grainUrl && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${grainUrl})`,
            backgroundRepeat: 'repeat',
            backgroundSize: '128px 128px',
            opacity: 0.42,
          }}
        />
      )}
    </div>
  );
});
