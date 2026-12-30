import { memo, useState } from 'react';
import {
  resolveEnemyAttackDamage,
  type CardDamagePreview,
} from '../../core/combat/resolveCardValue';
import type { CombatEnemyState } from '../../core/types';
import styles from './EnemyStageView.module.css';
import { EntityHealthBar } from './EntityHealthBar';
import {
  BuffIntentIcon,
  DebuffIntentIcon,
  DivineStarIcon,
  HUD_UI_ASSETS,
  ShieldIcon,
  SwordIcon,
} from './GameIcons';

const STATUS_PT: Record<string, string> = {
  POISON: 'Veneno',
  BURN: 'Queimadura',
  STRENGTH: 'Força',
  WEAK: 'Fraqueza',
};

const STATUS_SHORT_PT: Record<string, string> = {
  POISON: 'Ven.',
  BURN: 'Queim.',
  STRENGTH: 'For.',
  WEAK: 'Fraq.',
};

export interface FloatingPopup {
  id: number;
  text: string;
  color: string;
}

interface EnemyStageViewProps {
  enemy: CombatEnemyState;
  selected: boolean;
  showTargetHint: boolean;
  compact?: boolean;
  compactHeight?: boolean;
  hurt?: boolean;
  lunging?: boolean;
  popups?: FloatingPopup[];
  damagePreview?: CardDamagePreview | null;
  onSelect: () => void;
}

/**
 * Box-free Slay-the-Spire enemy presentation on the arena floor:
 * - Floating borderless Intent icon + large bold number overhead
 * - 4 golden/amber corner target brackets `[ ]` on the selected enemy
 * - Unified EntityHealthBar beneath feet
 */
export const EnemyStageView = memo(function EnemyStageView({
  enemy,
  selected,
  showTargetHint,
  compact = false,
  compactHeight = false,
  hurt = false,
  lunging = false,
  popups,
  damagePreview,
  onSelect,
}: EnemyStageViewProps) {
  const [inspectIntent, setInspectIntent] = useState(false);
  const dead = enemy.hp <= 0;
  const intent = enemy.intents[enemy.currentIntentIndex % enemy.intents.length];

  let intentColor = '#cfd4d6';
  let intentText = '?';
  let intentSubLabel: string | null = null;
  let intentTooltip = 'Intenção desconhecida';
  let intentIcon = <DivineStarIcon size={24} />;

  if (intent) {
    if (intent.type === 'ATTACK') {
      const dmg = resolveEnemyAttackDamage(intent, enemy.statuses);
      intentColor = '#cf746d';
      intentText = `${dmg}${intent.hits && intent.hits > 1 ? `×${intent.hits}` : ''}`;
      intentTooltip = `Pretende atacar por ${intentText} de dano.`;
      intentIcon = <SwordIcon size={26} />;
    } else if (intent.type === 'DEFEND') {
      intentColor = '#8daab0';
      intentText = `+${intent.value}`;
      intentSubLabel = 'Def.';
      intentTooltip = `Pretende ganhar +${intent.value} de Defesa.`;
      intentIcon = <ShieldIcon size={25} />;
    } else if (intent.type === 'BUFF') {
      const statusKey = intent.statusId ?? 'STRENGTH';
      const labelPt = STATUS_PT[statusKey] ?? 'Força';
      intentColor = '#93afb2';
      intentText = intent.blockValue ? `+${intent.value}/+${intent.blockValue}` : `+${intent.value}`;
      intentSubLabel = STATUS_SHORT_PT[statusKey] ?? 'Buf.';
      intentTooltip = intent.description ?? `Pretende fortalecer (${labelPt} +${intent.value}).`;
      intentIcon = <BuffIntentIcon size={26} />;
    } else if (intent.type === 'DEBUFF') {
      const statusKey = intent.statusId ?? 'WEAK';
      const labelPt = STATUS_PT[statusKey] ?? 'Fraqueza';
      intentColor = '#b08397';
      intentText = `${intent.value}`;
      intentSubLabel = STATUS_SHORT_PT[statusKey] ?? 'Deb.';
      intentTooltip = intent.description ?? `Pretende aplicar ${intent.value} de ${labelPt}.`;
      intentIcon = <DebuffIntentIcon size={26} />;
    }
  }

  const spriteMaxHeight = compactHeight
    ? enemy.category === 'BOSS'
      ? 112
      : compact
      ? 92
      : enemy.category === 'ELITE'
      ? 106
      : 100
    : enemy.category === 'BOSS'
    ? compact
      ? 184
      : 212
    : enemy.category === 'ELITE'
    ? compact
      ? 160
      : 184
    : compact
    ? 150
    : 172;
  const spriteMaxWidth = compactHeight
    ? enemy.category === 'BOSS'
      ? 156
      : compact
      ? 118
      : enemy.category === 'ELITE'
      ? 142
      : 128
    : enemy.category === 'BOSS'
    ? compact
      ? 232
      : 288
    : enemy.category === 'ELITE'
    ? compact
      ? 192
      : 236
    : compact
    ? 168
    : 188;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: compactHeight ? 1 : 3,
        padding: compactHeight ? '1px 6px' : '4px 8px',
        opacity: dead ? 0.28 : 1,
        position: 'relative',
      }}
    >
      {/* Interactive touch/keyboard-accessible Intent chip overhead (#26) */}
      {!dead && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
          <button
            type="button"
            title={intentTooltip}
            aria-label={intentTooltip}
            aria-expanded={inspectIntent}
            onClick={(e) => {
              e.stopPropagation();
              setInspectIntent((prev) => !prev);
            }}
            onBlur={() => setInspectIntent(false)}
            data-testid={`enemy-intent-${enemy.instanceId}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              marginBottom: -2,
              padding: '2px 6px',
              background: inspectIntent ? 'rgba(14, 17, 20, 0.88)' : 'transparent',
              border: inspectIntent ? '1px solid rgba(207, 212, 214, 0.36)' : '1px solid transparent',
              boxShadow: 'none',
              filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.95))',
            }}
          >
            {intentIcon}
            <span
              style={{
                fontSize: '1.24rem',
                fontWeight: 700,
                color: intentColor,
                textShadow: '0 2px 4px #000, 0 0 8px rgba(0,0,0,0.9)',
              }}
            >
              {intentText}
            </span>
            {intentSubLabel && (
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: intentColor,
                  opacity: 0.92,
                  textShadow: '0 1px 3px #000',
                }}
              >
                {intentSubLabel}
              </span>
            )}
          </button>

          {inspectIntent && (
            <div
              role="status"
              style={{
                maxWidth: 210,
                padding: '4px 8px',
                borderRadius: 4,
                background: 'rgba(8, 10, 12, 0.94)',
                border: '1px solid rgba(207, 212, 214, 0.28)',
                color: '#e4e7e8',
                fontSize: '0.7rem',
                lineHeight: 1.3,
                textAlign: 'center',
                boxShadow: '0 6px 14px rgba(0, 0, 0, 0.9)',
              }}
            >
              {intentTooltip}
            </div>
          )}

          {damagePreview && damagePreview.totalRawDamage > 0 && (
            <span
              data-testid={`enemy-damage-preview-${enemy.instanceId}`}
              style={{
                padding: '1px 7px',
                borderRadius: 3,
                fontSize: '0.72rem',
                fontWeight: 700,
                background: 'rgba(10, 12, 15, 0.9)',
                border:
                  damagePreview.totalHpDamage >= enemy.hp
                    ? '1px solid #cf746d'
                    : '1px solid rgba(207, 212, 214, 0.32)',
                color: damagePreview.totalHpDamage >= enemy.hp ? '#f2958b' : '#e4e7e8',
                textShadow: '0 1px 2px #000',
              }}
            >
              → -{damagePreview.totalHpDamage} HP
              {damagePreview.totalBlocked > 0 ? ` (${damagePreview.totalBlocked} bloq.)` : ''}
              {damagePreview.totalHpDamage >= enemy.hp ? ' • Letal' : ''}
            </span>
          )}
        </div>
      )}

      {/* Target selection button wrapping sprite and name (no nested buttons) */}
      <button
        type="button"
        disabled={dead}
        onClick={onSelect}
        data-testid={`enemy-${enemy.instanceId}`}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 3,
          padding: 0,
          background: 'transparent',
          border: 'none',
          boxShadow: 'none',
        }}
      >

      {/* Sprite with 4 corner targeting brackets (Slay the Spire style) */}
      <div
        style={{
          position: 'relative',
          minWidth: compactHeight ? 72 : 108,
          minHeight: compactHeight ? 54 : 112,
          padding: compactHeight ? '2px 5px' : '6px 10px',
          display: 'inline-flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          transform: hurt
            ? 'translateX(8px) scale(0.97)'
            : lunging
            ? 'translateX(-28px) scale(1.04)'
            : undefined,
          filter: hurt
            ? 'brightness(1.55) drop-shadow(0 0 14px rgba(184, 79, 67, 0.9))'
            : 'drop-shadow(0 10px 18px rgba(0, 0, 0, 0.85))',
          transition: 'transform 160ms ease, filter 160ms ease',
        }}
      >
        {popups && popups.length > 0 && (
          <div className={styles.popupStack}>
            {popups.map((popup) => (
              <span
                key={popup.id}
                style={{
                  color: popup.color,
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  textShadow: '0 2px 6px #000, 0 0 10px #000',
                  whiteSpace: 'nowrap',
                }}
              >
                {popup.text}
              </span>
            ))}
          </div>
        )}
        {selected && !dead && (
          <>
            <img
              src={HUD_UI_ASSETS.targetBracket}
              alt=""
              aria-hidden="true"
              decoding="async"
              style={{
                position: 'absolute',
                top: 4,
                left: 4,
                width: 22,
                height: 22,
                objectFit: 'contain',
                pointerEvents: 'none',
              }}
            />
            <img
              src={HUD_UI_ASSETS.targetBracket}
              alt=""
              aria-hidden="true"
              decoding="async"
              style={{
                position: 'absolute',
                top: 4,
                right: 4,
                width: 22,
                height: 22,
                objectFit: 'contain',
                transform: 'scaleX(-1)',
                pointerEvents: 'none',
              }}
            />
            <img
              src={HUD_UI_ASSETS.targetBracket}
              alt=""
              aria-hidden="true"
              decoding="async"
              style={{
                position: 'absolute',
                bottom: 4,
                left: 4,
                width: 22,
                height: 22,
                objectFit: 'contain',
                transform: 'scaleY(-1)',
                pointerEvents: 'none',
              }}
            />
            <img
              src={HUD_UI_ASSETS.targetBracket}
              alt=""
              aria-hidden="true"
              decoding="async"
              style={{
                position: 'absolute',
                bottom: 4,
                right: 4,
                width: 22,
                height: 22,
                objectFit: 'contain',
                transform: 'scale(-1, -1)',
                pointerEvents: 'none',
              }}
            />
          </>
        )}

        <img
          src={enemy.spritePath}
          alt={enemy.name}
          decoding="async"
          style={{
            display: 'block',
            width: 'auto',
            height: 'auto',
            maxWidth: spriteMaxWidth,
            maxHeight: spriteMaxHeight,
            objectFit: 'contain',
          }}
        />
      </div>

      {/* Name + AGI + EntityHealthBar beneath feet */}
      <div
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: compactHeight ? '0.76rem' : '0.86rem',
          fontWeight: 700,
          color: selected && showTargetHint ? '#e4e7e8' : '#b2b8ba',
          textShadow: '0 2px 4px rgba(0, 0, 0, 0.95)',
        }}
      >
        {enemy.name}{' '}
        <span style={{ fontSize: compactHeight ? '0.66rem' : '0.72rem', color: 'var(--text-bone)', fontWeight: 600 }}>
          (AGI {enemy.agility})
        </span>
      </div>
      </button>

      <EntityHealthBar
        hp={enemy.hp}
        maxHp={enemy.maxHp}
        block={enemy.block}
        statuses={dead ? { POISON: 0, BURN: 0, STRENGTH: 0, WEAK: 0 } : enemy.statuses}
        width={compactHeight ? (enemy.category === 'BOSS' ? 148 : 132) : enemy.category === 'BOSS' ? 224 : 196}
        compactHeight={compactHeight}
        belowStatusesSlot={
          !dead && enemy.traitSummary ? (
            <div
              data-testid={`enemy-trait-${enemy.definitionId}`}
              title={`${enemy.traitTitle ?? 'Traço'}: ${enemy.traitSummary}`}
              style={{
                maxWidth: compactHeight ? 184 : 232,
                padding: '2px 7px',
                borderRadius: 3,
                fontSize: compactHeight ? '0.6rem' : '0.68rem',
                lineHeight: 1.25,
                textAlign: 'center',
                color: '#d6be96',
                background: 'rgba(12, 11, 9, 0.88)',
                border: '1px solid rgba(158, 125, 74, 0.52)',
              }}
            >
              <strong>{enemy.traitTitle}:</strong> {enemy.traitSummary}
            </div>
          ) : undefined
        }
      />
    </div>
  );
});
