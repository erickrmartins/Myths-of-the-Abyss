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

const DIFFICULTY_META: Record<
  AchievementDifficulty,
  { label: string; color: string; border: string }
> = {
  EASY: {
    label: 'Fácil',
    color: '#aeb4b6',
    border: 'rgba(174, 180, 182, 0.35)',
  },
  MEDIUM: {
    label: 'Intermediária',
    color: '#769194',
    border: 'rgba(118, 145, 148, 0.48)',
  },
  HARD: {
    label: 'Difícil',
    color: '#9e7d4a',
    border: 'rgba(158, 125, 74, 0.65)',
  },
  MYTHIC: {
    label: 'Mítica',
    color: '#b88ca2',
    border: 'rgba(122, 83, 102, 0.72)',
  },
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
 * Full 50-achievement archive modal rendered in austere LIMBO obsidian aesthetics.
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

  const chipStyle = (active: boolean) => ({
    padding: '4px 10px',
    fontSize: '0.74rem',
    borderRadius: 4,
    border: active
      ? '1px solid rgba(158, 125, 74, 0.78)'
      : '1px solid rgba(207, 212, 214, 0.2)',
    background: active ? 'rgba(158, 125, 74, 0.2)' : 'rgba(10, 12, 15, 0.84)',
    color: active ? '#f0ebd8' : '#a7aeb1',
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
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2
            id="achievements-modal-title"
            style={{ margin: 0, fontSize: embedded ? '1.08rem' : '1.18rem', color: '#e4e7e8' }}
          >
            Conquistas do Abismo
          </h2>
          <p
            style={{
              margin: '3px 0 0',
              fontSize: '0.78rem',
              color: 'var(--text-bone)',
            }}
          >
            Desbloqueadas:{' '}
            <strong style={{ color: '#e4e7e8' }}>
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
          >
            Fechar
          </button>
        )}
      </div>

        <div
          style={{
            height: 6,
            borderRadius: 999,
            background: '#111418',
            border: '1px solid rgba(207, 212, 214, 0.16)',
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: `${overallPct}%`,
              height: '100%',
              background: '#9e7d4a',
              transition: 'width 200ms ease',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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
                style={chipStyle(categoryFilter === cat)}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {(
              [
                ['ALL', `Todas (${allAchievements.length})`],
                ['UNLOCKED', `Conquistadas (${unlockedCount})`],
                [
                  'LOCKED',
                  `Pendentes (${allAchievements.length - unlockedCount})`,
                ],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  playUiSfx('CLICK');
                  setStatusFilter(key);
                }}
                style={chipStyle(statusFilter === key)}
              >
                {label}
              </button>
            ))}

            <span style={{ width: 1, height: 14, background: 'rgba(207, 212, 214, 0.2)', margin: '0 4px' }} />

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
                style={chipStyle(difficultyFilter === key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div
          data-testid="achievements-list"
          style={{
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 8,
            paddingRight: 4,
            scrollbarWidth: 'thin',
            scrollbarColor: 'rgba(158, 125, 74, 0.45) rgba(10, 12, 15, 0.9)',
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
            const diff = DIFFICULTY_META[def.difficulty];
            const hiddenMeta = Boolean(def.secret && !unlocked);

            return (
              <div
                key={def.id}
                data-testid={`achievement-card-${def.id}`}
                style={{
                  padding: '10px 12px',
                  borderRadius: 4,
                  background: unlocked
                    ? 'linear-gradient(180deg, rgba(28, 25, 19, 0.92) 0%, rgba(12, 13, 16, 0.94) 100%)'
                    : 'rgba(10, 12, 15, 0.84)',
                border: focusAchievementId === def.id
                    ? '1.5px solid #e4e7e8'
                    : unlocked
                    ? '1px solid rgba(158, 125, 74, 0.65)'
                    : '1px solid rgba(207, 212, 214, 0.14)',
                  opacity: unlocked ? 1 : 0.78,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 8,
                  }}
                >
                  <strong
                    style={{
                      fontSize: '0.84rem',
                      color: unlocked ? '#f0ebd8' : '#b2b8ba',
                    }}
                  >
                    {unlocked ? '◆ ' : '◇ '}
                    {resolveAchievementTitle(def, unlocked)}
                  </strong>
                  <span
                    style={{
                      fontSize: '0.68rem',
                      padding: '1px 6px',
                      borderRadius: 3,
                      border: `1px solid ${hiddenMeta ? 'rgba(174, 180, 182, 0.25)' : diff.border}`,
                      color: hiddenMeta ? '#7e8487' : diff.color,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {hiddenMeta ? 'Secreta' : diff.label}
                  </span>
                </div>

                <p
                  style={{
                    margin: 0,
                    fontSize: '0.74rem',
                    lineHeight: 1.38,
                    color: unlocked ? '#cfd4d6' : '#8b9194',
                    flex: 1,
                  }}
                >
                  {resolveAchievementDesc(def, unlocked)}
                </p>

                {!hiddenMeta && def.target > 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div
                      style={{
                        height: 4,
                        borderRadius: 999,
                        background: '#161a1e',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: unlocked ? '#9e7d4a' : '#769194',
                        }}
                      />
                    </div>
                    <span style={{ fontSize: '0.68rem', color: '#8f9699' }}>
                      Progresso: {progress}/{def.target}
                    </span>
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.7rem',
                    borderTop: '1px solid rgba(207, 212, 214, 0.08)',
                    paddingTop: 5,
                  }}
                >
                  <span style={{ color: hiddenMeta ? '#6c7377' : '#9e7d4a', fontWeight: 600 }}>
                    {hiddenMeta ? '+? Moedas' : `+${def.rewardCoins} Moedas`}
                  </span>
                  <span style={{ color: unlocked ? '#8b9470' : '#6c7377' }}>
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
        }}
      >
        <AchievementsPanel {...props} embedded={false} />
      </div>
    </ModalDialog>
  );
});
