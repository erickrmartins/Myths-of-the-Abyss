import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createEmptyMetaProgressionState,
  searchAbyssalDictionary,
} from '../../src/core';
import {
  createEmptyRunHistory,
  mergeCodexDiscovery,
  migrateRunHistory,
} from '../../src/core/persistence/migrations';
import { GAME_CATALOGS } from '../../src/data';

describe('Abyssal Dictionary catalog, search, discovery & integrity', () => {
  it('provides full dictionary articles across HOW_TO_PLAY, COMBAT_SYSTEM, PROGRESSION, and MYTHOLOGY plus alphabetical glossary', () => {
    const dict = GAME_CATALOGS.dictionary;
    expect(dict).toBeDefined();

    const sections = new Set(dict!.articles.map((a) => a.section));
    expect(sections.has('HOW_TO_PLAY')).toBe(true);
    expect(sections.has('COMBAT_SYSTEM')).toBe(true);
    expect(sections.has('PROGRESSION')).toBe(true);
    expect(sections.has('MYTHOLOGY')).toBe(true);
    expect(dict!.glossary.length).toBeGreaterThanOrEqual(25);

    // Every boss defined in src/data/enemies.ts has a matching tactical guide entry
    const realBossIds = Object.values(GAME_CATALOGS.enemies)
      .filter((e) => e.category === 'BOSS')
      .map((e) => e.id);
    expect(Object.keys(dict!.bossGuides).sort()).toEqual(realBossIds.sort());

    // Internal cross-links resolve cleanly without dangling entry IDs
    const articleIds = new Set(dict!.articles.map((a) => a.id));
    const glossaryIds = new Set(dict!.glossary.map((g) => g.id));
    for (const art of dict!.articles) {
      for (const link of art.relatedLinks ?? []) {
        if (link.entryId) {
          const valid =
            articleIds.has(link.entryId) || glossaryIds.has(link.entryId);
          expect(valid, `broken cross-link ${link.entryId} in ${art.id}`).toBe(
            true
          );
        }
      }
    }
    for (const term of dict!.glossary) {
      if (term.relatedLink?.entryId) {
        const valid =
          articleIds.has(term.relatedLink.entryId) ||
          glossaryIds.has(term.relatedLink.entryId);
        expect(
          valid,
          `broken glossary cross-link ${term.relatedLink.entryId} in ${term.id}`
        ).toBe(true);
      }
    }
  });

  it('searches inside article bodies/descriptions while gating unencountered enemies, events, cards, and secret achievements', () => {
    const emptyMeta = createEmptyMetaProgressionState();
    const emptyDiscovery = {
      encounteredEnemyIds: [],
      defeatedEnemyIds: [],
      seenCardIds: [],
      seenRelicVisualIds: [],
      seenDivineElementIds: [],
      visitedMythIds: [],
      seenEventIds: [],
    };

    // Match inside body description ('emboscadas antes mesmo' / '-40%') even when not in title
    const weakHits = searchAbyssalDictionary(
      '40%',
      GAME_CATALOGS,
      emptyDiscovery,
      emptyMeta
    );
    expect(weakHits.some((h) => h.entryId === 'howto-atributos-status')).toBe(
      true
    );
    expect(weakHits.some((h) => h.entryId === 'gl-fraqueza')).toBe(true);

    // Unencountered non-boss enemy ('Tributo Perdido') and unseen event ('O Fio de Ariadne') stay hidden
    const lockedEnemyHits = searchAbyssalDictionary(
      'Tributo Perdido',
      GAME_CATALOGS,
      emptyDiscovery,
      emptyMeta
    );
    expect(lockedEnemyHits.some((h) => h.id === 'enemy:tributo_perdido')).toBe(
      false
    );

    const lockedEventHits = searchAbyssalDictionary(
      'Filtro de Circe',
      GAME_CATALOGS,
      emptyDiscovery,
      emptyMeta
    );
    expect(lockedEventHits.some((h) => h.id === 'event:event_circe_moly')).toBe(
      false
    );

    // Secret achievement stays hidden until unlocked
    const secretLocked = searchAbyssalDictionary(
      'Cobiça Quebrada',
      GAME_CATALOGS,
      emptyDiscovery,
      emptyMeta
    );
    expect(secretLocked.some((h) => h.id === 'ach:ach_secret_fafnir_shield')).toBe(
      false
    );

    // Discovering the enemy, event, card, and unlocking secret achievement reveals them in search
    const unlockedMeta = {
      ...emptyMeta,
      achievements: {
        ach_secret_fafnir_shield: {
          progress: 1,
          unlocked: true,
          rewardClaimed: true,
        },
      },
    };
    const unlockedDiscovery = {
      ...emptyDiscovery,
      encounteredEnemyIds: ['tributo_perdido'],
      seenEventIds: ['event_circe_moly'],
      seenCardIds: ['starter_strike'],
    };

    expect(
      searchAbyssalDictionary(
        'Tributo Perdido',
        GAME_CATALOGS,
        unlockedDiscovery,
        unlockedMeta
      ).some((h) => h.id === 'enemy:tributo_perdido')
    ).toBe(true);
    expect(
      searchAbyssalDictionary(
        'Filtro de Circe',
        GAME_CATALOGS,
        unlockedDiscovery,
        unlockedMeta
      ).some((h) => h.id === 'event:event_circe_moly')
    ).toBe(true);
    expect(
      searchAbyssalDictionary(
        'Cobiça Quebrada',
        GAME_CATALOGS,
        unlockedDiscovery,
        unlockedMeta
      ).some((h) => h.id === 'ach:ach_secret_fafnir_shield')
    ).toBe(true);
  });

  it('migrates and merges visitedMythIds and seenEventIds retrocompatibly on RunHistoryState', () => {
    const empty = createEmptyRunHistory();
    expect(empty.visitedMythIds).toEqual([]);
    expect(empty.seenEventIds).toEqual([]);

    const legacy = migrateRunHistory({
      victories: 1,
      defeats: 0,
      clearedMythIds: ['myth_daedalus'],
      wonMythIds: ['myth_daedalus'],
      recentRuns: [],
    });
    expect(legacy.visitedMythIds).toEqual([]);
    expect(legacy.seenEventIds).toEqual([]);

    const merged = mergeCodexDiscovery(legacy, {
      visitedMythIds: ['myth_daedalus', 'myth_odyssey'],
      seenEventIds: ['event_fio_ariadne'],
    });
    expect(merged.visitedMythIds).toEqual(['myth_daedalus', 'myth_odyssey']);
    expect(merged.seenEventIds).toEqual(['event_fio_ariadne']);
    expect(
      mergeCodexDiscovery(merged, { visitedMythIds: ['myth_odyssey'] })
    ).toBe(merged);
  });

  it('contains zero forbidden legacy terms across dictionary data, docs, and UI modules', () => {
    const forbidden = /\b(Grimório|grimório|Bloqueio|bloqueio|Bloqueado|bloqueado)\b/;
    const root = process.cwd();
    for (const rel of [
      'src/data/abyssalDictionary.ts',
      'src/core/meta/dictionarySearch.ts',
      'src/ui/components/AbyssalDictionaryModal.tsx',
      'src/ui/components/CodexModal.tsx',
      'src/ui/components/AchievementsModal.tsx',
      'src/ui/components/MetaShopModal.tsx',
      'docs/game-systems/abyssal-dictionary.md',
      'docs/game-systems/ui-information-optimization.md',
    ]) {
      const content = fs.readFileSync(path.join(root, rel), 'utf8');
      expect(content, `forbidden terminology in ${rel}`).not.toMatch(forbidden);
    }
  });
});
