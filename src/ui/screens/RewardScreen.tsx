import { useState } from 'react';
import { playUiSfx } from '../audio/soundEngine';
import { CardView } from '../components/CardView';
import { CornerBannerBtn, RibbonTitle } from '../components/DiegeticUi';
import { DeckCardsIcon, GoldIcon } from '../components/GameIcons';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';

/**
 * Slay-the-Spire Rewards Screen (>= 90% parity):
 * - Darkened myth scene behind narrow slate column crowned by `Espólios da Jornada` RibbonTitle.
 * - Clickable reward strips (Gold, Relic with SVG icon, "Adicionar 1 Carta ao Baralho").
 * - Card draft opens cleanly centered with explicit Pular option; Skip/Continue ribbon bottom-right.
 */
export function RewardScreen() {
  const { state, catalogs, dispatch } = useGame();
  const { isCompactHeight } = useMobileEnvironment();
  const [draftingCards, setDraftingCards] = useState(false);

  const reward = state.pendingReward;
  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];

  if (!reward) {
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
        justifyContent: isCompactHeight ? 'flex-start' : 'center',
        overflowY: 'auto',
        overflowX: 'hidden',
        padding: isCompactHeight ? '8px 16px 52px' : 20,
        backgroundImage: currentMyth
          ? `linear-gradient(rgba(5, 6, 8, 0.44), rgba(5, 6, 8, 0.78)), url(${currentMyth.backdropPath})`
          : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {!draftingCards ? (
        <section
          style={{
            width: 390,
            maxWidth: '100%',
            margin: isCompactHeight ? 'auto 0' : undefined,
            background: 'linear-gradient(180deg, rgba(16, 19, 23, 0.96) 0%, rgba(6, 8, 10, 0.98) 100%)',
            border: '1px solid rgba(207, 212, 214, 0.24)',
            borderRadius: 4,
            padding: isCompactHeight ? '0 16px 14px' : '0 22px 26px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.9)',
            display: 'flex',
            flexDirection: 'column',
            gap: isCompactHeight ? 8 : 12,
          }}
        >
          <div style={{ marginTop: isCompactHeight ? -10 : -22 }}>
            <RibbonTitle title="Espólios!" />
          </div>

          {!reward.goldClaimed ? (
            <button
              type="button"
              onClick={() => {
                playUiSfx('SHOP_BUY');
                dispatch({ type: 'CLAIM_REWARD_GOLD' });
              }}
              data-testid="claim-gold-btn"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 16px',
                background: 'linear-gradient(90deg, rgba(24, 28, 32, 0.92), rgba(12, 14, 17, 0.92))',
                border: '1px solid rgba(158, 125, 74, 0.45)',
                borderRadius: 4,
                fontSize: '0.98rem',
                fontWeight: 700,
              }}
            >
              <GoldIcon size={22} />
              <span>+{reward.gold} de Ouro</span>
            </button>
          ) : (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 6,
                background: 'rgba(15, 19, 22, 0.55)',
                color: 'var(--muted-moss)',
                fontSize: '0.88rem',
              }}
            >
              ✓ +{reward.gold} Ouro coletado
            </div>
          )}

          {reward.relicChoice &&
            (!reward.relicClaimed ? (
              <button
                type="button"
                onClick={() => {
                  playUiSfx('DIVINE_CHOOSE');
                  dispatch({ type: 'CLAIM_REWARD_RELIC' });
                }}
                data-testid="claim-relic-btn"
                title={reward.relicChoice.description}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 14px',
                  background: 'linear-gradient(90deg, rgba(28, 31, 34, 0.92), rgba(14, 16, 19, 0.92))',
                  border: '1px solid rgba(158, 125, 74, 0.55)',
                  borderRadius: 4,
                  textAlign: 'left',
                }}
              >
                <img
                  src={reward.relicChoice.iconPath}
                  alt={reward.relicChoice.name}
                  decoding="async"
                  style={{ width: 32, height: 32, flexShrink: 0 }}
                />
                <div>
                  <div style={{ fontWeight: 700, color: '#e4e7e8', fontSize: '0.95rem' }}>
                    {reward.relicChoice.name}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-bone)' }}>
                    {reward.relicChoice.description}
                  </div>
                </div>
              </button>
            ) : (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 6,
                  background: 'rgba(15, 19, 22, 0.55)',
                  color: 'var(--muted-moss)',
                  fontSize: '0.88rem',
                }}
              >
                ✓ Relíquia obtida: {reward.relicChoice.name}
              </div>
            ))}

          {!reward.cardClaimed ? (
            <button
              type="button"
              onClick={() => {
                playUiSfx('CLICK');
                setDraftingCards(true);
              }}
              data-testid="open-reward-cards-btn"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 16px',
                background: 'linear-gradient(90deg, rgba(24, 28, 32, 0.92), rgba(12, 14, 17, 0.92))',
                border: '1px solid rgba(118, 145, 148, 0.45)',
                borderRadius: 4,
                fontSize: '0.98rem',
                fontWeight: 700,
              }}
            >
              <DeckCardsIcon size={22} color="#789A9B" />
              <span>Adicionar 1 Carta ao Baralho</span>
            </button>
          ) : (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 6,
                background: 'rgba(15, 19, 22, 0.55)',
                color: 'var(--muted-moss)',
                fontSize: '0.88rem',
              }}
            >
              ✓ Carta adicionada ao baralho
            </div>
          )}
        </section>
      ) : (
        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: isCompactHeight ? 10 : 32,
            padding: isCompactHeight ? '4px 16px 56px' : '20px 32px 96px',
          }}
        >
          <RibbonTitle title="Escolha uma Carta" />

          <div
            style={{
              display: 'flex',
              gap: isCompactHeight ? 16 : 26,
              flexWrap: isCompactHeight ? 'nowrap' : 'wrap',
              justifyContent: 'center',
              transform: isCompactHeight ? 'scale(0.84)' : undefined,
              transformOrigin: 'top center',
            }}
          >
            {reward.cardChoices.map((card) => (
              <CardView
                key={card.id}
                card={card}
                stats={state.character.stats}
                playable
                onClick={() => {
                  playUiSfx('CLICK');
                  dispatch({ type: 'CLAIM_REWARD_CARD', cardId: card.id });
                  setDraftingCards(false);
                }}
              />
            ))}
          </div>

          <div
            style={{
              position: 'fixed',
              bottom: isCompactHeight ? 10 : 22,
              left: 0,
              zIndex: 'var(--z-floating-nav, 20)',
            }}
          >
            <CornerBannerBtn
              label="Pular Escolha"
              direction="left"
              testId="skip-card-draft-btn"
              onClick={() => {
                playUiSfx('CLICK');
                setDraftingCards(false);
              }}
            />
          </div>
        </section>
      )}

      {/* Bottom Tip matching Slay the Spire */}
      {!draftingCards && (
        <p
          style={{
            marginTop: 18,
            fontSize: '0.84rem',
            color: 'var(--text-bone)',
            textAlign: 'center',
          }}
        >
          Dica: Cada mito garante ao menos 5 batalhas, 1 evento, 1 loja e o santuário antes do Chefe.
        </p>
      )}

      {/* Bottom-right Continue / Skip Rewards arrow banner matching Slay the Spire */}
      {!draftingCards && (
        <div style={{ position: 'fixed', bottom: isCompactHeight ? 10 : 22, right: 0, zIndex: 20 }}>
          <CornerBannerBtn
            label={reward.grantsDivineChoice ? 'Dádiva Divina' : 'Avançar'}
            direction="right"
            testId="finish-reward-btn"
            onClick={() => {
              playUiSfx('CLICK');
              dispatch({ type: 'FINISH_REWARD' });
            }}
          />
        </div>
      )}
    </main>
  );
}
