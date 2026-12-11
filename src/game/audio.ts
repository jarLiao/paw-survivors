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
  private lastBowlingTime = 0;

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

  /** Crisp mechanical ratchet "ka-da" click fired every time a reel tile crosses the payline! */
  playReelClick(velocityRatio = 0.5): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Short band-pass filtered white-noise mechanical click transient (16ms)
    const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * 0.018));
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.28));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2100 + velocityRatio * 1200, now);
    filter.Q.setValueAtTime(2.6, now);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);

    // 2. Subtle wooden pawl pitch tick underneath the click
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 680 + velocityRatio * 260;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.022);
    oGain.gain.setValueAtTime(0.055, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
    osc.connect(oGain);
    oGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.026);
  }

  /** Chest prelude rumble & wobble rattle before popping open */
  playChestShake(step = 0): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const freq = 140 + step * 28;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.7, now + 0.065);
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  /** Chest burst-open light pop! */
  playChestPop(tier: 'wood' | 'silver' | 'gold'): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Low pop thump
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(190, now);
    sub.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    subG.gain.setValueAtTime(0.16, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    sub.connect(subG);
    subG.connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + 0.17);

    // Sparkling chord burst
    const chord =
      tier === 'gold'
        ? [523.25, 659.25, 783.99, 1046.5]
        : tier === 'silver'
          ? [493.88, 659.25, 987.77]
          : [440, 554.37, 659.25];
    chord.forEach((f, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.03;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  /** Rising spotlight tension shimmer when a rare/evo climax lane is crawling to a stop */
  playClimaxTension(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(330, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.45);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  /** Crisp mechanical wooden lever pull ("咔嗒!") when starting the slot drums */
  playLeverPull(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.11);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
    this.playReelClick(0.95);
  }

  /** Mechanical low "dong!" solenoid lock + 5-tier rarity-scaled musical sting (Mythic Aurora Fanfare!) */
  playReelLock(laneIndex: number, rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'aurora'): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const isGrand = rarity === 'aurora' || rarity === 'legendary';
    const isMid = rarity === 'epic' || rarity === 'rare';

    // 1. Heavy mechanical solenoid thud ("咚!")
    const thud = this.ctx.createOscillator();
    const thudG = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(rarity === 'aurora' ? 128 : rarity === 'legendary' ? 114 : 96, now);
    thud.frequency.exponentialRampToValueAtTime(36, now + 0.14);
    thudG.gain.setValueAtTime(isGrand ? 0.22 : isMid ? 0.18 : 0.14, now);
    thudG.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    thud.connect(thudG);
    thudG.connect(this.ctx.destination);
    thud.start(now);
    thud.stop(now + 0.17);

    // Sharp ratchet latch transient
    this.playReelClick(1.0);

    // 2. 5-tier rarity musical sting
    const scale = [523.25, 587.33, 659.25, 783.99, 1046.5];
    const base = scale[Math.min(laneIndex, scale.length - 1)];

    if (rarity === 'aurora' || rarity === 'legendary') {
      // Heroic multi-note brass horn fanfare (extra high octave shimmer on Mythic Aurora!)
      const fanfare =
        rarity === 'aurora'
          ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
          : [523.25, 659.25, 783.99, 1046.5];
      const times = [0.02, 0.1, 0.18, 0.27, 0.36];
      const durs = [0.15, 0.15, 0.17, 0.24, 0.62];
      fanfare.forEach((freq, i) => {
        if (!this.ctx) return;
        const t = now + times[i];
        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc2.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc2.frequency.setValueAtTime(freq * 0.5, t);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(950, t);
        filter.frequency.exponentialRampToValueAtTime(rarity === 'aurora' ? 3400 : 2800, t + 0.08);
        filter.frequency.exponentialRampToValueAtTime(1400, t + durs[i]);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(rarity === 'aurora' ? 0.12 : 0.105, t + 0.024);
        gain.gain.exponentialRampToValueAtTime(0.001, t + durs[i]);

        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc2.start(t);
        osc.stop(t + durs[i] + 0.02);
        osc2.stop(t + durs[i] + 0.02);
      });
    } else if (rarity === 'epic' || rarity === 'rare') {
      const notes =
        rarity === 'epic'
          ? [base, base * 1.25, base * 1.5, base * 2.0]
          : [base, base * 1.25, base * 1.5];
      notes.forEach((freq, i) => {
        if (!this.ctx) return;
        const t = now + 0.02 + i * 0.052;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(rarity === 'epic' ? 0.13 : 0.115, t + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.34);
      });
    } else {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base, now + 0.015);
      gain.gain.setValueAtTime(0.001, now + 0.015);
      gain.gain.linearRampToValueAtTime(0.095, now + 0.028);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + 0.015);
      osc.stop(now + 0.22);
    }
  }

  playSlotTick(step = 0): void {
    this.playReelClick((step % 5) / 5);
  }

  /** Ascending pentatonic lock-in chime as each reel lane stops (legacy alias) */
  playSlotLock(laneIndex: number, isFinal = false, isEvo = false): void {
    this.playReelLock(laneIndex, isEvo ? 'legendary' : isFinal ? 'rare' : 'common');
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

  playChestJackpot(highestRarity: 'common' | 'rare' | 'epic' | 'legendary' | 'aurora' = 'rare'): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes =
      highestRarity === 'aurora'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0]
        : highestRarity === 'legendary'
          ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
          : highestRarity === 'epic'
            ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
            : highestRarity === 'rare'
              ? [523.25, 659.25, 783.99, 1046.5]
              : [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.058;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(highestRarity === 'aurora' || highestRarity === 'legendary' ? 0.115 : 0.09, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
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

  /** Crisp pentatonic bowling-pin strike synth; pitch climbs with combo and stacks milestone chords at 5 / 10 / 20! */
  playBowlingStrike(combo: number): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBowlingTime < 0.055) return;
    this.lastBowlingTime = now;

    const pentatonicSemis = [0, 2, 4, 7, 9];
    const clamped = Math.max(1, Math.min(Math.floor(combo), 16));
    const step = clamped - 1;
    const octave = Math.floor(step / 5);
    const semi = pentatonicSemis[step % 5];
    const freq = 329.63 * Math.pow(2, (octave * 12 + semi) / 12); // E4 pentatonic climb

    // Crisp plucked strike tone
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.06, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.105, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    // Subtle percussive pop attack
    const pop = this.ctx.createOscillator();
    const popG = this.ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(220, now);
    pop.frequency.exponentialRampToValueAtTime(92, now + 0.04);
    popG.gain.setValueAtTime(0.065, now);
    popG.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    pop.connect(popG);
    popG.connect(this.ctx.destination);
    pop.start(now);
    pop.stop(now + 0.05);

    // Extra celebratory double-note chord on milestones 5 / 10 / 20 (and every 10 beyond)
    if (combo === 5 || combo === 10 || combo === 20 || (combo > 20 && combo % 10 === 0)) {
      const chordRatios = [1.25, 1.5]; // Major third + perfect fifth
      chordRatios.forEach((ratio, idx) => {
        if (!this.ctx) return;
        const t = now + idx * 0.025;
        const cOsc = this.ctx.createOscillator();
        const cGain = this.ctx.createGain();
        cOsc.type = 'triangle';
        cOsc.frequency.setValueAtTime(freq * ratio, t);
        cGain.gain.setValueAtTime(0.001, t);
        cGain.gain.linearRampToValueAtTime(0.085, t + 0.01);
        cGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);
        cOsc.connect(cGain);
        cGain.connect(this.ctx.destination);
        cOsc.start(t);
        cOsc.stop(t + 0.23);
      });
    }
  }

  /** Soft 0.16s downward glide + gentle low thump for the Zoomies safety brake shockwave */
  playZoomiesBrake(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 0.16s downward slide
    const slide = this.ctx.createOscillator();
    const slideG = this.ctx.createGain();
    slide.type = 'triangle';
    slide.frequency.setValueAtTime(580, now);
    slide.frequency.exponentialRampToValueAtTime(145, now + 0.16);
    slideG.gain.setValueAtTime(0.001, now);
    slideG.gain.linearRampToValueAtTime(0.095, now + 0.012);
    slideG.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);
    slide.connect(slideG);
    slideG.connect(this.ctx.destination);
    slide.start(now);
    slide.stop(now + 0.18);

    // Gentle low-frequency poof thump
    const thump = this.ctx.createOscillator();
    const thumpG = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(135, now);
    thump.frequency.exponentialRampToValueAtTime(44, now + 0.16);
    thumpG.gain.setValueAtTime(0.14, now);
    thumpG.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thump.connect(thumpG);
    thumpG.connect(this.ctx.destination);
    thump.start(now);
    thump.stop(now + 0.19);
  }
}
