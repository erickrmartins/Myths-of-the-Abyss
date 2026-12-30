import { memo, useMemo, useState } from 'react';
import {
  computeSpentUpgradeCoins,
  DEFAULT_META_UPGRADE_TIERS,
  evaluateMetaTierPurchase,
  resolveActiveMetaStatBonuses,
} from '../../core/meta/metaEngine';
import type { GameCatalogs, MetaProgressionState, StatKey } from '../../core/types';
import { META_UPGRADE_CATEGORIES } from '../../data';
import { playUiSfx } from '../audio/soundEngine';
import { ModalDialog } from './ModalDialog';

export interface MetaShopPanelProps {
  meta: MetaProgressionState;
  victories?: number;
  catalogs: GameCatalogs;
  onPurchase: (stat: StatKey) => boolean;
  onRefundAll: () => number;
  onToggleStat: (stat: StatKey) => void;
  onClose?: () => void;
  embedded?: boolean;
  onOpenEconomyGuide?: () => void;
  focusStat?: string;
}

type MetaShopModalProps = MetaShopPanelProps & {
  onClose: () => void;
};

const STAT_ORDER: readonly StatKey[] = [
  'agility',
  'strength',
  'intellect',
  'constitution',
];

/**
 * Reusable inner Altar das Cinzas panel shared between standalone modal and Dicionário do Abismo.
 */
export const MetaShopPanel = memo(function MetaShopPanel({
  meta,
  victories = 0,
  catalogs,
  onPurchase,
  onRefundAll,
  onToggleStat,
  onClose,
  embedded = false,
  onOpenEconomyGuide,
  focusStat,
}: MetaShopPanelProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const upgradesCatalog = catalogs.metaUpgrades ?? DEFAULT_META_UPGRADE_TIERS;
  const activeBonuses = useMemo(
    () => resolveActiveMetaStatBonuses(meta, upgradesCatalog),
    [meta, upgradesCatalog]
  );
  const spentTotal = useMemo(
    () => computeSpentUpgradeCoins(meta, upgradesCatalog),
    [meta, upgradesCatalog]
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
      data-testid="meta-shop-panel"
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2
            id="meta-shop-title"
            style={{ margin: 0, fontSize: embedded ? '1.08rem' : '1.18rem', color: '#e4e7e8' }}
          >
            Altar das Cinzas — Melhorias Permanentes
          </h2>
          <p
            style={{
              margin: '3px 0 0',
              fontSize: '0.78rem',
              color: 'var(--text-bone)',
            }}
          >
            Invista Moedas Abissais entre jornadas (Vitórias registradas: {victories}). Atributos-base (1/1/1/1) seguem intactos e podem ser alternados ou estornados em 100%.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            className="badge"
            data-testid="meta-shop-coins"
            style={{
              padding: '6px 12px',
              fontSize: '0.84rem',
              color: '#d6be96',
              borderColor: 'rgba(158, 125, 74, 0.72)',
              background: 'rgba(20, 17, 12, 0.9)',
            }}
          >
            ◆ {meta.abyssalCoins} Moedas Abissais
          </span>
          {!embedded && onClose && (
            <button
              type="button"
              className="btn-secondary"
              data-autofocus
              onClick={() => {
                playUiSfx('CLICK');
                onClose();
              }}
              data-testid="close-meta-shop-btn"
            >
              Fechar
            </button>
          )}
        </div>
      </div>

      {embedded && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 4,
            background: 'rgba(12, 15, 19, 0.85)',
            border: '1px solid rgba(207, 212, 214, 0.16)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            fontSize: '0.76rem',
            color: '#b7bdbf',
            lineHeight: 1.45,
          }}
        >
          <span>
            <strong style={{ color: '#e4e7e8' }}>Regras do Altar:</strong> Nível I (100, livre) · Nível II (500, requer 1 vitória) · Nível III (1.000, requer 5 vitórias). Soma máxima: 6.400 Moedas (idêntico às 50 Conquistas).
          </span>
          {onOpenEconomyGuide && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                playUiSfx('CLICK');
                onOpenEconomyGuide();
              }}
              style={{ fontSize: '0.72rem', padding: '4px 10px' }}
            >
              Origem das Moedas →
            </button>
          )}
        </div>
      )}

        {feedback && (
          <div
            role="status"
            data-testid="meta-shop-feedback"
            style={{
              padding: '8px 12px',
              borderRadius: 4,
              border: '1px solid rgba(158, 125, 74, 0.58)',
              background: 'rgba(22, 19, 14, 0.9)',
              color: '#e8d7b7',
              fontSize: '0.8rem',
            }}
          >
            {feedback}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 10,
          }}
        >
          {STAT_ORDER.map((statKey) => {
            const def = upgradesCatalog[statKey] ?? DEFAULT_META_UPGRADE_TIERS[statKey];
            const currentLevel = Math.max(
              0,
              Math.min(3, Math.floor(meta.attributeLevels[statKey] ?? 0))
            );
            const check = evaluateMetaTierPurchase(meta, statKey, upgradesCatalog, victories);
            const nextTier = check.nextTier;
            const isMaxed = currentLevel >= 3;
            const reqVictories = check.requiredVictories;
            const missingVictories = check.reason === 'REQUIRES_VICTORIES';
            const isDisabled = Boolean(meta.disabledAttributes?.[statKey]);
            const activeDelta = activeBonuses[statKey];

            return (
              <div
                key={statKey}
                data-testid={`meta-stat-card-${statKey}`}
                style={{
                  padding: '12px 14px',
                  borderRadius: 4,
                  background: isMaxed
                    ? 'linear-gradient(180deg, rgba(28, 25, 19, 0.92) 0%, rgba(12, 13, 16, 0.95) 100%)'
                    : 'rgba(11, 13, 16, 0.88)',
                border: focusStat === statKey
                    ? '1.5px solid #d6be96'
                    : isMaxed
                    ? '1px solid rgba(158, 125, 74, 0.72)'
                    : '1px solid rgba(207, 212, 214, 0.18)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <strong style={{ fontSize: '0.96rem', color: '#e4e7e8' }}>
                    {def.name}
                  </strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        letterSpacing: '0.12em',
                        color: currentLevel > 0 ? '#9e7d4a' : '#5e6468',
                      }}
                      title={`Nível ${currentLevel} de 3`}
                    >
                      {[1, 2, 3].map((lvl) => (lvl <= currentLevel ? '◆' : '◇')).join(' ')}
                    </span>
                    <span style={{ fontSize: '0.74rem', color: '#b2b8ba' }}>
                      {currentLevel}/3
                    </span>
                  </div>
                </div>

                <p
                  style={{
                    margin: 0,
                    fontSize: '0.76rem',
                    color: '#9aa1a4',
                    lineHeight: 1.4,
                    flex: 1,
                  }}
                >
                  {def.description}
                </p>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '4px 8px',
                    fontSize: '0.76rem',
                    padding: '6px 8px',
                    borderRadius: 3,
                    background: 'rgba(7, 9, 12, 0.75)',
                    border: '1px solid rgba(207, 212, 214, 0.08)',
                  }}
                >
                  <span style={{ color: '#cfd4d6' }}>
                    Bônus nas partidas:{' '}
                    <strong style={{ color: isDisabled ? '#7d8285' : '#9e7d4a' }}>
                      +{activeDelta}
                      {statKey === 'constitution' ? ` (+${activeDelta * 10} HP)` : ''}
                    </strong>
                    {isDisabled && currentLevel > 0 ? ' (Pausado)' : ''}
                  </span>
                  {nextTier && (
                    <div
                      style={{
                        flexBasis: '100%',
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '2px 8px',
                        fontSize: '0.72rem',
                      }}
                    >
                      <span style={{ color: '#aeb4b6' }}>
                        Próx.: {nextTier.summary}
                      </span>
                      <span
                        data-testid={`meta-req-${statKey}`}
                        style={{
                          color: missingVictories ? '#d69a8a' : '#8e9598',
                        }}
                      >
                        {reqVictories > 0
                          ? `Condição: ${reqVictories} ${reqVictories === 1 ? 'vitória' : 'vitórias'} (${Math.min(victories, reqVictories)}/${reqVictories})`
                          : 'Condição: livre'}
                      </span>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    marginTop: 2,
                  }}
                >
                  {isMaxed ? (
                    <span
                      data-testid={`meta-stat-maxed-${statKey}`}
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: '#9e7d4a',
                      }}
                    >
                      ✓ Nível Máximo Atingido
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={!check.allowed}
                      data-testid={`meta-buy-${statKey}`}
                      onClick={() => {
                        const ok = onPurchase(statKey);
                        if (ok && nextTier) {
                          playUiSfx('SHOP_BUY');
                          setFeedback(
                            `${nextTier.title} adquirida por ${nextTier.cost} Moedas Abissais (${nextTier.summary}).`
                          );
                        }
                      }}
                      style={{ fontSize: '0.78rem', padding: '7px 12px', flex: 1 }}
                    >
                      {missingVictories
                        ? `Requer ${reqVictories} ${reqVictories === 1 ? 'vitória' : 'vitórias'} · ${nextTier?.cost} Moedas`
                        : `${nextTier?.title} · ${nextTier?.cost} Moedas`}
                    </button>
                  )}

                  {currentLevel > 0 && (
                    <button
                      type="button"
                      className="btn-secondary"
                      data-testid={`meta-toggle-${statKey}`}
                      onClick={() => {
                        playUiSfx('CLICK');
                        onToggleStat(statKey);
                      }}
                      title="Alterna este bônus permanente entre ativo e pausado para desafios"
                      style={{ fontSize: '0.72rem', padding: '6px 10px' }}
                    >
                      {isDisabled ? 'Ativar' : 'Pausar'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            borderTop: '1px solid rgba(207, 212, 214, 0.14)',
            paddingTop: 10,
          }}
        >
          <span style={{ fontSize: '0.72rem', color: '#848a8d' }}>
            Categorias futuras reservadas:{' '}
            {META_UPGRADE_CATEGORIES.filter((c) => !c.enabled)
              .map((c) => c.title)
              .join(' · ')}
          </span>

          <button
            type="button"
            className="btn-danger"
            disabled={spentTotal === 0}
            data-testid="meta-refund-all-btn"
            onClick={() => {
              const refunded = onRefundAll();
              if (refunded > 0) {
                playUiSfx('CARD_PURGE');
                setFeedback(
                  `Todas as melhorias foram estornadas: +${refunded} Moedas Abissais devolvidas.`
                );
              }
            }}
            style={{ fontSize: '0.76rem', padding: '6px 12px' }}
          >
            Reembolsar Tudo ({spentTotal} Moedas)
          </button>
        </div>
      </div>
  );
});

/**
 * Standalone Modal wrapper for Altar das Cinzas ("MetaShopModal").
 */
export const MetaShopModal = memo(function MetaShopModal(props: MetaShopModalProps) {
  return (
    <ModalDialog
      onClose={props.onClose}
      topOffset={0}
      zIndex="var(--z-overlay-peek, 55)"
      background="rgba(5, 6, 8, 0.94)"
      padding="18px"
      ariaLabelledBy="meta-shop-title"
      testId="meta-shop-modal"
      contentStyle={{ margin: 'auto 0', maxWidth: 820 }}
    >
      <div
        className="panel"
        style={{
          width: '100%',
          maxHeight: '88vh',
          overflowY: 'auto',
          padding: '20px 22px',
        }}
      >
        <MetaShopPanel {...props} embedded={false} />
      </div>
    </ModalDialog>
  );
});
