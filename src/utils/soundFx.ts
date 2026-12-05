class SoundFxEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(value: boolean): void {
    this.muted = value;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq: number, duration = 0.08, type: OscillatorType = 'sine', gainVal = 0.04) {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio errors if user has not interacted yet
    }
  }

  playClick() {
    this.playTone(620, 0.045, 'triangle', 0.025);
  }

  playSuccess() {
    this.playTone(523.25, 0.09, 'sine', 0.045);
    setTimeout(() => this.playTone(659.25, 0.09, 'sine', 0.045), 70);
    setTimeout(() => this.playTone(783.99, 0.14, 'sine', 0.05), 140);
  }

  playError() {
    this.playTone(210, 0.14, 'sawtooth', 0.035);
    setTimeout(() => this.playTone(165, 0.16, 'sawtooth', 0.03), 90);
  }
}

export const soundFx = new SoundFxEngine();
