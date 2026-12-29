import { useEffect, useState } from 'react';
import { applyDivineElementChoice } from '../../core/divine/divineEngine';
import type { DivineElementDefinition } from '../../core/types';
import { playUiSfx } from '../audio/soundEngine';
import { RibbonTitle } from '../components/DiegeticUi';
import { ShadowLayeredSprite } from '../components/ShadowLayeredSprite';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';

const STAT_LABELS = {
  strength: 'Força',
  agility: 'Agilidade',
  intellect: 'Intelecto',
  constitution: 'Constituição',
} as const;

function DivineEmblemIcon({ element }: { element: DivineElementDefinition }) {
  const color =
    element.primaryStat === 'strength'
      ? '#9e7d4a'
      : element.primaryStat === 'agility'
      ? '#769194'
      : element.primaryStat === 'intellect'
      ? '#7a5366'
      : '#8b9470';

  if (element.primaryStat === 'strength') {
    return (
      <svg width="56" height="56" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="24" fill="#1b2024" stroke={color} strokeWidth="2.5" />
        <path d="M18 46l24-24m-6-6l12 12-6 6-12-12 6-6z" stroke={color} strokeWidth="4" strokeLinecap="round" fill={color} />
      </svg>
    );
  }
  if (element.primaryStat === 'agility') {
    return (
      <svg width="56" height="56" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="24" fill="#1b2024" stroke={color} strokeWidth="2.5" />
        <path d="M36 12L20 34h12l-4 18 18-24H34l2-16z" fill={color} stroke="#e9e2d2" strokeWidth="1.5" />
      </svg>
    );
  }
  if (element.primaryStat === 'intellect') {
    return (
      <svg width="56" height="56" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="24" fill="#1b2024" stroke={color} strokeWidth="2.5" />
        <circle cx="32" cy="32" r="14" stroke={color} strokeWidth="3" strokeDasharray="5 3" />
        <circle cx="32" cy="32" r="6" fill="#9e7d4a" />
      </svg>
    );
  }
  return (
    <svg width="56" height="56" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="24" fill="#1b2024" stroke={color} strokeWidth="2.5" />
      <path d="M32 14L16 22v12c0 10 7 16 16 18 9-2 16-8 16-18V22L32 14z" fill={color} stroke="#e9e2d2" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Slay-the-Spire Choose a Relic Boss Reward Screen (>= 90% parity):
 * - Single non-scrolling view over darkened arena.
 * - A Sombra stands left live-previewing hovered Divine Element equipment layers.
 * - Mystical teal mist halo at center crowned by RibbonTitle (`Escolha Divina`),
 *   displaying all 4 deities in a single horizontal row + detailed tooltip placard underneath.
 */
export function DivineChoiceScreen() {
  const { state, catalogs, dispatch } = useGame();
  const { isCompactHeight } = useMobileEnvironment();
  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const [selectedElementId, setSelectedElementId] = useState<string | null>(
    () => state.divineChoices[0]?.id ?? null
  );
  const [hoveredElementId, setHoveredElementId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedElementId((prev) =>
      prev && state.divineChoices.some((el) => el.id === prev)
        ? prev
        : state.divineChoices[0]?.id ?? null
    );
    setHoveredElementId(null);
  }, [state.divineChoices]);

  if (state.divineChoices.length === 0) {
    return null;
  }

  const activePreviewId = hoveredElementId ?? selectedElementId;

  const focusedElement =
    state.divineChoices.find((el) => el.id === activePreviewId) ??
    state.divineChoices[0];

  const confirmedTarget =
    state.divineChoices.find((el) => el.id === selectedElementId) ??
    focusedElement;

  const previewEquippedIds = hoveredElementId
    ? [...state.character.divineElementIds, hoveredElementId]
    : selectedElementId
    ? [...state.character.divineElementIds, selectedElementId]
    : state.character.divineElementIds;

  return (
    <main
      style={{
        flex: 1,
        minHeight: 0,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '16px clamp(12px, 3vw, 28px) 24px',
        overflowY: 'auto',
        overflowX: 'hidden',
        backgroundImage: currentMyth
          ? `linear-gradient(rgba(5, 6, 8, 0.44), rgba(5, 6, 8, 0.78)), url(${currentMyth.backdropPath})`
          : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1120,
          margin: 'auto 0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          gap: 18,
          flexWrap: 'wrap',
        }}
      >
        {/* Left: Live A Sombra Preview Wearing Hovered Divine Layer */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            flexShrink: 0,
            filter: 'drop-shadow(0 12px 24px #000)',
          }}
        >
          <ShadowLayeredSprite
            baseSpritePath={catalogs.races[state.character.raceId].baseSpritePath}
            wispFramePaths={catalogs.races[state.character.raceId].shadowWispFrames}
            equippedDivineIds={previewEquippedIds}
            divineCatalog={catalogs.divineElements}
            size={isCompactHeight ? 120 : 190}
            className="shadow-idle"
          />
          <span style={{ fontSize: '0.74rem', color: 'var(--text-bone)', textAlign: 'center', maxWidth: 170 }}>
            Prévia na Sombra + 100% HP restaurado
          </span>
        </div>

        {/* Center Halo Cloud with Responsive Divine Elements Grid */}
        <section
          style={{
            flex: '1 1 320px',
            width: '100%',
            maxWidth: 640,
            padding: '14px clamp(10px, 2.5vw, 18px) 20px',
            borderRadius: '44% 48% 42% 46% / 30% 34% 32% 28%',
            background:
              'radial-gradient(ellipse at center, rgba(137, 143, 146, 0.24) 0%, rgba(29, 33, 37, 0.35) 55%, rgba(5, 6, 8, 0) 80%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <RibbonTitle title="Escolha Divina" />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))',
              gap: 10,
              width: '100%',
            }}
          >
            {state.divineChoices.map((el) => {
              const isSelected = selectedElementId === el.id;
              const isFocused = focusedElement?.id === el.id;
              return (
                <button
                  key={el.id}
                  type="button"
                  aria-pressed={isSelected}
                  onMouseEnter={() => setHoveredElementId(el.id)}
                  onMouseLeave={() => setHoveredElementId(null)}
                  onFocus={() => setHoveredElementId(el.id)}
                  onBlur={() => setHoveredElementId(null)}
                  onClick={() => {
                    playUiSfx('CLICK');
                    setSelectedElementId(el.id);
                  }}
                  data-testid={`divine-${el.id}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    padding: '12px 8px',
                    background: isSelected
                      ? 'rgba(18, 22, 26, 0.96)'
                      : isFocused
                      ? 'rgba(10, 12, 15, 0.9)'
                      : 'rgba(8, 10, 12, 0.65)',
                    border: isSelected
                      ? '1.5px solid #e4e7e8'
                      : isFocused
                      ? '1.5px solid rgba(207, 212, 214, 0.65)'
                      : '1px solid rgba(207, 212, 214, 0.2)',
                    boxShadow: isSelected ? '0 0 14px rgba(228, 231, 232, 0.22)' : undefined,
                    borderRadius: 4,
                    transform: isFocused || isSelected ? 'translateY(-4px)' : undefined,
                  }}
                >
                  <DivineEmblemIcon element={el} />
                  <span
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '0.94rem',
                      fontWeight: 700,
                      color: '#e4e7e8',
                    }}
                  >
                    {el.deityName}
                  </span>
                  <span style={{ fontSize: '0.74rem', color: '#aeb4b6' }}>
                    {el.elementName}
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#99a37d' }}>
                    +2 {STAT_LABELS[el.primaryStat]}
                  </span>
                  {el.passiveSummary && (
                    <span
                      style={{
                        fontSize: '0.66rem',
                        lineHeight: 1.25,
                        color: '#d6be96',
                        marginTop: 2,
                      }}
                    >
                      {el.passiveSummary}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Slay-the-Spire style Tooltip Inspection Card + Explicit Confirm Button (#12, #27) */}
          {focusedElement &&
            (() => {
              const s = state.character.stats;
              const projectedChar = applyDivineElementChoice(
                state.character,
                focusedElement
              );
              const ns = projectedChar.stats;

              return (
                <div
                  style={{
                    width: '100%',
                    maxWidth: 500,
                    padding: '10px 16px',
                    background: 'rgba(8, 10, 12, 0.94)',
                    border: '1px solid rgba(207, 212, 214, 0.28)',
                    borderRadius: 4,
                    boxShadow: '0 8px 20px rgba(0,0,0,0.9)',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#e4e7e8', fontSize: '0.92rem' }}>
                    {focusedElement.deityName} — {focusedElement.elementName}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#aeb4b6', marginTop: 4 }}>
                    {focusedElement.description} Restaura <strong style={{ color: '#99a37d' }}>100% do novo HP máx.</strong> ao entrar no próximo mito.
                  </div>
                  {focusedElement.passiveSummary && (
                    <div
                      data-testid="divine-passive-preview"
                      style={{
                        fontSize: '0.8rem',
                        color: '#d6be96',
                        marginTop: 5,
                        fontWeight: 600,
                      }}
                    >
                      Passiva Divina: {focusedElement.passiveSummary}
                    </div>
                  )}
                  <div
                    data-testid="divine-stat-preview"
                    style={{
                      marginTop: 7,
                      paddingTop: 6,
                      borderTop: '1px solid rgba(207, 212, 214, 0.14)',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: '#cfd4d6',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '4px 10px',
                    }}
                  >
                    <span style={{ color: '#99a37d' }}>
                      HP Máx: {state.character.maxHp} → {projectedChar.maxHp}
                    </span>
                    <span>F {s.strength}→{ns.strength}</span>
                    <span>A {s.agility}→{ns.agility}</span>
                    <span>I {s.intellect}→{ns.intellect}</span>
                    <span>C {s.constitution}→{ns.constitution}</span>
                  </div>
                </div>
              );
            })()}

          {confirmedTarget && (
            <button
              type="button"
              className="btn-primary"
              data-testid="confirm-divine-btn"
              onClick={() => {
                playUiSfx('DIVINE_CHOOSE');
                dispatch({
                  type: 'CHOOSE_DIVINE_ELEMENT',
                  elementId: confirmedTarget.id,
                });
              }}
            >
              Incorporar Dádiva: {confirmedTarget.deityName}
            </button>
          )}
        </section>
      </div>
    </main>
  );
}
