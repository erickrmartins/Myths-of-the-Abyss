import { useState } from 'react';
import { playCombatSfx, playUiSfx } from '../audio/soundEngine';
import { CardView } from '../components/CardView';
import { CornerBannerBtn, RibbonTitle } from '../components/DiegeticUi';
import { HUD_UI_ASSETS } from '../components/GameIcons';
import { ModalDialog } from '../components/ModalDialog';
import { ShadowLayeredSprite } from '../components/ShadowLayeredSprite';
import { useGame } from '../context/GameContext';

/**
 * Slay-the-Spire Rest Site Preparation Screen (>= 90% parity):
 * - Full-bleed myth scene with A Sombra left gazing toward an ember brazier right.
 * - Misty center-top cloud containing two large binary pictorial medallions (Heal 25% vs Gacha).
 * - Concise dynamic single-line description below hovered/active option; 5-col modal for Gacha discard.
 */
export function PreparationScreen() {
  const { state, catalogs, dispatch } = useGame();
  const prep = state.preparationState;
  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const [choosingGachaCard, setChoosingGachaCard] = useState(false);
  const [hoveredOption, setHoveredOption] = useState<'HEAL' | 'GACHA'>('HEAL');

  if (!prep) {
    return null;
  }

  const healAmount = Math.ceil(state.character.maxHp * 0.25);
  const deckTooSmall = state.character.deck.length <= 1;

  if (prep.gachaFeedback?.resolved) {
    const won = prep.gachaFeedback.wonCard;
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
            {won
              ? `Você ofertou "${prep.gachaFeedback.discardedCardName}" e recebeu:`
              : `Você ofertou "${prep.gachaFeedback.discardedCardName}", mas o vazio nada devolveu.`}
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
      {choosingGachaCard && !prep.gachaUsed && !deckTooSmall && (
        <ModalDialog
          onClose={() => setChoosingGachaCard(false)}
          topOffset={44}
          zIndex="var(--z-inline-modal, 45)"
          background="rgba(8, 10, 12, 0.9)"
          padding="24px 20px 104px"
          ariaLabel="Escolha 1 Carta para Sacrificar"
          testId="prep-gacha-modal"
          contentStyle={{ maxWidth: 920 }}
        >
          <RibbonTitle title="Escolha 1 Carta para Sacrificar" />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(158px, 158px))',
              gap: 16,
              maxWidth: 900,
              width: '100%',
              justifyContent: 'center',
            }}
          >
            {state.character.deck.map((card, idx) => (
              <CardView
                key={`${card.id}-gacha-${idx}`}
                card={card}
                stats={state.character.stats}
                playable
                onClick={() => {
                  playUiSfx('EVENT_CHOICE');
                  dispatch({
                    type: 'CHOOSE_PREPARATION_GACHA',
                    discardDeckIndex: idx,
                  });
                  setChoosingGachaCard(false);
                }}
              />
            ))}
          </div>

          <div style={{ position: 'fixed', bottom: 22, left: 0, zIndex: 45 }}>
            <CornerBannerBtn
              label="Cancelar"
              direction="left"
              onClick={() => {
                playUiSfx('CLICK');
                setChoosingGachaCard(false);
              }}
            />
          </div>
        </ModalDialog>
      )}
    </main>
  );
}
