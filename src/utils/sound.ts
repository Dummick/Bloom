// Synthesized nature-tactile sound engine via Web Audio API (no external audio assets required)

let audioCtx: AudioContext | null = null;
let soundEnabled = true;

try {
  const saved = window.localStorage.getItem('bloom_sound_enabled');
  if (saved === 'false') soundEnabled = false;
} catch {
  // ignore storage errors
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(next: boolean): void {
  soundEnabled = next;
  try {
    window.localStorage.setItem('bloom_sound_enabled', String(next));
  } catch {
    // ignore storage errors
  }
}

function getContext(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playWoodClickTransient(ctx: AudioContext, now: number, pitch = 680, volume = 0.24) {
  // Crisp mechanical wooden button click burst
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pitch * 1.45, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.42, now + 0.038);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.048);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.055);

  // Short filtered noise snap for tactile keycap realism
  const bufferSize = Math.floor(ctx.sampleRate * 0.022);
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
  }
  const whiteNoise = ctx.createBufferSource();
  whiteNoise.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1900, now);
  filter.Q.setValueAtTime(1.6, now);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(volume * 0.7, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

  whiteNoise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  whiteNoise.start(now);
}

function playKalimbaNote(
  ctx: AudioContext,
  startAt: number,
  freq: number,
  duration = 0.36,
  volume = 0.14
) {
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startAt);

  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, startAt);

  const harmGain = ctx.createGain();
  harmGain.gain.setValueAtTime(0.22, startAt);
  harmGain.gain.exponentialRampToValueAtTime(0.01, startAt + 0.09);

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(volume, startAt + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0008, startAt + duration);

  osc.connect(gain);
  harmonic.connect(harmGain);
  harmGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startAt);
  harmonic.start(startAt);
  osc.stop(startAt + duration + 0.02);
  harmonic.stop(startAt + duration + 0.02);
}

/** Crisp wooden tactile click + rising sunlit kalimba chord when starting/switching an activity */
export function playStartClick(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playWoodClickTransient(ctx, now, 760, 0.28);
  playKalimbaNote(ctx, now + 0.015, 523.25, 0.34, 0.14); // C5
  playKalimbaNote(ctx, now + 0.075, 659.25, 0.38, 0.13); // E5
  playKalimbaNote(ctx, now + 0.13, 783.99, 0.45, 0.12); // G5
}

/** Crisp tactile click + calm descending bamboo chime when stopping an activity */
export function playStopClick(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playWoodClickTransient(ctx, now, 540, 0.26);
  playKalimbaNote(ctx, now + 0.018, 659.25, 0.28, 0.12); // E5
  playKalimbaNote(ctx, now + 0.085, 440.0, 0.42, 0.13); // A4
}

/** Subtle wooden pebble tap for navigation, categories, and toggles */
export function playSoftTap(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playWoodClickTransient(ctx, now, 860, 0.16);
}

/** Sparkling woodland chime when claiming a mission, achievement, or sending encouragement */
export function playRewardChime(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playWoodClickTransient(ctx, now, 900, 0.18);
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playKalimbaNote(ctx, now + 0.02 + idx * 0.065, n, 0.5, 0.11);
  });
}
