import {
  safeGetStorageItem,
  safeSetStorageItem,
} from '../hooks/safeStorage';

const MUTE_STORAGE_KEY = 'shadow_myths_muted_v1';

export type CombatSfxKind =
  | 'ATTACK'
  | 'BLOCK'
  | 'HEAL'
  | 'STATUS'
  | 'HIT_PLAYER'
  | 'TURN_END'
  | 'VICTORY'
  | 'DEFEAT';

let sharedAudioCtx: AudioContext | null = null;
let cachedMuted: boolean | null = null;

function getAudioContext(): AudioContext | null {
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
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isSoundMuted(): boolean {
  if (cachedMuted !== null) {
    return cachedMuted;
  }
  cachedMuted = safeGetStorageItem(MUTE_STORAGE_KEY) === '1';
  return cachedMuted;
}

export function setSoundMuted(muted: boolean): void {
  cachedMuted = muted;
  safeSetStorageItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
}

export function resetAudioMuteCacheForTests(): void {
  cachedMuted = null;
}

function scheduleTone(
  ctx: AudioContext,
  options: {
    type: OscillatorType;
    startFreq: number;
    endFreq: number;
    duration: number;
    peakGain: number;
    delay?: number;
  }
): void {
  const now = ctx.currentTime + (options.delay ?? 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = options.type;
  osc.frequency.setValueAtTime(options.startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(24, options.endFreq), now + options.duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(options.peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + options.duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + options.duration + 0.02);
}

/**
 * Procedural atmospheric Web Audio synthesizer matching LIMBO monochrome dark-fantasy tone.
 */
export function playCombatSfx(kind: CombatSfxKind): void {
  if (isSoundMuted()) {
    return;
  }
  try {
    const ctx = getAudioContext();
    if (!ctx) {
      return;
    }

    switch (kind) {
      case 'ATTACK':
        scheduleTone(ctx, { type: 'sawtooth', startFreq: 210, endFreq: 58, duration: 0.14, peakGain: 0.12 });
        scheduleTone(ctx, { type: 'triangle', startFreq: 420, endFreq: 140, duration: 0.09, peakGain: 0.08 });
        break;
      case 'BLOCK':
        scheduleTone(ctx, { type: 'sine', startFreq: 130, endFreq: 86, duration: 0.18, peakGain: 0.15 });
        scheduleTone(ctx, { type: 'triangle', startFreq: 260, endFreq: 220, duration: 0.12, peakGain: 0.06, delay: 0.02 });
        break;
      case 'HEAL':
        scheduleTone(ctx, { type: 'sine', startFreq: 392, endFreq: 523.25, duration: 0.24, peakGain: 0.08 });
        scheduleTone(ctx, { type: 'sine', startFreq: 523.25, endFreq: 659.25, duration: 0.28, peakGain: 0.07, delay: 0.08 });
        break;
      case 'STATUS':
        scheduleTone(ctx, { type: 'triangle', startFreq: 320, endFreq: 185, duration: 0.18, peakGain: 0.09 });
        break;
      case 'HIT_PLAYER':
        scheduleTone(ctx, { type: 'sawtooth', startFreq: 145, endFreq: 42, duration: 0.22, peakGain: 0.16 });
        scheduleTone(ctx, { type: 'square', startFreq: 95, endFreq: 48, duration: 0.16, peakGain: 0.07 });
        break;
      case 'TURN_END':
        scheduleTone(ctx, { type: 'sine', startFreq: 246.94, endFreq: 196, duration: 0.28, peakGain: 0.08 });
        break;
      case 'VICTORY':
        scheduleTone(ctx, { type: 'sine', startFreq: 329.63, endFreq: 329.63, duration: 0.24, peakGain: 0.09 });
        scheduleTone(ctx, { type: 'sine', startFreq: 440, endFreq: 440, duration: 0.35, peakGain: 0.09, delay: 0.11 });
        break;
      case 'DEFEAT':
        scheduleTone(ctx, { type: 'sawtooth', startFreq: 164.81, endFreq: 73.42, duration: 0.55, peakGain: 0.12 });
        break;
    }
  } catch {
    // Ignore autoplay/browser audio restrictions safely
  }
}
