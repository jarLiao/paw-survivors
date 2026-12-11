/**
 * Zero-asset cute Web Audio synthesizer + Cozy Fairy-Meadow Music-Box BGM sequencer!
 * Supports dynamic tempo/pitch lift during Cat Zoomies Fever, roulette slot ticks,
 * chest fanfares, ascending EXP chimes, and soft ducking on modals.
 */
export class SoundFX {
  private ctx: AudioContext | null = null;
  private muted = false;
  private gemStreak = 0;
  private lastGemTime = 0;
  private lastHitTime = 0;

  // BGM sequencer state
  private bgmRunning = false;
  private bgmFever = false;
  private bgmDucked = false;
  private bgmStep = 0;
  private bgmTimer: number | null = null;

  unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setMuted(m: boolean): void {
    this.muted = m;
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  startBgm(): void {
    this.unlock();
    if (this.bgmRunning) return;
    this.bgmRunning = true;
    this.bgmStep = 0;
    this.scheduleNextBgmStep();
  }

  stopBgm(): void {
    this.bgmRunning = false;
    if (this.bgmTimer !== null) {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  setBgmMode(fever: boolean, ducked: boolean): void {
    this.bgmFever = fever;
    this.bgmDucked = ducked;
  }

  private scheduleNextBgmStep(): void {
    if (!this.bgmRunning) return;
    this.playBgmTick();
    // Cozy 116 BPM eighth-notes (~258ms) normally; bright bouncy 152 BPM (~196ms) during Zoomies Fever!
    const intervalMs = this.bgmFever ? 196 : 258;
    this.bgmTimer = window.setTimeout(() => this.scheduleNextBgmStep(), intervalMs);
  }

  private playBgmTick(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const step = this.bgmStep % 32;
    this.bgmStep++;

    // Cheerful C-major / A-minor cozy storybook music-box melody (0 = rest)
    const melody: number[] = [
      523.25, 659.25, 783.99, 659.25, 880.0, 0, 783.99, 659.25,
      587.33, 659.25, 783.99, 587.33, 659.25, 0, 523.25, 0,
      523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33,
      659.25, 783.99, 659.25, 587.33, 523.25, 0, 0, 0
    ];

    // Warm gentle ukulele/marimba bass accompaniment on downbeats
    const bass: number[] = [
      261.63, 0, 0, 0, 220.0, 0, 0, 0,
      293.66, 0, 0, 0, 196.0, 0, 0, 0,
      261.63, 0, 0, 0, 174.61, 0, 0, 0,
      196.0, 0, 246.94, 0, 261.63, 0, 0, 0
    ];

    const transpose = this.bgmFever ? 1.12246 : 1.0; // +2 semitones brighter in Fever!
    const volScale = this.bgmDucked ? 0.35 : 1.0;

    const mFreq = melody[step];
    if (mFreq > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.bgmFever ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(mFreq * transpose, now);

      const peak = (this.bgmFever ? 0.036 : 0.028) * volScale;
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + (this.bgmFever ? 0.22 : 0.3));

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    }

    const bFreq = bass[step];
    if (bFreq > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bFreq * transpose, now);

      const peak = (this.bgmFever ? 0.032 : 0.024) * volScale;
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.42);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);
    }
  }

  playGem(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastGemTime < 0.045) return;

    if (now - this.lastGemTime < 0.42) {
      this.gemStreak = Math.min(this.gemStreak + 1, 14);
    } else {
      this.gemStreak = 0;
    }
    this.lastGemTime = now;

    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const freq = pentatonic[this.gemStreak % pentatonic.length] * (this.gemStreak >= 8 ? 1.25 : 1);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playHit(crit = false): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastHitTime < 0.04) return;
    this.lastHitTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = crit ? 'triangle' : 'sine';
    const base = crit ? 420 : 280;
    osc.frequency.setValueAtTime(base + Math.random() * 60, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);

    gain.gain.setValueAtTime(crit ? 0.075 : 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playClaw(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.11);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playBearSlam(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playPlayerHurt(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playSlotTick(step = 0): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const freq = 520 + (step % 7) * 58;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.052, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.052);
  }

  /** Ascending pentatonic lock-in chime as each reel lane stops (Do -> Re -> Mi -> Sol -> High Do!) */
  playSlotLock(laneIndex: number, isFinal = false, isEvo = false): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 1046.5];
    const base = scale[Math.min(laneIndex, scale.length - 1)];
    const notes = isEvo ? [base, base * 1.25, base * 1.5] : isFinal ? [base, base * 1.25] : [base];

    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isEvo ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(isFinal || isEvo ? 0.12 : 0.095, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (isFinal ? 0.34 : 0.2));
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /** Dramatic rising chime when a Wood/Silver chest triggers a Lucky Crit lane expansion! */
  playChestCritExpand(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Cute chunky bounce thud when a chest drops and hits the lawn! */
  playDropBounce(isBig = true): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isBig ? 240 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(isBig ? 92 : 165, now + 0.09);
    gain.gain.setValueAtTime(isBig ? 0.11 : 0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playChestJackpot(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  playLevelUp(isEvo = false): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = isEvo
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isEvo ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  playZoomiesStart(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.29);
    });
  }
}
