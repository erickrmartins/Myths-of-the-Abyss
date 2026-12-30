import { memo, useMemo, useState } from 'react';
import type {
  AchievementCategory,
  AchievementDefinition,
  AchievementDifficulty,
  GameCatalogs,
  MetaProgressionState,
} from '../../core/types';
import { playUiSfx } from '../audio/soundEngine';
import { ModalDialog } from './ModalDialog';

export interface AchievementsPanelProps {
  meta: MetaProgressionState;
  catalogs: GameCatalogs;
  onClose?: () => void;
  embedded?: boolean;
  externalSearchQuery?: string;
  focusAchievementId?: string;
}

type AchievementsModalProps = AchievementsPanelProps & {
  onClose: () => void;
};

const CATEGORY_LABELS: Record<AchievementCategory | 'ALL', string> = {
  ALL: 'Todas',
  FIRST_STEPS: 'Primeiros Passos',
  COMBAT: 'Combate',
  STATUS_MASTERY: 'Status & Atributos',
  EXPLORATION: 'Exploração & Economia',
  MYTHS_BOSSES: 'Mitos & Chefes',
  SPECIAL_CHALLENGES: 'Desafios Especiais',
  CUMULATIVE: 'Cumulativas & Segredos',
};

const DIFFICULTY_LABELS: Record<AchievementDifficulty, string> = {
  EASY: 'Fácil',
  MEDIUM: 'Intermediária',
  HARD: 'Difícil',
  MYTHIC: 'Mítica',
};

function resolveAchievementTitle(
  def: AchievementDefinition,
  unlocked: boolean
): string {
  if (def.secret && !unlocked) {
    return 'Conquista Secreta';
  }
  return def.title;
}

function resolveAchievementDesc(
  def: AchievementDefinition,
  unlocked: boolean
): string {
  if (def.secret && !unlocked) {
    return 'Segredo oculto do Abismo — descubra jogando para revelar os detalhes.';
  }
  return def.description;
}

/**
 * Full 50-achievement archive rendered in strict 92/8 LIMBO monochrome hairline ledger style.
 */
export const AchievementsPanel = memo(function AchievementsPanel({
  meta,
  catalogs,
  onClose,
  embedded = false,
  externalSearchQuery = '',
  focusAchievementId,
}: AchievementsPanelProps) {
  const [categoryFilter, setCategoryFilter] = useState<
    AchievementCategory | 'ALL'
  >('ALL');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'UNLOCKED' | 'LOCKED'
  >('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<
    AchievementDifficulty | 'ALL'
  >('ALL');

  const allAchievements = useMemo(
    () => Object.values(catalogs.achievements ?? {}),
    [catalogs.achievements]
  );

  const unlockedCount = useMemo(
    () =>
      allAchievements.filter((a) => Boolean(meta.achievements[a.id]?.unlocked))
        .length,
    [allAchievements, meta.achievements]
  );

  const earnedCoinRewards = useMemo(
    () =>
      allAchievements.reduce(
        (sum, a) => (meta.achievements[a.id]?.unlocked ? sum + a.rewardCoins : sum),
        0
      ),
    [allAchievements, meta.achievements]
  );
  const totalCoinRewards = useMemo(
    () => allAchievements.reduce((sum, a) => sum + a.rewardCoins, 0),
    [allAchievements]
  );

  const overallPct = Math.round(
    (unlockedCount / Math.max(1, allAchievements.length)) * 100
  );

  const normalizedQuery = externalSearchQuery.trim().toLowerCase();

  const filteredList = useMemo(() => {
    return allAchievements.filter((def) => {
      if (categoryFilter !== 'ALL' && def.category !== categoryFilter) {
        return false;
      }
      if (difficultyFilter !== 'ALL' && def.difficulty !== difficultyFilter) {
        return false;
      }
      const unlocked = Boolean(meta.achievements[def.id]?.unlocked);
      if (statusFilter === 'UNLOCKED' && !unlocked) return false;
      if (statusFilter === 'LOCKED' && unlocked) return false;
      if (normalizedQuery) {
        if (def.secret && !unlocked) return false;
        const hay = `${def.title} ${def.description}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [
    allAchievements,
    categoryFilter,
    difficultyFilter,
    statusFilter,
    meta.achievements,
    normalizedQuery,
  ]);

  const filterLinkStyle = (active: boolean) => ({
    padding: '2px 4px',
    fontSize: '0.73rem',
    fontFamily: 'var(--font-ui-clean)',
    borderRadius: 0,
    border: 'none',
    borderBottom: active ? '2px solid #e4e7e8' : '2px solid transparent',
    background: 'transparent',
    color: active ? '#edf0f1' : '#9aa1a4',
    fontWeight: active ? 700 : 500,
    cursor: 'pointer',
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        minHeight: 0,
        height: embedded ? '100%' : undefined,
      }}
      data-testid="achievements-panel"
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
            id="achievements-modal-title"
            style={{
              margin: 0,
              fontFamily: 'var(--font-display)',
              fontSize: embedded ? '1.12rem' : '1.22rem',
              color: '#edf0f1',
            }}
          >
            Conquistas do Abismo
          </h2>
          <p
            style={{
              margin: '4px 0 0',
              fontFamily: 'var(--font-ui-clean)',
              fontVariantNumeric: 'tabular-nums',
              fontSize: '0.76rem',
              color: 'var(--text-secondary-legible)',
            }}
          >
            Desbloqueadas:{' '}
            <strong style={{ color: '#edf0f1' }}>
              {unlockedCount}/{allAchievements.length}
            </strong>{' '}
            ({overallPct}%) · Recompensas obtidas:{' '}
            <strong style={{ color: '#9e7d4a' }}>
              {earnedCoinRewards}/{totalCoinRewards} Moedas
            </strong>
          </p>
        </div>
        {!embedded && onClose && (
          <button
            type="button"
            className="btn-secondary"
            data-autofocus
            onClick={() => {
              playUiSfx('CLICK');
              onClose();
            }}
            data-testid="close-achievements-btn"
            style={{ borderRadius: 2 }}
          >
            Fechar
          </button>
        )}
      </div>

      {/* Slim monochrome progress gauge */}
      <div
        style={{
          height: 3,
          background: '#111418',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: `${overallPct}%`,
            height: '100%',
            background: '#cfd4d6',
            transition: 'width 200ms ease',
          }}
        />
      </div>

      {/* Compact hairline text filters */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0, borderBottom: '1px solid rgba(207, 212, 214, 0.12)', paddingBottom: 8 }}>
        <div style={{ display: 'flex', gap: '4px 12px', flexWrap: 'wrap' }}>
          {(
            Object.keys(CATEGORY_LABELS) as Array<AchievementCategory | 'ALL'>
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                playUiSfx('CLICK');
                setCategoryFilter(cat);
              }}
              style={filterLinkStyle(categoryFilter === cat)}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '4px 12px', flexWrap: 'wrap', alignItems: 'center' }}>
          {(
            [
              ['ALL', `Todas (${allAchievements.length})`],
              ['UNLOCKED', `Conquistadas (${unlockedCount})`],
              ['LOCKED', `Pendentes (${allAchievements.length - unlockedCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                playUiSfx('CLICK');
                setStatusFilter(key);
              }}
              style={filterLinkStyle(statusFilter === key)}
            >
              {label}
            </button>
          ))}

          <span style={{ width: 1, height: 12, background: 'rgba(207, 212, 214, 0.2)', margin: '0 2px' }} />

          {(
            [
              ['ALL', 'Qualquer Nível'],
              ['EASY', 'Fácil'],
              ['MEDIUM', 'Intermediária'],
              ['HARD', 'Difícil'],
              ['MYTHIC', 'Mítica'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                playUiSfx('CLICK');
                setDifficultyFilter(key);
              }}
              style={filterLinkStyle(difficultyFilter === key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 2-Column Borderless Editorial Ledger */}
      <div
        data-testid="achievements-list"
        style={{
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))',
          gap: '4px 22px',
          paddingRight: 4,
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(207, 212, 214, 0.24) rgba(8, 10, 13, 0.9)',
        }}
      >
        {filteredList.map((def) => {
          const entry = meta.achievements[def.id];
          const unlocked = Boolean(entry?.unlocked);
          const progress = Math.min(
            def.target,
            unlocked ? def.target : entry?.progress ?? 0
          );
          const pct = Math.min(
            100,
            Math.round((progress / Math.max(1, def.target)) * 100)
          );
          const hiddenMeta = Boolean(def.secret && !unlocked);

          return (
            <div
              key={def.id}
              data-testid={`achievement-card-${def.id}`}
              style={{
                padding: '10px 4px',
                borderBottom:
                  focusAchievementId === def.id
                    ? '1.5px solid #e4e7e8'
                    : '1px solid rgba(207, 212, 214, 0.12)',
                borderLeft: unlocked ? '2px solid rgba(158, 125, 74, 0.72)' : '2px solid transparent',
                paddingLeft: 10,
                background:
                  focusAchievementId === def.id
                    ? 'linear-gradient(90deg, rgba(207, 212, 214, 0.08) 0%, transparent 100%)'
                    : 'transparent',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: 8,
                }}
              >
                <strong
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.88rem',
                    color: unlocked ? '#edf0f1' : '#9aa1a4',
                  }}
                >
                  <span style={{ color: unlocked ? '#9e7d4a' : '#8f9699' }}>
                    {unlocked ? '◆ ' : '◇ '}
                  </span>
                  {resolveAchievementTitle(def, unlocked)}
                </strong>
                <span
                  style={{
                    fontFamily: 'var(--font-ui-clean)',
                    fontSize: '0.68rem',
                    color: unlocked ? '#cfd4d6' : '#8f9699',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {hiddenMeta ? 'Secreta' : DIFFICULTY_LABELS[def.difficulty]}
                </span>
              </div>

              <p
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-editorial)',
                  fontSize: '0.92rem',
                  lineHeight: 1.42,
                  color: unlocked ? '#cfd4d6' : '#8f9699',
                  flex: 1,
                }}
              >
                {resolveAchievementDesc(def, unlocked)}
              </p>

              {!hiddenMeta && def.target > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div
                    style={{
                      flex: 1,
                      height: 3,
                      background: '#161a1e',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: unlocked ? '#9e7d4a' : '#9aa1a4',
                      }}
                    />
                  </div>
                  <span style={{ fontFamily: 'var(--font-ui-clean)', fontVariantNumeric: 'tabular-nums', fontSize: '0.7rem', color: '#8f9699' }}>
                    {progress}/{def.target}
                  </span>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontFamily: 'var(--font-ui-clean)',
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: '0.72rem',
                }}
              >
                <span style={{ color: hiddenMeta ? '#8f9699' : unlocked ? '#9e7d4a' : '#9aa1a4', fontWeight: 600 }}>
                  {hiddenMeta ? '+? Moedas' : `+${def.rewardCoins} Moedas`}
                </span>
                <span style={{ color: unlocked ? '#e4e7e8' : '#8f9699' }}>
                  {unlocked ? 'Conquistada' : 'Selada'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

/**
 * Full 50-achievement archive modal wrapper preserving standalone modal behavior.
 */
export const AchievementsModal = memo(function AchievementsModal(
  props: AchievementsModalProps
) {
  return (
    <ModalDialog
      onClose={props.onClose}
      topOffset={0}
      zIndex="var(--z-overlay-peek, 55)"
      background="rgba(5, 6, 8, 0.94)"
      padding="18px"
      ariaLabelledBy="achievements-modal-title"
      testId="achievements-modal"
      contentStyle={{ margin: 'auto 0', maxWidth: 880 }}
    >
      <div
        className="panel"
        style={{
          width: '100%',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          padding: '18px 20px',
          overflow: 'hidden',
          borderRadius: 2,
        }}
      >
        <AchievementsPanel {...props} embedded={false} />
      </div>
    </ModalDialog>
  );
});
