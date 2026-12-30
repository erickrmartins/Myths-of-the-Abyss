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
 * Reusable inner Altar das Cinzas panel styled in chamfered slate & oxidized brass (#9e7d4a).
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
          alignItems: 'baseline',
          gap: 12,
          flexWrap: 'wrap',
          borderBottom: '1px solid rgba(207, 212, 214, 0.14)',
          paddingBottom: 10,
        }}
      >
        <div>
          <h2
            id="meta-shop-title"
            style={{
              margin: 0,
              fontFamily: 'var(--font-display)',
              fontSize: embedded ? '1.12rem' : '1.22rem',
              color: '#edf0f1',
            }}
          >
            Altar das Cinzas — Melhorias Permanentes
          </h2>
          <p
            style={{
              margin: '4px 0 0',
              fontFamily: 'var(--font-editorial)',
              fontSize: '0.94rem',
              color: 'var(--text-secondary-legible)',
            }}
          >
            Invista Moedas Abissais entre jornadas (Vitórias registradas: {victories}). Atributos-base (1/1/1/1) seguem intactos e podem ser pausados ou estornados em 100%.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            data-testid="meta-shop-coins"
            style={{
              padding: '5px 12px',
              borderRadius: 2,
              fontFamily: 'var(--font-ui-clean)',
              fontVariantNumeric: 'tabular-nums',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: '#d7be92',
              border: '1px solid rgba(158, 125, 74, 0.65)',
              background: 'rgba(14, 12, 9, 0.85)',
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
              style={{ borderRadius: 2 }}
            >
              Fechar
            </button>
          )}
        </div>
      </div>

      {embedded && (
        <div
          style={{
            padding: '8px 12px',
            borderLeft: '2px solid rgba(158, 125, 74, 0.55)',
            background: 'rgba(12, 14, 18, 0.65)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            fontFamily: 'var(--font-ui-clean)',
            fontVariantNumeric: 'tabular-nums',
            fontSize: '0.75rem',
            color: '#b7bdbf',
            lineHeight: 1.45,
          }}
        >
          <span>
            <strong style={{ color: '#edf0f1' }}>Regras do Altar:</strong> Nível I (100, livre) · Nível II (500, requer 1 vitória) · Nível III (1.000, requer 5 vitórias). Total máximo: 6.400 Moedas.
          </span>
          {onOpenEconomyGuide && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                playUiSfx('CLICK');
                onOpenEconomyGuide();
              }}
              style={{ fontSize: '0.72rem', padding: '4px 10px', borderRadius: 2 }}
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
            borderRadius: 2,
            borderLeft: '2px solid #9e7d4a',
            background: 'rgba(14, 16, 20, 0.9)',
            color: '#edf0f1',
            fontFamily: 'var(--font-editorial)',
            fontSize: '0.94rem',
          }}
        >
          ◆ {feedback}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 12,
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
                borderRadius: 2,
                background: 'rgba(10, 12, 16, 0.9)',
                border:
                  focusStat === statKey
                    ? '1.5px solid #e4e7e8'
                    : isMaxed
                    ? '1px solid rgba(158, 125, 74, 0.55)'
                    : '1px solid rgba(207, 212, 214, 0.16)',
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
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.98rem', color: '#edf0f1' }}>
                  {def.name}
                </strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      fontSize: '0.78rem',
                      letterSpacing: '0.12em',
                      color: currentLevel > 0 ? '#9e7d4a' : '#8f9699',
                    }}
                    title={`Nível ${currentLevel} de 3`}
                  >
                    {[1, 2, 3].map((lvl) => (lvl <= currentLevel ? '◆' : '◇')).join(' ')}
                  </span>
                  <span style={{ fontFamily: 'var(--font-ui-clean)', fontVariantNumeric: 'tabular-nums', fontSize: '0.74rem', color: '#b2b8ba' }}>
                    {currentLevel}/3
                  </span>
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-editorial)',
                  fontSize: '0.92rem',
                  color: 'var(--text-secondary-legible)',
                  lineHeight: 1.44,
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
                  fontFamily: 'var(--font-ui-clean)',
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: '0.75rem',
                  padding: '6px 0',
                  borderTop: '1px solid rgba(207, 212, 214, 0.1)',
                  borderBottom: '1px solid rgba(207, 212, 214, 0.1)',
                }}
              >
                <span style={{ color: '#cfd4d6' }}>
                  Bônus nas partidas:{' '}
                  <strong style={{ color: isDisabled ? '#8f9699' : '#9e7d4a' }}>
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
                    <span style={{ color: '#b4bbbd' }}>
                      Próx.: {nextTier.summary}
                    </span>
                    <span
                      data-testid={`meta-req-${statKey}`}
                      style={{
                        color: missingVictories ? '#cf8079' : '#8f9699',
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
                      fontFamily: 'var(--font-ui-clean)',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      color: '#9e7d4a',
                    }}
                  >
                    ◆ Nível Máximo Atingido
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
                    style={{
                      fontFamily: 'var(--font-ui-clean)',
                      fontVariantNumeric: 'tabular-nums',
                      fontSize: '0.76rem',
                      padding: '7px 12px',
                      flex: 1,
                      borderRadius: 2,
                      borderColor: check.allowed ? 'rgba(158, 125, 74, 0.72)' : undefined,
                    }}
                  >
                    {missingVictories
                      ? `Requer ${reqVictories} ${reqVictories === 1 ? 'vitória' : 'vitórias'} · ${nextTier?.cost} Moedas`
                      : `${nextTier?.title} · ${nextTier?.cost}◆`}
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
                    style={{ fontSize: '0.72rem', padding: '6px 10px', borderRadius: 2 }}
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
        <span style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.72rem', color: 'var(--text-muted-legible)' }}>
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
          style={{ fontFamily: 'var(--font-ui-clean)', fontVariantNumeric: 'tabular-nums', fontSize: '0.74rem', padding: '6px 12px', borderRadius: 2 }}
        >
          Reembolsar Tudo ({spentTotal}◆)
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
          borderRadius: 2,
        }}
      >
        <MetaShopPanel {...props} embedded={false} />
      </div>
    </ModalDialog>
  );
});
