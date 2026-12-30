import { memo, useId } from 'react';
import type React from 'react';
import type { CardDefinition } from '../../core/types';

interface CardArtworkProps {
  card: CardDefinition;
}

/**
 * Pure monochrome chiaroscuro miniature scenes inspired by the uploaded Sword Slash card:
 * obsidian shapes suspended inside dark mist punctuated by luminous white-fog arcs/flashes.
 */
export const CardArtwork = memo(function CardArtwork({ card }: CardArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `cardMist-${card.id}-${uid}`;
  const glowId = `caGlow-${card.id}-${uid}`;

  if (card.artworkPath) {
    return (
      <img
        src={card.artworkPath}
        alt=""
        aria-hidden="true"
        decoding="async"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          display: 'block',
        }}
      />
    );
  }

  const id = card.id;
  const firstEffect = card.effects[0];
  const hasPoison = card.effects.some((e) => e.statusId === 'POISON');
  const hasBurn = card.effects.some((e) => e.statusId === 'BURN');
  const hasStrength = card.effects.some((e) => e.statusId === 'STRENGTH');
  const hasWeak = card.effects.some((e) => e.statusId === 'WEAK');

  let motif: React.ReactElement;

  if (firstEffect?.type === 'HEAL') {
    motif = (
      <g>
        <ellipse cx="80" cy="86" rx="44" ry="30" fill={`url(#${glowId})`} opacity="0.55" />
        <polygon points="62,0 98,0 112,118 48,118" fill="#e6e8e8" opacity="0.16" />
        <path
          d="M72 44h16v10l10 14c4 6 2 18-8 22H70c-10-4-12-16-8-22l10-14V44z"
          fill="#050608"
        />
        <ellipse cx="80" cy="70" rx="10" ry="6" fill="#d8dddd" opacity="0.72" />
      </g>
    );
  } else if (hasBurn && card.type === 'SKILL') {
    motif = (
      <g>
        <ellipse cx="80" cy="88" rx="46" ry="32" fill={`url(#${glowId})`} opacity="0.62" />
        <path d="M80 26C96 48 104 68 88 92c-4 5-12 5-16 0-16-24-8-44 8-66z" fill="#050608" />
        <path d="M80 44c7 14 9 24 0 36-9-12-7-22 0-36z" fill="#cfd4d6" opacity="0.85" />
      </g>
    );
  } else if (hasPoison) {
    motif = (
      <g>
        <ellipse cx="90" cy="80" rx="40" ry="26" fill={`url(#${glowId})`} opacity="0.48" />
        <path d="M22 92 Q64 26 128 68 Q84 54 44 102 Z" fill="#050608" />
        <circle cx="106" cy="70" r="4" fill="#cfd4d6" />
        <circle cx="116" cy="84" r="3" fill="#e6e8e8" />
      </g>
    );
  } else if (firstEffect?.type === 'GAIN_ENERGY') {
    motif = (
      <g>
        <circle cx="80" cy="70" r="42" fill={`url(#${glowId})`} opacity="0.58" />
        <path d="M90 18L54 68h20l-8 38 40-50H84L90 18z" fill="#050608" />
        <circle cx="80" cy="66" r="5" fill="#e6e8e8" />
      </g>
    );
  } else if (
    id.includes('arcane') ||
    id.includes('spark') ||
    id.includes('bolt') ||
    id.includes('storm') ||
    id.includes('tempest') ||
    id.includes('thunder') ||
    id.includes('bifrost')
  ) {
    motif = (
      <g>
        <ellipse cx="92" cy="70" rx="50" ry="30" fill={`url(#${glowId})`} opacity="0.62" />
        <path d="M18 96L72 46l-8 18 76-30-54 44 8-18-76 36z" fill="#050608" />
      </g>
    );
  } else if (hasWeak) {
    motif = (
      <g>
        <ellipse cx="80" cy="68" rx="52" ry="26" fill={`url(#${glowId})`} opacity="0.52" />
        <path d="M24 68q56-30 112 0q-56 30-112 0z" fill="#050608" />
        <circle cx="80" cy="68" r="10" fill="#5e6468" />
        <circle cx="80" cy="68" r="3.5" fill="#e6e8e8" />
      </g>
    );
  } else if (hasStrength || id === 'daedalus_minotaur_roar') {
    motif = (
      <g>
        <ellipse cx="80" cy="82" rx="48" ry="32" fill={`url(#${glowId})`} opacity="0.6" />
        <path d="M40 34c0 28 18 48 40 48s40-20 40-48c-12 18-26 24-40 24s-28-6-40-24z" fill="#050608" />
        <circle cx="72" cy="70" r="2.8" fill="#e6e8e8" />
        <circle cx="88" cy="70" r="2.8" fill="#e6e8e8" />
      </g>
    );
  } else if (firstEffect?.type === 'BLOCK') {
    motif = (
      <g>
        <ellipse cx="80" cy="78" rx="48" ry="34" fill={`url(#${glowId})`} opacity="0.56" />
        <path d="M80 26L44 42v26c0 20 15 32 36 38 21-6 36-18 36-38V42L80 26z" fill="#050608" />
        <path d="M80 30L48 44v22" stroke="#cfd4d6" strokeWidth="2.2" opacity="0.7" fill="none" />
      </g>
    );
  } else {
    // Signature Sword / Blade plunging diagonally into bright fog burst with shattered rocks (Reference Image 3!)
    motif = (
      <g>
        <ellipse cx="92" cy="100" rx="46" ry="26" fill={`url(#${glowId})`} opacity="0.82" />
        <path d="M98 104 Q140 60 112 22 Q132 58 84 102 Z" fill="#e6e8e8" opacity="0.88" />
        <path d="M40 34 L50 28 L64 44 L72 38 L76 44 L68 52 L106 100 L60 58 L52 66 L46 60 L54 52 Z" fill="#040507" />
        <polygon points="36,88 46,82 42,96" fill="#050608" />
        <polygon points="116,90 128,84 122,98" fill="#050608" />
      </g>
    );
  }

  return (
    <svg
      viewBox="0 0 160 128"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="56%" cy="76%" r="64%">
          <stop offset="0%" stopColor="#9aa0a4" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#262a2e" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#050608" />
        </radialGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#eceeee" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#cfd4d6" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#cfd4d6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="160" height="128" fill="#050608" />
      <rect width="160" height="128" fill={`url(#${gradId})`} />
      {/* Black foreground ground ridge at base of art cutout */}
      <path d="M0 108 Q76 92 160 108 V128 H0 Z" fill="#040506" />
      {motif}
    </svg>
  );
});
