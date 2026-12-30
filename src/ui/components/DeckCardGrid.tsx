import { memo } from 'react';
import { resolveDeckCard } from '../../core/deck/deckService';
import type { CardDefinition, DeckCardInstance, Stats } from '../../core/types';
import { CardView } from './CardView';

interface DeckCardGridProps {
  cards: readonly DeckCardInstance[];
  cardsCatalog: Readonly<Record<string, CardDefinition>>;
  stats: Stats;
  keyPrefix: string;
  onSelect: (cardUid: string, index: number) => void;
}

/**
 * Shared responsive 5-column card grid used inside deck purge/sacrifice/upgrade modals (#49, #117).
 */
export const DeckCardGrid = memo(function DeckCardGrid({
  cards,
  cardsCatalog,
  stats,
  keyPrefix,
  onSelect,
}: DeckCardGridProps) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(172px, 172px))',
        gap: 16,
        maxWidth: 960,
        width: '100%',
        justifyContent: 'center',
        margin: '0 auto',
      }}
    >
      {cards.map((entry, idx) => {
        const card = resolveDeckCard(entry, cardsCatalog);
        if (!card) return null;
        return (
          <CardView
            key={`${entry.uid}-${keyPrefix}`}
            card={card}
            stats={stats}
            playable
            onClick={() => onSelect(entry.uid, idx)}
          />
        );
      })}
    </div>
  );
});
