import { memo, useRef } from 'react';
import type React from 'react';
import {
  resolveCardAttackDamage,
  resolveCardBaseValue,
} from '../../core/combat/resolveCardValue';
import type {
  CardDefinition,
  PassiveHookDescriptor,
  Stats,
  StatusId,
} from '../../core/types';
import { playUiSfx } from '../audio/soundEngine';
import { CardArtwork } from './CardArtwork';
import styles from './CardView.module.css';
import { HUD_UI_ASSETS } from './GameIcons';

interface CardViewProps {
  card: CardDefinition;
  stats?: Stats;
  statuses?: Record<StatusId, number>;
  availableEnergy?: number;
  disabled?: boolean;
  playable?: boolean;
  selected?: boolean;
  footerLabel?: string;
  dataCardInstance?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onPointerDown?: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onMouseEnter?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onMouseLeave?: () => void;
  onFocus?: (e: React.FocusEvent<HTMLButtonElement>) => void;
  onBlur?: () => void;
}

const KIND_LABELS: Record<CardDefinition['type'], string> = {
  ATTACK: 'Ataque',
  SKILL: 'Habilidade',
  POWER: 'Poder',
};

const CARD_ACCENT_COLORS = {
  DAMAGE: '#e5877e',
  BLOCK: '#8cc2d4',
  HEAL: '#84c788',
  DRAW: '#d9c58e',
  GAIN_ENERGY: '#f0cf85',
} as const;

const STATUS_DISPLAY: Record<StatusId, { label: string; color: string }> = {
  POISON: { label: 'Veneno', color: '#9db87a' },
  BURN: { label: 'Queimadura', color: '#d9a05b' },
  STRENGTH: { label: 'Força', color: '#e07a68' },
  WEAK: { label: 'Fraqueza', color: '#c28eb0' },
};

type CardVisualRole = 'ATTACK' | 'DEFENSE' | 'HEAL' | 'POWER' | 'UTILITY';

function resolveCardVisualRole(card: CardDefinition): CardVisualRole {
  if (card.type === 'POWER') return 'POWER';
  if (card.type === 'ATTACK') return 'ATTACK';
  const hasHeal = card.effects.some((ef) => ef.type === 'HEAL');
  if (hasHeal) return 'HEAL';
  const hasBlock = card.effects.some((ef) => ef.type === 'BLOCK');
  if (hasBlock) return 'DEFENSE';
  return 'UTILITY';
}

function renderColoredStaticDescription(description: string) {
  const tokenRegex =
    /(\d+(?:\.\d+)?×?(?:[+\-]\d+(?:\.\d+)?×[A-Za-zÀ-ÿ]+)?(?:\s+de)?\s+(?:dano|Dano|Defesa|HP|Veneno|Queimadura|Força|Fraqueza|Energia|cartas|carta)|[+\-]?\d+\s+(?:de\s+)?(?:Força|Veneno|Queimadura|Fraqueza|Energia|Defesa|dano|HP)|(?:Veneno|Queimadura|Fraqueza|Força|Defesa|dano|Dano|Cura|Energia))/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(description)) !== null) {
    if (match.index > lastIndex) {
      parts.push(description.slice(lastIndex, match.index));
    }
    const token = match[0];
    const lower = token.toLowerCase();
    let color = '#e4e7e8';
    if (lower.includes('dano')) color = CARD_ACCENT_COLORS.DAMAGE;
    else if (lower.includes('defesa')) color = CARD_ACCENT_COLORS.BLOCK;
    else if (lower.includes('cura') || lower.includes('hp')) color = CARD_ACCENT_COLORS.HEAL;
    else if (lower.includes('veneno')) color = STATUS_DISPLAY.POISON.color;
    else if (lower.includes('queimadura')) color = STATUS_DISPLAY.BURN.color;
    else if (lower.includes('força')) color = STATUS_DISPLAY.STRENGTH.color;
    else if (lower.includes('fraqueza')) color = STATUS_DISPLAY.WEAK.color;
    else if (lower.includes('energia')) color = CARD_ACCENT_COLORS.GAIN_ENERGY;
    else if (lower.includes('carta')) color = CARD_ACCENT_COLORS.DRAW;

    parts.push(
      <strong key={`${match.index}-${token}`} style={{ color }}>
        {token}
      </strong>
    );
    lastIndex = tokenRegex.lastIndex;
  }
  if (lastIndex < description.length) {
    parts.push(description.slice(lastIndex));
  }
  return parts;
}

function renderDynamicLine(
  card: CardDefinition,
  stats: Stats,
  statuses?: Record<StatusId, number>,
  availableEnergy?: number
) {
  const isXCost = card.costType === 'X';
  const energySpent = isXCost ? availableEnergy : undefined;

  return card.effects.map((ef, idx) => {
    const targetAll = ef.target === 'ALL_ENEMIES';
    const targetSelf = ef.target === 'SELF';

    if (ef.type === 'DAMAGE') {
      if (isXCost && energySpent !== undefined && energySpent <= 0) {
        return (
          <span key={idx}>
            Causa <strong style={{ color: '#8f6965' }}>0 de dano</strong> (X=0).
          </span>
        );
      }
      const singleDmg = resolveCardAttackDamage(
        ef,
        stats,
        statuses ?? { POISON: 0, BURN: 0, STRENGTH: 0, WEAK: 0 }
      );
      if (ef.scaleByEnergy === 'HITS') {
        if (energySpent !== undefined) {
          return (
            <span key={idx}>
              Causa{' '}
              <strong style={{ color: CARD_ACCENT_COLORS.DAMAGE }}>
                {singleDmg}×{energySpent} de dano
              </strong>
              {targetAll ? ' em todos' : ''}.
            </span>
          );
        }
        return (
          <span key={idx}>
            Causa{' '}
            <strong style={{ color: CARD_ACCENT_COLORS.DAMAGE }}>
              {singleDmg}×X de dano
            </strong>
            {targetAll ? ' em todos' : ''}.
          </span>
        );
      }
      const dmg = resolveCardAttackDamage(
        ef,
        stats,
        statuses ?? { POISON: 0, BURN: 0, STRENGTH: 0, WEAK: 0 },
        energySpent
      );
      return (
        <span key={idx}>
          Causa{' '}
          <strong style={{ color: CARD_ACCENT_COLORS.DAMAGE }}>
            {dmg}
            {ef.hits && ef.hits > 1 ? `×${ef.hits}` : ''} de dano
          </strong>
          {targetAll ? ' em todos' : ''}.
        </span>
      );
    }

    if (ef.type === 'BLOCK') {
      const val = resolveCardBaseValue(ef, stats, energySpent);
      const label =
        ef.scaleByEnergy === 'MULTIPLY' && energySpent === undefined
          ? `${val}×X de Defesa`
          : `${val} de Defesa`;
      return (
        <span key={idx}>
          Ganha <strong style={{ color: CARD_ACCENT_COLORS.BLOCK }}>{label}</strong>.
        </span>
      );
    }

    if (ef.type === 'HEAL') {
      const val = resolveCardBaseValue(ef, stats, energySpent);
      return (
        <span key={idx}>
          Cura <strong style={{ color: CARD_ACCENT_COLORS.HEAL }}>{val} HP</strong>.
        </span>
      );
    }

    if (ef.type === 'APPLY_STATUS' && ef.statusId) {
      const val = resolveCardBaseValue(ef, stats, energySpent);
      const meta = STATUS_DISPLAY[ef.statusId];
      const valText =
        ef.scaleByEnergy === 'MULTIPLY' && energySpent === undefined
          ? `${val}×X ${meta.label}`
          : `${val} ${meta.label}`;
      return (
        <span key={idx}>
          {targetSelf ? 'Recebe ' : 'Aplica '}
          <strong style={{ color: meta.color }}>{valText}</strong>
          {targetAll ? ' em todos' : ''}.
        </span>
      );
    }

    if (ef.type === 'DRAW') {
      const val = resolveCardBaseValue(ef, stats, energySpent);
      return (
        <span key={idx}>
          Compra{' '}
          <strong style={{ color: CARD_ACCENT_COLORS.DRAW }}>
            {val} {val === 1 ? 'carta' : 'cartas'}
          </strong>
          .
        </span>
      );
    }

    if (ef.type === 'GAIN_ENERGY') {
      const val = resolveCardBaseValue(ef, stats, energySpent);
      return (
        <span key={idx}>
          Ganha <strong style={{ color: CARD_ACCENT_COLORS.GAIN_ENERGY }}>+{val} Energia</strong>.
        </span>
      );
    }

    return null;
  });
}

function renderPowerHookLines(
  hooks: readonly PassiveHookDescriptor[],
  stats: Stats
) {
  return hooks.map((hook, idx) => {
    const scaled = hook.scaleStat
      ? Math.round(stats[hook.scaleStat] * (hook.scaleRatio ?? 1))
      : 0;
    const val = (hook.value ?? 0) + scaled;

    if (hook.effectKind === 'DAMAGE_WEAKEST_ENEMY') {
      return (
        <span key={hook.id ?? idx} style={{ color: '#d6be96' }}>
          Poder: fim do turno (5+ Def.) causa <strong>{val}</strong> ao mais ferido.
        </span>
      );
    }
    if (hook.effectKind === 'DAMAGE_WEAKENED_ENEMIES') {
      return (
        <span key={hook.id ?? idx} style={{ color: '#d6be96' }}>
          Poder: fim do turno causa <strong>{val}</strong> em alvos com Fraqueza.
        </span>
      );
    }
    if (
      hook.effectKind === 'APPLY_ALL_ENEMIES_STATUS' &&
      hook.trigger === 'ON_STATUS_APPLIED'
    ) {
      return (
        <span key={hook.id ?? idx} style={{ color: '#9ea882' }}>
          Poder: ao aplicar Veneno, +{val} Veneno em todos.
        </span>
      );
    }
    if (hook.effectKind === 'GAIN_BLOCK' && hook.trigger === 'ON_SKILL_PLAYED') {
      return (
        <span key={hook.id ?? idx} style={{ color: '#9ab4b8' }}>
          Poder: 1ª Habilidade/turno concede +{val} Defesa.
        </span>
      );
    }
    if (hook.effectKind === 'GAIN_BLOCK' && hook.trigger === 'ON_STATUS_APPLIED') {
      return (
        <span key={hook.id ?? idx} style={{ color: '#9ab4b8' }}>
          Poder: ao aplicar Queim./Ven., +{val} Defesa.
        </span>
      );
    }
    if (hook.effectKind === 'APPLY_SELF_STATUS' && hook.statusId === 'STRENGTH') {
      return (
        <span key={hook.id ?? idx} style={{ color: '#d6be96' }}>
          Poder: {hook.turnParity === 'EVEN' ? 'turnos pares' : 'todo turno'} +{val} Força.
        </span>
      );
    }
    return null;
  });
}

/**
 * 2-zone Shadow-Stone Gothic Card matching the uploaded LIMBO card reference:
 * - Upper 64% full-bleed monochrome chiaroscuro art through carved frame cutout
 * - Top-left thorny stone Cost Ring + faceted four-point diamond bridge crests
 * - Pitch-black lower chamber with clean serif card title & direct effect copy
 */
export const CardView = memo(function CardView({
  card,
  stats,
  statuses,
  availableEnergy,
  disabled = false,
  playable = false,
  selected = false,
  footerLabel,
  dataCardInstance,
  style,
  onClick,
  onPointerDown,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
}: CardViewProps) {
  const isHoveredRef = useRef(false);
  const role = resolveCardVisualRole(card);
  const kindClass =
    role === 'ATTACK'
      ? styles.cardAttack
      : role === 'DEFENSE'
      ? styles.cardDefense
      : role === 'HEAL'
      ? styles.cardHeal
      : role === 'POWER'
      ? styles.cardPower
      : styles.cardSkill;
  const pillClass =
    role === 'ATTACK'
      ? styles.kindPillAttack
      : role === 'DEFENSE'
      ? styles.kindPillDefense
      : role === 'HEAL'
      ? styles.kindPillHeal
      : role === 'POWER'
      ? styles.kindPillPower
      : styles.kindPillSkill;
  const pillLabel =
    role === 'DEFENSE'
      ? 'Defesa'
      : role === 'HEAL'
      ? 'Cura'
      : KIND_LABELS[card.type];
  const costDisplay = card.costType === 'X' ? 'X' : card.cost;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onMouseEnter={(e) => {
        isHoveredRef.current = true;
        if (!disabled && (playable || Boolean(onClick))) {
          playUiSfx('CARD_HOVER');
        }
        onMouseEnter?.(e);
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
        onMouseLeave?.();
      }}
      onFocus={(e) => {
        if (!isHoveredRef.current && !disabled && (playable || Boolean(onClick))) {
          playUiSfx('CARD_HOVER');
        }
        onFocus?.(e);
      }}
      onBlur={onBlur}
      style={style}
      title={`${card.name} (${KIND_LABELS[card.type]}) — ${card.description}`}
      className={`${styles.card} ${kindClass} ${playable ? styles.playable : ''} ${
        selected ? styles.cardSelectedTouch : ''
      }`}
      data-testid={`card-${card.id}`}
      data-card-instance={dataCardInstance}
    >
      <div className={styles.portraitWindow}>
        <CardArtwork card={card} />
      </div>

      <img
        src={HUD_UI_ASSETS.cardFrameBase}
        alt=""
        aria-hidden="true"
        decoding="async"
        className={styles.frameOverlay}
      />

      <span className={styles.cost}>{costDisplay}</span>
      {card.name.endsWith('+') && (
        <span
          className={styles.upgradeBadge}
          data-testid={`card-upgrade-badge-${card.id}`}
          title="Carta Aprimorada (+)"
        >
          ◆+
        </span>
      )}
      <span className={`${styles.kindPill} ${pillClass}`}>
        {pillLabel}
      </span>

      <div className={styles.descChamber}>
        <span
          className={styles.name}
          style={card.name.endsWith('+') ? { color: '#e6d1a4' } : undefined}
        >
          {card.name}
        </span>
        <div className={styles.descBody}>
          {stats
            ? renderDynamicLine(card, stats, statuses, availableEnergy)
            : renderColoredStaticDescription(card.description)}
          {stats &&
            card.powerHooks &&
            card.powerHooks.length > 0 &&
            renderPowerHookLines(card.powerHooks, stats)}
          {card.exhaust && stats && (
            <span style={{ color: '#898F92', fontStyle: 'italic' }}> Exaure.</span>
          )}
          {card.type === 'POWER' &&
            stats &&
            (!card.powerHooks || card.powerHooks.length === 0) && (
              <span style={{ color: '#9ab4b8', fontStyle: 'italic' }}> Poder.</span>
            )}
        </div>
        {footerLabel && <div className={styles.footerAction}>{footerLabel}</div>}
      </div>
    </button>
  );
});
