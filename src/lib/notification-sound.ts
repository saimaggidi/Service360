/**
 * Shared loud, unmistakable notification alert synthesizer using Web Audio API.
 * Plays a crisp 3-tone ascending chime repeated once, routed through a compressor
 * so it remains loud and clear across desktop and mobile speakers without clipping.
 */

const VOLUME_STORAGE_KEY = "service360_notification_volume";
const DEFAULT_VOLUME = 85;

let sharedAudioCtx: AudioContext | null = null;
let audioUnlockBound = false;

export function getNotificationVolume(): number {
  if (typeof window === "undefined") return DEFAULT_VOLUME;
  try {
    const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw === null) return DEFAULT_VOLUME;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_VOLUME;
    return Math.min(100, Math.max(0, Math.round(parsed)));
  } catch {
    return DEFAULT_VOLUME;
  }
}

export function setNotificationVolume(volume: number): number {
  const clamped = Math.min(100, Math.max(0, Math.round(volume)));
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // ignore storage quota errors
    }
  }
  return clamped;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Binds one-time user gesture listeners so the browser unlocks AudioContext
 * before background polling triggers a notification sound.
 */
export function unlockNotificationAudio(): void {
  if (typeof window === "undefined" || audioUnlockBound) return;
  audioUnlockBound = true;

  const unlock = () => {
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
    } catch {
      // ignore audio unlock errors
    }
  };

  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });
}

/**
 * Plays a loud, unique two-burst three-tone alert chime across Admin,
 * Staff Portal, and Super Admin notifications, scaled by the saved volume (0-100).
 */
export function playLoudNotificationSound(overrideVolume?: number): void {
  try {
    const volume =
      typeof overrideVolume === "number"
        ? Math.min(100, Math.max(0, overrideVolume))
        : getNotificationVolume();
    if (volume <= 0) return;

    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, ctx.currentTime);
    compressor.knee.setValueAtTime(18, ctx.currentTime);
    compressor.ratio.setValueAtTime(6, ctx.currentTime);
    compressor.attack.setValueAtTime(0.003, ctx.currentTime);
    compressor.release.setValueAtTime(0.15, ctx.currentTime);
    compressor.connect(ctx.destination);

    // Scale gain smoothly from 0.0 (mute) to 0.90 (100% loud)
    const gainLevel = Math.max(0.02, (volume / 100) * 0.9);
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(gainLevel, ctx.currentTime);
    masterGain.connect(compressor);

    // Distinct 3-note ascending chime (A5 -> D6 -> G6), played twice
    const pattern = [
      { freq: 880, offset: 0.0, duration: 0.16 },
      { freq: 1174.66, offset: 0.11, duration: 0.16 },
      { freq: 1567.98, offset: 0.22, duration: 0.24 },
      { freq: 880, offset: 0.52, duration: 0.16 },
      { freq: 1174.66, offset: 0.63, duration: 0.16 },
      { freq: 1567.98, offset: 0.74, duration: 0.30 },
    ];

    const now = ctx.currentTime;
    for (const note of pattern) {
      const start = now + note.offset;
      const stop = start + note.duration;

      const oscPrimary = ctx.createOscillator();
      const oscHarmonic = ctx.createOscillator();
      const noteGain = ctx.createGain();

      oscPrimary.type = "triangle";
      oscPrimary.frequency.setValueAtTime(note.freq, start);

      oscHarmonic.type = "sine";
      oscHarmonic.frequency.setValueAtTime(note.freq * 2, start);

      const harmonicGain = ctx.createGain();
      harmonicGain.gain.setValueAtTime(0.35, start);

      noteGain.gain.setValueAtTime(0.001, start);
      noteGain.gain.exponentialRampToValueAtTime(0.85, start + 0.015);
      noteGain.gain.exponentialRampToValueAtTime(0.001, stop);

      oscPrimary.connect(noteGain);
      oscHarmonic.connect(harmonicGain);
      harmonicGain.connect(noteGain);
      noteGain.connect(masterGain);

      oscPrimary.start(start);
      oscHarmonic.start(start);
      oscPrimary.stop(stop + 0.02);
      oscHarmonic.stop(stop + 0.02);
    }
  } catch {
    // Ignore browser audio autoplay restrictions
  }
}
