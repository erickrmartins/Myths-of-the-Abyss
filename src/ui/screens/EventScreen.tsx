import { useState } from 'react';
import {
  meetsEventCondition,
  previewEventOutcomeHpAndStats,
} from '../../core/events/eventEngine';
import { playCombatSfx, playUiSfx } from '../audio/soundEngine';
import { DeckCardGrid } from '../components/DeckCardGrid';
import { CornerBannerBtn, RibbonTitle } from '../components/DiegeticUi';
import { EventArtwork } from '../components/EventArtwork';
import { ModalDialog } from '../components/ModalDialog';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';

/**
 * Slay-the-Spire 2-Column Narrative Event Screen (>= 90% parity):
 * - Overhanging top-left RibbonTitle (`O Fio de Ariadne`, etc.).
 * - Left column: Framed 260x260 dark-fantasy event artwork.
 * - Right column: Narrative copy above stacked beveled choice bars; 5-col modal for card removal.
 */
export function EventScreen() {
  const { state, catalogs, dispatch } = useGame();
  const { isCompactHeight } = useMobileEnvironment();
  const evState = state.eventState;
  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const [removingChoiceId, setRemovingChoiceId] = useState<string | null>(null);

  if (!evState) {
    return null;
  }

  const { event, selectedChoiceId, outcomeText } = evState;

  return (
    <main
      style={{
        flex: 1,
        minHeight: 0,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        overflowY: 'auto',
        overflowX: 'hidden',
        padding: 'clamp(14px, 3vw, 24px)',
        backgroundImage: currentMyth
          ? `linear-gradient(rgba(5, 6, 8, 0.44), rgba(5, 6, 8, 0.78)), url(${currentMyth.backdropPath})`
          : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <section
        style={{
          width: '100%',
          maxWidth: 940,
          margin: 'auto 0',
          background: '#080a0c',
          border: '1px solid rgba(207, 212, 214, 0.24)',
          borderRadius: 4,
          padding: '12px clamp(16px, 3vw, 28px) 28px',
          boxShadow: '0 22px 54px rgba(0, 0, 0, 0.9)',
          position: 'relative',
        }}
      >
        {/* Top-left overhanging Event Ribbon matching StS The Cleric */}
        <div style={{ marginTop: -24, marginLeft: 'clamp(-36px, -2vw, -12px)' }}>
          <RibbonTitle title={event.title} align="left" size="md" />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isCompactHeight
              ? 'minmax(140px, 185px) 1fr'
              : 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: isCompactHeight ? 16 : 28,
            alignItems: 'center',
            marginTop: isCompactHeight ? 6 : 10,
          }}
        >
          {/* Left Column: Framed Artwork */}
          <div
            style={{
              width: '100%',
              maxWidth: isCompactHeight ? 175 : 290,
              aspectRatio: '1 / 1',
              margin: '0 auto',
              borderRadius: 3,
              border: '1px solid rgba(207, 212, 214, 0.25)',
              overflow: 'hidden',
              boxShadow: '0 10px 26px rgba(0, 0, 0, 0.85)',
            }}
          >
            <EventArtwork eventId={event.id} />
          </div>

          {/* Right Column: Narrative + Stacked Action Choice Bars */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: isCompactHeight ? 12 : 22,
              minHeight: isCompactHeight ? 0 : 260,
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: '1rem',
                lineHeight: 1.65,
                color: '#cfd4d6',
              }}
            >
              {selectedChoiceId ? outcomeText : event.narrative}
            </p>

            {!selectedChoiceId ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {event.choices.map((choice) => {
                  const missingGold =
                    choice.requiresGold !== undefined &&
                    state.character.gold < choice.requiresGold;
                  const missingCard =
                    (choice.requiresDeckCard || choice.outcome.removeCard) &&
                    state.character.deck.length <= 1;
                  const missingCondition = !meetsEventCondition(
                    state.character,
                    choice.requiresCondition
                  );
                  const duplicateMutation = Boolean(
                    choice.outcome.addMutationId &&
                      state.character.mutationIds.includes(choice.outcome.addMutationId)
                  );
                  const disabled = Boolean(
                    missingGold || missingCard || missingCondition || duplicateMutation
                  );
                  const projected = previewEventOutcomeHpAndStats(
                    state.character,
                    choice.outcome,
                    catalogs.modifiers ?? {}
                  );
                  const isLethal = state.character.hp > 0 && projected.hp <= 0;

                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (choice.outcome.removeCard) {
                          playUiSfx('CLICK');
                          setRemovingChoiceId(choice.id);
                        } else {
                          const netHpDelta = projected.hp - state.character.hp;
                          if (netHpDelta > 0) {
                            playCombatSfx('HEAL');
                          } else if (netHpDelta < 0 && projected.hp > 0) {
                            playCombatSfx('HIT_PLAYER');
                          } else if (netHpDelta === 0) {
                            playUiSfx('EVENT_CHOICE');
                          }
                          dispatch({
                            type: 'CHOOSE_EVENT_OPTION',
                            choiceId: choice.id,
                          });
                        }
                      }}
                      data-testid={`event-choice-${choice.id}`}
                      style={{
                        textAlign: 'left',
                        padding: '10px 18px',
                        background:
                          'linear-gradient(90deg, rgba(24, 28, 32, 0.94) 0%, rgba(10, 12, 15, 0.96) 100%)',
                        border: '1px solid rgba(207, 212, 214, 0.38)',
                        clipPath: 'polygon(0 0, 97% 0, 100% 50%, 97% 100%, 0 100%)',
                      }}
                    >
                      <span style={{ fontWeight: 700, color: '#e4e7e8' }}>
                        {choice.label}
                      </span>
                      <div style={{ fontSize: '0.8rem', color: '#9ea4a7', marginTop: 2 }}>
                        {choice.description}
                        {missingCard && (
                          <span style={{ display: 'block', color: '#cf746d', marginTop: 2 }}>
                            Mínimo de 1 carta no baralho (requer ao menos 2 cartas).
                          </span>
                        )}
                        {(missingCondition || missingGold || duplicateMutation) && (
                          <span
                            data-testid={`event-condition-hint-${choice.id}`}
                            style={{ display: 'block', color: '#cf746d', marginTop: 2 }}
                          >
                            {duplicateMutation
                              ? `Mutação já incorporada (${catalogs.mutations?.[choice.outcome.addMutationId ?? '']?.name ?? choice.outcome.addMutationId}).`
                              : choice.requiresCondition?.label ??
                                `Ouro insuficiente (requer ${choice.requiresGold} Ouro).`}
                          </span>
                        )}
                        {isLethal && (
                          <span style={{ display: 'block', color: '#e06c60', fontWeight: 700, marginTop: 2 }}>
                            ⚠ Risco fatal: seu HP chegará a 0!
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    playUiSfx('CLICK');
                    dispatch({ type: 'ACKNOWLEDGE_EVENT_OUTCOME' });
                  }}
                  data-testid="acknowledge-event-btn"
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '11px 18px',
                    background:
                      'linear-gradient(90deg, rgba(38, 43, 48, 0.95) 0%, rgba(14, 17, 20, 0.96) 100%)',
                    border: '1px solid rgba(207, 212, 214, 0.52)',
                    color: '#edf0f1',
                    fontWeight: 700,
                    clipPath: 'polygon(0 0, 97% 0, 100% 50%, 97% 100%, 0 100%)',
                  }}
                >
                  {evState.pendingCombatEnemyIds && evState.pendingCombatEnemyIds.length > 0
                    ? 'Iniciar Combate'
                    : 'Prosseguir'}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5-Column Modal for Deck Card Removal Option */}
      {removingChoiceId && !selectedChoiceId && (
        <ModalDialog
          onClose={() => setRemovingChoiceId(null)}
          topOffset={isCompactHeight ? 36 : 44}
          zIndex="var(--z-inline-modal, 45)"
          background="rgba(5, 6, 8, 0.96)"
          backdropBlur={6}
          ariaLabel="Escolha 1 Carta para Remover"
          testId="event-removal-modal"
          contentStyle={{ maxWidth: 920 }}
          footer={
            <CornerBannerBtn
              label="Cancelar"
              direction="left"
              onClick={() => {
                playUiSfx('CLICK');
                setRemovingChoiceId(null);
              }}
            />
          }
        >
          <RibbonTitle title="Escolha 1 Carta para Remover" />
          <DeckCardGrid
            cards={state.character.deck}
            cardsCatalog={catalogs.cards}
            stats={state.character.stats}
            keyPrefix="ev"
            onSelect={(uid, idx) => {
              playUiSfx('CARD_PURGE');
              dispatch({
                type: 'CHOOSE_EVENT_OPTION',
                choiceId: removingChoiceId,
                discardCardUid: uid,
                discardDeckIndex: idx,
              });
              setRemovingChoiceId(null);
            }}
          />
        </ModalDialog>
      )}
    </main>
  );
}
