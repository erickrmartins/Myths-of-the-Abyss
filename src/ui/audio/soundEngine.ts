import type { CombatOutcome, MythCategory, RunPhase } from '../../core/types';
import {
  safeGetStorageItem,
  safeSetStorageItem,
} from '../hooks/safeStorage';

const MUTE_STORAGE_KEY = 'shadow_myths_muted_v1';
const VOLUME_STORAGE_KEY = 'shadow_myths_volume_v1';
const DEFAULT_VOLUME = 0.7;
const BGM_RELATIVE_GAIN = 0.42;
const SFX_RELATIVE_GAIN = 0.82;
const AUDIO_RESUME_DEADLINE_MS = 80;
const CARD_HOVER_COOLDOWN_MS = 90;

export const AUDIO_ASSETS = {
  bgmMainScreen: './assets/audio/main-screen.mp3',
  bgmDaedalusMain: './assets/audio/daedalus-main.mp3',
  bgmDaedalusBoss: './assets/audio/daedalus-boss.mp3',
  bgmOdysseyMain: './assets/audio/odyssey-main.mp3',
  bgmOdysseyBoss: './assets/audio/odyssey-boss.mp3',
  bgmRagnarokMain: './assets/audio/ragnarok-main.mp3',
  bgmRagnarokBoss: './assets/audio/ragnarok-boss.mp3',

  sfxAttack: './assets/audio/atack.mp3',
  sfxBlock: './assets/audio/defend.mp3',
  sfxHeal: './assets/audio/heal.mp3',
  sfxDrawCard: './assets/audio/draw-card.mp3',
  sfxCardHover: './assets/audio/card-hover.mp3',
  sfxTakeDamage: './assets/audio/take-damage.mp3',
  sfxEnemyDeath: './assets/audio/enemy-death.mp3',
  sfxDeath: './assets/audio/death.mp3',

  sfxMythDaedalusSelected: './assets/audio/daedalus-selected.mp3',
  sfxMythOdysseySelected: './assets/audio/odyssey-selected.mp3',
  sfxMythRagnarokSelected: './assets/audio/ragnarok-selected.mp3',
} as const;

export type AudioAssetKey = keyof typeof AUDIO_ASSETS;

export type CombatSfxKind =
  | 'ATTACK'
  | 'BLOCK'
  | 'HEAL'
  | 'DRAW_CARD'
  | 'STATUS'
  | 'HIT_PLAYER'
  | 'ENEMY_DEATH'
  | 'TURN_END'
  | 'VICTORY'
  | 'DEFEAT';

export type UiSfxKind =
  | 'CLICK'
  | 'CARD_HOVER'
  | 'SHOP_BUY'
  | 'CARD_PURGE'
  | 'EVENT_CHOICE'
  | 'DIVINE_CHOOSE'
  | 'ROULETTE_SETTLE';

export interface BgmTrackContext {
  phase: RunPhase;
  pausedToStart: boolean;
  mythId?: string;
  mythCategory?: MythCategory;
  isBossCombat?: boolean;
  combatOutcome?: CombatOutcome;
}

const COMBAT_SAMPLE_MAP: Partial<Record<CombatSfxKind, { key: AudioAssetKey; gain: number }>> = {
  ATTACK: { key: 'sfxAttack', gain: 0.9 },
  BLOCK: { key: 'sfxBlock', gain: 0.85 },
  HEAL: { key: 'sfxHeal', gain: 0.85 },
  DRAW_CARD: { key: 'sfxDrawCard', gain: 0.78 },
  HIT_PLAYER: { key: 'sfxTakeDamage', gain: 0.95 },
  ENEMY_DEATH: { key: 'sfxEnemyDeath', gain: 0.95 },
  DEFEAT: { key: 'sfxDeath', gain: 0.92 },
};

const MYTH_SELECTED_SAMPLE_MAP: Readonly<Record<string, AudioAssetKey>> = {
  myth_daedalus: 'sfxMythDaedalusSelected',
  myth_odyssey: 'sfxMythOdysseySelected',
  myth_ragnarok: 'sfxMythRagnarokSelected',
};

let sharedAudioCtx: AudioContext | null = null;
let cachedMuted: boolean | null = null;
let cachedVolume: number | null = null;
let lastNonZeroVolume = DEFAULT_VOLUME;
let lastHoverPlayedAt = 0;

let bgmAudio: HTMLAudioElement | null = null;
let desiredBgmPath: string | null = null;
let currentBgmPath: string | null = null;
let bgmFadeTimer: ReturnType<typeof setInterval> | null = null;

const samplePool = new Map<AudioAssetKey, HTMLAudioElement[]>();
const activeOneShots = new Map<AudioAssetKey, HTMLAudioElement>();
const settingsListeners = new Set<() => void>();

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VOLUME;
  return Math.max(0, Math.min(1, value));
}

function notifySettingsListeners(): void {
  for (const listener of settingsListeners) {
    listener();
  }
}

export function subscribeAudioSettings(listener: () => void): () => void {
  settingsListeners.add(listener);
  return () => {
    settingsListeners.delete(listener);
  };
}

export function isSoundMuted(): boolean {
  if (cachedMuted !== null) {
    return cachedMuted;
  }
  cachedMuted = safeGetStorageItem(MUTE_STORAGE_KEY) === '1';
  return cachedMuted;
}

export function isEffectivelyMuted(): boolean {
  return isSoundMuted() || getMasterVolume() <= 0;
}

export function setSoundMuted(muted: boolean): void {
  cachedMuted = muted;
  safeSetStorageItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
  if (muted) {
    pauseCurrentBgm();
    stopAllOneShots();
  } else {
    if (getMasterVolume() <= 0) {
      const restored = clampVolume(lastNonZeroVolume > 0 ? lastNonZeroVolume : DEFAULT_VOLUME);
      cachedVolume = restored;
      safeSetStorageItem(VOLUME_STORAGE_KEY, restored.toFixed(2));
    }
    unlockAudioPlayback();
  }
  notifySettingsListeners();
}

export function getMasterVolume(): number {
  if (cachedVolume !== null) {
    return cachedVolume;
  }
  const raw = safeGetStorageItem(VOLUME_STORAGE_KEY);
  if (raw === null) {
    cachedVolume = DEFAULT_VOLUME;
    return cachedVolume;
  }
  const parsed = Number.parseFloat(raw);
  cachedVolume = clampVolume(parsed);
  if (cachedVolume > 0) {
    lastNonZeroVolume = cachedVolume;
  }
  return cachedVolume;
}

export function setMasterVolume(volume: number): void {
  const clamped = clampVolume(volume);
  cachedVolume = clamped;
  safeSetStorageItem(VOLUME_STORAGE_KEY, clamped.toFixed(2));
  if (clamped > 0) {
    lastNonZeroVolume = clamped;
    if (isSoundMuted()) {
      cachedMuted = false;
      safeSetStorageItem(MUTE_STORAGE_KEY, '0');
    }
  } else {
    cachedMuted = true;
    safeSetStorageItem(MUTE_STORAGE_KEY, '1');
  }
  if (clamped <= 0) {
    pauseCurrentBgm();
    stopAllOneShots();
  } else if (bgmAudio && !bgmAudio.paused && !isSoundMuted()) {
    bgmAudio.volume = clamped * BGM_RELATIVE_GAIN;
  } else if (!isSoundMuted() && desiredBgmPath) {
    unlockAudioPlayback();
  }
  notifySettingsListeners();
}

export function resetAudioStateForTests(): void {
  cachedMuted = null;
  cachedVolume = null;
  lastNonZeroVolume = DEFAULT_VOLUME;
  lastHoverPlayedAt = 0;
  desiredBgmPath = null;
  currentBgmPath = null;
  clearBgmFadeTimer();
  if (bgmAudio) {
    releaseAudioElement(bgmAudio);
    bgmAudio = null;
  }
  for (const active of activeOneShots.values()) {
    releaseAudioElement(active);
  }
  for (const pool of samplePool.values()) {
    for (const ch of pool) {
      releaseAudioElement(ch);
    }
  }
  sharedAudioCtx = null;
  samplePool.clear();
  activeOneShots.clear();
  settingsListeners.clear();
}

/**
 * Resolves the appropriate looping music track from the 7 uploaded BGM files
 * based on active screen phase, myth tier fallback, and Boss combat state.
 */
export function resolveBgmTrack(ctx: BgmTrackContext): string | null {
  if (ctx.pausedToStart || ctx.phase === 'START') {
    return AUDIO_ASSETS.bgmMainScreen;
  }
  if (ctx.phase === 'DEFEAT' || ctx.combatOutcome === 'DEFEAT') {
    return null;
  }
  if (ctx.phase === 'VICTORY') {
    return AUDIO_ASSETS.bgmMainScreen;
  }

  const isBoss = ctx.phase === 'COMBAT' && Boolean(ctx.isBossCombat) && ctx.combatOutcome !== 'VICTORY';
  if (ctx.mythId === 'myth_ragnarok' || ctx.mythCategory === 'APOCALYPTIC') {
    return isBoss ? AUDIO_ASSETS.bgmRagnarokBoss : AUDIO_ASSETS.bgmRagnarokMain;
  }
  if (ctx.mythId === 'myth_odyssey' || ctx.mythCategory === 'EPIC') {
    return isBoss ? AUDIO_ASSETS.bgmOdysseyBoss : AUDIO_ASSETS.bgmOdysseyMain;
  }
  if (ctx.mythId === 'myth_daedalus' || ctx.mythCategory === 'MINOR') {
    return isBoss ? AUDIO_ASSETS.bgmDaedalusBoss : AUDIO_ASSETS.bgmDaedalusMain;
  }
  return AUDIO_ASSETS.bgmMainScreen;
}

export interface PhaseAudioSnapshot {
  phase: RunPhase;
  combatOutcome?: CombatOutcome;
}

/**
 * Resolves SFX cues owned by the persistent root AudioDirector across RunPhase transitions
 * where leaf screens (CombatScreen / EventScreen) unmount immediately upon Victory or Defeat.
 */
export function resolvePhaseTransitionCues(
  prev: PhaseAudioSnapshot | null,
  next: PhaseAudioSnapshot
): CombatSfxKind[] {
  if (!prev) {
    return [];
  }
  const wasDefeated =
    prev.phase === 'DEFEAT' || (prev.phase === 'COMBAT' && prev.combatOutcome === 'DEFEAT');
  const isDefeated =
    next.phase === 'DEFEAT' || (next.phase === 'COMBAT' && next.combatOutcome === 'DEFEAT');

  if (!wasDefeated && isDefeated) {
    return ['HIT_PLAYER', 'DEFEAT'];
  }

  if (prev.phase === 'COMBAT' && (next.phase === 'REWARD' || next.phase === 'VICTORY')) {
    return ['ENEMY_DEATH', 'VICTORY'];
  }

  return [];
}

function clearBgmFadeTimer(): void {
  if (bgmFadeTimer !== null) {
    clearInterval(bgmFadeTimer);
    bgmFadeTimer = null;
  }
}

function pauseCurrentBgm(): void {
  clearBgmFadeTimer();
  if (bgmAudio) {
    try {
      bgmAudio.pause();
    } catch {
      // Ignore audio element teardown errors
    }
  }
}

function releaseAudioElement(audio: HTMLAudioElement | null | undefined): void {
  if (!audio) return;
  try {
    audio.pause();
  } catch {
    // Ignore mocked cleanup failures
  }
  try {
    if (typeof audio.removeAttribute === 'function') {
      audio.removeAttribute('src');
    }
    if (typeof audio.load === 'function') {
      audio.load();
    }
  } catch {
    // Ignore media release errors in test mocks/headless envs
  }
}

function createAudioElement(src: string, loop = false): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') {
    return null;
  }
  try {
    const audio = new Audio(src);
    audio.loop = loop;
    audio.preload = 'auto';
    return audio;
  } catch {
    return null;
  }
}

function startBgmElement(path: string): void {
  if (isSoundMuted() || getMasterVolume() <= 0) {
    return;
  }
  clearBgmFadeTimer();
  const targetVol = getMasterVolume() * BGM_RELATIVE_GAIN;

  if (bgmAudio && currentBgmPath === path) {
    bgmAudio.volume = targetVol;
    if (bgmAudio.paused) {
      void Promise.resolve(bgmAudio.play()).catch(() => {});
    }
    return;
  }

  const prevAudio = bgmAudio;
  if (prevAudio) {
    releaseAudioElement(prevAudio);
  }

  const nextAudio = createAudioElement(path, true);
  bgmAudio = nextAudio;
  currentBgmPath = path;
  if (!nextAudio) {
    return;
  }

  nextAudio.volume = 0;
  const playPromise = Promise.resolve(nextAudio.play());
  playPromise
    .then(() => {
      if (bgmAudio !== nextAudio || isSoundMuted() || getMasterVolume() <= 0) {
        nextAudio.pause();
        return;
      }
      let step = 0;
      const steps = 6;
      clearBgmFadeTimer();
      bgmFadeTimer = setInterval(() => {
        if (bgmAudio !== nextAudio || isSoundMuted() || getMasterVolume() <= 0) {
          clearBgmFadeTimer();
          return;
        }
        step += 1;
        const vol = getMasterVolume() * BGM_RELATIVE_GAIN * Math.min(1, step / steps);
        nextAudio.volume = clampVolume(vol);
        if (step >= steps) {
          clearBgmFadeTimer();
        }
      }, 45);
    })
    .catch(() => {
      // Autoplay rejected until first user gesture; unlockAudioPlayback retries cleanly
    });
}

export function syncBgmTrack(trackPath: string | null): void {
  desiredBgmPath = trackPath;
  if (!trackPath) {
    pauseCurrentBgm();
    if (bgmAudio) {
      releaseAudioElement(bgmAudio);
    }
    currentBgmPath = null;
    bgmAudio = null;
    return;
  }
  if (isSoundMuted() || getMasterVolume() <= 0) {
    return;
  }
  startBgmElement(trackPath);
}

export function unlockAudioPlayback(): void {
  if (isSoundMuted() || getMasterVolume() <= 0) {
    return;
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    void Promise.resolve(sharedAudioCtx.resume()).catch(() => {});
  }
  if (desiredBgmPath && (!bgmAudio || bgmAudio.paused || currentBgmPath !== desiredBgmPath)) {
    startBgmElement(desiredBgmPath);
  }
}

export function stopOneShotSample(key: AudioAssetKey): void {
  const active = activeOneShots.get(key);
  if (!active) return;
  try {
    active.currentTime = 0;
  } catch {
    // Ignore seek failures
  }
  releaseAudioElement(active);
  activeOneShots.delete(key);
}

export function stopAllOneShots(): void {
  for (const key of [...activeOneShots.keys()]) {
    stopOneShotSample(key);
  }
}

function playSample(key: AudioAssetKey, relativeGain = 1, trackAsOneShot = false): boolean {
  if (isSoundMuted()) return false;
  const master = getMasterVolume();
  if (master <= 0 || typeof Audio === 'undefined') return false;

  const volume = clampVolume(master * SFX_RELATIVE_GAIN * relativeGain);
  if (trackAsOneShot) {
    stopOneShotSample(key);
    const solo = createAudioElement(AUDIO_ASSETS[key], false);
    if (!solo) return false;
    solo.volume = volume;
    activeOneShots.set(key, solo);
    if (typeof solo.addEventListener === 'function') {
      solo.addEventListener(
        'ended',
        () => {
          if (activeOneShots.get(key) === solo) {
            activeOneShots.delete(key);
          }
          releaseAudioElement(solo);
        },
        { once: true }
      );
    }
    void Promise.resolve(solo.play()).catch(() => {});
    return true;
  }

  let pool = samplePool.get(key);
  if (!pool) {
    pool = [];
    samplePool.set(key, pool);
  }

  let channel = pool.find((el) => el.paused || el.ended);
  if (!channel && pool.length < 2) {
    const created = createAudioElement(AUDIO_ASSETS[key], false);
    if (created) {
      pool.push(created);
      channel = created;
    }
  }
  if (!channel) {
    channel = pool[0];
  }
  if (!channel) return false;

  try {
    channel.currentTime = 0;
  } catch {
    // Some browsers disallow resetting before metadata loads
  }
  channel.volume = volume;
  void Promise.resolve(channel.play()).catch(() => {});
  return true;
}

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  return sharedAudioCtx;
}

interface ToneSpec {
  type: OscillatorType;
  startFreq: number;
  endFreq: number;
  duration: number;
  peakGain: number;
  delay?: number;
}

function emitTones(ctx: AudioContext, tones: ToneSpec[]): void {
  const scale = getMasterVolume() * SFX_RELATIVE_GAIN;
  if (scale <= 0 || isSoundMuted()) return;

  for (const options of tones) {
    const now = ctx.currentTime + (options.delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = options.type;
    osc.frequency.setValueAtTime(options.startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, options.endFreq), now + options.duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, options.peakGain * scale), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + options.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      try {
        if (typeof osc.disconnect === 'function') osc.disconnect();
        if (typeof gain.disconnect === 'function') gain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    };
    osc.start(now);
    osc.stop(now + options.duration + 0.02);
  }
}

/**
 * Plays synthesized Web Audio tones only when AudioContext is active (or resumes within 80ms)
 * so sounds triggered under autoplay locks never queue and burst simultaneously later (#18).
 */
function playSynthTones(tones: ToneSpec[]): void {
  if (isSoundMuted() || getMasterVolume() <= 0) {
    return;
  }
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) {
      return;
    }
    if (ctx.state === 'running') {
      emitTones(ctx, tones);
      return;
    }
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      const requestedAt = Date.now();
      void Promise.resolve(ctx.resume())
        .then(() => {
          if (
            ctx.state === 'running' &&
            Date.now() - requestedAt < AUDIO_RESUME_DEADLINE_MS &&
            !isSoundMuted() &&
            getMasterVolume() > 0
          ) {
            emitTones(ctx, tones);
          }
        })
        .catch(() => {});
    }
  } catch {
    // Ignore autoplay/browser audio restrictions safely
  }
}

/**
 * Plays combat SFX using uploaded MP3 clips first and atmospheric synth cues for auxiliary events.
 */
export function playCombatSfx(kind: CombatSfxKind): void {
  if (isSoundMuted() || getMasterVolume() <= 0) {
    return;
  }

  if (kind === 'DEFEAT') {
    pauseCurrentBgm();
  }

  const mapped = COMBAT_SAMPLE_MAP[kind];
  if (mapped && playSample(mapped.key, mapped.gain, kind === 'DEFEAT')) {
    return;
  }

  switch (kind) {
    case 'ATTACK':
      playSynthTones([
        { type: 'sawtooth', startFreq: 210, endFreq: 58, duration: 0.14, peakGain: 0.12 },
        { type: 'triangle', startFreq: 420, endFreq: 140, duration: 0.09, peakGain: 0.08 },
      ]);
      break;
    case 'BLOCK':
      playSynthTones([
        { type: 'sine', startFreq: 130, endFreq: 86, duration: 0.18, peakGain: 0.15 },
        { type: 'triangle', startFreq: 260, endFreq: 220, duration: 0.12, peakGain: 0.06, delay: 0.02 },
      ]);
      break;
    case 'HEAL':
      playSynthTones([
        { type: 'sine', startFreq: 392, endFreq: 523.25, duration: 0.24, peakGain: 0.08 },
        { type: 'sine', startFreq: 523.25, endFreq: 659.25, duration: 0.28, peakGain: 0.07, delay: 0.08 },
      ]);
      break;
    case 'DRAW_CARD':
      playSynthTones([
        { type: 'triangle', startFreq: 280, endFreq: 460, duration: 0.1, peakGain: 0.07 },
      ]);
      break;
    case 'STATUS':
      playSynthTones([
        { type: 'triangle', startFreq: 320, endFreq: 185, duration: 0.18, peakGain: 0.09 },
      ]);
      break;
    case 'HIT_PLAYER':
      playSynthTones([
        { type: 'sawtooth', startFreq: 145, endFreq: 42, duration: 0.22, peakGain: 0.16 },
        { type: 'square', startFreq: 95, endFreq: 48, duration: 0.16, peakGain: 0.07 },
      ]);
      break;
    case 'ENEMY_DEATH':
      playSynthTones([
        { type: 'sawtooth', startFreq: 190, endFreq: 52, duration: 0.3, peakGain: 0.13 },
      ]);
      break;
    case 'TURN_END':
      playSynthTones([
        { type: 'sine', startFreq: 246.94, endFreq: 196, duration: 0.28, peakGain: 0.08 },
      ]);
      break;
    case 'VICTORY':
      playSynthTones([
        { type: 'sine', startFreq: 329.63, endFreq: 329.63, duration: 0.24, peakGain: 0.09 },
        { type: 'sine', startFreq: 440, endFreq: 440, duration: 0.35, peakGain: 0.09, delay: 0.11 },
      ]);
      break;
    case 'DEFEAT':
      playSynthTones([
        { type: 'sawtooth', startFreq: 164.81, endFreq: 73.42, duration: 0.55, peakGain: 0.12 },
      ]);
      break;
  }
}

/**
 * Plays non-combat UI & card hover SFX across menus, map, shop, events, and rewards (#18, #33).
 */
export function playUiSfx(kind: UiSfxKind): void {
  if (isSoundMuted() || getMasterVolume() <= 0) {
    return;
  }

  if (kind === 'CARD_HOVER') {
    const now = Date.now();
    if (now - lastHoverPlayedAt < CARD_HOVER_COOLDOWN_MS) {
      return;
    }
    lastHoverPlayedAt = now;
    if (playSample('sfxCardHover', 0.45)) {
      return;
    }
    playSynthTones([{ type: 'triangle', startFreq: 260, endFreq: 340, duration: 0.045, peakGain: 0.035 }]);
    return;
  }

  switch (kind) {
    case 'CLICK':
      playSynthTones([{ type: 'triangle', startFreq: 210, endFreq: 145, duration: 0.06, peakGain: 0.05 }]);
      break;
    case 'SHOP_BUY':
      playSynthTones([
        { type: 'sine', startFreq: 523.25, endFreq: 659.25, duration: 0.09, peakGain: 0.06 },
        { type: 'sine', startFreq: 783.99, endFreq: 783.99, duration: 0.13, peakGain: 0.05, delay: 0.05 },
      ]);
      break;
    case 'CARD_PURGE':
      playSynthTones([
        { type: 'sawtooth', startFreq: 220, endFreq: 72, duration: 0.2, peakGain: 0.08 },
      ]);
      break;
    case 'EVENT_CHOICE':
      playSynthTones([
        { type: 'sine', startFreq: 293.66, endFreq: 392, duration: 0.16, peakGain: 0.06 },
      ]);
      break;
    case 'DIVINE_CHOOSE':
      playSynthTones([
        { type: 'sine', startFreq: 329.63, endFreq: 329.63, duration: 0.22, peakGain: 0.07 },
        { type: 'sine', startFreq: 493.88, endFreq: 659.25, duration: 0.34, peakGain: 0.07, delay: 0.07 },
      ]);
      break;
    case 'ROULETTE_SETTLE':
      playSynthTones([
        { type: 'triangle', startFreq: 196, endFreq: 293.66, duration: 0.18, peakGain: 0.07 },
        { type: 'sine', startFreq: 440, endFreq: 440, duration: 0.26, peakGain: 0.06, delay: 0.06 },
      ]);
      break;
  }
}

export function resolveMythSelectedAudioKey(mythId: string): AudioAssetKey | null {
  return MYTH_SELECTED_SAMPLE_MAP[mythId] ?? null;
}

/**
 * Plays a myth-specific audio signature when a myth with dedicated carousel SFX settles,
 * falling back to the generic roulette chime for myths without a custom clip.
 */
export function playMythSelectedSfx(mythId: string): void {
  if (isSoundMuted() || getMasterVolume() <= 0) {
    return;
  }
  const sampleKey = resolveMythSelectedAudioKey(mythId);
  if (sampleKey && playSample(sampleKey, 0.92, true)) {
    return;
  }
  playUiSfx('ROULETTE_SETTLE');
}
