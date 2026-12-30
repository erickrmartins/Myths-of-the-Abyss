import { memo } from 'react';
import type React from 'react';
import type { StatusId } from '../../core/types';

/**
 * Minimalist Playdead LIMBO monochrome carved/mist HUD & Combat UI icons.
 * Preserves component signatures (`size`, optional `color` ignored gracefully for painted PNGs).
 */
interface IconProps {
  size?: number;
  color?: string;
}

export const HUD_UI_ASSETS = {
  heart: './assets/ui/limbo/heart.png',
  gold: './assets/ui/limbo/gold.png',
  divineStar: './assets/ui/limbo/divine_star.png',
  floorSteps: './assets/ui/limbo/floor_steps.png',
  mapScroll: './assets/ui/limbo/map_scroll.png',
  deckCards: './assets/ui/limbo/deck_cards.png',
  settingsGear: './assets/ui/limbo/settings_gear.png',
  intentAttack: './assets/ui/limbo/intent_attack.png',
  intentDefend: './assets/ui/limbo/intent_defend.png',
  intentBuff: './assets/ui/limbo/intent_buff.png',
  intentDebuff: './assets/ui/limbo/intent_debuff.png',
  statusPoison: './assets/ui/limbo/status_poison.png',
  statusBurn: './assets/ui/limbo/status_burn.png',
  statusStrength: './assets/ui/limbo/status_strength.png',
  statusWeak: './assets/ui/limbo/status_weak.png',
  targetBracket: './assets/ui/limbo/target_bracket.png',
  targetArrowSegment: './assets/ui/limbo/target_arrow_segment.png',
  targetArrowHead: './assets/ui/limbo/target_arrow_head.png',
  energyOrb: './assets/ui/limbo/energy_orb.png',
  endTurnBtn: './assets/ui/limbo/end_turn_btn.png',
  drawPile: './assets/ui/limbo/draw_pile.png',
  discardPile: './assets/ui/limbo/discard_pile.png',
  hpBarFrame: './assets/ui/limbo/hp_bar_frame.png',
  cornerRibbonLeft: './assets/ui/limbo/corner_ribbon_left.png',
  ribbonTitle: './assets/ui/limbo/ribbon_title.png',
  cardFrameBase: './assets/ui/limbo/card_frame_base.png',
  glyphCombat: './assets/ui/limbo/glyph_combat.png',
  glyphElite: './assets/ui/limbo/glyph_elite.png',
  glyphEvent: './assets/ui/limbo/glyph_event.png',
  glyphShop: './assets/ui/limbo/glyph_shop.png',
  glyphPreparation: './assets/ui/limbo/glyph_preparation.png',
  glyphBoss: './assets/ui/limbo/glyph_boss.png',
  mapParchment: './assets/ui/limbo/map_parchment.png',
  mapCompletedRing: './assets/ui/limbo/completed_ring.png',
  prepBrazier: './assets/ui/limbo/brazier.png',
  prepMedallionRest: './assets/ui/limbo/medallion_rest.png',
  prepMedallionGacha: './assets/ui/limbo/medallion_gacha.png',
  shopMerchantRug: './assets/ui/limbo/shop_rug.png',
  shopPurgePlacard: './assets/ui/limbo/purge_placard.png',
} as const;

const STATUS_ICON_SRC: Record<StatusId, string> = {
  POISON: HUD_UI_ASSETS.statusPoison,
  BURN: HUD_UI_ASSETS.statusBurn,
  STRENGTH: HUD_UI_ASSETS.statusStrength,
  WEAK: HUD_UI_ASSETS.statusWeak,
};

const BASE_PAINTED_ICON_STYLE: React.CSSProperties = {
  objectFit: 'contain',
  display: 'inline-block',
  flexShrink: 0,
  pointerEvents: 'none',
};

const PaintedIcon = memo(function PaintedIcon({ src, size }: { src: string; size: number }) {
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      decoding="async"
      style={{
        ...BASE_PAINTED_ICON_STYLE,
        width: `${size}px`,
        height: `${size}px`,
      }}
    />
  );
});

export function HeartIcon({ size = 18 }: IconProps) {
  return <PaintedIcon src={HUD_UI_ASSETS.heart} size={size} />;
}

export function GoldIcon({ size = 18 }: IconProps) {
  return <PaintedIcon src={HUD_UI_ASSETS.gold} size={size} />;
}

export function ShieldIcon({ size = 18 }: IconProps) {
  return <PaintedIcon src={HUD_UI_ASSETS.intentDefend} size={size} />;
}

export function SwordIcon({ size = 20 }: IconProps) {
  return <PaintedIcon src={HUD_UI_ASSETS.intentAttack} size={size} />;
}

export function BuffIntentIcon({ size = 20 }: IconProps) {
  return <PaintedIcon src={HUD_UI_ASSETS.intentBuff} size={size} />;
}

export function DebuffIntentIcon({ size = 20 }: IconProps) {
  return <PaintedIcon src={HUD_UI_ASSETS.intentDebuff} size={size} />;
}

export function FloorStepsIcon({ size = 18 }: IconProps) {
  return <PaintedIcon src={HUD_UI_ASSETS.floorSteps} size={size} />;
}

export function MapScrollIcon({ size = 18 }: IconProps) {
  return <PaintedIcon src={HUD_UI_ASSETS.mapScroll} size={size} />;
}

export function DeckCardsIcon({ size = 18 }: IconProps) {
  return <PaintedIcon src={HUD_UI_ASSETS.deckCards} size={size} />;
}

export function SettingsGearIcon({ size = 18 }: IconProps) {
  return <PaintedIcon src={HUD_UI_ASSETS.settingsGear} size={size} />;
}

export function DivineStarIcon({ size = 17 }: IconProps) {
  return <PaintedIcon src={HUD_UI_ASSETS.divineStar} size={size} />;
}

export function StatusIcon({ statusId, size = 16 }: { statusId: StatusId; size?: number }) {
  return <PaintedIcon src={STATUS_ICON_SRC[statusId]} size={size} />;
}

export function AncestralKeyIcon({ size = 24, color = '#9e7d4a' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{
        display: 'inline-block',
        flexShrink: 0,
        filter: 'drop-shadow(0 0 8px rgba(158, 125, 74, 0.4))',
      }}
    >
      <circle cx="7.5" cy="12" r="3.6" />
      <circle cx="7.5" cy="12" r="1.2" fill={color} stroke="none" />
      <path d="M11.1 12H20.5" />
      <path d="M16.5 12V15.4" />
      <path d="M19.5 12V14.4" />
    </svg>
  );
}

export function RerollIcon({ size = 24, color = 'currentColor' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{
        display: 'inline-block',
        flexShrink: 0,
        filter: 'drop-shadow(0 1px 4px rgba(0, 0, 0, 0.85))',
      }}
    >
      <path d="M20 7.5A8.5 8.5 0 0 0 5.6 6.2" />
      <path d="M4.2 3.8V7.4H7.8" />
      <path d="M4 16.5A8.5 8.5 0 0 0 18.4 17.8" />
      <path d="M19.8 20.2V16.6H16.2" />
      <path d="M12 8.8L13.1 10.9L15.2 12L13.1 13.1L12 15.2L10.9 13.1L8.8 12L10.9 10.9Z" fill={color} stroke="none" />
    </svg>
  );
}

export function BookCodexIcon({ size = 22, color = '#cfd4d6' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{
        display: 'inline-block',
        flexShrink: 0,
        filter: 'drop-shadow(0 1px 4px rgba(0, 0, 0, 0.85))',
      }}
    >
      <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v17H4.5A2.5 2.5 0 0 0 2 22Z" />
      <path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v17h7.5A2.5 2.5 0 0 1 22 22Z" />
      <path d="M5.5 7.5H9" stroke="#9e7d4a" />
      <path d="M15 7.5h3.5" stroke="#9e7d4a" />
      <path d="M5.5 11H9" />
      <path d="M15 11h3.5" />
    </svg>
  );
}
