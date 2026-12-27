import { useEffect, useMemo, useRef, useState } from 'react';
import type { MythCategory, MythDefinition } from '../../core/types';
import { playMythSelectedSfx, playUiSfx } from '../audio/soundEngine';
import { ModalDialog } from './ModalDialog';
import styles from './MythRouletteOverlay.module.css';

interface MythRouletteOverlayProps {
  categoryPool: MythDefinition[];
  selectedMyth: MythDefinition;
  mythIndex: number;
  onComplete: () => void;
}

const CATEGORY_LABEL: Record<MythCategory, string> = {
  MINOR: 'Mito I — Menor',
  EPIC: 'Mito II — Épico',
  APOCALYPTIC: 'Mito III — Apocalíptico',
};

const CARD_WIDTH = 232;
const CARD_GAP = 16;
const STEP = CARD_WIDTH + CARD_GAP;

/**
 * Purely visual intro carousel that cycles through all myths in the current category
 * before landing on the randomly selected myth for this run stage.
 */
export function MythRouletteOverlay({
  categoryPool,
  selectedMyth,
  mythIndex,
  onComplete,
}: MythRouletteOverlayProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const enterBtnRef = useRef<HTMLButtonElement>(null);
  const settledSoundMythIdRef = useRef<string | null>(null);
  const [settled, setSettled] = useState(false);
  const [translateX, setTranslateX] = useState(0);
  const [animate, setAnimate] = useState(false);

  const { strip, targetSlotIndex } = useMemo(() => {
    const pool = categoryPool.length > 0 ? categoryPool : [selectedMyth];
    const cycles = 6;
    const items: MythDefinition[] = [];
    for (let c = 0; c < cycles; c++) {
      items.push(...pool);
    }
    const targetIdx = items.length;
    items.push(selectedMyth);
    // Add 2 trailing cards so the right edge remains filled when centered
    items.push(pool[0], pool[1 % pool.length]);
    return { strip: items, targetSlotIndex: targetIdx };
  }, [categoryPool, selectedMyth]);

  useEffect(() => {
    const viewportWidth = viewportRef.current?.clientWidth ?? 820;
    const centerOffset = viewportWidth / 2 - CARD_WIDTH / 2;
    const finalX = -(targetSlotIndex * STEP) + centerOffset;
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const triggerSettleAudio = () => {
      if (settledSoundMythIdRef.current !== selectedMyth.id) {
        settledSoundMythIdRef.current = selectedMyth.id;
        playMythSelectedSfx(selectedMyth.id);
      }
    };

    if (reduceMotion) {
      setAnimate(false);
      setTranslateX(finalX);
      setSettled(true);
      triggerSettleAudio();
      return;
    }

    const rafId = requestAnimationFrame(() => {
      setAnimate(true);
      setTranslateX(finalX);
    });

    const settleTimer = window.setTimeout(() => {
      setSettled(true);
      triggerSettleAudio();
    }, 2400);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
    };
  }, [targetSlotIndex, selectedMyth.id]);

  useEffect(() => {
    if (settled) {
      enterBtnRef.current?.focus({ preventScroll: true });
    }
  }, [settled]);

  return (
    <ModalDialog
      onClose={onComplete}
      closeOnBackdropClick={false}
      topOffset={0}
      zIndex="var(--z-roulette-modal, 80)"
      background="rgba(5, 7, 9, 0.9)"
      padding="24px"
      ariaLabel={`Sorteio do Mito: ${selectedMyth.name}`}
      testId="myth-roulette-overlay"
      className={styles.backdrop}
      contentStyle={{ margin: 'auto 0', gap: 22, alignItems: 'center' }}
    >
      <div className={styles.header}>
        <span className={styles.categoryBadge}>
          {CATEGORY_LABEL[selectedMyth.category]} ({mythIndex + 1}/3)
        </span>
        <h2 className={styles.title}>
          {settled ? selectedMyth.name : 'A Chave Ancestral abre um Portal...'}
        </h2>
      </div>

      <div className={styles.viewport} ref={viewportRef}>
        <div className={styles.centerMarker} />
        <div
          className={styles.track}
          style={{
            transform: `translate3d(${translateX}px, 0, 0)`,
            transition: animate
              ? 'transform 2.35s cubic-bezier(0.12, 0.85, 0.22, 1)'
              : 'none',
          }}
        >
          {strip.map((myth, idx) => {
            const isTarget = settled && idx === targetSlotIndex;
            return (
              <div
                key={`${myth.id}-${idx}`}
                className={`${styles.card} ${isTarget ? styles.cardSelected : ''}`}
                style={{ backgroundImage: `url(${myth.backdropPath})` }}
              >
                <div className={styles.cardOverlay} />
                <div className={styles.cardContent}>
                  <span className={styles.cardCulture}>{myth.culture}</span>
                  <span className={styles.cardName}>{myth.name}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={styles.footer}>
        {settled ? (
          <>
            <p className={styles.description}>{selectedMyth.description}</p>
            <button
              ref={enterBtnRef}
              type="button"
              className="btn-primary"
              data-autofocus
              onClick={() => {
                playUiSfx('CLICK');
                onComplete();
              }}
              data-testid="enter-myth-btn"
            >
              Entrar no Mito
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn-secondary"
            data-autofocus
            onClick={() => {
              playUiSfx('CLICK');
              onComplete();
            }}
            style={{ fontSize: '0.8rem', padding: '5px 14px' }}
          >
            Pular animação
          </button>
        )}
      </div>
    </ModalDialog>
  );
}
