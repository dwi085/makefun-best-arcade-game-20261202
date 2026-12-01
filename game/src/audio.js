/* Emberfall sound — every sound is synthesized with WebAudio oscillators,
   no audio files. The engine starts lazily on the first user gesture so the
   page never autoplay-blocks. */

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  /** Create the audio context on first interaction (keyboard, mouse, touch). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One oscillator blip: frequency glide, shape and length. */
  blip(freqFrom, freqTo, duration, type = 'sine', volume = 1) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqFrom), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  /** A catch: a bright pluck whose pitch climbs with the combo. */
  catch(combo) {
    const step = Math.min(combo, 12);
    const base = 520 * Math.pow(1.059, step);
    this.blip(base, base * 1.6, 0.12, 'sine', 0.9);
    this.blip(base * 2, base * 2.4, 0.07, 'triangle', 0.25);
  }

  /** A void shard hit: a low, ugly thud. */
  hit() {
    this.blip(180, 55, 0.28, 'sawtooth', 0.9);
    this.blip(90, 40, 0.32, 'square', 0.5);
  }

  /** Aegis shatters a shard: glassy snap. */
  shatter() {
    this.blip(1400, 900, 0.1, 'triangle', 0.7);
    this.blip(2100, 1500, 0.14, 'sine', 0.5);
  }

  /** A power-up: a rising three-note chime. */
  powerup() {
    [523, 659, 784].forEach((f, i) => {
      window.setTimeout(() => this.blip(f, f * 1.01, 0.16, 'triangle', 0.7), i * 70);
    });
  }

  /** A new wave: a short rising fanfare. */
  waveUp() {
    [392, 523, 659].forEach((f, i) => {
      window.setTimeout(() => this.blip(f, f * 1.02, 0.14, 'square', 0.28), i * 60);
    });
  }

  /** Game over: four descending notes. */
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      window.setTimeout(() => this.blip(f, f * 0.98, 0.3, 'triangle', 0.7), i * 160);
    });
  }

  /** Title screen start: a single warm chime. */
  start() {
    this.blip(330, 660, 0.2, 'sine', 0.8);
  }
}
