import { memo } from 'react';
import type { AchievementDefinition, AchievementDifficulty } from '../../core/types';
import { playUiSfx } from '../audio/soundEngine';
import styles from './AchievementToastBanner.module.css';

interface AchievementToastBannerProps {
  achievements: AchievementDefinition[];
  onDismiss: (id: string) => void;
}

const DIFFICULTY_LABELS: Record<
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
    border: 'rgba(118, 145, 148, 0.5)',
  },
  HARD: {
    label: 'Difícil',
    color: '#d6be96',
    border: 'rgba(158, 125, 74, 0.72)',
  },
  MYTHIC: {
    label: 'Mítica',
    color: '#c99ab2',
    border: 'rgba(122, 83, 102, 0.8)',
  },
};

const MAX_VISIBLE_TOASTS = 3;

/**
 * Stacked dark-fantasy Toastr notification overlay for unlocked achievements.
 * Positioned above all overlays/modals (`--z-toast: 95`) so unlocks inside combat,
 * transitions, roulette, or end-of-run are always cleanly visible.
 */
export const AchievementToastBanner = memo(function AchievementToastBanner({
  achievements,
  onDismiss,
}: AchievementToastBannerProps) {
  if (achievements.length === 0) {
    return null;
  }

  const visibleToasts = achievements.slice(0, MAX_VISIBLE_TOASTS);

  return (
    <section
      aria-live="polite"
      aria-label="Notificações de conquistas desbloqueadas"
      data-testid="achievement-toast-stack"
      className={styles.toastrContainer}
    >
      {visibleToasts.map((toast, idx) => {
        const diff = DIFFICULTY_LABELS[toast.difficulty];
        return (
          <aside
            key={toast.id}
            role="status"
            data-testid={idx === 0 ? 'achievement-toast' : `achievement-toast-${toast.id}`}
            className={styles.toastrCard}
          >
            <div className={styles.toastrBody}>
              <div className={styles.toastrTopLine}>
                <span className={styles.toastrEyebrow}>◆ Conquista Desbloqueada</span>
                <span
                  className={styles.toastrDiffTag}
                  style={{ color: diff.color, borderColor: diff.border }}
                >
                  {diff.label}
                </span>
              </div>
              <strong className={styles.toastrTitle}>{toast.title}</strong>
              <p className={styles.toastrDesc}>{toast.description}</p>
              <span className={styles.toastrReward}>
                +{toast.rewardCoins} Moedas Abissais
              </span>
            </div>

            <button
              type="button"
              className={styles.toastrCloseBtn}
              aria-label={`Fechar notificação de conquista ${toast.title}`}
              onClick={() => {
                playUiSfx('CLICK');
                onDismiss(toast.id);
              }}
            >
              ✕
            </button>

            <div className={styles.toastrProgress} aria-hidden="true" />
          </aside>
        );
      })}
    </section>
  );
});
