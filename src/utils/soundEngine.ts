// Robust Web Audio API procedural sound engine for realistic immersive audio effects

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;
  private volume: number = 0.7;

  constructor() {
    // AudioContext will be initialized on first user interaction
  }

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setEnabled(on: boolean) {
    this.enabled = on;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public playUIClick() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(400, t + 0.05);

    gain.gain.setValueAtTime(0.15 * this.volume, t);
    gain.gain.linearRampToValueAtTime(0.01, t + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.06);
  }

  public playCoin() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(987.77, t); // B5
    osc2.frequency.setValueAtTime(1318.51, t + 0.08); // E6

    gain.gain.setValueAtTime(0.2 * this.volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(t);
    osc1.stop(t + 0.15);
    osc2.start(t + 0.08);
    osc2.stop(t + 0.3);
  }

  public playShoot(weaponClass: string) {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const isShotgun = weaponClass.includes('Shotgun');
    const isSniper = weaponClass.includes('Sniper') || weaponClass.includes('AWM');
    const isLaser = weaponClass.includes('Laser') || weaponClass.includes('Plasma');
    const isBow = weaponClass.includes('Bow') || weaponClass.includes('Crossbow');

    if (isBow) {
      // Bow string release + twang
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.2);

      gain.gain.setValueAtTime(0.25 * this.volume, t);
      gain.gain.linearRampToValueAtTime(0.001, t + 0.22);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
      return;
    }

    if (isLaser) {
      // Sci-fi laser zip
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, t);
      osc.frequency.exponentialRampToValueAtTime(200, t + 0.18);

      gain.gain.setValueAtTime(0.3 * this.volume, t);
      gain.gain.linearRampToValueAtTime(0.001, t + 0.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
      return;
    }

    // Noise buffer for gunshot blast
    const bufferSize = this.ctx.sampleRate * (isShotgun || isSniper ? 0.35 : 0.18);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isShotgun ? 1200 : isSniper ? 800 : 2200, t);
    filter.frequency.exponentialRampToValueAtTime(150, t + (isShotgun || isSniper ? 0.3 : 0.15));

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime((isShotgun || isSniper ? 0.6 : 0.35) * this.volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (isShotgun || isSniper ? 0.35 : 0.18));

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(t);
  }

  public playReload() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    // Metallic click-clack
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'square';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(1200, t);
    osc1.frequency.setValueAtTime(1800, t + 0.15);
    osc2.frequency.setValueAtTime(450, t + 0.15);

    gain.gain.setValueAtTime(0.2 * this.volume, t);
    gain.gain.linearRampToValueAtTime(0.001, t + 0.35);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(t);
    osc1.stop(t + 0.18);
    osc2.start(t + 0.12);
    osc2.stop(t + 0.35);
  }

  public playMelee(isHeavy: boolean = false) {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    // Whoosh / slash
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isHeavy ? 180 : 350, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.2);

    gain.gain.setValueAtTime(0.3 * this.volume, t);
    gain.gain.linearRampToValueAtTime(0.001, t + 0.22);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.22);
  }

  public playTool(toolType: 'axe' | 'pick' | 'harvest') {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (toolType === 'axe') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.15);
    } else if (toolType === 'pick') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(300, t + 0.12);
    } else {
      // Hemp harvest rustle
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, t);
      osc.frequency.linearRampToValueAtTime(200, t + 0.1);
    }

    gain.gain.setValueAtTime(0.25 * this.volume, t);
    gain.gain.linearRampToValueAtTime(0.001, t + 0.15);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playHit() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.1);

    gain.gain.setValueAtTime(0.2 * this.volume, t);
    gain.gain.linearRampToValueAtTime(0.001, t + 0.1);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playZombieGrowl() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, t);
    osc.frequency.linearRampToValueAtTime(55, t + 0.4);

    gain.gain.setValueAtTime(0.18 * this.volume, t);
    gain.gain.linearRampToValueAtTime(0.001, t + 0.45);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.45);
  }

  public playCraft() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.2);

    gain.gain.setValueAtTime(0.25 * this.volume, t);
    gain.gain.linearRampToValueAtTime(0.001, t + 0.22);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.22);
  }

  public playUpgrade() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.08);

      gain.gain.setValueAtTime(0.2 * this.volume, t + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx!.destination);

      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.25);
    });
  }

  public playWaveAlert() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.setValueAtTime(880, t + 0.2);
    osc.frequency.setValueAtTime(440, t + 0.4);

    gain.gain.setValueAtTime(0.3 * this.volume, t);
    gain.gain.linearRampToValueAtTime(0.001, t + 0.6);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.6);
  }
  // --- Procedural Fall Forest Ambient Soundtrack ---
  private musicEnabled: boolean = true;
  private musicRunning: boolean = false;
  private musicCombatMode: boolean = false;
  private musicMasterGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private windNode: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private musicStep: number = 0;

  public isMusicPlaying(): boolean {
    return this.musicRunning && this.musicEnabled;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMusicCombatMode(active: boolean) {
    this.musicCombatMode = active;
    if (this.windFilter && this.ctx) {
      this.windFilter.frequency.setTargetAtTime(active ? 540 : 320, this.ctx.currentTime, 0.8);
    }
  }

  public startFallForestMusic() {
    if (!this.enabled || !this.musicEnabled || this.musicRunning) return;
    this.initCtx();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const ctx = this.ctx;
    this.musicRunning = true;

    // Master music bus kept gentle so SFX stay punchy
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.24 * this.volume, ctx.currentTime + 2.4);
    master.connect(ctx.destination);
    this.musicMasterGain = master;

    // Soft filtered pink-ish wind bed evoking misty Fall Forest pines
    const windLen = ctx.sampleRate * 4;
    const windBuf = ctx.createBuffer(1, windLen, ctx.sampleRate);
    const wd = windBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < windLen; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      wd[i] = last * 2.8;
    }
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = windBuf;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(this.musicCombatMode ? 540 : 320, ctx.currentTime);
    windFilter.Q.setValueAtTime(0.75, ctx.currentTime);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.18, ctx.currentTime);
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();
    this.windNode = windSrc;
    this.windFilter = windFilter;

    // Atmospheric chord progression in D minor (Dm - Bb - F - C)
    const chords: number[][] = [
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [116.54, 174.61, 220.0, 293.66], // Bbmaj7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [130.81, 196.0, 246.94, 293.66], // C6/9
    ];
    // Haunting sparse forest melody notes (D minor pentatonic / Dorian)
    const melodyNotes = [
      587.33, 0, 523.25, 440.0, 0, 523.25, 349.23, 0,
      392.0, 0, 440.0, 0, 349.23, 293.66, 0, 0,
    ];

    const triggerPad = (freqs: number[], dur: number) => {
      if (!this.ctx || !this.musicMasterGain) return;
      const now = this.ctx.currentTime;
      freqs.forEach((f, idx) => {
        const osc = this.ctx!.createOscillator();
        const lpf = this.ctx!.createBiquadFilter();
        const g = this.ctx!.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(this.musicCombatMode && idx === 0 ? f * 0.5 : f, now);
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(this.musicCombatMode ? 680 : 480, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.065, now + 1.2);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(lpf);
        lpf.connect(g);
        g.connect(this.musicMasterGain!);
        osc.start(now);
        osc.stop(now + dur + 0.15);
      });
    };

    const triggerPluck = (freq: number, isBell = false) => {
      if (!this.ctx || !this.musicMasterGain || freq <= 0) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const lpf = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = isBell ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(isBell ? 1800 : 950, now);
      lpf.frequency.exponentialRampToValueAtTime(220, now + 1.8);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(isBell ? 0.095 : 0.08, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (isBell ? 2.4 : 1.5));
      osc.connect(lpf);
      lpf.connect(g);
      g.connect(this.musicMasterGain);
      osc.start(now);
      osc.stop(now + 2.6);
    };

    const triggerPulseBass = (freq: number) => {
      if (!this.ctx || !this.musicMasterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.5, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(g);
      g.connect(this.musicMasterGain);
      osc.start(now);
      osc.stop(now + 0.6);
    };

    const stepLoop = () => {
      if (!this.musicRunning || !this.ctx || !this.musicMasterGain) return;
      const bar = Math.floor(this.musicStep / 4) % chords.length;
      const beatInBar = this.musicStep % 4;
      const chord = chords[bar];

      if (beatInBar === 0) {
        triggerPad(chord, 5.4);
      }

      // Acoustic-style gentle arpeggio
      const arpNote = chord[(beatInBar + bar) % chord.length] * (beatInBar % 2 === 1 ? 2 : 1);
      triggerPluck(arpNote, false);

      // Haunting upper piano/bell motif every other beat
      const mIdx = this.musicStep % melodyNotes.length;
      if (melodyNotes[mIdx] > 0 && (beatInBar === 0 || beatInBar === 2)) {
        triggerPluck(melodyNotes[mIdx], true);
      }

      // Subtle heartbeat tension bass during Operations or Horde waves
      if (this.musicCombatMode && (beatInBar === 0 || beatInBar === 2)) {
        triggerPulseBass(chord[0]);
      }

      this.musicStep++;
      const intervalMs = this.musicCombatMode ? 680 : 1080;
      this.musicTimer = window.setTimeout(stepLoop, intervalMs);
    };

    stepLoop();
  }

  public stopMusic() {
    this.musicRunning = false;
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    try {
      this.windNode?.stop();
    } catch {
      // ignore if already stopped
    }
    this.windNode = null;
    this.windFilter = null;
    if (this.musicMasterGain && this.ctx) {
      try {
        const g = this.musicMasterGain;
        g.gain.cancelScheduledValues(this.ctx.currentTime);
        g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
        window.setTimeout(() => {
          try {
            g.disconnect();
          } catch {
            // ignore
          }
        }, 450);
      } catch {
        // ignore
      }
    }
    this.musicMasterGain = null;
  }

  public toggleMusic(): boolean {
    if (this.musicEnabled && this.musicRunning) {
      this.musicEnabled = false;
      this.stopMusic();
      return false;
    }
    this.musicEnabled = true;
    this.startFallForestMusic();
    return true;
  }

  public playWeaponSwitch() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.08);
    g.gain.setValueAtTime(0.14 * this.volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  public playFireModeClick() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1450, t);
    osc.frequency.exponentialRampToValueAtTime(850, t + 0.035);
    g.gain.setValueAtTime(0.11 * this.volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.045);
  }

  public playDryFire() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.03);
    g.gain.setValueAtTime(0.12 * this.volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  public playReloadComplete() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.setValueAtTime(1180, t + 0.045);
    g.gain.setValueAtTime(0.18 * this.volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }
}

export const soundEngine = new SoundEngine();
