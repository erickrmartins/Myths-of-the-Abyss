import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('UI z-index layering invariants (#64)', () => {
  it('defines strictly ascending z-index tokens and eliminates inline modal collision above global overlays', () => {
    const tokens = readSrc('src/ui/styles/tokens.css');
    const getToken = (name: string) => {
      const m = tokens.match(new RegExp(`${name}:\\s*(\\d+);`));
      return m ? Number(m[1]) : -1;
    };

    const nav = getToken('--z-floating-nav');
    const hud = getToken('--z-hud');
    const inlineModal = getToken('--z-inline-modal');
    const overlayPeek = getToken('--z-overlay-peek');
    const pauseModal = getToken('--z-pause-modal');
    const rouletteModal = getToken('--z-roulette-modal');

    expect(nav).toBeGreaterThan(0);
    expect(hud).toBeGreaterThan(nav);
    expect(inlineModal).toBeGreaterThan(hud);
    expect(overlayPeek).toBeGreaterThan(inlineModal);
    expect(pauseModal).toBeGreaterThan(overlayPeek);
    expect(rouletteModal).toBeGreaterThan(pauseModal);

    const shopSrc = readSrc('src/ui/screens/ShopScreen.tsx');
    expect(shopSrc).not.toContain('zIndex: 70');
    expect(shopSrc).toContain('--z-inline-modal');

    const eventSrc = readSrc('src/ui/screens/EventScreen.tsx');
    const prepSrc = readSrc('src/ui/screens/PreparationScreen.tsx');
    expect(eventSrc).toContain('--z-inline-modal');
    expect(prepSrc).toContain('--z-inline-modal');

    const globalSrc = readSrc('src/ui/components/GlobalModals.tsx');
    const deckSrc = readSrc('src/ui/components/DeckModal.tsx');
    expect(globalSrc).toContain('--z-overlay-peek');
    expect(globalSrc).toContain('--z-pause-modal');
    expect(deckSrc).toContain('--z-overlay-peek');
  });
});
