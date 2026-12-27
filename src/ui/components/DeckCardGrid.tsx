import type { CardDefinition, Stats } from '../../core/types';
import { CardView } from './CardView';

interface DeckCardGridProps {
  cards: readonly CardDefinition[];
  stats: Stats;
  keyPrefix: string;
  onSelect: (index: number) => void;
}

/**
 * Shared responsive 5-column card grid used inside deck purge/sacrifice modals (#49).
 */
export function DeckCardGrid({
  cards,
  stats,
  keyPrefix,
  onSelect,
}: DeckCardGridProps) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(158px, 158px))',
        gap: 16,
        maxWidth: 900,
        width: '100%',
        justifyContent: 'center',
        margin: '0 auto',
      }}
    >
      {cards.map((card, idx) => (
        <CardView
          key={`${card.id}-${keyPrefix}-${idx}`}
          card={card}
          stats={stats}
          playable
          onClick={() => onSelect(idx)}
        />
      ))}
    </div>
  );
}
