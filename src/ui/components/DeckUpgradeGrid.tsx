import { memo } from 'react';
import { resolveDeckCard } from '../../core/deck/deckService';
import type { CardDefinition, DeckCardInstance, Stats } from '../../core/types';
import { CardView } from './CardView';

interface DeckUpgradeGridProps {
  entries: readonly DeckCardInstance[];
  cardsCatalog: Record<string, CardDefinition>;
  stats: Stats;
  keyPrefix: string;
  pairTestIdPrefix: string;
  confirmLabel: string;
  onUpgrade: (entry: DeckCardInstance) => void;
}

/**
 * Shared Before -> Upgraded (+) card pair selector used by ShopScreen and PreparationScreen (#105).
 */
export const DeckUpgradeGrid = memo(function DeckUpgradeGrid({
  entries,
  cardsCatalog,
  stats,
  keyPrefix,
  pairTestIdPrefix,
  confirmLabel,
  onUpgrade,
}: DeckUpgradeGridProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
        width: '100%',
        alignItems: 'center',
      }}
    >
      {entries.map((entry) => {
        const beforeCard = resolveDeckCard(entry, cardsCatalog);
        const afterCard = resolveDeckCard({ ...entry, upgraded: true }, cardsCatalog);
        if (!beforeCard || !afterCard) return null;
        return (
          <div
            key={`${entry.uid}-${keyPrefix}`}
            data-testid={`${pairTestIdPrefix}-${entry.cardId}`}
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
            <CardView card={beforeCard} stats={stats} disabled />
            <span style={{ fontSize: '1.3rem', fontWeight: 700, color: '#9e7d4a' }}>
              →
            </span>
            <CardView
              card={afterCard}
              stats={stats}
              playable
              footerLabel={confirmLabel}
              onClick={() => onUpgrade(entry)}
            />
          </div>
        );
      })}
    </div>
  );
});
