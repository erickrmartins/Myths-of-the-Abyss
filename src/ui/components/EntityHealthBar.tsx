import { useState } from 'react';
import type { StatusId } from '../../core/types';
import { HUD_UI_ASSETS, StatusIcon } from './GameIcons';

interface EntityHealthBarProps {
  hp: number;
  maxHp: number;
  block: number;
  statuses: Record<StatusId, number>;
  width?: number;
  compactHeight?: boolean;
  testId?: string;
  belowStatusesSlot?: React.ReactNode;
}

const STATUS_META: Record<StatusId, { label: string; color: string; hint: string }> = {
  POISON: {
    label: 'Veneno',
    color: '#8B9470',
    hint: 'Causa dano de HP todo turno até o fim do combate (teto na Sombra: 20% HP máx., mín. 3).',
  },
  BURN: {
    label: 'Queimadura',
    color: '#9E7D4A',
    hint: 'Causa dano uma vez no turno e dissipa.',
  },
  STRENGTH: {
    label: 'Força',
    color: '#A34942',
    hint: 'Aumenta o dano por golpe durante todo o combate.',
  },
  WEAK: {
    label: 'Fraqueza',
    color: '#7A5366',
    hint: 'Reduz dano por golpe em 10% por pilha (máx. -40%, mín. 1) durante todo o combate.',
  },
};

/**
 * Shared combat health + block bar using the sculpted chalked-stone Shield+Bar asset:
 * - Block count sits inside the built-in hollow stone shield socket on the left.
 * - Desaturated crimson HP fill and centered numeric value sit cleanly inside the bar trough.
 */
export function EntityHealthBar({
  hp,
  maxHp,
  block,
  statuses,
  width = 188,
  compactHeight = false,
  testId,
  belowStatusesSlot,
}: EntityHealthBarProps) {
  const [inspectedStatus, setInspectedStatus] = useState<StatusId | null>(null);
  const hpPercent = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
  const hasBlock = block > 0;
  const dotDamage = (statuses.POISON ?? 0) + (statuses.BURN ?? 0);
  const isDotLethal = hp > 0 && dotDamage >= hp;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: compactHeight ? 2 : 4,
        width: `${width}px`,
      }}
      data-testid={testId}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: compactHeight ? 30 : 44,
          display: 'flex',
          alignItems: 'center',
          filter: hasBlock
            ? 'drop-shadow(0 0 8px rgba(118, 145, 148, 0.45)) drop-shadow(0 3px 6px rgba(0,0,0,0.9))'
            : 'drop-shadow(0 3px 6px rgba(0,0,0,0.9))',
        }}
      >
        <img
          src={HUD_UI_ASSETS.hpBarFrame}
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        {/* Built-in left hollow shield counter when Block > 0 */}
        {hasBlock && (
          <span
            title={`Defesa ativa: ${block}`}
            style={{
              position: 'absolute',
              left: '1%',
              width: '23%',
              top: '50%',
              transform: 'translateY(-50%)',
              textAlign: 'center',
              zIndex: 4,
              fontFamily: 'var(--font-display)',
              fontSize: '0.84rem',
              fontWeight: 700,
              color: '#a3c0c4',
              textShadow: '0 1px 4px #000',
            }}
          >
            {block}
          </span>
        )}

        {/* Dynamic crimson HP trough inside stone channel */}
        <div
          style={{
            position: 'absolute',
            left: '25.5%',
            right: '6.5%',
            top: '36%',
            bottom: '36%',
            background: 'rgba(6, 8, 10, 0.72)',
            overflow: 'hidden',
            borderRadius: 1,
            zIndex: 2,
          }}
        >
          <div
            style={{
              width: `${hpPercent}%`,
              height: '100%',
              background: hasBlock
                ? 'linear-gradient(180deg, rgba(138, 66, 61, 0.92) 0%, rgba(84, 34, 31, 0.94) 100%)'
                : 'linear-gradient(180deg, rgba(163, 73, 66, 0.92) 0%, rgba(102, 39, 34, 0.94) 100%)',
              transition: 'width 200ms ease',
            }}
          />
        </div>

        <span
          style={{
            position: 'absolute',
            left: '25.5%',
            right: '6.5%',
            top: '50%',
            transform: 'translateY(-50%)',
            textAlign: 'center',
            zIndex: 3,
            fontSize: compactHeight ? '0.68rem' : '0.74rem',
            fontWeight: 700,
            color: '#edf0f1',
            textShadow: '0 1px 3px #000, 0 0 4px #000',
            letterSpacing: '0.02em',
            pointerEvents: 'none',
          }}
        >
          {hp}/{maxHp}
        </span>
      </div>

      <div
        data-testid={testId ? `${testId}-below-dock` : 'entity-below-dock'}
        style={{
          position: 'relative',
          width: '100%',
          height: 0,
          overflow: 'visible',
          zIndex: 8,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: compactHeight ? 2 : 4,
            left: '50%',
            transform: 'translateX(-50%)',
            width: compactHeight ? Math.max(width + 38, 178) : Math.max(width + 44, 240),
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: compactHeight ? 2 : 4,
          }}
        >
          <div
            data-testid={testId ? `${testId}-status-grid` : 'entity-status-grid'}
            style={{
              display: 'grid',
              gridTemplateColumns: compactHeight
                ? 'repeat(auto-fit, minmax(56px, max-content))'
                : 'repeat(auto-fit, minmax(76px, max-content))',
              justifyContent: 'center',
              justifyItems: 'center',
              alignItems: 'center',
              gap: compactHeight ? 3 : 5,
              width: '100%',
            }}
          >
            {isDotLethal && (
              <span
                data-testid={testId ? `${testId}-dot-lethal` : 'dot-lethal-marker'}
                title={`Dano contínuo letal no próximo turno (${statuses.POISON} Veneno + ${statuses.BURN} Queimadura = ${dotDamage} >= ${hp} HP)`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  padding: compactHeight ? '1px 5px' : '2px 7px',
                  borderRadius: 4,
                  fontSize: compactHeight ? '0.6rem' : '0.68rem',
                  fontWeight: 700,
                  color: '#f2958b',
                  background: 'rgba(66, 18, 16, 0.92)',
                  border: '1px solid #cf746d',
                  whiteSpace: 'nowrap',
                }}
              >
                ⚠ Letal DoT (-{dotDamage})
              </span>
            )}
            {(Object.entries(statuses) as [StatusId, number][])
              .filter(([, val]) => val > 0)
              .map(([statusId, val]) => {
                const meta = STATUS_META[statusId];
                const isOpen = inspectedStatus === statusId;
                return (
                  <button
                    key={statusId}
                    type="button"
                    aria-pressed={isOpen}
                    aria-label={`${meta.label} ${val}: ${meta.hint}`}
                    title={meta.hint}
                    onClick={(e) => {
                      e.stopPropagation();
                      setInspectedStatus((prev) => (prev === statusId ? null : statusId));
                    }}
                    onBlur={(e) => {
                      if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node)) {
                        setInspectedStatus(null);
                      }
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: compactHeight ? 3 : 4,
                      padding: compactHeight ? '1px 5px 1px 4px' : '2px 7px 2px 5px',
                      borderRadius: 4,
                      fontSize: compactHeight ? '0.62rem' : '0.72rem',
                      fontWeight: 700,
                      color: meta.color,
                      background: isOpen ? 'rgba(24, 28, 32, 0.96)' : 'rgba(10, 12, 15, 0.9)',
                      border: `1px solid ${meta.color}`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <StatusIcon statusId={statusId} size={compactHeight ? 12 : 15} />
                    {meta.label} {val}
                  </button>
                );
              })}
          </div>
          {inspectedStatus && statuses[inspectedStatus] > 0 && (
            <div
              role="status"
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: Math.max(width + 36, 220),
                padding: '4px 8px',
                borderRadius: 4,
                background: 'rgba(8, 10, 12, 0.94)',
                border: `1px solid ${STATUS_META[inspectedStatus].color}`,
                color: '#e4e7e8',
                fontSize: '0.7rem',
                lineHeight: 1.3,
                textAlign: 'center',
                boxShadow: '0 6px 14px rgba(0, 0, 0, 0.9)',
              }}
            >
              <strong>
                {STATUS_META[inspectedStatus].label} {statuses[inspectedStatus]}:
              </strong>{' '}
              {STATUS_META[inspectedStatus].hint}
            </div>
          )}
          {belowStatusesSlot}
        </div>
      </div>
    </div>
  );
}
