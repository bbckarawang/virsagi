// audio.js - Sintesis Audio 8-bit khas Brick Game
class RetroAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  tone(freq, duration = 0.06, type = 'square', delay = 0) {
    if (!this.enabled) return;
    this.init();

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  move() {
    this.tone(520, 0.035);
  }

  rotate() {
    this.tone(740, 0.05);
  }

  drop() {
    this.tone(240, 0.06);
  }

  clear() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.08, 'square', i * 0.06);
    });
  }

  boot() {
    [392, 523.25, 659.25, 783.99, 659.25, 1046.5].forEach((f, i) => {
      this.tone(f, 0.09, 'square', i * 0.08);
    });
  }

  gameOver() {
    [440, 392, 349.23, 293.66, 220].forEach((f, i) => {
      this.tone(f, 0.14, 'sawtooth', i * 0.12);
    });
  }
}

export const audio = new RetroAudio();
