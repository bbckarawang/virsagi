// ==========================================
// PEMUTAR SUASANA ALAM & BGM (WEB AUDIO API)
// ==========================================
let ambienceCtx = null;
let isAmbienceOn = false;
let ambienceTimer = null;
let ambienceNoiseNode = null;
let ambienceMasterGain = null;
let currentAmbienceMap = "";

function toggleAmbienceAudio() {
  const btn = document.getElementById("btn-audio-toggle");
  if (!isAmbienceOn) {
    startAmbienceAudio(typeof currentMapId !== "undefined" ? currentMapId : "stasiun");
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

function startAmbienceAudio(mapId) {
  stopAmbienceAudio();
  isAmbienceOn = true;
  currentAmbienceMap = mapId;

  try {
    if (!ambienceCtx) {
      ambienceCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (ambienceCtx.state === "suspended") {
      ambienceCtx.resume();
    }

    ambienceMasterGain = ambienceCtx.createGain();
    ambienceMasterGain.gain.setValueAtTime(0.14, ambienceCtx.currentTime);
    ambienceMasterGain.connect(ambienceCtx.destination);

    // 1. Generator Suara Alam (Ombak, Sungai, Angin Gunung, atau Kereta)
    const bufferSize = ambienceCtx.sampleRate * 2;
    const noiseBuffer = ambienceCtx.createBuffer(1, bufferSize, ambienceCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + (0.02 * white)) / 1.02; // Brown noise halus
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const noise = ambienceCtx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = ambienceCtx.createBiquadFilter();
    const noiseGain = ambienceCtx.createGain();

    if (mapId === "pantai") {
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(340, ambienceCtx.currentTime);
      noiseGain.gain.setValueAtTime(0.28, ambienceCtx.currentTime);
    } else if (mapId === "kafe") {
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(650, ambienceCtx.currentTime);
      noiseGain.gain.setValueAtTime(0.16, ambienceCtx.currentTime);
    } else if (mapId === "gunung") {
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(240, ambienceCtx.currentTime);
      noiseGain.gain.setValueAtTime(0.22, ambienceCtx.currentTime);
    } else {
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(190, ambienceCtx.currentTime);
      noiseGain.gain.setValueAtTime(0.12, ambienceCtx.currentTime);
    }

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ambienceMasterGain);
    noise.start();
    ambienceNoiseNode = noise;

    // 2. Melodi Latar Santai (Pentatonik Hangat)
    const scales = {
      stasiun: [261.63, 293.66, 329.63, 392.00, 440.00], // C Mayor hangat
      kafe: [293.66, 349.23, 392.00, 440.00, 523.25],    // D Minor lo-fi
      pantai: [329.63, 392.00, 440.00, 493.88, 587.33],  // Senja tropis
      aquarium: [220.00, 261.63, 329.63, 392.00, 493.88],// Bawah air tenang
      dufan: [349.23, 392.00, 440.00, 523.25, 587.33],   // Ceria malam
      gunung: [246.94, 293.66, 369.99, 440.00, 493.88]   // Syahdu malam gunung
    };

    const notes = scales[mapId] || scales.stasiun;
    let step = 0;

    ambienceTimer = setInterval(() => {
      if (!isAmbienceOn || !ambienceCtx) return;

      // Cek jika berpindah peta, perbarui suasana otomatis
      if (typeof currentMapId !== "undefined" && currentMapId !== currentAmbienceMap) {
        startAmbienceAudio(currentMapId);
        return;
      }

      // Efek gelombang ombak naik-turun jika di pantai
      if (mapId === "pantai") {
        const wave = 0.14 + Math.abs(Math.sin(Date.now() * 0.0008)) * 0.26;
        noiseGain.gain.setTargetAtTime(wave, ambienceCtx.currentTime, 0.5);
      }

      // Petik nada lembut tiap ketukan
      if (step % 2 === 0 || Math.random() > 0.45) {
        const freq = notes[Math.floor(Math.random() * notes.length)];
        const osc = ambienceCtx.createOscillator();
        const noteGain = ambienceCtx.createGain();
        osc.type = mapId === "dufan" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, ambienceCtx.currentTime);

        noteGain.gain.setValueAtTime(0.001, ambienceCtx.currentTime);
        noteGain.gain.exponentialRampToValueAtTime(0.18, ambienceCtx.currentTime + 0.08);
        noteGain.gain.exponentialRampToValueAtTime(0.0008, ambienceCtx.currentTime + 1.8);

        osc.connect(noteGain);
        noteGain.connect(ambienceMasterGain);
        osc.start();
        osc.stop(ambienceCtx.currentTime + 1.85);
      }

      // Efek suara jangkrik lembut sesekali di Gunung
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
    }, 1100);
  } catch (e) {
    console.warn("Audio ambience info:", e);
  }
}
