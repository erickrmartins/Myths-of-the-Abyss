import { memo } from 'react';
import type React from 'react';
import styles from './DiegeticUi.module.css';
import { HUD_UI_ASSETS } from './GameIcons';

interface RibbonTitleProps {
  title: string;
  align?: 'center' | 'left';
  size?: 'md' | 'lg';
}

/**
 * Diegetic painted parchment scroll banner inspired by Slay the Spire overlay headers.
 */
export const RibbonTitle = memo(function RibbonTitle({
  title,
  align = 'center',
  size = 'lg',
}: RibbonTitleProps) {
  return (
    <div
      className={styles.ribbonWrapper}
      style={{
        justifyContent: align === 'left' ? 'flex-start' : 'center',
        paddingLeft: align === 'left' ? 'clamp(6px, 2vw, 20px)' : 0,
      }}
    >
      <div
        className={`${styles.ribbonBanner} ${
          size === 'md' ? styles.ribbonBannerMd : styles.ribbonBannerLg
        }`}
      >
        <img
          src={HUD_UI_ASSETS.ribbonTitle}
          alt=""
          aria-hidden="true"
          decoding="async"
          className={styles.ribbonBg}
        />
        <span className={styles.ribbonLabel}>{title}</span>
      </div>
    </div>
  );
});

interface CornerBannerBtnProps {
  label: string;
  direction: 'left' | 'right';
  onClick: () => void;
  testId?: string;
  disabled?: boolean;
}

/**
 * Painted swallowtail crimson/gold corner ribbon button (`Voltar`, `Sair`, `Pular Recompensas`).
 */
export const CornerBannerBtn = memo(function CornerBannerBtn({
  label,
  direction,
  onClick,
  testId,
  disabled = false,
}: CornerBannerBtnProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-testid={testId}
      className={`${styles.cornerRibbonBtn} ${
        direction === 'right' ? styles.cornerRibbonRight : styles.cornerRibbonLeft
      }`}
    >
      <img
        src={HUD_UI_ASSETS.cornerRibbonLeft}
        alt=""
        aria-hidden="true"
        decoding="async"
        className={styles.cornerRibbonBg}
        style={direction === 'right' ? { transform: 'scaleX(-1)' } : undefined}
      />
      <span className={styles.cornerRibbonLabel}>{label}</span>
    </button>
  );
});

interface HexActionBtnProps {
  label: string;
  highlighted?: boolean;
  onClick: () => void;
  testId?: string;
  disabled?: boolean;
  style?: React.CSSProperties;
}

/**
 * Painted hexagonal metallic button (`Encerrar Turno`, `Voltar ao Início`).
 */
export const HexActionBtn = memo(function HexActionBtn({
  label,
  highlighted = false,
  onClick,
  testId,
  disabled = false,
  style,
}: HexActionBtnProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-testid={testId}
      style={style}
      className={`${styles.hexActionBtn} ${
        highlighted ? styles.hexActionBtnHighlighted : ''
      }`}
    >
      <img
        src={HUD_UI_ASSETS.endTurnBtn}
        alt=""
        aria-hidden="true"
        decoding="async"
        className={styles.hexActionBg}
      />
      <span className={styles.hexActionLabel}>{label}</span>
    </button>
  );
});

interface PileStackBtnProps {
  kind: 'DRAW' | 'DISCARD';
  count: number;
  onClick: () => void;
  testId?: string;
  title?: string;
}

/**
 * Painted physical card-stack pile icon with corner circular crimson counter.
 */
export const PileStackBtn = memo(function PileStackBtn({
  kind,
  count,
  onClick,
  testId,
  title,
}: PileStackBtnProps) {
  const isDraw = kind === 'DRAW';

  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      title={title}
      className={styles.pileStackBtn}
    >
      <img
        src={isDraw ? HUD_UI_ASSETS.drawPile : HUD_UI_ASSETS.discardPile}
        alt=""
        aria-hidden="true"
        decoding="async"
        className={styles.pileStackImg}
      />
      <span
        className={`${styles.pileCountBadge} ${
          isDraw ? styles.pileBadgeLeft : styles.pileBadgeRight
        }`}
      >
        {count}
      </span>
    </button>
  );
});
