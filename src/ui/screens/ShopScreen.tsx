import { useState } from 'react';
import { resolveDeckCard } from '../../core/deck/deckService';
import {
  SHOP_CARD_UPGRADE_PRICE,
  SHOP_REROLL_PRICE,
} from '../../core/events/shopEngine';
import { playUiSfx } from '../audio/soundEngine';
import { CardView } from '../components/CardView';
import { DeckCardGrid } from '../components/DeckCardGrid';
import { CornerBannerBtn, RibbonTitle } from '../components/DiegeticUi';
import { GoldIcon, HUD_UI_ASSETS, RerollIcon } from '../components/GameIcons';
import { ModalDialog } from '../components/ModalDialog';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';

/**
 * Slay-the-Spire Merchant Rug Shop Screen (>= 90% parity):
 * - Textured merchant carpet over darkened myth scene.
 * - Top row of cards with Coin icon + gold/red price tag strictly BELOW each card.
 * - Bottom row: loose Relic icon + Prepared Offering (#112), Reroll, and Purge / Temperar (#105).
 */
export function ShopScreen() {
  const { state, catalogs, dispatch } = useGame();
  const { isCompactHeight } = useMobileEnvironment();
  const shop = state.shopState;
  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const [selectingRemoval, setSelectingRemoval] = useState(false);
  const [selectingUpgrade, setSelectingUpgrade] = useState(false);

  if (!shop) {
    return null;
  }

  const upgradableCards = state.character.deck.filter((entry) => !entry.upgraded);
  const upgradePrice = shop.cardUpgradePrice ?? SHOP_CARD_UPGRADE_PRICE;
  const showUpgradeService = state.currentMythIndex >= 1;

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
        padding: '8px clamp(12px, 3vw, 24px) 58px',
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
          margin: 'auto 0',
          padding: 'clamp(18px, 2.4vw, 26px) clamp(24px, 4vw, 48px) clamp(20px, 2.6vw, 28px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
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
            filter: 'brightness(0.68) contrast(1.08)',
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
            flexWrap: 'wrap',
            gap: 16,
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
                  {offer.sold
                    ? 'Vendido'
                    : affordable
                    ? offer.price
                    : `${offer.price} (Insuf.)`}
                </span>
              </div>
            );
          })}
        </div>

        {/* Bottom Row: Relics left, Shop Reroll center, Card Removal placard right */}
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
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e9e2d2', textShadow: '0 2px 4px #000' }}>
                    {offer.relic.name}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-bone)', maxWidth: 190, textShadow: '0 2px 4px #000' }}>
                    {offer.relic.description}
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontWeight: 700,
                      textShadow: '0 2px 4px #000',
                      color: offer.sold
                        ? 'var(--muted-moss)'
                        : affordable
                        ? '#c2a069'
                        : '#cf746d',
                    }}
                  >
                    <GoldIcon size={15} />
                    {offer.sold
                      ? 'Adquirida'
                      : affordable
                      ? offer.price
                      : `${offer.price} (Insuf.)`}
                  </span>
                </button>
              );
            })}

            {/* Unique Tactical Combat Offering (#112) */}
            {shop.offeringOffer &&
              (() => {
                const offeringOffer = shop.offeringOffer;
                const affordable = state.character.gold >= offeringOffer.price;
                const alreadyEquipped = Boolean(state.preparedOfferingId);
                const disabled = offeringOffer.sold || !affordable;
                return (
                  <button
                    key={offeringOffer.offerId}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      playUiSfx('SHOP_BUY');
                      dispatch({
                        type: 'BUY_SHOP_OFFERING',
                        offerId: offeringOffer.offerId,
                      });
                    }}
                    data-testid="shop-offering-btn"
                    title={
                      alreadyEquipped
                        ? `Substitui Oferenda ativa (${catalogs.preparedOfferings?.[state.preparedOfferingId!]?.name ?? state.preparedOfferingId}) — limite de 1 ativa por vez.`
                        : offeringOffer.offering.description
                    }
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      background: 'rgba(15, 13, 9, 0.72)',
                      border: '1px solid rgba(158, 125, 74, 0.45)',
                      borderRadius: 6,
                      boxShadow: 'none',
                      padding: '10px 12px',
                      maxWidth: 204,
                      opacity: offeringOffer.sold ? 0.35 : 1,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: '#e6d1a4',
                        textShadow: '0 2px 4px #000',
                      }}
                    >
                      Oferenda: {offeringOffer.offering.name}
                    </span>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        color: 'var(--text-bone)',
                        textShadow: '0 1px 3px #000',
                      }}
                    >
                      {offeringOffer.offering.description}
                    </span>
                    {alreadyEquipped && !offeringOffer.sold && (
                      <span style={{ fontSize: '0.68rem', color: '#d4ab73', fontWeight: 700 }}>
                        Substitui Oferenda ativa (1 máx.)
                      </span>
                    )}
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontWeight: 700,
                        textShadow: '0 2px 4px #000',
                        color: offeringOffer.sold
                          ? 'var(--muted-moss)'
                          : affordable
                          ? '#c2a069'
                          : '#cf746d',
                      }}
                    >
                      <GoldIcon size={15} />
                      {offeringOffer.sold
                        ? 'Ativa'
                        : affordable
                        ? offeringOffer.price
                        : `${offeringOffer.price} (Insuf.)`}
                    </span>
                  </button>
                );
              })()}
          </div>

          {/* Paid Card Reroll (once per Shop visit #73) */}
          {(() => {
            const rerollPrice = shop.rerollPrice ?? SHOP_REROLL_PRICE;
            const rerollAffordable = state.character.gold >= rerollPrice;
            const rerollDisabled = Boolean(shop.rerolled) || !rerollAffordable;
            return (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={rerollDisabled}
                  onClick={() => {
                    playUiSfx('SHOP_BUY');
                    dispatch({ type: 'REROLL_SHOP' });
                  }}
                  data-testid="shop-reroll-btn"
                  aria-label={shop.rerolled ? 'Cartas Renovadas' : 'Renovar Cartas'}
                  title={
                    shop.rerolled
                      ? 'Cartas já renovadas nesta loja.'
                      : 'Substitui as 4 cartas à venda por novas ofertas deste mito (1 uso por loja).'
                  }
                  style={{
                    width: 54,
                    height: 54,
                    padding: 0,
                    borderRadius: '50%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: shop.rerolled
                      ? 'rgba(10, 12, 14, 0.72)'
                      : 'radial-gradient(circle, rgba(28, 34, 38, 0.96) 0%, rgba(10, 13, 16, 0.96) 100%)',
                    border: shop.rerolled
                      ? '1px solid rgba(137, 143, 146, 0.35)'
                      : rerollAffordable
                      ? '1px solid rgba(207, 212, 214, 0.6)'
                      : '1px solid rgba(163, 73, 66, 0.5)',
                    boxShadow: shop.rerolled
                      ? 'none'
                      : '0 6px 16px rgba(0, 0, 0, 0.85), inset 0 0 12px rgba(207, 212, 214, 0.08)',
                    color: shop.rerolled ? 'var(--muted-moss)' : '#e4e7e8',
                    opacity: shop.rerolled ? 0.5 : 1,
                  }}
                >
                  <RerollIcon
                    size={26}
                    color={
                      shop.rerolled
                        ? '#6c7377'
                        : rerollAffordable
                        ? '#e4e7e8'
                        : '#9a7e7b'
                    }
                  />
                </button>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    textShadow: '0 2px 4px #000',
                    color: shop.rerolled
                      ? 'var(--muted-moss)'
                      : rerollAffordable
                      ? '#c2a069'
                      : '#cf746d',
                  }}
                >
                  <GoldIcon size={15} />
                  {shop.rerolled
                    ? 'Esgotado'
                    : rerollAffordable
                    ? rerollPrice
                    : `${rerollPrice} (Insuf.)`}
                </span>
              </div>
            );
          })()}

          <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start', flexWrap: 'wrap', justifyContent: 'center' }}>
            {showUpgradeService && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  disabled={
                    Boolean(shop.cardUpgraded) ||
                    state.character.gold < upgradePrice ||
                    upgradableCards.length === 0
                  }
                  onClick={() => {
                    playUiSfx('CLICK');
                    setSelectingUpgrade(true);
                  }}
                  data-testid="toggle-upgrade-card-btn"
                  style={{
                    position: 'relative',
                    width: 162,
                    height: 204,
                    background:
                      'linear-gradient(180deg, rgba(24, 20, 14, 0.94) 0%, rgba(11, 12, 14, 0.96) 100%)',
                    border: '1.5px solid rgba(158, 125, 74, 0.62)',
                    borderRadius: 6,
                    boxShadow: '0 12px 24px rgba(0, 0, 0, 0.8)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '22px 14px 24px',
                    opacity: shop.cardUpgraded ? 0.45 : 1,
                  }}
                >
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '0.88rem',
                      fontWeight: 700,
                      color: '#e6d1a4',
                      textShadow: '0 2px 4px #000',
                    }}
                  >
                    Temperar Carta ◆+
                  </div>
                  <span
                    style={{
                      fontSize: '0.76rem',
                      color: '#d6be96',
                      fontWeight: 700,
                    }}
                  >
                    Forjar Carta (+)
                  </span>
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      color: '#dcd3bb',
                      textShadow: '0 1px 3px #000',
                    }}
                  >
                    {shop.cardUpgraded
                      ? 'Já utilizada'
                      : upgradableCards.length === 0
                      ? 'Baralho no máximo'
                      : 'Evolui 1 carta (+)'}
                  </span>
                </button>

                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontWeight: 700,
                    color: shop.cardUpgraded
                      ? 'var(--muted-moss)'
                      : state.character.gold >= upgradePrice && upgradableCards.length > 0
                      ? '#c2a069'
                      : '#cf746d',
                  }}
                >
                  <GoldIcon size={15} />
                  {shop.cardUpgraded
                    ? 'Esgotado'
                    : state.character.gold >= upgradePrice
                    ? upgradePrice
                    : `${upgradePrice} (Insuf.)`}
                </span>
              </div>
            )}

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
                width: 162,
                height: 204,
                background: 'transparent',
                border: 'none',
                boxShadow: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '22px 14px 24px',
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
              {shop.cardRemoved
                ? 'Esgotado'
                : state.character.gold >= shop.cardRemovalPrice
                ? shop.cardRemovalPrice
                : `${shop.cardRemovalPrice} (Insuf.)`}
            </span>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom-left Leave Banner */}
      <div style={{ position: 'fixed', bottom: isCompactHeight ? 10 : 22, left: 0, zIndex: 'var(--z-floating-nav, 20)' }}>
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
        <ModalDialog
          onClose={() => setSelectingRemoval(false)}
          topOffset={isCompactHeight ? 36 : 44}
          zIndex="var(--z-inline-modal, 45)"
          background="rgba(5, 6, 8, 0.96)"
          backdropBlur={6}
          ariaLabel="Escolha uma Carta para Expurgar"
          testId="shop-removal-modal"
          contentStyle={{ maxWidth: 920 }}
          footer={
            <CornerBannerBtn
              label="Cancelar"
              direction="left"
              onClick={() => {
                playUiSfx('CLICK');
                setSelectingRemoval(false);
              }}
            />
          }
        >
          <RibbonTitle title="Escolha uma Carta para Expurgar" />
          <DeckCardGrid
            cards={state.character.deck}
            cardsCatalog={catalogs.cards}
            stats={state.character.stats}
            keyPrefix="shop-rem"
            onSelect={(uid, idx) => {
              playUiSfx('CARD_PURGE');
              dispatch({ type: 'REMOVE_SHOP_CARD', cardUid: uid, deckIndex: idx });
              setSelectingRemoval(false);
            }}
          />
        </ModalDialog>
      )}

      {/* Modal Before -> + Upgrade Selector for Shop (#105) */}
      {selectingUpgrade && !shop.cardUpgraded && (
        <ModalDialog
          onClose={() => setSelectingUpgrade(false)}
          topOffset={isCompactHeight ? 36 : 44}
          zIndex="var(--z-inline-modal, 45)"
          background="rgba(5, 6, 8, 0.96)"
          backdropBlur={6}
          ariaLabel="Escolha uma Carta para Temperar (+)"
          testId="shop-upgrade-modal"
          contentStyle={{ maxWidth: 960 }}
          footer={
            <CornerBannerBtn
              label="Cancelar"
              direction="left"
              onClick={() => {
                playUiSfx('CLICK');
                setSelectingUpgrade(false);
              }}
            />
          }
        >
          <RibbonTitle title={`Escolha uma Carta para Temperar (${upgradePrice} Ouro)`} />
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
                  key={`${entry.uid}-shop-upg`}
                  data-testid={`shop-upgrade-pair-${entry.cardId}`}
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
                    footerLabel="Confirmar ◆+"
                    onClick={() => {
                      playUiSfx('SHOP_BUY');
                      dispatch({ type: 'UPGRADE_SHOP_CARD', cardUid: entry.uid });
                      setSelectingUpgrade(false);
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
