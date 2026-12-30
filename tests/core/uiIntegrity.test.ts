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

  it('ensures secondary screens allow wrapping/scrolling and DivineChoice confirms selection (#12)', () => {
    const shopSrc = readSrc('src/ui/screens/ShopScreen.tsx');
    expect(shopSrc).toContain("flexWrap: 'wrap'");
    expect(shopSrc).toContain("overflowY: 'auto'");

    const prepSrc = readSrc('src/ui/screens/PreparationScreen.tsx');
    expect(prepSrc).toContain("flexWrap: 'wrap'");
    expect(prepSrc).toContain("overflowY: 'auto'");

    const eventSrc = readSrc('src/ui/screens/EventScreen.tsx');
    expect(eventSrc).toContain("overflowY: 'auto'");

    const divineSrc = readSrc('src/ui/screens/DivineChoiceScreen.tsx');
    expect(divineSrc).toContain('auto-fit');
    expect(divineSrc).toContain('confirm-divine-btn');
    expect(divineSrc).toContain('Incorporar Dádiva');

    const mapCss = readSrc('src/ui/screens/MapScreen.module.css');
    expect(mapCss).toContain('.scrollViewport');
    expect(mapCss).toContain('min-width: 960px');
  });

  it('exposes touch/keyboard accessible intent sub-labels and status popovers without nested buttons (#26)', () => {
    const stageSrc = readSrc('src/ui/components/EnemyStageView.tsx');
    expect(stageSrc).toContain('STATUS_SHORT_PT');
    expect(stageSrc).toContain('Ven.');
    expect(stageSrc).toContain('Queim.');
    expect(stageSrc).toContain('Fraq.');
    expect(stageSrc).toContain('role="status"');
    expect(stageSrc).toContain('aria-expanded={inspectIntent}');

    const barSrc = readSrc('src/ui/components/EntityHealthBar.tsx');
    expect(barSrc).toContain('role="status"');
    expect(barSrc).toContain('aria-pressed={isOpen}');
    expect(barSrc).toContain('setInspectedStatus');
  });

  it('provides accessible ModalDialog with focus trap, Escape stack, focus restore, and unified usage (#65)', () => {
    const dialogSrc = readSrc('src/ui/components/ModalDialog.tsx');
    expect(dialogSrc).toContain('role="dialog"');
    expect(dialogSrc).toContain('aria-modal="true"');
    expect(dialogSrc).toContain('openDialogStack');
    expect(dialogSrc).toContain("event.key === 'Escape'");
    expect(dialogSrc).toContain("event.key === 'Tab'");
    expect(dialogSrc).toContain('previouslyFocused.focus');
    expect(dialogSrc).toContain("overflowY: 'auto'");

    for (const rel of [
      'src/ui/components/GlobalModals.tsx',
      'src/ui/components/DeckModal.tsx',
      'src/ui/components/MythRouletteOverlay.tsx',
      'src/ui/screens/ShopScreen.tsx',
      'src/ui/screens/EventScreen.tsx',
      'src/ui/screens/PreparationScreen.tsx',
    ]) {
      expect(readSrc(rel), `${rel} should render ModalDialog (#65)`).toContain('<ModalDialog');
    }
  });

  it('displays enemy AGI badge, initiative warning, and boss escort indicator on map nodes (#72)', () => {
    const mapNodeSrc = readSrc('src/ui/components/MapNodeView.tsx');
    expect(mapNodeSrc).toContain('map-node-agi-');
    expect(mapNodeSrc).toContain('AGI {maxEnemyAgility}');
    expect(mapNodeSrc).toContain('Inimigo age primeiro');
    expect(mapNodeSrc).toContain('Escolta ativa');
  });

  it('uses ResizeObserver dynamic overlap and responsive wrapping in CombatScreen hand fan (#11)', () => {
    const combatSrc = readSrc('src/ui/screens/CombatScreen.tsx');
    expect(combatSrc).toContain('ResizeObserver');
    expect(combatSrc).toContain('--hand-overlap');
    expect(combatSrc).toContain('showTargetArcForElement');

    const combatCss = readSrc('src/ui/screens/CombatScreen.module.css');
    expect(combatCss).toContain('@media (max-width: 1024px)');
    expect(combatCss).toContain('@media (max-height: 700px)');
    expect(combatCss).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('wires post-block damage previews, incoming enemy threat counter, and lethal DoT markers (#21)', () => {
    const combatSrc = readSrc('src/ui/screens/CombatScreen.tsx');
    expect(combatSrc).toContain('previewCardDamageOnEnemy');
    expect(combatSrc).toContain('computeTotalEnemyThreat');
    expect(combatSrc).toContain('incoming-threat-preview');

    const enemyStageSrc = readSrc('src/ui/components/EnemyStageView.tsx');
    expect(enemyStageSrc).toContain('enemy-damage-preview-');

    const barSrc = readSrc('src/ui/components/EntityHealthBar.tsx');
    expect(barSrc).toContain('dot-lethal');
    expect(barSrc).toContain('Letal DoT');
  });

  it('displays explicit 5-battle escort warning and highlights active unlocked route edges in MapScreen (#7)', () => {
    const mapSrc = readSrc('src/ui/screens/MapScreen.tsx');
    expect(mapSrc).toContain('boss-escort-warning');
    expect(mapSrc).toContain('{minBattlesRequired} batalhas');
    expect(mapSrc).toContain('isActiveRoute');
  });

  it('explains opening ENEMY_FIRST agility ambush clearly even when block absorbs damage (#25)', () => {
    const combatSrc = readSrc('src/ui/screens/CombatScreen.tsx');
    expect(combatSrc).toContain('attackers.length > 0');
    expect(combatSrc).toContain('Agilidade inimiga');
    expect(combatSrc).toContain('sem perda direta de HP');
    expect(combatSrc).toContain('Em caso de empate, A Sombra age primeiro');
  });

  it('wraps App in ErrorBoundary with safe fallback recovery UI (#54)', () => {
    const appSrc = readSrc('src/App.tsx');
    expect(appSrc).toContain('<ErrorBoundary>');

    const boundarySrc = readSrc('src/ui/components/ErrorBoundary.tsx');
    expect(boundarySrc).toContain('app-error-boundary');
    expect(boundarySrc).toContain('getDerivedStateFromError');
    expect(boundarySrc).toContain('clearSavedRun');
  });

  it('isolates src TypeScript types from Node/Vitest globals and verifies typecheck/build scripts (#19)', () => {
    const appTsConfig = JSON.parse(readSrc('tsconfig.app.json')) as {
      compilerOptions?: { types?: string[]; strict?: boolean; noUnusedLocals?: boolean };
      include?: string[];
    };
    expect(appTsConfig.include).toEqual(['src']);
    expect(appTsConfig.compilerOptions?.types).toEqual(['vite/client']);
    expect(appTsConfig.compilerOptions?.strict).toBe(true);
    expect(appTsConfig.compilerOptions?.noUnusedLocals).toBe(true);

    const pkg = JSON.parse(readSrc('package.json')) as {
      scripts?: Record<string, string>;
    };
    expect(pkg.scripts?.typecheck).toContain('tsconfig.app.json');
    expect(pkg.scripts?.build).toContain('tsconfig.app.json');

    const ctxSrc = readSrc('src/ui/context/GameContext.tsx');
    expect(ctxSrc).toContain('syncRunPersistence');
    expect(ctxSrc).toContain('saveAndReturnToMenu');
    expect(ctxSrc).toContain('abandonCurrentRun');
  });

  it('exposes granular master volume slider synchronized with HUD mute state (#32)', () => {
    const modalsSrc = readSrc('src/ui/components/GlobalModals.tsx');
    expect(modalsSrc).toContain('master-volume-slider');
    expect(modalsSrc).toContain('setMasterVolume');
    expect(modalsSrc).toContain('subscribeAudioSettings');

    const hudSrc = readSrc('src/ui/components/HudBar.tsx');
    expect(hudSrc).toContain('isEffectivelyMuted');
    expect(hudSrc).toContain('subscribeAudioSettings');
  });

  it('enforces focus-visible, prefers-reduced-motion, touch relic popover, and non-color state indicators (#66)', () => {
    const globalCss = readSrc('src/ui/styles/global.css');
    expect(globalCss).toContain(':focus-visible');
    expect(globalCss).toContain('@media (prefers-reduced-motion: reduce)');

    const hudCss = readSrc('src/ui/components/HudBar.module.css');
    expect(hudCss).toContain('@media (max-width: 920px)');
    expect(hudCss).toContain('.relicTooltipCard');

    const hudSrc = readSrc('src/ui/components/HudBar.tsx');
    expect(hudSrc).toContain('hud-relic-popover');

    const shopSrc = readSrc('src/ui/screens/ShopScreen.tsx');
    expect(shopSrc).toContain('(Insuf.)');

    const startSrc = readSrc('src/ui/screens/StartScreen.tsx');
    expect(startSrc).toContain('`✓ ${label}`');
  });

  it('uses unique SVG IDs in CardArtwork, renders card type tags, and scales RibbonTitle responsively (#67)', () => {
    const artworkSrc = readSrc('src/ui/components/CardArtwork.tsx');
    expect(artworkSrc).toContain('useId');
    expect(artworkSrc).toContain('gradId');
    expect(artworkSrc).toContain('glowId');
    expect(artworkSrc).not.toContain('url(#caGlow)');

    const cardViewSrc = readSrc('src/ui/components/CardView.tsx');
    expect(cardViewSrc).toContain('styles.kindPill');

    const diegeticCss = readSrc('src/ui/components/DiegeticUi.module.css');
    expect(diegeticCss).toContain('.ribbonBannerMd');
    expect(diegeticCss).toContain('@media (max-width: 600px)');
  });

  it('keeps card description chamber height and font sizes at legible minimums (#39)', () => {
    const cardCss = readSrc('src/ui/components/CardView.module.css');
    expect(cardCss).toContain('height: 60.5%;');
    expect(cardCss).toContain('top: 60.5%;');
    expect(cardCss).toContain('font-size: 0.68rem;');
    expect(cardCss).toContain('font-size: 0.67rem;');
    expect(cardCss).toContain('font-size: 0.65rem;');

    const mapNodeSrc = readSrc('src/ui/components/MapNodeView.tsx');
    expect(mapNodeSrc).toContain("isBoss ? '0.72rem' : '0.66rem'");
    expect(mapNodeSrc).toContain("fontSize: '0.66rem'");
  });

  it('provides interactive attribute breakdown in HudBar and live stat projection in DivineChoiceScreen (#27)', () => {
    const hudSrc = readSrc('src/ui/components/HudBar.tsx');
    expect(hudSrc).toContain('hud-stats-btn');
    expect(hudSrc).toContain('hud-stats-guide');
    expect(hudSrc).toContain('HP Máx (C×10)');

    const divineSrc = readSrc('src/ui/screens/DivineChoiceScreen.tsx');
    expect(divineSrc).toContain('applyDivineElementChoice');
    expect(divineSrc).toContain('divine-stat-preview');
  });

  it('displays thematic boss escort narrative banner when reaching Boss under 5 battles (#31)', () => {
    const combatSrc = readSrc('src/ui/screens/CombatScreen.tsx');
    expect(combatSrc).toContain('boss-escort-banner');
    expect(combatSrc).toContain('guardam a passagem');
  });

  it('wires map navigation, sanctuary actions, and BGM synchronization to soundEngine (#33)', () => {
    const appSrc = readSrc('src/App.tsx');
    expect(appSrc).toContain('syncBgmTrack');
    expect(appSrc).toContain('resolveBgmTrack');

    const mapSrc = readSrc('src/ui/screens/MapScreen.tsx');
    expect(mapSrc).toContain("playUiSfx('CLICK')");

    const prepSrc = readSrc('src/ui/screens/PreparationScreen.tsx');
    expect(prepSrc).toContain("playCombatSfx('HEAL')");
    expect(prepSrc).toContain("playUiSfx('CARD_PURGE')");
  });

  it('satisfies the diegetic clarity milestone gate across combat, map, HUD, and divine progression (#45)', () => {
    const mapSrc = readSrc('src/ui/screens/MapScreen.tsx');
    expect(mapSrc).toContain('myth-battles-counter');
    expect(mapSrc).toContain('boss-escort-warning');

    const combatSrc = readSrc('src/ui/screens/CombatScreen.tsx');
    expect(combatSrc).toContain('turn-order-badge');
    expect(combatSrc).toContain('opening-ambush-banner');
    expect(combatSrc).toContain('boss-escort-banner');
    expect(combatSrc).toContain('incoming-threat-preview');

    const hudSrc = readSrc('src/ui/components/HudBar.tsx');
    expect(hudSrc).toContain('hud-stats-btn');
    expect(hudSrc).toContain('hud-relic-popover');

    const divineSrc = readSrc('src/ui/screens/DivineChoiceScreen.tsx');
    expect(divineSrc).toContain('divine-stat-preview');
  });

  it('disables deck card removal/sacrifice controls when only 1 card remains (#53)', () => {
    const shopSrc = readSrc('src/ui/screens/ShopScreen.tsx');
    expect(shopSrc).toContain('state.character.deck.length <= 1');
    expect(shopSrc).toContain('Mínimo de 1 carta');

    const eventSrc = readSrc('src/ui/screens/EventScreen.tsx');
    expect(eventSrc).toContain('(choice.requiresDeckCard || choice.outcome.removeCard)');
    expect(eventSrc).toContain('state.character.deck.length <= 1');
  });

  it('guards saved runs with overwrite confirmation and exposes accessible Dicionário do Abismo on StartScreen (#9)', () => {
    const startSrc = readSrc('src/ui/screens/StartScreen.tsx');
    expect(startSrc).toContain('confirm-overwrite-panel');
    expect(startSrc).toContain('confirm-new-run-btn');
    expect(startSrc).toContain('cancel-new-run-btn');
    expect(startSrc).toContain('open-dictionary-btn');
    expect(startSrc).toContain('AbyssalDictionaryModal');
    expect(startSrc).toContain('ModalDialog');
  });

  it('anchors RewardScreen skip banner bottom-left, animates EnemyStageView popups, and keeps HudBar scrollbar visible on overflow (#13)', () => {
    const rewardSrc = readSrc('src/ui/screens/RewardScreen.tsx');
    expect(rewardSrc).toContain('skip-card-draft-btn');
    expect(rewardSrc).toContain("position: 'fixed'");

    const enemyCss = readSrc('src/ui/components/EnemyStageView.module.css');
    expect(enemyCss).toContain('@keyframes enemyFloatUpFade');
    expect(enemyCss).toContain('.popupStack');
    expect(enemyCss).toContain('prefers-reduced-motion');

    const enemySrc = readSrc('src/ui/components/EnemyStageView.tsx');
    expect(enemySrc).toContain('styles.popupStack');

    const hudCss = readSrc('src/ui/components/HudBar.module.css');
    expect(hudCss).not.toContain('scrollbar-width: none');
  });

  it('renders reactive Hades-style Ancestral Key echoes on defeat matched to culprit and myth (#22)', () => {
    const endSrc = readSrc('src/ui/screens/EndRunScreen.tsx');
    expect(endSrc).toContain('resolveDefeatEcho');
    expect(endSrc).toContain('end-run-defeat-echo');
    expect(endSrc).toContain('defeatContext');
  });

  it('implements combat keyboard shortcuts (1-0, ArrowLeft/Right, E) guarded against active overlays and logs (#38)', () => {
    const combatSrc = readSrc('src/ui/screens/CombatScreen.tsx');
    expect(combatSrc).toContain("activeOverlay !== 'NONE' || showLog");
    expect(combatSrc).toContain("event.key === 'ArrowLeft' || event.key === 'ArrowRight'");
    expect(combatSrc).toContain("event.key === 'e' || event.key === 'E'");
    expect(combatSrc).toContain('[1–0] Carta');
  });

  it('guards repeated END_PLAYER_TURN and PLAY_CARD dispatches within the same frame/turn (#41)', () => {
    const combatSrc = readSrc('src/ui/screens/CombatScreen.tsx');
    expect(combatSrc).toContain('lastSubmittedEndTurnRef');
    expect(combatSrc).toContain('pendingPlayedCardIdsRef');
    expect(combatSrc).toContain("type: 'END_PLAYER_TURN', expectedTurn: combat.turn");
  });

  it('prevents background bleed-through and footer overlap in Altar/Purge deck selection modals (#49)', () => {
    const modalSrc = readSrc('src/ui/components/ModalDialog.tsx');
    expect(modalSrc).toContain('backdropBlur');
    expect(modalSrc).toContain('footer');

    for (const rel of [
      'src/ui/screens/PreparationScreen.tsx',
      'src/ui/screens/ShopScreen.tsx',
      'src/ui/screens/EventScreen.tsx',
    ]) {
      const src = readSrc(rel);
      expect(src).toContain('rgba(5, 6, 8, 0.96)');
      expect(src).toContain('backdropBlur={6}');
      expect(src).toContain('footer={');
      expect(src).toContain('<DeckCardGrid');
      expect(src).not.toContain('padding="24px 20px 104px"');
    }
  });

  it('preserves LIMBO tokens, removes dead CSS/props, and eliminates legacy parchment hexes (#58)', () => {
    const tokensCss = readSrc('src/ui/styles/tokens.css');
    for (const token of [
      '--surface-stone',
      '--accent-amber',
      '--magic-cold',
      '--corruption',
      '--danger',
    ]) {
      expect(tokensCss).toContain(token);
    }

    expect(readSrc('src/ui/styles/global.css')).not.toContain('.screen-container');
    expect(readSrc('src/ui/screens/MapScreen.module.css')).not.toContain('.legendScroll');
    expect(readSrc('src/ui/components/MapNodeView.tsx')).not.toContain('inkColor?:');

    for (const rel of [
      'src/ui/components/DiegeticUi.module.css',
      'src/ui/components/GlobalModals.tsx',
      'src/ui/components/MythRouletteOverlay.module.css',
      'src/ui/screens/StartScreen.tsx',
    ]) {
      const content = readSrc(rel);
      for (const hex of ['#c18a4b', '#efe7d6', '#f4ebd8', '#a69c83']) {
        expect(content).not.toContain(hex);
      }
    }
  });

  it('wires Shop card reroll button and REROLL_SHOP action (#73)', () => {
    const shopSrc = readSrc('src/ui/screens/ShopScreen.tsx');
    expect(shopSrc).toContain('shop-reroll-btn');
    expect(shopSrc).toContain("type: 'REROLL_SHOP'");
    expect(shopSrc).toContain('SHOP_REROLL_PRICE');
  });

  it('gives the Ancestral Key (#9E7D4A) visual/environmental presence in portal transitions and victory (#29)', () => {
    const iconsSrc = readSrc('src/ui/components/GameIcons.tsx');
    expect(iconsSrc).toContain('AncestralKeyIcon');
    expect(iconsSrc).toContain('#9e7d4a');

    const rouletteSrc = readSrc('src/ui/components/MythRouletteOverlay.tsx');
    expect(rouletteSrc).toContain('ancestral-key-glyph');
    expect(rouletteSrc).toContain('AncestralKeyIcon');

    const rouletteCss = readSrc('src/ui/components/MythRouletteOverlay.module.css');
    expect(rouletteCss).toContain('@media (prefers-reduced-motion: reduce)');

    const endSrc = readSrc('src/ui/screens/EndRunScreen.tsx');
    expect(endSrc).toContain('end-run-victory-key-echo');
    expect(endSrc).toContain('AncestralKeyIcon');
  });

  it('surfaces environmental map narrativeText in MapScreen header whisper and MapNodeView tooltips (#30)', () => {
    const mapSrc = readSrc('src/ui/screens/MapScreen.tsx');
    expect(mapSrc).toContain('map-narrative-whisper');
    expect(mapSrc).toContain('narrativeText');

    const nodeSrc = readSrc('src/ui/components/MapNodeView.tsx');
    expect(nodeSrc).toContain('node.narrativeText');
    expect(nodeSrc).toContain('onInspect');
  });

  it('uses consistent Defesa and Baralho terminology across UI and core architecture docs (#40)', () => {
    for (const rel of [
      'src/ui/components/DeckModal.tsx',
      'src/ui/components/HudBar.tsx',
      'src/ui/screens/RewardScreen.tsx',
      'src/ui/screens/CombatScreen.tsx',
      'docs/architecture/README.md',
      'docs/architecture/combat-system.md',
      'docs/architecture/bestiary.md',
      'docs/architecture/art-and-ui-direction.md',
    ]) {
      const content = readSrc(rel);
      expect(content).not.toMatch(/\b(Grimório|grimório|Bloqueio|bloqueio|Bloqueado)\b/);
    }

    expect(readSrc('src/ui/components/DeckModal.tsx')).toContain('Baralho da Sombra');
    expect(readSrc('src/ui/components/HudBar.tsx')).toContain('Baralho (');
    expect(readSrc('src/ui/screens/RewardScreen.tsx')).toContain('adicionada ao baralho');
    expect(readSrc('src/ui/screens/CombatScreen.tsx')).toContain('após sua Defesa');
    expect(readSrc('src/ui/screens/CombatScreen.tsx')).toContain('(Defendido)');
  });

  it('documents proportional WEAK (-10%/stack max -40%) and capped player POISON in HUD tooltips and Dicionário (#71)', () => {
    const barSrc = readSrc('src/ui/components/EntityHealthBar.tsx');
    expect(barSrc).toContain('10% por pilha (máx. -40%, mín. 1)');
    expect(barSrc).toContain('teto na Sombra: 20% HP máx., mín. 3');

    const dictData = readSrc('src/data/abyssalDictionary.ts');
    expect(dictData).toContain('10% por pilha');
    expect(dictData).toContain('-40%');
    expect(dictData).toContain('20% do HP máx.');
  });

  it('displays history-1 prologue overlay on New Journey before dispatching START_RUN', () => {
    const startSrc = readSrc('src/ui/screens/StartScreen.tsx');
    expect(startSrc).toContain("HISTORY_INTRO_IMAGE = './assets/ui/history-1.jpg'");
    expect(startSrc).toContain('testId="history-intro-overlay"');
    expect(startSrc).toContain('testId="history-continue-btn"');
    expect(startSrc).toContain('setShowHistoryIntro(true)');
    expect(startSrc).toContain('handleContinueFromHistory');
  });

  it('exposes optional Opening Echoes via catalogs/core without direct data imports (#108)', () => {
    const startSrc = readSrc('src/ui/screens/StartScreen.tsx');
    expect(startSrc).toContain('opening-echoes-group');
    expect(startSrc).toContain('run-setup-stage');
    expect(startSrc).toContain('run-setup-settings-popover');
    expect(startSrc).toContain('echo.description');
    expect(startSrc).toContain('rollOpeningEchoChoices');
    expect(startSrc).not.toContain('data/openingEchoes');
    expect(startSrc).not.toContain('OPENING_ECHOES');
  });

  it('decouples src/ui/screens from direct src/data imports and reads challengePacts via catalogs (#116)', () => {
    const screensDir = path.join(ROOT, 'src/ui/screens');
    const files = fs.readdirSync(screensDir).filter((f) => /\.(ts|tsx)$/.test(f));
    for (const file of files) {
      const content = fs.readFileSync(path.join(screensDir, file), 'utf8');
      expect(content).not.toMatch(/from\s+['"]\.\.\/\.\.\/data/);
    }
    expect(readSrc('src/ui/screens/StartScreen.tsx')).toContain('catalogs.challengePacts');
    expect(readSrc('src/ui/screens/EndRunScreen.tsx')).toContain('catalogs.challengePacts');
  });

  it('delegates map node preview calculations and Preparation heal ratio cleanly to core SSOT (#118)', () => {
    const nodeSrc = readSrc('src/ui/components/MapNodeView.tsx');
    expect(nodeSrc).toContain('previewMapNodeEncounter');
    expect(nodeSrc).not.toContain('PACT_HASTE');

    const prepSrc = readSrc('src/ui/screens/PreparationScreen.tsx');
    expect(prepSrc).toContain('resolvePreparationHealRatio');
    expect(prepSrc).not.toContain('mas o vazio nada devolveu');
  });

  it('exposes Códice Abissal inside Dicionário do Abismo with intent reveal gating and forbidden-term compliance (#109)', () => {
    const startSrc = readSrc('src/ui/screens/StartScreen.tsx');
    expect(startSrc).toContain('Dicionário do Abismo');
    expect(startSrc).toContain('AbyssalDictionaryModal');

    const codexSrc = readSrc('src/ui/components/CodexModal.tsx');
    expect(codexSrc).toContain('Códice Abissal');
    expect(codexSrc).toContain('Bestiário Vivo');
    expect(codexSrc).toContain('Arquivo da Sombra');
    expect(codexSrc).toContain('Crônica de Jornadas');
    expect(codexSrc).toContain('Derrote 1× esta criatura para revelar seu ciclo de intenções.');
    expect(codexSrc).toContain('Defesa:');

    for (const rel of [
      'src/ui/components/CodexModal.tsx',
      'src/ui/components/AbyssalDictionaryModal.tsx',
      'src/data/abyssalDictionary.ts',
    ]) {
      expect(readSrc(rel)).not.toMatch(/\b(Grimório|grimório|Bloqueio|bloqueio|Bloqueado|bloqueado)\b/);
    }
  });

  it('wires Dicionário do Abismo Dual-Blade Archive and Split-Stage Nova Jornada with mobile landscape & motion guards', () => {
    expect(readSrc('src/ui/components/HudBar.tsx')).toContain('hud-dictionary-btn');
    expect(readSrc('src/ui/components/GlobalModals.tsx')).toContain('AbyssalDictionaryModal');
    expect(readSrc('src/ui/components/GlobalModals.tsx')).toContain('pause-open-dictionary-btn');
    const dictSrc = readSrc('src/ui/components/AbyssalDictionaryModal.tsx');
    expect(dictSrc).toContain('dictionary-search-input');
    expect(dictSrc).toContain('studySpine');
    expect(dictSrc).toContain('dict-tab-ALTAR');
    expect(dictSrc).toContain('dict-tab-ACHIEVEMENTS');
    expect(readSrc('src/ui/components/AbyssalDictionaryModal.module.css')).toContain('@media (max-height: 520px)');
    expect(readSrc('src/ui/components/AbyssalDictionaryModal.module.css')).toContain('prefers-reduced-motion');
    expect(readSrc('src/ui/components/CodexModal.module.css')).toContain('@media (max-height: 520px)');
    expect(readSrc('src/ui/screens/StartScreen.module.css')).toContain('@media (max-height: 520px)');
    expect(readSrc('src/ui/screens/StartScreen.module.css')).toContain('prefers-reduced-motion');
    expect(readSrc('src/ui/screens/RewardScreen.tsx')).not.toContain('Dica: Cada mito garante ao menos 5 batalhas');
  });

  it('moves customizable Aleatória Seed input inside Nova Jornada setup and stacks Toastr achievement notifications above overlays', () => {
    const startSrc = readSrc('src/ui/screens/StartScreen.tsx');
    expect(startSrc).not.toContain('Seed Personalizada');
    expect(startSrc).toContain('data-testid="run-setup-seed-input"');
    expect(startSrc).toContain('placeholder="Aleatória"');
    expect(startSrc).toContain('customSeed: hasCustomSeed');

    const tokens = readSrc('src/ui/styles/tokens.css');
    const roulette = Number(tokens.match(/--z-roulette-modal:\s*(\d+);/)?.[1] ?? -1);
    const toast = Number(tokens.match(/--z-toast:\s*(\d+);/)?.[1] ?? -1);
    expect(toast).toBeGreaterThan(roulette);

    const toastCss = readSrc('src/ui/components/AchievementToastBanner.module.css');
    expect(toastCss).toContain('--z-toast');
    expect(toastCss).toContain('@keyframes toastrSlideIn');
    expect(toastCss).toContain('@media (max-height: 520px)');

    const toastSrc = readSrc('src/ui/components/AchievementToastBanner.tsx');
    expect(toastSrc).toContain('achievement-toast-stack');
    expect(toastSrc).toContain('achievement-toast');
  });

  it('configures Android landscape-only PWA manifest, offline precache icons, and touch/portrait guards', () => {
    for (const iconPath of [
      'public/icons/pwa-192x192.png',
      'public/icons/pwa-512x512.png',
      'public/icons/pwa-maskable-512x512.png',
      'public/icons/apple-touch-icon.png',
    ]) {
      expect(fs.existsSync(path.join(ROOT, iconPath)), `missing ${iconPath}`).toBe(true);
    }

    const indexHtml = readSrc('index.html');
    expect(indexHtml).toContain('viewport-fit=cover');
    expect(indexHtml).toContain('theme-color');
    expect(indexHtml).toContain('pwa-192x192.png');

    const viteCfg = readSrc('vite.config.ts');
    expect(viteCfg).toContain('VitePWA');
    expect(viteCfg).toContain("registerType: 'autoUpdate'");
    expect(viteCfg).toContain("orientation: 'landscape'");
    expect(viteCfg).toContain("display: 'fullscreen'");
    expect(viteCfg).toContain('skipWaiting: true');
    expect(viteCfg).toContain('clientsClaim: true');

    const guardSrc = readSrc('src/ui/components/MobileLandscapeGuard.tsx');
    expect(guardSrc).toContain('portrait-landscape-guard');
    expect(guardSrc).toContain('pwa-update-toast');

    const combatSrc = readSrc('src/ui/screens/CombatScreen.tsx');
    expect(combatSrc).toContain('selectedCardId');
    expect(combatSrc).toContain('onPointerDown');

    for (const relCss of [
      'src/ui/components/HudBar.module.css',
      'src/ui/screens/CombatScreen.module.css',
      'src/ui/screens/MapScreen.module.css',
      'src/ui/components/DiegeticUi.module.css',
      'src/ui/components/MythRouletteOverlay.module.css',
    ]) {
      expect(readSrc(relCss), `${relCss} missing compact landscape media query`).toContain(
        '@media (max-height: 520px)'
      );
    }
  });

  it('enforces transparent 384x384 item SVGs, downward CSS-grid status dock, eager carousel images, colored CardView roles, and art reminder docs', () => {
    const itemDir = path.join(ROOT, 'public/assets/items');
    const itemFiles = fs.readdirSync(itemDir).filter((f) => f.endsWith('.svg'));
    expect(itemFiles).toHaveLength(16);
    for (const file of itemFiles) {
      const svg = fs.readFileSync(path.join(itemDir, file), 'utf8');
      expect(svg, `${file} must use 384x384 transparent layer canvas`).toContain('viewBox="0 0 384 384"');
      expect(svg, `${file} must not regress to opaque 120x120 placeholder disk`).not.toContain('viewBox="0 0 120 120"');
    }

    const barSrc = readSrc('src/ui/components/EntityHealthBar.tsx');
    expect(barSrc).toContain("display: 'grid'");
    expect(barSrc).toContain('height: 0');
    expect(barSrc).toContain('belowStatusesSlot');

    const rouletteSrc = readSrc('src/ui/components/MythRouletteOverlay.tsx');
    expect(rouletteSrc).toContain('loading="eager"');
    expect(rouletteSrc).toContain('decoding="sync"');
    expect(rouletteSrc).not.toContain('backgroundImage:');

    const cardViewSrc = readSrc('src/ui/components/CardView.tsx');
    expect(cardViewSrc).toContain('#e5877e');
    expect(cardViewSrc).toContain('#8cc2d4');
    expect(cardViewSrc).toContain('#84c788');
    expect(cardViewSrc).toContain("costType === 'X'");

    const combatSrc = readSrc('src/ui/screens/CombatScreen.tsx');
    expect(combatSrc).toContain('opening-player-strike-banner');
    expect(combatSrc).toContain('openingPlayerStrike');

    const artReminder = readSrc('docs/art-pending-reminder.md');
    expect(artReminder).toContain('temp_loki_illusion');
    expect(artReminder).toContain('Relíquias');
    expect(artReminder).toContain('Artefatos Divinos');
  });
});
