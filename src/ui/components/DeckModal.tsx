import { useGame } from '../context/GameContext';
import { CardView } from './CardView';
import { CornerBannerBtn } from './DiegeticUi';

/**
 * Translucent full-viewport Card Grid overlay positioned below HudBar (`top: 44px`),
 * matching Slay the Spire's 5-column card viewer with bottom-left Return ribbon.
 */
export function DeckModal() {
  const { state, catalogs, activeOverlay, closeOverlay } = useGame();

  if (
    activeOverlay !== 'DECK' &&
    activeOverlay !== 'DRAW' &&
    activeOverlay !== 'DISCARD'
  ) {
    return null;
  }

  let title = `Grimório da Sombra (${state.character.deck.length})`;
  let subtitle = 'Todas as cartas permanentes da jornada.';
  let cardsToShow = state.character.deck;

  if (activeOverlay === 'DRAW' && state.activeCombat) {
    cardsToShow = [...state.activeCombat.drawPile]
      .map((c) => c.definition)
      .sort((a, b) => a.name.localeCompare(b.name));
    title = `Pilha de Compra (${cardsToShow.length})`;
    subtitle = 'Cartas restantes neste ciclo (ordem ocultada).';
  } else if (activeOverlay === 'DISCARD' && state.activeCombat) {
    cardsToShow = state.activeCombat.discardPile.map((c) => c.definition);
    title = `Pilha de Descarte (${cardsToShow.length})`;
    subtitle = 'Cartas já jogadas ou descartadas neste ciclo.';
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 44,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(10, 13, 16, 0.88)',
        zIndex: 'var(--z-overlay-peek, 55)',
        overflowY: 'auto',
        padding: '22px 24px 82px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 18,
      }}
      onClick={closeOverlay}
      data-testid="pile-modal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 940,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ color: '#e4e7e8', fontSize: '1.35rem' }}>{title}</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-bone)' }}>
            {subtitle}
          </p>
        </div>

        {activeOverlay === 'DECK' && state.character.divineElementIds.length > 0 && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            {state.character.divineElementIds.map((id) => {
              const el = catalogs.divineElements[id];
              if (!el) return null;
              return (
                <div key={id} className="badge" style={{ color: '#cfd4d6', borderColor: 'rgba(158, 125, 74, 0.45)' }}>
                  {el.deityName} — {el.elementName}
                </div>
              );
            })}
          </div>
        )}

        {activeOverlay === 'DECK' && state.character.relics.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 14,
              justifyContent: 'center',
              padding: '6px 0',
            }}
          >
            {state.character.relics.map((relic) => (
              <div
                key={relic.id}
                style={{
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                  maxWidth: 320,
                  background: 'rgba(10, 12, 15, 0.85)',
                  padding: '6px 10px',
                  borderRadius: 4,
                  border: '1px solid rgba(158, 125, 74, 0.35)',
                }}
              >
                <img src={relic.iconPath} alt={relic.name} style={{ width: 32, height: 32 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#e4e7e8' }}>
                    {relic.name}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-bone)' }}>
                    {relic.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {cardsToShow.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--muted-moss)', margin: '24px 0' }}>
            Nenhuma carta nesta pilha no momento.
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(158px, 158px))',
              gap: 18,
              justifyContent: 'center',
            }}
          >
            {cardsToShow.map((card, idx) => (
              <CardView
                key={`${card.id}-${idx}`}
                card={card}
                stats={state.character.stats}
                statuses={state.activeCombat?.playerStatuses}
                disabled
              />
            ))}
          </div>
        )}
      </div>

      {/* Bottom-left Return ribbon matching Slay the Spire */}
      <div
        style={{ position: 'fixed', bottom: 22, left: 0, zIndex: 45 }}
        onClick={(e) => e.stopPropagation()}
      >
        <CornerBannerBtn label="Voltar" direction="left" onClick={closeOverlay} />
      </div>
    </div>
  );
}
