import { useRef } from 'react';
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
  disabled?: boolean;
  playable?: boolean;
  selected?: boolean;
  footerLabel?: string;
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

const STATUS_DISPLAY: Record<StatusId, { label: string; color: string }> = {
  POISON: { label: 'Veneno', color: '#99a37d' },
  BURN: { label: 'Queimadura', color: '#b8945e' },
  STRENGTH: { label: 'Força', color: '#c46c64' },
  WEAK: { label: 'Fraqueza', color: '#a17387' },
};

function renderDynamicLine(
  card: CardDefinition,
  stats: Stats,
  statuses?: Record<StatusId, number>
) {
  return card.effects.map((ef, idx) => {
    const targetAll = ef.target === 'ALL_ENEMIES';
    const targetSelf = ef.target === 'SELF';

    if (ef.type === 'DAMAGE') {
      const dmg = resolveCardAttackDamage(
        ef,
        stats,
        statuses ?? { POISON: 0, BURN: 0, STRENGTH: 0, WEAK: 0 }
      );
      return (
        <span key={idx}>
          Causa{' '}
          <strong style={{ color: '#e4e7e8', fontSize: '0.70rem' }}>
            {dmg}
            {ef.hits && ef.hits > 1 ? `×${ef.hits}` : ''}
          </strong>{' '}
          de Dano{targetAll ? ' em todos' : ''}.
        </span>
      );
    }

    if (ef.type === 'BLOCK') {
      const val = resolveCardBaseValue(ef, stats);
      return (
        <span key={idx}>
          Ganha <strong style={{ color: '#9ab4b8', fontSize: '0.70rem' }}>{val}</strong>{' '}
          de Defesa.
        </span>
      );
    }

    if (ef.type === 'HEAL') {
      const val = resolveCardBaseValue(ef, stats);
      return (
        <span key={idx}>
          Cura <strong style={{ color: '#9ea882', fontSize: '0.70rem' }}>{val}</strong>{' '}
          HP.
        </span>
      );
    }

    if (ef.type === 'APPLY_STATUS' && ef.statusId) {
      const val = resolveCardBaseValue(ef, stats);
      const meta = STATUS_DISPLAY[ef.statusId];
      return (
        <span key={idx}>
          {targetSelf ? 'Recebe ' : 'Aplica '}
          <strong style={{ color: meta.color, fontSize: '0.70rem' }}>
            {val} {meta.label}
          </strong>
          {targetAll ? ' em todos' : ''}.
        </span>
      );
    }

    if (ef.type === 'DRAW') {
      const val = resolveCardBaseValue(ef, stats);
      return (
        <span key={idx}>
          Compra <strong style={{ color: '#ffffff' }}>{val}</strong>{' '}
          {val === 1 ? 'carta' : 'cartas'}.
        </span>
      );
    }

    if (ef.type === 'GAIN_ENERGY') {
      const val = resolveCardBaseValue(ef, stats);
      return (
        <span key={idx}>
          Ganha <strong style={{ color: '#d0d5d6' }}>+{val} Energia</strong>.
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
export function CardView({
  card,
  stats,
  statuses,
  disabled = false,
  playable = false,
  selected = false,
  footerLabel,
  style,
  onClick,
  onPointerDown,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
}: CardViewProps) {
  const isHoveredRef = useRef(false);
  const kindClass =
    card.type === 'ATTACK'
      ? styles.cardAttack
      : card.type === 'SKILL'
      ? styles.cardSkill
      : styles.cardPower;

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
    >
      <div className={styles.portraitWindow}>
        <CardArtwork card={card} />
      </div>

      <img
        src={HUD_UI_ASSETS.cardFrameBase}
        alt=""
        aria-hidden="true"
        className={styles.frameOverlay}
      />

      <span className={styles.cost}>{card.cost}</span>
      {card.name.endsWith('+') && (
        <span
          className={styles.upgradeBadge}
          data-testid={`card-upgrade-badge-${card.id}`}
          title="Carta Aprimorada (+)"
        >
          ◆+
        </span>
      )}
      <span
        className={`${styles.kindPill} ${
          card.type === 'ATTACK'
            ? styles.kindPillAttack
            : card.type === 'SKILL'
            ? styles.kindPillSkill
            : styles.kindPillPower
        }`}
      >
        {KIND_LABELS[card.type]}
      </span>

      <div className={styles.descChamber}>
        <span
          className={styles.name}
          style={card.name.endsWith('+') ? { color: '#e6d1a4' } : undefined}
        >
          {card.name}
        </span>
        <div className={styles.descBody}>
          {stats ? renderDynamicLine(card, stats, statuses) : card.description}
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
}
