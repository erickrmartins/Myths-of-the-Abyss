import { useState } from 'react';
import { resolveDeckCard } from '../../core/deck/deckService';
import { PREPARATION_HEAL_RATIO } from '../../core/events/preparationEngine';
import { playCombatSfx, playUiSfx } from '../audio/soundEngine';
import { CardView } from '../components/CardView';
import { DeckCardGrid } from '../components/DeckCardGrid';
import { CornerBannerBtn, RibbonTitle } from '../components/DiegeticUi';
import { HUD_UI_ASSETS } from '../components/GameIcons';
import { ModalDialog } from '../components/ModalDialog';
import { ShadowLayeredSprite } from '../components/ShadowLayeredSprite';
import { useGame } from '../context/GameContext';

/**
 * Slay-the-Spire Rest Site Preparation Screen (>= 90% parity):
 * - Full-bleed myth scene with A Sombra left gazing toward an ember brazier right.
 * - Misty center-top cloud containing 3 mutually exclusive medallions:
 *   Heal 25%, Gacha Altar, or Temperar na Névoa (#105 card + upgrade).
 */
export function PreparationScreen() {
  const { state, catalogs, dispatch } = useGame();
  const prep = state.preparationState;
  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const [choosingGachaCard, setChoosingGachaCard] = useState(false);
  const [choosingUpgradeCard, setChoosingUpgradeCard] = useState(false);
  const [hoveredOption, setHoveredOption] = useState<'HEAL' | 'GACHA' | 'UPGRADE'>('HEAL');

  if (!prep) {
    return null;
  }

  const healAmount = Math.ceil(state.character.maxHp * PREPARATION_HEAL_RATIO);
  const deckTooSmall = state.character.deck.length <= 1;
  const upgradableCards = state.character.deck.filter((entry) => !entry.upgraded);

  if (prep.gachaFeedback?.resolved) {
    const won = prep.gachaFeedback.wonCard;
    if (prep.upgradeFeedback?.resolved) {
    const upgraded = prep.upgradeFeedback.upgradedCard;
    return (
      <main
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
          backgroundImage: currentMyth
            ? `linear-gradient(rgba(10, 12, 14, 0.72), rgba(10, 12, 14, 0.9)), url(${currentMyth.backdropPath})`
            : undefined,
          backgroundSize: 'cover',
        }}
      >
        <section
          className="panel"
          style={{
            maxWidth: 520,
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            alignItems: 'center',
            textAlign: 'center',
          }}
          data-testid="upgrade-feedback-banner"
        >
          <RibbonTitle title="Tempera na Névoa Concluída" size="md" />
          <p style={{ margin: 0, color: 'var(--text-bone)', fontSize: '0.96rem' }}>
            {`"${prep.upgradeFeedback.cardName}" foi forjada em sua forma aprimorada:`}
          </p>
          <CardView card={upgraded} stats={state.character.stats} disabled />
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              playUiSfx('CLICK');
              dispatch({ type: 'DISMISS_PREPARATION_FEEDBACK' });
            }}
            data-testid="dismiss-upgrade-feedback-btn"
          >
            Confirmar e Seguir ao Chefe
          </button>
        </section>
      </main>
    );
  }

  return (
      <main
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
          backgroundImage: currentMyth
            ? `linear-gradient(rgba(10, 12, 14, 0.72), rgba(10, 12, 14, 0.9)), url(${currentMyth.backdropPath})`
            : undefined,
          backgroundSize: 'cover',
        }}
      >
        <section
          className="panel"
          style={{
            maxWidth: 520,
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            alignItems: 'center',
            textAlign: 'center',
          }}
          data-testid="gacha-feedback-banner"
        >
          <RibbonTitle title="Resultado da Oferenda" size="md" />
          <p style={{ margin: 0, color: 'var(--text-bone)', fontSize: '0.96rem' }}>
            {`Você ofertou "${prep.gachaFeedback.discardedCardName}" e recebeu:`}
          </p>
          {won && <CardView card={won} stats={state.character.stats} disabled />}
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              playUiSfx('CLICK');
              dispatch({ type: 'DISMISS_PREPARATION_FEEDBACK' });
            }}
            data-testid="dismiss-gacha-feedback-btn"
          >
            Confirmar e Seguir ao Chefe
          </button>
        </section>
      </main>
    );
  }

  if (prep.upgradeFeedback?.resolved) {
    const upgraded = prep.upgradeFeedback.upgradedCard;
    return (
      <main
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
          backgroundImage: currentMyth
            ? `linear-gradient(rgba(10, 12, 14, 0.72), rgba(10, 12, 14, 0.9)), url(${currentMyth.backdropPath})`
            : undefined,
          backgroundSize: 'cover',
        }}
      >
        <section
          className="panel"
          style={{
            maxWidth: 520,
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            alignItems: 'center',
            textAlign: 'center',
          }}
          data-testid="upgrade-feedback-banner"
        >
          <RibbonTitle title="Tempera na Névoa Concluída" size="md" />
          <p style={{ margin: 0, color: 'var(--text-bone)', fontSize: '0.96rem' }}>
            {`"${prep.upgradeFeedback.cardName}" foi forjada em sua forma aprimorada:`}
          </p>
          <CardView card={upgraded} stats={state.character.stats} disabled />
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              playUiSfx('CLICK');
              dispatch({ type: 'DISMISS_PREPARATION_FEEDBACK' });
            }}
            data-testid="dismiss-upgrade-feedback-btn"
          >
            Confirmar e Seguir ao Chefe
          </button>
        </section>
      </main>
    );
  }

  return (
    <main
      style={{
        flex: 1,
        minHeight: 0,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        padding: 'clamp(14px, 3vw, 24px) clamp(14px, 4vw, 36px)',
        overflowY: 'auto',
        overflowX: 'hidden',
        backgroundImage: currentMyth
          ? `linear-gradient(rgba(5, 6, 8, 0.42), rgba(5, 6, 8, 0.72)), url(${currentMyth.backdropPath})`
          : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Center-top translucent Sanctuary thought veil matching Slay the Spire Rest Site */}
      <section
        style={{
          marginTop: 12,
          padding: 'clamp(16px, 3vw, 26px) clamp(16px, 5vw, 46px)',
          borderRadius: '50% 45% 48% 42%',
          background:
            'radial-gradient(ellipse at center, rgba(207, 212, 214, 0.14) 0%, rgba(137, 143, 146, 0.06) 55%, rgba(5, 6, 8, 0) 76%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          zIndex: 5,
          textAlign: 'center',
          maxWidth: '100%',
        }}
      >
        <h2
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(1.06rem, 2.6vw, 1.3rem)',
            color: '#f2ead7',
            textShadow: '0 2px 8px #000',
          }}
        >
          Hex 9 • Santuário de Preparação
        </h2>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'clamp(16px, 4vw, 36px)',
            alignItems: 'flex-start',
            justifyContent: 'center',
          }}
        >
          {/* Binary Option 1: Heal 25% */}
          <button
            type="button"
            onMouseEnter={() => setHoveredOption('HEAL')}
            onFocus={() => setHoveredOption('HEAL')}
            onClick={() => {
              playCombatSfx('HEAL');
              dispatch({ type: 'CHOOSE_PREPARATION_HEAL' });
            }}
            data-testid="prep-heal-btn"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              background: 'transparent',
              border: 'none',
              boxShadow: 'none',
            }}
          >
            <div
              style={{
                width: 152,
                height: 152,
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: hoveredOption === 'HEAL' ? 'scale(1.06)' : undefined,
                filter:
                  hoveredOption === 'HEAL'
                    ? 'drop-shadow(0 0 12px rgba(207, 212, 214, 0.48)) drop-shadow(0 8px 18px rgba(0,0,0,0.88))'
                    : 'drop-shadow(0 8px 18px rgba(0,0,0,0.88))',
                transition: 'transform 140ms ease, filter 140ms ease',
              }}
            >
              <img
                src={HUD_UI_ASSETS.prepMedallionRest}
                alt=""
                aria-hidden="true"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            <span
              style={{
                fontWeight: 700,
                color: '#cfd4d6',
                fontSize: '0.96rem',
                textShadow: '0 2px 4px #000',
              }}
            >
              Descansar (+{healAmount} HP)
            </span>
          </button>

          {/* Binary Option 2: Gacha Altar */}
          <button
            type="button"
            disabled={deckTooSmall}
            onMouseEnter={() => setHoveredOption('GACHA')}
            onFocus={() => setHoveredOption('GACHA')}
            onClick={() => {
              playUiSfx('CLICK');
              setChoosingGachaCard(true);
            }}
            data-testid="prep-gacha-btn"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              background: 'transparent',
              border: 'none',
              boxShadow: 'none',
            }}
          >
            <div
              style={{
                width: 152,
                height: 152,
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: deckTooSmall ? 0.5 : 1,
                transform: hoveredOption === 'GACHA' && !deckTooSmall ? 'scale(1.06)' : undefined,
                filter:
                  hoveredOption === 'GACHA' && !deckTooSmall
                    ? 'drop-shadow(0 0 12px rgba(207, 212, 214, 0.48)) drop-shadow(0 8px 18px rgba(0,0,0,0.88))'
                    : 'drop-shadow(0 8px 18px rgba(0,0,0,0.88))',
                transition: 'transform 140ms ease, filter 140ms ease',
              }}
            >
              <img
                src={HUD_UI_ASSETS.prepMedallionGacha}
                alt=""
                aria-hidden="true"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            <span
              style={{
                fontWeight: 700,
                color: deckTooSmall ? 'var(--muted-moss)' : '#cfd4d6',
                fontSize: '0.96rem',
                textShadow: '0 2px 4px #000',
              }}
            >
              {deckTooSmall ? 'Mínimo 1 Carta' : 'Altar de Transmutação'}
            </span>
          </button>

          {/* Option 3: Temperar na Névoa (+ Upgrade #105) */}
          <button
            type="button"
            disabled={upgradableCards.length === 0}
            onMouseEnter={() => setHoveredOption('UPGRADE')}
            onFocus={() => setHoveredOption('UPGRADE')}
            onClick={() => {
              playUiSfx('CLICK');
              setChoosingUpgradeCard(true);
            }}
            data-testid="prep-upgrade-btn"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              background: 'transparent',
              border: 'none',
              boxShadow: 'none',
            }}
          >
            <div
              style={{
                width: 152,
                height: 152,
                borderRadius: '50%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                background:
                  'radial-gradient(circle, rgba(32, 26, 17, 0.94) 0%, rgba(10, 12, 15, 0.95) 75%)',
                border: '2px solid rgba(158, 125, 74, 0.72)',
                opacity: upgradableCards.length === 0 ? 0.45 : 1,
                transform:
                  hoveredOption === 'UPGRADE' && upgradableCards.length > 0
                    ? 'scale(1.06)'
                    : undefined,
                filter:
                  hoveredOption === 'UPGRADE' && upgradableCards.length > 0
                    ? 'drop-shadow(0 0 14px rgba(158, 125, 74, 0.55)) drop-shadow(0 8px 18px rgba(0,0,0,0.88))'
                    : 'drop-shadow(0 8px 18px rgba(0,0,0,0.88))',
                transition: 'transform 140ms ease, filter 140ms ease',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '2.1rem',
                  fontWeight: 700,
                  color: '#e6d1a4',
                  textShadow: '0 0 12px rgba(158, 125, 74, 0.55)',
                }}
              >
                ◆+
              </span>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: '#c2a069',
                  textTransform: 'uppercase',
                }}
              >
                Forja Abissal
              </span>
            </div>
            <span
              style={{
                fontWeight: 700,
                color: upgradableCards.length === 0 ? 'var(--muted-moss)' : '#e6d1a4',
                fontSize: '0.96rem',
                textShadow: '0 2px 4px #000',
              }}
            >
              {upgradableCards.length === 0 ? 'Baralho no Máximo' : 'Temperar na Névoa'}
            </span>
          </button>
        </div>

        <p
          style={{
            margin: 0,
            fontSize: '0.94rem',
            fontWeight: 600,
            color: '#f4efe3',
            textShadow: '0 2px 4px #000',
            maxWidth: 460,
          }}
        >
          {hoveredOption === 'HEAL'
            ? `Recupera 25% do HP máximo (+${healAmount} HP) antes de enfrentar o Chefe.`
            : hoveredOption === 'UPGRADE'
            ? upgradableCards.length === 0
              ? 'Todas as cartas do baralho já foram aprimoradas (+).'
              : 'Evolua permanentemente 1 carta elegível do baralho para sua forma +.'
            : deckTooSmall
            ? 'Altar indisponível com apenas 1 carta no baralho (mínimo exigido).'
            : 'Sacrifique 1 carta permanente para transmutá-la em 1 carta garantida deste mito.'}
        </p>
      </section>

      {/* Bottom Atmospheric Ground Scene: A Sombra (left) & Brazier Altar (right) */}
      <section
        style={{
          width: '100%',
          maxWidth: 1080,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 12,
          padding: '0 clamp(8px, 3vw, 32px)',
          pointerEvents: 'none',
        }}
      >
        <div style={{ filter: 'drop-shadow(0 12px 24px #000)' }}>
          <ShadowLayeredSprite
            baseSpritePath={catalogs.races[state.character.raceId].baseSpritePath}
            wispFramePaths={catalogs.races[state.character.raceId].shadowWispFrames}
            equippedDivineIds={state.character.divineElementIds}
            divineCatalog={catalogs.divineElements}
            size={200}
            className="shadow-idle"
          />
        </div>

        <img
          src={HUD_UI_ASSETS.prepBrazier}
          alt="Braseiro do Santuário"
          style={{
            width: 'clamp(140px, 24vw, 220px)',
            height: 'clamp(140px, 24vw, 220px)',
            objectFit: 'contain',
            filter: 'drop-shadow(0 14px 28px rgba(0, 0, 0, 0.92))',
          }}
        />
      </section>

      {/* 5-Column Modal for Choosing Card to Discard into Gacha */}
      {choosingGachaCard && !deckTooSmall && (
        <ModalDialog
          onClose={() => setChoosingGachaCard(false)}
          topOffset={44}
          zIndex="var(--z-inline-modal, 45)"
          background="rgba(5, 6, 8, 0.96)"
          backdropBlur={6}
          ariaLabel="Escolha 1 Carta para Sacrificar"
          testId="prep-gacha-modal"
          contentStyle={{ maxWidth: 920 }}
          footer={
            <CornerBannerBtn
              label="Cancelar"
              direction="left"
              onClick={() => {
                playUiSfx('CLICK');
                setChoosingGachaCard(false);
              }}
            />
          }
        >
          <RibbonTitle title="Escolha 1 Carta para Sacrificar" />
          <DeckCardGrid
            cards={state.character.deck}
            cardsCatalog={catalogs.cards}
            stats={state.character.stats}
            keyPrefix="gacha"
            onSelect={(uid, idx) => {
              playUiSfx('CARD_PURGE');
              dispatch({
                type: 'CHOOSE_PREPARATION_GACHA',
                discardCardUid: uid,
                discardDeckIndex: idx,
              });
            }}
          />
        </ModalDialog>
      )}

      {/* Modal Before -> + Upgrade Selector for Temperar na Névoa (#105) */}
      {choosingUpgradeCard && upgradableCards.length > 0 && (
        <ModalDialog
          onClose={() => setChoosingUpgradeCard(false)}
          topOffset={44}
          zIndex="var(--z-inline-modal, 45)"
          background="rgba(5, 6, 8, 0.96)"
          backdropBlur={6}
          ariaLabel="Escolha 1 Carta para Temperar (+)"
          testId="prep-upgrade-modal"
          contentStyle={{ maxWidth: 960 }}
          footer={
            <CornerBannerBtn
              label="Cancelar"
              direction="left"
              onClick={() => {
                playUiSfx('CLICK');
                setChoosingUpgradeCard(false);
              }}
            />
          }
        >
          <RibbonTitle title="Temperar na Névoa — Escolha 1 Carta (+)" />
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
              width: '100%',
              alignItems: 'center',
            }}
          >
            {upgradableCards.map((entry) => {
              const beforeCard = resolveDeckCard(entry, catalogs.cards);
              const afterCard = resolveDeckCard(
                { ...entry, upgraded: true },
                catalogs.cards
              );
              if (!beforeCard || !afterCard) return null;
              return (
                <div
                  key={`${entry.uid}-prep-upg`}
                  data-testid={`prep-upgrade-pair-${entry.cardId}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    padding: '10px 16px',
                    borderRadius: 6,
                    background: 'rgba(12, 13, 16, 0.85)',
                    border: '1px solid rgba(158, 125, 74, 0.35)',
                  }}
                >
                  <CardView card={beforeCard} stats={state.character.stats} disabled />
                  <span style={{ fontSize: '1.3rem', fontWeight: 700, color: '#9e7d4a' }}>
                    →
                  </span>
                  <CardView
                    card={afterCard}
                    stats={state.character.stats}
                    playable
                    footerLabel="Temperar ◆+"
                    onClick={() => {
                      playCombatSfx('STATUS');
                      dispatch({
                        type: 'CHOOSE_PREPARATION_UPGRADE',
                        cardUid: entry.uid,
                      });
                      setChoosingUpgradeCard(false);
                    }}
                  />
                </div>
              );
            })}
          </div>
        </ModalDialog>
      )}
    </main>
  );
}
