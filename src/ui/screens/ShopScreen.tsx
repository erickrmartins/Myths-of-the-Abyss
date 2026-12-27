import { useState } from 'react';
import { playUiSfx } from '../audio/soundEngine';
import { CardView } from '../components/CardView';
import { CornerBannerBtn, RibbonTitle } from '../components/DiegeticUi';
import { GoldIcon, HUD_UI_ASSETS } from '../components/GameIcons';
import { useGame } from '../context/GameContext';

/**
 * Slay-the-Spire Merchant Rug Shop Screen (>= 90% parity):
 * - Textured merchant carpet over darkened myth scene.
 * - Top row of cards with Coin icon + gold/red price tag strictly BELOW each card.
 * - Bottom row: loose Relic icon + price tag + tooltip on left, Card Removal placard on right.
 * - Card Removal opens a clean 5-column Choose-a-Card modal; Leave ribbon anchored bottom-left.
 */
export function ShopScreen() {
  const { state, catalogs, dispatch } = useGame();
  const shop = state.shopState;
  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const [selectingRemoval, setSelectingRemoval] = useState(false);

  if (!shop) {
    return null;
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
        justifyContent: 'center',
        padding: '10px 24px 24px',
        backgroundImage: currentMyth
          ? `linear-gradient(rgba(5, 6, 8, 0.44), rgba(5, 6, 8, 0.74)), url(${currentMyth.backdropPath})`
          : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Painted Fringed Merchant Tapestry Rug */}
      <section
        style={{
          width: '100%',
          maxWidth: 1060,
          padding: '28px 38px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          position: 'relative',
          filter: 'drop-shadow(0 24px 48px rgba(0,0,0,0.92))',
        }}
      >
        <img
          src={HUD_UI_ASSETS.shopMerchantRug}
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
        {/* Top Row: Cards for Sale + Price underneath each card */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'flex-start',
            flexWrap: 'nowrap',
            gap: 12,
          }}
        >
          {shop.cardOffers.map((offer) => {
            const affordable = state.character.gold >= offer.price;
            const disabled = offer.sold || !affordable;

            return (
              <div
                key={offer.offerId}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div style={{ opacity: offer.sold ? 0.22 : 1 }}>
                  <CardView
                    card={offer.card}
                    stats={state.character.stats}
                    disabled={disabled}
                    playable={!disabled}
                    onClick={() => {
                      playUiSfx('SHOP_BUY');
                      dispatch({ type: 'BUY_SHOP_CARD', offerId: offer.offerId });
                    }}
                  />
                </div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: '0.96rem',
                    fontWeight: 700,
                    color: offer.sold
                      ? 'var(--muted-moss)'
                      : affordable
                      ? '#c2a069'
                      : '#cf746d',
                    textShadow: '0 2px 4px #000',
                  }}
                >
                  <GoldIcon size={15} />
                  {offer.sold ? 'Vendido' : offer.price}
                </span>
              </div>
            );
          })}
        </div>

        {/* Bottom Row: Relics left-center & Card Removal placard right */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 24,
            padding: '6px 24px 0',
          }}
        >
          <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
            {shop.relicOffers.map((offer) => {
              const affordable = state.character.gold >= offer.price;
              const disabled = offer.sold || !affordable;
              return (
                <button
                  key={offer.offerId}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    playUiSfx('SHOP_BUY');
                    dispatch({ type: 'BUY_SHOP_RELIC', offerId: offer.offerId });
                  }}
                  title={`${offer.relic.name}: ${offer.relic.description}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    background: 'transparent',
                    border: 'none',
                    boxShadow: 'none',
                    padding: 8,
                    opacity: offer.sold ? 0.28 : 1,
                  }}
                >
                  <img
                    src={offer.relic.iconPath}
                    alt={offer.relic.name}
                    style={{
                      width: 66,
                      height: 66,
                      filter: !disabled
                        ? 'drop-shadow(0 0 10px rgba(207, 212, 214, 0.35))'
                        : undefined,
                    }}
                  />
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e9e2d2' }}>
                    {offer.relic.name}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-bone)', maxWidth: 190 }}>
                    {offer.relic.description}
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontWeight: 700,
                      color: offer.sold
                        ? 'var(--muted-moss)'
                        : affordable
                        ? '#c2a069'
                        : '#cf746d',
                    }}
                  >
                    <GoldIcon size={15} />
                    {offer.sold ? 'Adquirida' : offer.price}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Dedicated Painted "Card Removal Service!" Placard */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              disabled={
                shop.cardRemoved ||
                state.character.gold < shop.cardRemovalPrice ||
                state.character.deck.length <= 1
              }
              onClick={() => {
                playUiSfx('CLICK');
                setSelectingRemoval(true);
              }}
              data-testid="toggle-remove-card-btn"
              style={{
                position: 'relative',
                width: 168,
                height: 222,
                background: 'transparent',
                border: 'none',
                boxShadow: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '28px 16px 30px',
                filter: 'drop-shadow(0 12px 24px rgba(0, 0, 0, 0.8))',
              }}
            >
              <img
                src={HUD_UI_ASSETS.shopPurgePlacard}
                alt=""
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  pointerEvents: 'none',
                  zIndex: 0,
                }}
              />
              <div
                style={{
                  position: 'relative',
                  zIndex: 1,
                  fontFamily: 'var(--font-display)',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  color: '#f2e8d2',
                  textShadow: '0 2px 4px #000',
                }}
              >
                Expurgar Carta
              </div>
              <span
                style={{
                  position: 'relative',
                  zIndex: 1,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: '#dcd3bb',
                  textShadow: '0 1px 3px #000',
                }}
              >
                {shop.cardRemoved
                  ? 'Já utilizada'
                  : state.character.deck.length <= 1
                  ? 'Mínimo de 1 carta'
                  : 'Remover 1 carta'}
              </span>
            </button>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontWeight: 700,
                color: shop.cardRemoved
                  ? 'var(--muted-moss)'
                  : state.character.gold >= shop.cardRemovalPrice
                  ? '#c2a069'
                  : '#cf746d',
              }}
            >
              <GoldIcon size={15} />
              {shop.cardRemoved ? 'Esgotado' : shop.cardRemovalPrice}
            </span>
          </div>
        </div>
      </section>

      {/* Bottom-left Leave Banner */}
      <div style={{ position: 'fixed', bottom: 22, left: 0, zIndex: 20 }}>
        <CornerBannerBtn
          label="Sair"
          direction="left"
          testId="leave-shop-btn"
          onClick={() => {
            playUiSfx('CLICK');
            dispatch({ type: 'LEAVE_SHOP' });
          }}
        />
      </div>

      {/* Modal 5-column Deck Selector for Card Removal */}
      {selectingRemoval && !shop.cardRemoved && (
        <div
          style={{
            position: 'fixed',
            top: 44,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(8, 10, 12, 0.88)',
            zIndex: 70,
            overflowY: 'auto',
            padding: '24px 20px 104px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
          }}
        >
          <RibbonTitle title="Escolha uma Carta para Expurgar" />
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
                key={`${card.id}-shop-rem-${idx}`}
                card={card}
                stats={state.character.stats}
                playable
                onClick={() => {
                  playUiSfx('CARD_PURGE');
                  dispatch({ type: 'REMOVE_SHOP_CARD', deckIndex: idx });
                  setSelectingRemoval(false);
                }}
              />
            ))}
          </div>

          <div style={{ position: 'fixed', bottom: 22, left: 0 }}>
            <CornerBannerBtn
              label="Cancelar"
              direction="left"
              onClick={() => {
                playUiSfx('CLICK');
                setSelectingRemoval(false);
              }}
            />
          </div>
        </div>
      )}
    </main>
  );
}
