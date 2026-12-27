import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AUDIO_ASSETS,
  getMasterVolume,
  isEffectivelyMuted,
  isSoundMuted,
  playCombatSfx,
  playMythSelectedSfx,
  playUiSfx,
  resetAudioStateForTests,
  resolveBgmTrack,
  resolveMythSelectedAudioKey,
  resolvePhaseTransitionCues,
  setMasterVolume,
  setSoundMuted,
  subscribeAudioSettings,
  syncBgmTrack,
  unlockAudioPlayback,
} from '../../src/ui/audio/soundEngine';

describe('soundEngine & Audio Assets Integration (#18, #32, #33, #34)', () => {
  beforeEach(() => {
    resetAudioStateForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
    resetAudioStateForTests();
    vi.unstubAllGlobals();
  });

  it('verifies all 18 AUDIO_ASSETS MP3 files exist under public/assets/audio/', () => {
    const assetPaths = Object.values(AUDIO_ASSETS);
    expect(assetPaths.length).toBe(18);

    for (const rel of assetPaths) {
      expect(rel.startsWith('./assets/audio/')).toBe(true);
      const fullPath = path.resolve('public', rel.replace(/^\.\//, ''));
      expect(fs.existsSync(fullPath), `Missing audio asset: ${fullPath}`).toBe(true);
    }
  });

  it('plays dedicated myth selection MP3s only for matching myths and falls back to ROULETTE_SETTLE otherwise', () => {
    expect(resolveMythSelectedAudioKey('myth_daedalus')).toBe('sfxMythDaedalusSelected');
    expect(resolveMythSelectedAudioKey('myth_odyssey')).toBe('sfxMythOdysseySelected');
    expect(resolveMythSelectedAudioKey('myth_ragnarok')).toBe('sfxMythRagnarokSelected');
    expect(resolveMythSelectedAudioKey('myth_orochi')).toBeNull();
    expect(resolveMythSelectedAudioKey('myth_volsung')).toBeNull();
    expect(resolveMythSelectedAudioKey('myth_typhon')).toBeNull();

    const playedSrcs: string[] = [];
    class MockMythAudio {
      src: string;
      loop = false;
      preload = '';
      volume = 1;
      paused = true;
      ended = false;
      currentTime = 0;
      play = vi.fn(() => {
        this.paused = false;
        return Promise.resolve();
      });
      pause = vi.fn(() => {
        this.paused = true;
      });
      constructor(src = '') {
        this.src = src;
        playedSrcs.push(src);
      }
    }

    const oscStart = vi.fn();
    vi.stubGlobal('Audio', MockMythAudio);
    vi.stubGlobal('window', {
      AudioContext: vi.fn(() => ({
        state: 'running',
        currentTime: 0,
        destination: {},
        resume: vi.fn(),
        createOscillator: vi.fn(() => ({
          type: 'sine',
          frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn(),
          start: oscStart,
          stop: vi.fn(),
        })),
        createGain: vi.fn(() => ({
          gain: {
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
          connect: vi.fn(),
        })),
      })),
    });

    playMythSelectedSfx('myth_daedalus');
    playMythSelectedSfx('myth_odyssey');
    playMythSelectedSfx('myth_ragnarok');
    expect(playedSrcs).toEqual([
      AUDIO_ASSETS.sfxMythDaedalusSelected,
      AUDIO_ASSETS.sfxMythOdysseySelected,
      AUDIO_ASSETS.sfxMythRagnarokSelected,
    ]);
    expect(oscStart).not.toHaveBeenCalled();

    playMythSelectedSfx('myth_orochi');
    playMythSelectedSfx('myth_volsung');
    playMythSelectedSfx('myth_typhon');
    expect(playedSrcs).toHaveLength(3);
    expect(oscStart).toHaveBeenCalled();

    setSoundMuted(true);
    playMythSelectedSfx('myth_daedalus');
    expect(playedSrcs).toHaveLength(3);
  });

  it('resolves looping BGM per phase, pause menu, tier fallback, Boss state, and Defeat silence', () => {
    expect(
      resolveBgmTrack({ phase: 'START', pausedToStart: false })
    ).toBe(AUDIO_ASSETS.bgmMainScreen);

    expect(
      resolveBgmTrack({
        phase: 'COMBAT',
        pausedToStart: true,
        mythId: 'myth_ragnarok',
        mythCategory: 'APOCALYPTIC',
        isBossCombat: true,
      })
    ).toBe(AUDIO_ASSETS.bgmMainScreen);

    expect(
      resolveBgmTrack({
        phase: 'MAP',
        pausedToStart: false,
        mythId: 'myth_orochi',
        mythCategory: 'MINOR',
      })
    ).toBe(AUDIO_ASSETS.bgmDaedalusMain);

    expect(
      resolveBgmTrack({
        phase: 'COMBAT',
        pausedToStart: false,
        mythId: 'myth_daedalus',
        mythCategory: 'MINOR',
        isBossCombat: true,
      })
    ).toBe(AUDIO_ASSETS.bgmDaedalusBoss);

    expect(
      resolveBgmTrack({
        phase: 'SHOP',
        pausedToStart: false,
        mythId: 'myth_volsung',
        mythCategory: 'EPIC',
      })
    ).toBe(AUDIO_ASSETS.bgmOdysseyMain);

    expect(
      resolveBgmTrack({
        phase: 'COMBAT',
        pausedToStart: false,
        mythId: 'myth_odyssey',
        mythCategory: 'EPIC',
        isBossCombat: true,
      })
    ).toBe(AUDIO_ASSETS.bgmOdysseyBoss);

    expect(
      resolveBgmTrack({
        phase: 'EVENT',
        pausedToStart: false,
        mythId: 'myth_typhon',
        mythCategory: 'APOCALYPTIC',
      })
    ).toBe(AUDIO_ASSETS.bgmRagnarokMain);

    expect(
      resolveBgmTrack({
        phase: 'COMBAT',
        pausedToStart: false,
        mythId: 'myth_ragnarok',
        mythCategory: 'APOCALYPTIC',
        isBossCombat: true,
      })
    ).toBe(AUDIO_ASSETS.bgmRagnarokBoss);

    expect(
      resolveBgmTrack({
        phase: 'COMBAT',
        pausedToStart: false,
        mythId: 'myth_daedalus',
        mythCategory: 'MINOR',
        isBossCombat: true,
        combatOutcome: 'VICTORY',
      })
    ).toBe(AUDIO_ASSETS.bgmDaedalusMain);

    expect(
      resolveBgmTrack({
        phase: 'DEFEAT',
        pausedToStart: false,
        mythId: 'myth_daedalus',
        mythCategory: 'MINOR',
      })
    ).toBeNull();
  });

  it('caches mute/volume state in memory without reading localStorage per SFX (#18, #32)', () => {
    const store = new Map<string, string>();
    const getItem = vi.fn((k: string) => store.get(k) ?? null);
    const setItem = vi.fn((k: string, v: string) => {
      store.set(k, v);
    });
    vi.stubGlobal('window', {
      localStorage: { getItem, setItem, removeItem: vi.fn() },
    });

    expect(isSoundMuted()).toBe(false);
    expect(getMasterVolume()).toBe(0.7);
    expect(getItem).toHaveBeenCalledTimes(2);

    // Subsequent reads & SFX calls use cached values
    isSoundMuted();
    getMasterVolume();
    playCombatSfx('STATUS');
    playUiSfx('CLICK');
    expect(getItem).toHaveBeenCalledTimes(2);

    const listener = vi.fn();
    const unsubscribe = subscribeAudioSettings(listener);
    setMasterVolume(1.4);
    expect(getMasterVolume()).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);

    setSoundMuted(true);
    expect(isSoundMuted()).toBe(true);
    expect(isEffectivelyMuted()).toBe(true);
    setMasterVolume(0.45);
    expect(isSoundMuted()).toBe(false);
    expect(isEffectivelyMuted()).toBe(false);
    expect(getMasterVolume()).toBe(0.45);

    // Setting slider to 0 mutes cleanly; unmuting via HUD restores non-zero volume
    setMasterVolume(0);
    expect(getMasterVolume()).toBe(0);
    expect(isEffectivelyMuted()).toBe(true);
    setSoundMuted(false);
    expect(isEffectivelyMuted()).toBe(false);
    expect(getMasterVolume()).toBe(0.45);
    unsubscribe();
  });

  it('resolves AudioDirector cues across combat win, combat defeat, Turn-0 ambush, and fatal events', () => {
    expect(resolvePhaseTransitionCues(null, { phase: 'START' })).toEqual([]);
    expect(
      resolvePhaseTransitionCues(
        { phase: 'COMBAT', combatOutcome: 'ONGOING' },
        { phase: 'REWARD' }
      )
    ).toEqual(['ENEMY_DEATH', 'VICTORY']);
    expect(
      resolvePhaseTransitionCues(
        { phase: 'COMBAT', combatOutcome: 'ONGOING' },
        { phase: 'VICTORY' }
      )
    ).toEqual(['ENEMY_DEATH', 'VICTORY']);
    expect(
      resolvePhaseTransitionCues(
        { phase: 'COMBAT', combatOutcome: 'ONGOING' },
        { phase: 'DEFEAT' }
      )
    ).toEqual(['HIT_PLAYER', 'DEFEAT']);
    expect(
      resolvePhaseTransitionCues(
        { phase: 'MAP' },
        { phase: 'COMBAT', combatOutcome: 'DEFEAT' }
      )
    ).toEqual(['HIT_PLAYER', 'DEFEAT']);
    expect(
      resolvePhaseTransitionCues({ phase: 'EVENT' }, { phase: 'DEFEAT' })
    ).toEqual(['HIT_PLAYER', 'DEFEAT']);
  });

  it('discards suspended AudioContext synth SFX when autoplay resume stalls >= 80ms (#18)', async () => {
    vi.useFakeTimers();
    const oscStart = vi.fn();
    const createOscillator = vi.fn(() => ({
      type: 'sine',
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: oscStart,
      stop: vi.fn(),
    }));
    const createGain = vi.fn(() => ({
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    }));

    const ctxObj = {
      state: 'suspended' as AudioContextState,
      currentTime: 0,
      destination: {},
      resume: vi.fn(() => Promise.resolve()),
      createOscillator,
      createGain,
    };

    vi.stubGlobal('window', {
      AudioContext: vi.fn(() => ctxObj),
    });

    // Remains suspended after resume() -> no oscillators scheduled
    playCombatSfx('STATUS');
    await Promise.resolve();
    expect(createOscillator).not.toHaveBeenCalled();
    expect(oscStart).not.toHaveBeenCalled();

    // Resumes slower than 80ms -> discarded so queued SFX do not burst later
    ctxObj.resume = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          setTimeout(() => {
            ctxObj.state = 'running';
            resolve();
          }, 95);
        })
    );
    playUiSfx('CLICK');
    await vi.advanceTimersByTimeAsync(100);
    expect(createOscillator).not.toHaveBeenCalled();

    // Resumes promptly to running (< 80ms) -> oscillator scheduled safely
    ctxObj.state = 'suspended';
    ctxObj.resume = vi.fn(async () => {
      ctxObj.state = 'running';
    });
    playUiSfx('CLICK');
    await Promise.resolve();
    expect(createOscillator).toHaveBeenCalledTimes(1);
    expect(oscStart).toHaveBeenCalledTimes(1);
  });

  it('plays mapped MP3 samples, throttles card hover, and pauses BGM on DEFEAT', async () => {
    const instances: Array<{
      src: string;
      loop: boolean;
      volume: number;
      paused: boolean;
      play: ReturnType<typeof vi.fn>;
      pause: ReturnType<typeof vi.fn>;
    }> = [];

    class MockAudio {
      src: string;
      loop = false;
      preload = '';
      volume = 1;
      paused = true;
      ended = false;
      currentTime = 0;
      play = vi.fn(() => {
        this.paused = false;
        return Promise.resolve();
      });
      pause = vi.fn(() => {
        this.paused = true;
      });
      constructor(src = '') {
        this.src = src;
        instances.push(this);
      }
    }

    vi.stubGlobal('Audio', MockAudio);

    syncBgmTrack(AUDIO_ASSETS.bgmMainScreen);
    expect(instances.length).toBe(1);
    expect(instances[0].src).toBe(AUDIO_ASSETS.bgmMainScreen);
    expect(instances[0].loop).toBe(true);
    expect(instances[0].play).toHaveBeenCalledTimes(1);

    playCombatSfx('ATTACK');
    playCombatSfx('BLOCK');
    playCombatSfx('HEAL');
    playCombatSfx('DRAW_CARD');
    playCombatSfx('HIT_PLAYER');
    playCombatSfx('ENEMY_DEATH');

    const playedSrcs = instances.map((i) => i.src);
    expect(playedSrcs).toContain(AUDIO_ASSETS.sfxAttack);
    expect(playedSrcs).toContain(AUDIO_ASSETS.sfxBlock);
    expect(playedSrcs).toContain(AUDIO_ASSETS.sfxHeal);
    expect(playedSrcs).toContain(AUDIO_ASSETS.sfxDrawCard);
    expect(playedSrcs).toContain(AUDIO_ASSETS.sfxTakeDamage);
    expect(playedSrcs).toContain(AUDIO_ASSETS.sfxEnemyDeath);

    // Card hover debounce should suppress rapid consecutive hovers
    playUiSfx('CARD_HOVER');
    playUiSfx('CARD_HOVER');
    const hoverPlays = instances
      .filter((i) => i.src === AUDIO_ASSETS.sfxCardHover)
      .reduce((acc, el) => acc + el.play.mock.calls.length, 0);
    expect(hoverPlays).toBe(1);

    // Defeat pauses looping BGM cleanly and plays death.mp3
    playCombatSfx('DEFEAT');
    expect(instances[0].pause).toHaveBeenCalled();
    expect(instances.some((i) => i.src === AUDIO_ASSETS.sfxDeath)).toBe(true);

    // Unmute/unlock resumes desired BGM track safely
    setSoundMuted(true);
    setSoundMuted(false);
    unlockAudioPlayback();
    expect(instances[0].play.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});
