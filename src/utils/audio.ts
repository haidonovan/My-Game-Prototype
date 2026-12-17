let audioCtx: AudioContext | null = null;

export function ensureAudio(): void {
  if (typeof window === 'undefined') return;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextCtor) {
      audioCtx = new AudioContextCtor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

export function playTone(
  freq: number,
  endFreq: number,
  dur: number,
  type: OscillatorType = 'sawtooth',
  vol = 0.15,
): void {
  try {
    ensureAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), audioCtx.currentTime + dur);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch {
    // Ignore audio context block before gesture
  }
}

export const playGunshot = (isHeavy: boolean) =>
  playTone(isHeavy ? 140 : 270, 42, isHeavy ? 0.22 : 0.11, 'sawtooth', 0.22);

export const playChopSound = () => playTone(180, 65, 0.09, 'triangle', 0.24);
export const playMineSound = () => playTone(720, 260, 0.09, 'square', 0.14);
export const playGatherSound = () => playTone(320, 520, 0.08, 'sine', 0.14);
export const playBuySound = () => playTone(520, 880, 0.12, 'sine', 0.14);
export const playCraftClank = () => playTone(380, 140, 0.08, 'square', 0.12);
export const playCraftDone = () => playTone(440, 880, 0.18, 'triangle', 0.16);
export const playReloadSound = () => playTone(320, 460, 0.1, 'square', 0.1);
