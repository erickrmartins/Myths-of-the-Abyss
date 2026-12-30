import { memo, useMemo } from 'react';
import { resolveDeckCard } from '../../core/deck/deckService';
import type { CardDefinition } from '../../core/types';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';
import { CardView } from './CardView';
import { CornerBannerBtn } from './DiegeticUi';
import { ModalDialog } from './ModalDialog';

/**
 * Translucent full-viewport Card Grid overlay positioned below HudBar (`top: 44px`),
 * matching Slay the Spire's 5-column card viewer with bottom-left Return ribbon.
 */
export const DeckModal = memo(function DeckModal() {
  const { state, catalogs, activeOverlay, closeOverlay } = useGame();
  const { isCompactHeight } = useMobileEnvironment();

  const { title, subtitle, cardsToShow } = useMemo(() => {
    if (activeOverlay === 'DRAW' && state.activeCombat) {
      const list = [...state.activeCombat.drawPile]
        .sort((a, b) => a.definition.name.localeCompare(b.definition.name))
        .map((c) => ({ key: c.instanceId, card: c.definition }));
      return {
        title: `Pilha de Compra (${list.length})`,
        subtitle: 'Cartas restantes neste ciclo (ordem ocultada).',
        cardsToShow: list,
      };
    }
    if (activeOverlay === 'DISCARD' && state.activeCombat) {
      const list = state.activeCombat.discardPile.map((c) => ({
        key: c.instanceId,
        card: c.definition,
      }));
      return {
        title: `Pilha de Descarte (${list.length})`,
        subtitle: 'Cartas já jogadas ou descartadas neste ciclo.',
        cardsToShow: list,
      };
    }
    const list: Array<{ key: string; card: CardDefinition }> = state.character.deck
      .map((entry) => {
        const def = resolveDeckCard(entry, catalogs.cards);
        return def ? { key: entry.uid, card: def } : null;
      })
      .filter((item): item is { key: string; card: CardDefinition } => Boolean(item));
    return {
      title: `Baralho da Sombra (${state.character.deck.length})`,
      subtitle: 'Todas as cartas permanentes da jornada.',
      cardsToShow: list,
    };
  }, [
    activeOverlay,
    state.activeCombat,
    state.character.deck,
    catalogs.cards,
  ]);

  if (
    activeOverlay !== 'DECK' &&
    activeOverlay !== 'DRAW' &&
    activeOverlay !== 'DISCARD'
  ) {
    return null;
  }

  return (
    <ModalDialog
      onClose={closeOverlay}
      topOffset={isCompactHeight ? 36 : 44}
      zIndex="var(--z-overlay-peek, 55)"
      background="rgba(10, 13, 16, 0.88)"
      padding={isCompactHeight ? '10px 14px 10px' : '20px 24px 20px'}
      ariaLabelledBy="pile-modal-title"
      testId="pile-modal"
      contentStyle={{ maxWidth: 960 }}
      footer={<CornerBannerBtn label="Voltar" direction="left" onClick={closeOverlay} />}
    >
      <div style={{ textAlign: 'center' }}>
        <h2 id="pile-modal-title" style={{ color: '#e4e7e8', fontSize: '1.35rem' }}>
          {title}
        </h2>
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
                <div
                  key={id}
                  className="badge"
                  data-testid={`deck-divine-${id}`}
                  style={{
                    color: '#cfd4d6',
                    borderColor: 'rgba(158, 125, 74, 0.45)',
                    display: 'inline-flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 2,
                    padding: '5px 10px',
                  }}
                >
                  <strong style={{ fontSize: '0.78rem' }}>
                    {el.deityName} — {el.elementName}
                  </strong>
                  {el.passiveSummary && (
                    <span style={{ fontSize: '0.7rem', color: '#d6be96', fontWeight: 500 }}>
                      {el.passiveSummary}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {activeOverlay === 'DECK' &&
          state.character.mutationIds.length > 0 &&
          catalogs.mutations && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              {state.character.mutationIds.map((id) => {
                const mut = catalogs.mutations?.[id];
                if (!mut) return null;
                return (
                  <div
                    key={id}
                    className="badge"
                    data-testid={`deck-mutation-${id}`}
                    style={{
                      color: '#ebb5af',
                      borderColor: 'rgba(184, 79, 67, 0.5)',
                      background: 'rgba(34, 14, 14, 0.88)',
                      display: 'inline-flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 2,
                      padding: '5px 10px',
                    }}
                  >
                    <strong style={{ fontSize: '0.78rem' }}>◈ {mut.name}</strong>
                    <span style={{ fontSize: '0.7rem', color: '#cfd4d6', fontWeight: 500 }}>
                      {mut.bonusSummary} · {mut.penaltySummary}
                    </span>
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
                <img src={relic.iconPath} alt={relic.name} decoding="async" style={{ width: 32, height: 32 }} />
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
              width: '100%',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(172px, 172px))',
              gap: 16,
              justifyContent: 'center',
            }}
          >
            {cardsToShow.map(({ key, card }) => (
              <CardView
                key={key}
                card={card}
                stats={state.character.stats}
                statuses={state.activeCombat?.playerStatuses}
                disabled
              />
            ))}
          </div>
        )}
    </ModalDialog>
  );
});
