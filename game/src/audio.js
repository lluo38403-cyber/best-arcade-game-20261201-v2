// NEON VOID — synthesized sound effects. No audio files: every blip is
// a short WebAudio oscillator burst, created on the first user gesture.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
  }

  blip(freq, seconds, type, volume, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + seconds);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.02);
    } catch {
      // Sound is garnish; never let it break the game.
    }
  }

  shoot() {
    this.blip(880, 0.07, 'square', 0.05, 440);
  }

  hit() {
    this.blip(220, 0.08, 'sawtooth', 0.07, 110);
  }

  explode() {
    this.blip(160, 0.35, 'sawtooth', 0.12, 40);
  }

  powerup() {
    this.blip(520, 0.12, 'sine', 0.09, 1040);
  }

  hurt() {
    this.blip(140, 0.3, 'square', 0.1, 60);
  }

  boss() {
    this.blip(90, 0.6, 'sawtooth', 0.12, 180);
  }

  win() {
    this.blip(523, 0.15, 'sine', 0.1, 784);
    window.setTimeout(() => this.blip(784, 0.2, 'sine', 0.1, 1046), 140);
  }
}
