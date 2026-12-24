class GothicAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(value: boolean): void {
    this.muted = value;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08,
    delay = 0,
    freqEnd?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(420, 0.06, 'sine', 0.05, 0, 290);
  }

  public playPick(): void {
    const pitch = 290 + (Math.random() * 24 - 12);
    this.playTone(pitch, 0.09, 'triangle', 0.06, 0, pitch * 1.18);
  }

  public playPlace(cellsCount: number): void {
    // Low stone thud + subtle dark chime
    this.playTone(135 - cellsCount * 6, 0.14, 'triangle', 0.13, 0, 58);
    const chime = 330 + cellsCount * 28 + (Math.random() * 20 - 10);
    this.playTone(chime, 0.2, 'sine', 0.05, 0.02, chime * 0.96);
  }

  public playInvalid(): void {
    this.playTone(125, 0.16, 'sawtooth', 0.04, 0, 82);
  }

  public playLineClear(lines: number, combo: number): void {
    // Haunting D-minor / harmonic gothic chime chord
    const base = [293.66, 349.23, 440.0, 523.25, 587.33];
    const count = Math.min(base.length, 2 + lines + Math.min(2, combo));
    for (let i = 0; i < count; i++) {
      this.playTone(base[i] * (lines > 1 ? 1.12 : 1), 0.55, 'triangle', 0.075, i * 0.055);
      this.playTone(base[i] * 2, 0.35, 'sine', 0.025, i * 0.055 + 0.01);
    }
  }

  public playSealBreak(): void {
    this.playTone(659.25, 0.22, 'sine', 0.07, 0);
    this.playTone(880, 0.42, 'triangle', 0.07, 0.05, 920);
    this.playTone(1318.5, 0.5, 'sine', 0.035, 0.09);
  }

  public playHint(): void {
    this.playTone(440, 0.22, 'sine', 0.05, 0);
    this.playTone(554.37, 0.28, 'sine', 0.045, 0.08);
  }

  public playShatterLife(): void {
    // Deep temple gong
    this.playTone(98, 1.0, 'sawtooth', 0.08, 0, 52);
    this.playTone(146.83, 0.9, 'triangle', 0.09, 0.02, 74);
    this.playTone(220, 0.65, 'sine', 0.05, 0.06, 130);
  }

  public playVictory(): void {
    const notes = [293.66, 369.99, 440, 587.33, 739.99];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.68, 'triangle', 0.075, idx * 0.09);
      this.playTone(n * 2, 0.45, 'sine', 0.028, idx * 0.09 + 0.02);
    });
  }

  public playGameOver(): void {
    const notes = [220, 196, 174.61, 146.83];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.72, 'triangle', 0.08, idx * 0.14, n * 0.94);
    });
  }
}

export const audioEngine = new GothicAudioEngine();
