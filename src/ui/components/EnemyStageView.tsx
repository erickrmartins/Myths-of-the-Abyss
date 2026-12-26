import { resolveEnemyAttackDamage } from '../../core/combat/resolveCardValue';
import type { CombatEnemyState } from '../../core/types';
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

export interface FloatingPopup {
  id: number;
  text: string;
  color: string;
}

interface EnemyStageViewProps {
  enemy: CombatEnemyState;
  selected: boolean;
  showTargetHint: boolean;
  hurt?: boolean;
  lunging?: boolean;
  popups?: FloatingPopup[];
  onSelect: () => void;
}

/**
 * Box-free Slay-the-Spire enemy presentation on the arena floor:
 * - Floating borderless Intent icon + large bold number overhead
 * - 4 golden/amber corner target brackets `[ ]` on the selected enemy
 * - Unified EntityHealthBar beneath feet
 */
export function EnemyStageView({
  enemy,
  selected,
  showTargetHint,
  hurt = false,
  lunging = false,
  popups,
  onSelect,
}: EnemyStageViewProps) {
  const dead = enemy.hp <= 0;
  const intent = enemy.intents[enemy.currentIntentIndex % enemy.intents.length];

  let intentColor = '#cfd4d6';
  let intentText = '?';
  let intentTooltip = 'Intenção desconhecida';
  let intentIcon = <DivineStarIcon size={24} />;

  if (intent) {
    if (intent.type === 'ATTACK') {
      const dmg = resolveEnemyAttackDamage(intent, enemy.statuses);
      intentColor = '#cf746d';
      intentText = `${dmg}${intent.hits && intent.hits > 1 ? `×${intent.hits}` : ''}`;
      intentTooltip = `Pretende atacar por ${intentText} de dano`;
      intentIcon = <SwordIcon size={26} />;
    } else if (intent.type === 'DEFEND') {
      intentColor = '#8daab0';
      intentText = `+${intent.value}`;
      intentTooltip = `Pretende ganhar +${intent.value} de Defesa`;
      intentIcon = <ShieldIcon size={25} />;
    } else if (intent.type === 'BUFF') {
      const labelPt = STATUS_PT[intent.statusId ?? 'STRENGTH'] ?? 'Força';
      intentColor = '#93afb2';
      intentText = intent.blockValue ? `+${intent.value}/+${intent.blockValue}` : `+${intent.value}`;
      intentTooltip = intent.description ?? `Pretende fortalecer (${labelPt} +${intent.value})`;
      intentIcon = <BuffIntentIcon size={26} />;
    } else if (intent.type === 'DEBUFF') {
      const labelPt = STATUS_PT[intent.statusId ?? 'WEAK'] ?? 'Fraqueza';
      intentColor = '#b08397';
      intentText = `${intent.value}`;
      intentTooltip = intent.description ?? `Pretende aplicar ${intent.value} de ${labelPt}`;
      intentIcon = <DebuffIntentIcon size={26} />;
    }
  }

  const spriteSize = enemy.category === 'BOSS' ? 208 : 176;

  return (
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
        padding: '4px 8px',
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        opacity: dead ? 0.28 : 1,
        position: 'relative',
      }}
    >
      {/* Floating capsule-free Intent above head */}
      {!dead && (
        <div
          title={intentTooltip}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            marginBottom: -4,
            filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.95))',
          }}
        >
          {intentIcon}
          <span
            style={{
              fontSize: '1.28rem',
              fontWeight: 700,
              color: intentColor,
              textShadow: '0 2px 4px #000, 0 0 8px rgba(0,0,0,0.9)',
            }}
          >
            {intentText}
          </span>
        </div>
      )}

      {/* Sprite with 4 corner targeting brackets (Slay the Spire style) */}
      <div
        style={{
          position: 'relative',
          width: spriteSize,
          height: spriteSize,
          display: 'flex',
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
          <div
            style={{
              position: 'absolute',
              top: 4,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
              pointerEvents: 'none',
              zIndex: 30,
            }}
          >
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
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
          }}
        />
      </div>

      {/* Name + AGI + EntityHealthBar beneath feet */}
      <div
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: '0.86rem',
          fontWeight: 700,
          color: selected && showTargetHint ? '#e4e7e8' : '#b2b8ba',
          textShadow: '0 2px 4px rgba(0, 0, 0, 0.95)',
        }}
      >
        {enemy.name}{' '}
        <span style={{ fontSize: '0.72rem', color: 'var(--text-bone)', fontWeight: 600 }}>
          (AGI {enemy.agility})
        </span>
      </div>

      <EntityHealthBar
        hp={enemy.hp}
        maxHp={enemy.maxHp}
        block={enemy.block}
        statuses={dead ? { POISON: 0, BURN: 0, STRENGTH: 0, WEAK: 0 } : enemy.statuses}
        width={enemy.category === 'BOSS' ? 224 : 196}
      />
    </button>
  );
}
