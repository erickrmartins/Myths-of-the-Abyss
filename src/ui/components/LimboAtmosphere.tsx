/**
 * Global Playdead LIMBO post-processing veil:
 * - Subtle 35mm SVG fractalNoise film grain breaking flat digital gradients
 * - Heavy optical camera lens vignette
 * - Whisper-soft atmospheric mist haze without intercepting pointer input
 */
export function LimboAtmosphere() {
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

      {/* Archival 35mm film grain */}
      <svg
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.065,
          mixBlendMode: 'overlay',
        }}
      >
        <filter id="limboFilmGrain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.78"
            numOctaves="2"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#limboFilmGrain)" />
      </svg>
    </div>
  );
}
