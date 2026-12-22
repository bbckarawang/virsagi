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
    },

    // Suara Mechanical Key Switch (mode: 'clicky' | 'tactile' | 'thocky')
    keySwitch(mode = 'clicky', isDown = true) {
      vibrate(isDown ? 14 : 6);
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;

      if (mode === 'clicky') {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(isDown ? 1400 : 1050, now);
        osc.frequency.exponentialRampToValueAtTime(isDown ? 420 : 320, now + 0.025);
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        osc.connect(g).connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.032);
      } else if (mode === 'tactile') {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isDown ? 520 : 410, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.035);
        g.gain.setValueAtTime(0.24, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.connect(g).connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.045);
      } else {
        // Thocky: rendah, bulat, lembut
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isDown ? 260 : 210, now);
        osc.frequency.exponentialRampToValueAtTime(78, now + 0.055);
        g.gain.setValueAtTime(0.36, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(g).connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.065);
      }

      // Sedikit noise plastik keycap
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(0.02);
      const flt = c.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(mode === 'thocky' ? 900 : mode === 'tactile' ? 1700 : 3200, now);
      const ng = c.createGain();
      ng.gain.setValueAtTime(mode === 'thocky' ? 0.12 : 0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
      src.connect(flt).connect(ng).connect(c.destination);
      src.start(now);
    },

    // Suara Sakelar On/Off tegas
    toggleSwitch(isOn = true) {
      vibrate([18, 12, 10]);
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;

      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isOn ? 640 : 480, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.04);
      g.gain.setValueAtTime(0.3, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.05);

      const src = c.createBufferSource();
      src.buffer = noiseBuffer(0.025);
      const flt = c.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.setValueAtTime(1200, now);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.22, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
      src.connect(flt).connect(ng).connect(c.destination);
      src.start(now);
    },

    // Suara gigi resleting (zipper)
    zipTooth(isOpening = true) {
      vibrate(5);
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;

      const src = c.createBufferSource();
      src.buffer = noiseBuffer(0.016);
      const flt = c.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(isOpening ? 2900 : 2100, now);
      flt.Q.setValueAtTime(2.6, now);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.2, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
      src.connect(flt).connect(ng).connect(c.destination);
      src.start(now);
    },

    // Suara klik knop volume (tek-tek-tek)
    knobNotch(levelRatio = 0.5) {
      vibrate(7);
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420 + levelRatio * 260, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.018);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.025);
    },

    // Suara remasan lembut Squishy
    squishySqueeze(isDown = true) {
      vibrate(isDown ? 20 : 8);
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;

      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      if (isDown) {
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);
      } else {
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.18);
      }
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(isDown ? 0.2 : 0.09, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.22);

      // Desis udara busa keluar/masuk
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(0.14);
      const flt = c.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(isDown ? 680 : 950, now);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(isDown ? 0.11 : 0.06, now + 0.03);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(flt).connect(ng).connect(c.destination);
      src.start(now);
    },

    // Suara Bolpoin Cetek (extend = keluar, retract = masuk)
    penClick(isExtended = true) {
      vibrate(isExtended ? [14, 18, 10] : 12);
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;

      // Klik pertama (pemicu)
      const osc1 = c.createOscillator();
      const g1 = c.createGain();
      osc1.type = 'square';
      osc1.frequency.setValueAtTime(isExtended ? 1550 : 1200, now);
      osc1.frequency.exponentialRampToValueAtTime(420, now + 0.018);
      g1.gain.setValueAtTime(0.14, now);
      g1.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
      osc1.connect(g1).connect(c.destination);
      osc1.start(now);
      osc1.stop(now + 0.022);

      // Klik kedua (pengunci per/pegas)
      const t2 = now + (isExtended ? 0.036 : 0.022);
      const osc2 = c.createOscillator();
      const g2 = c.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(isExtended ? 920 : 620, t2);
      osc2.frequency.exponentialRampToValueAtTime(210, t2 + 0.025);
      g2.gain.setValueAtTime(0.24, t2);
      g2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.028);
      osc2.connect(g2).connect(c.destination);
      osc2.start(t2);
      osc2.stop(t2 + 0.03);
    },

    // Suara kunci putar Wind-Up Toy (krek-krek-krek ratchet)
    windupCrank() {
      vibrate(9);
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;

      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.028);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.034);

      const src = c.createBufferSource();
      src.buffer = noiseBuffer(0.022);
      const flt = c.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1900, now);
      flt.Q.setValueAtTime(2, now);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.16, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
      src.connect(flt).connect(ng).connect(c.destination);
      src.start(now);
    },

    // Suara langkah gear saat Wind-Up Toy berjalan sendiri
    windupStep(chargeRatio = 0.5) {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(340 + chargeRatio * 240, now);
      osc.frequency.exponentialRampToValueAtTime(130, now + 0.02);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.024);
    }
  };
})();
