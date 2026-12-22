window.KTAudio = (() => {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function vibrate(pattern = 12) {
    if (!muted && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(pattern); } catch (_) {}
    }
  }

  function noiseBuffer(duration = 0.08) {
    const c = ensureCtx();
    if (!c) return null;
    const size = Math.max(1, Math.floor(c.sampleRate * duration));
    const buf = c.createBuffer(1, size, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  return {
    unlock() {
      ensureCtx();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    vibrate,

    // Klik navigasi lembut
    clickSoft() {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.035);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    },

    // Suara pecah bubble wrap (tajam + sedikit noise plastik)
    bubblePop(pitchShift = 1) {
      vibrate(15);
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;

      const osc = c.createOscillator();
      const og = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280 * pitchShift, now);
      osc.frequency.exponentialRampToValueAtTime(980 * pitchShift, now + 0.02);
      osc.frequency.exponentialRampToValueAtTime(120 * pitchShift, now + 0.065);
      og.gain.setValueAtTime(0.32, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(og).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.075);

      const src = c.createBufferSource();
      src.buffer = noiseBuffer(0.04);
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200 * pitchShift, now);
      filter.Q.setValueAtTime(1.5, now);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.28, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      src.connect(filter).connect(ng).connect(c.destination);
      src.start(now);
    },

    // Suara silikon Pop-It (lebih bulat & rendah)
    popIt(pressedIn = true) {
      vibrate(pressedIn ? 18 : 10);
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      const startF = pressedIn ? 180 : 320;
      const peakF = pressedIn ? 460 : 620;
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(peakF, now + 0.028);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.075);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.085);
    },

    // Tick halus untuk putaran spinner
    spinnerTick(speedRatio = 0.5) {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600 + speedRatio * 500, now);
      gain.gain.setValueAtTime(Math.min(0.05, 0.015 + speedRatio * 0.03), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
      osc.connect(gain).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.02);
    }
  };
})();
