/**
 * VirSagi Monster Lab — monster_audio.js
 * Efek suara Web Audio API sintetis (tanpa file eksternal, tahan jangka panjang).
 */

window.MonsterAudio = {
  ctx: null,
  muted: false,

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    try {
      const saved = localStorage.getItem('vs_monster_muted');
      if (saved === '1') this.muted = true;
    } catch (_) {}
  },

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem('vs_monster_muted', this.muted ? '1' : '0');
    } catch (_) {}
    if (!this.muted) this.tap();
    return this.muted;
  },

  _tone(freq, dur = 0.09, type = 'sine', gainVal = 0.08, delay = 0, freqEnd = null) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  },

  tap() {
    this._tone(520, 0.06, 'sine', 0.06, 0, 620);
  },

  dial() {
    this._tone(340, 0.045, 'triangle', 0.065, 0, 260);
    this._tone(680, 0.035, 'sine', 0.03, 0.015, 760);
  },

  feed() {
    this._tone(440, 0.08, 'sine', 0.07, 0.00, 520);
    this._tone(554, 0.09, 'sine', 0.07, 0.09, 659);
    this._tone(659, 0.14, 'sine', 0.08, 0.18, 784);
  },

  pet() {
    this._tone(587, 0.12, 'sine', 0.055, 0.00, 740);
    this._tone(880, 0.18, 'sine', 0.045, 0.08, 987);
  },

  play() {
    this._tone(523, 0.08, 'triangle', 0.07, 0.00, 659);
    this._tone(659, 0.08, 'triangle', 0.07, 0.08, 784);
    this._tone(1046, 0.14, 'sine', 0.06, 0.16, 1175);
  },

  pod() {
    this._tone(480, 0.22, 'sine', 0.07, 0.00, 220);
    this._tone(720, 0.18, 'triangle', 0.04, 0.08, 360);
  },

  summon() {
    this._tone(240, 0.18, 'sine', 0.06, 0.00, 520);
    this._tone(520, 0.22, 'triangle', 0.06, 0.12, 880);
  },

  evolve() {
    const notes = [523, 659, 784, 987, 1046, 1318];
    notes.forEach((n, i) => {
      this._tone(n, 0.24, 'triangle', 0.075, i * 0.085);
      this._tone(n * 1.5, 0.18, 'sine', 0.03, i * 0.085 + 0.02);
    });
  },

  error() {
    this._tone(220, 0.12, 'sawtooth', 0.04, 0, 160);
  }
};
