// ==========================================
// PEMUTAR SUASANA ALAM, RUMAH & BGM (WEB AUDIO API)
// ==========================================
let ambienceCtx = null;
let isAmbienceOn = false;
let ambienceTimer = null;
let ambienceNoiseNode = null;
let ambienceMasterGain = null;
let currentAmbienceMap = "";

function ensureAmbienceContext() {
  if (!ambienceCtx) {
    ambienceCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (ambienceCtx.state === "suspended") {
    ambienceCtx.resume();
  }
  return ambienceCtx;
}

function toggleAmbienceAudio() {
  const btn = document.getElementById("btn-audio-toggle");
  if (!isAmbienceOn) {
    startAmbienceAudio(typeof currentMapId !== "undefined" ? currentMapId : "rumah");
    if (btn) {
      btn.textContent = "🔊";
      btn.style.background = "#059669";
      btn.style.borderColor = "#34d399";
    }
    if (typeof showToast === "function") showToast("🎵 Suara suasana diaktifkan");
  } else {
    stopAmbienceAudio();
    if (btn) {
      btn.textContent = "🔇";
      btn.style.background = "#1e293b";
      btn.style.borderColor = "#334155";
    }
    if (typeof showToast === "function") showToast("🔇 Suara suasana dimatikan");
  }
}

function stopAmbienceAudio() {
  isAmbienceOn = false;
  if (ambienceTimer) {
    clearInterval(ambienceTimer);
    ambienceTimer = null;
  }
  if (ambienceNoiseNode) {
    try { ambienceNoiseNode.stop(); } catch (e) {}
    ambienceNoiseNode = null;
  }
}

function playCatPurrSound() {
  try {
    const ctx = ensureAmbienceContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const master = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(52, now);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(24, now);
    lfoGain.gain.setValueAtTime(18, now);

    master.gain.setValueAtTime(0.001, now);
    master.gain.exponentialRampToValueAtTime(0.11, now + 0.12);
    master.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(master);
    master.connect(ctx.destination);

    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.88);
    osc.stop(now + 0.88);
  } catch (e) {}
}

function startAmbienceAudio(mapId) {
  stopAmbienceAudio();
  isAmbienceOn = true;
  currentAmbienceMap = mapId;

  try {
    const ctx = ensureAmbienceContext();

    ambienceMasterGain = ctx.createGain();
    ambienceMasterGain.gain.setValueAtTime(0.14, ctx.currentTime);
    ambienceMasterGain.connect(ctx.destination);

    // 1. Generator Suara Alam / Suasana Ruangan
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();

    if (mapId === "pantai") {
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(340, ctx.currentTime);
      noiseGain.gain.setValueAtTime(0.28, ctx.currentTime);
    } else if (mapId === "kafe") {
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(650, ctx.currentTime);
      noiseGain.gain.setValueAtTime(0.16, ctx.currentTime);
    } else if (mapId === "gunung") {
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(240, ctx.currentTime);
      noiseGain.gain.setValueAtTime(0.22, ctx.currentTime);
    } else if (mapId === "rumah") {
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(160, ctx.currentTime);
      noiseGain.gain.setValueAtTime(0.08, ctx.currentTime);
    } else {
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(190, ctx.currentTime);
      noiseGain.gain.setValueAtTime(0.12, ctx.currentTime);
    }

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ambienceMasterGain);
    noise.start();
    ambienceNoiseNode = noise;

    // 2. Melodi Latar Santai (Pentatonik Hangat & Kotak Musik Rumah)
    const scales = {
      rumah: [392.00, 440.00, 493.88, 587.33, 659.25],   // Kotak musik hangat
      stasiun: [261.63, 293.66, 329.63, 392.00, 440.00], // C Mayor hangat
      kafe: [293.66, 349.23, 392.00, 440.00, 523.25],    // D Minor lo-fi
      pantai: [329.63, 392.00, 440.00, 493.88, 587.33],  // Senja tropis
      aquarium: [220.00, 261.63, 329.63, 392.00, 493.88],// Bawah air tenang
      dufan: [349.23, 392.00, 440.00, 523.25, 587.33],   // Ceria malam
      gunung: [246.94, 293.66, 369.99, 440.00, 493.88],  // Syahdu malam gunung
      danau_koi: [293.66, 329.63, 392.00, 440.00, 587.33]
    };

    const notes = scales[mapId] || scales.rumah;
    let step = 0;

    ambienceTimer = setInterval(() => {
      if (!isAmbienceOn || !ambienceCtx) return;

      if (typeof currentMapId !== "undefined" && currentMapId !== currentAmbienceMap) {
        startAmbienceAudio(currentMapId);
        return;
      }

      if (mapId === "pantai") {
        const wave = 0.14 + Math.abs(Math.sin(Date.now() * 0.0008)) * 0.26;
        noiseGain.gain.setTargetAtTime(wave, ambienceCtx.currentTime, 0.5);
      }

      const sleepingInHouse = (mapId === "rumah" && typeof isGoodnightMode !== "undefined" && isGoodnightMode);
      const playChance = sleepingInHouse ? 0.65 : 0.45;

      if (step % 2 === 0 || Math.random() > playChance) {
        const baseFreq = notes[Math.floor(Math.random() * notes.length)];
        const freq = sleepingInHouse ? baseFreq * 0.5 : baseFreq;
        const osc = ambienceCtx.createOscillator();
        const noteGain = ambienceCtx.createGain();
        osc.type = mapId === "dufan" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, ambienceCtx.currentTime);

        const peak = sleepingInHouse ? 0.11 : 0.17;
        noteGain.gain.setValueAtTime(0.001, ambienceCtx.currentTime);
        noteGain.gain.exponentialRampToValueAtTime(peak, ambienceCtx.currentTime + 0.08);
        noteGain.gain.exponentialRampToValueAtTime(0.0008, ambienceCtx.currentTime + 1.9);

        osc.connect(noteGain);
        noteGain.connect(ambienceMasterGain);
        osc.start();
        osc.stop(ambienceCtx.currentTime + 1.95);
      }

      if (mapId === "gunung" && step % 5 === 0) {
        const chirp = ambienceCtx.createOscillator();
        const chirpGain = ambienceCtx.createGain();
        chirp.type = "sine";
        chirp.frequency.setValueAtTime(4100, ambienceCtx.currentTime);
        chirpGain.gain.setValueAtTime(0.02, ambienceCtx.currentTime);
        chirpGain.gain.exponentialRampToValueAtTime(0.0001, ambienceCtx.currentTime + 0.12);
        chirp.connect(chirpGain);
        chirpGain.connect(ambienceMasterGain);
        chirp.start();
        chirp.stop(ambienceCtx.currentTime + 0.13);
      }

      step++;
    }, 1150);
  } catch (e) {
    console.warn("Audio ambience info:", e);
  }
}
