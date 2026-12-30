import { useEffect, useRef } from 'react';
import type React from 'react';

const openDialogStack: symbol[] = [];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true'
  );
}

interface ModalDialogProps {
  open?: boolean;
  onClose?: () => void;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  topOffset?: string | number;
  zIndex?: string | number;
  background?: string;
  backdropBlur?: number;
  padding?: string;
  className?: string;
  style?: React.CSSProperties;
  contentStyle?: React.CSSProperties;
  footer?: React.ReactNode;
  testId?: string;
  children: React.ReactNode;
}

/**
 * Accessible modal overlay with z-index layering, Escape handling scoped to the
 * topmost active dialog, focus trap (Tab/Shift+Tab), scroll safety, and focus restore (#64, #65).
 */
export function ModalDialog({
  open = true,
  onClose,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  ariaLabel,
  ariaLabelledBy,
  topOffset = 0,
  zIndex = 'var(--z-overlay-peek, 55)',
  background = 'rgba(10, 13, 16, 0.88)',
  backdropBlur,
  padding = '22px 20px 88px',
  className,
  style,
  contentStyle,
  footer,
  testId,
  children,
}: ModalDialogProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      return;
    }

    const token = Symbol('modal-dialog');
    openDialogStack.push(token);

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const rafId = requestAnimationFrame(() => {
      const root = containerRef.current;
      if (!root) {
        return;
      }
      if (!root.contains(document.activeElement)) {
        const autoTarget = root.querySelector<HTMLElement>('[data-autofocus]');
        const firstFocusable = getFocusableElements(root)[0];
        (autoTarget ?? firstFocusable ?? root).focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (openDialogStack[openDialogStack.length - 1] !== token) {
        return;
      }

      if (event.key === 'Escape' && closeOnEscape && onCloseRef.current) {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab') {
        const root = containerRef.current;
        if (!root) {
          return;
        }
        const focusables = getFocusableElements(root);
        if (focusables.length === 0) {
          event.preventDefault();
          root.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || !root.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !root.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown, true);
      const stackIndex = openDialogStack.lastIndexOf(token);
      if (stackIndex >= 0) {
        openDialogStack.splice(stackIndex, 1);
      }
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [open, closeOnEscape]);

  if (!open) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      tabIndex={-1}
      className={className}
      data-testid={testId}
      onClick={() => {
        if (closeOnBackdropClick && onClose) {
          onClose();
        }
      }}
      style={{
        position: 'fixed',
        top: topOffset,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex,
        background,
        backdropFilter:
          backdropBlur &&
          !background.includes('0.96') &&
          !(typeof window !== 'undefined' && window.innerHeight <= 520)
            ? `blur(${backdropBlur}px)`
            : undefined,
        overflowY: footer ? 'hidden' : 'auto',
        overflowX: 'hidden',
        padding: footer ? '20px 20px 14px' : padding,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: footer ? 12 : 18,
        outline: 'none',
        ...style,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          gap: 16,
          ...(footer ? { flex: '1 1 auto', minHeight: 0, overflowY: 'auto', paddingBottom: 8 } : {}),
          ...contentStyle,
        }}
      >
        {children}
      </div>
      {footer && (
        <div
          onClick={(e) => e.stopPropagation()}
          data-testid={testId ? `${testId}-footer` : undefined}
          style={{
            flexShrink: 0,
            width: '100%',
            maxWidth: contentStyle?.maxWidth ?? '100%',
            paddingTop: 10,
            borderTop: '1px solid rgba(207, 212, 214, 0.14)',
            display: 'flex',
            justifyContent: 'flex-start',
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );
}
