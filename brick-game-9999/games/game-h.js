// games/game-h.js - H: Dance / Hit the Target (Urutan & Posisi Titik Berkedip)
export function createGame(engine, config) {
  const { speed, level, audio } = config;

  // 5 zona tombol dengan posisi blok & nada khas masing-masing
  const ZONES = {
    UP:     { x: 3, y: 2,  freq: 659.25 }, // E5
    DOWN:   { x: 3, y: 14, freq: 392.00 }, // G4
    LEFT:   { x: 1, y: 8,  freq: 440.00 }, // A4
    RIGHT:  { x: 6, y: 8,  freq: 523.25 }, // C5
    ROTATE: { x: 3, y: 8,  freq: 783.99 }  // G5
  };

  const ALL_KEYS = Object.keys(ZONES);
  const POOL = level >= 3 ? ALL_KEYS : ['UP', 'DOWN', 'LEFT', 'RIGHT'];

  let sequence = [];
  let playerStep = 0;
  let phase = 'SHOW'; // 'SHOW' (peragaan urutan berkedip) | 'INPUT' (giliran pemain)
  let showIdx = 0;
  let litZone = null;
  let timeLeft = 12;
  let timer = null;

  function renderTimerBar() {
    const mat = Array.from({ length: 4 }, () => Array(4).fill(0));
    if (phase === 'INPUT') {
      const lit = Math.ceil((timeLeft / 12) * 16);
      for (let i = 0; i < lit; i++) {
        mat[Math.floor(i / 4)][i % 4] = 1;
      }
    } else {
      // Saat peragaan urutan, layar NEXT berkedip tanda tunggu di tengah
      mat[1][1] = 1; mat[1][2] = 1;
      mat[2][1] = 1; mat[2][2] = 1;
    }
    engine.renderNext(mat);
  }

  function draw() {
    engine.clearMain();

    // Titik sudut penanda arena
    engine.setPixel(0, 0, true);
    engine.setPixel(9, 0, true);
    engine.setPixel(0, 19, true);
    engine.setPixel(9, 19, true);

    // Gambar posisi target yang sedang menyala / berkedip
    if (litZone && ZONES[litZone]) {
      const pos = ZONES[litZone];
      const shape = [
        [1, 1, 1],
        [1, 0, 1],
        [1, 1, 1]
      ];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          if (shape[r][c]) engine.setPixel(pos.x + c, pos.y + r, true);
        }
      }
    }
  }

  function addStepToSequence() {
    const nextKey = POOL[Math.floor(Math.random() * POOL.length)];
    sequence.push(nextKey);
  }

  function startShowPhase() {
    phase = 'SHOW';
    showIdx = 0;
    litZone = null;
    renderTimerBar();
    draw();
  }

  function startInputPhase() {
    phase = 'INPUT';
    playerStep = 0;
    litZone = null;
    timeLeft = 12;
    renderTimerBar();
    draw();
  }

  function tick() {
    if (phase === 'SHOW') {
      // Bergantian: nyalakan 1 langkah urutan -> padamkan sebentar -> lanjut langkah berikutnya
      if (litZone !== null) {
        litZone = null;
        draw();
        return;
      }

      if (showIdx < sequence.length) {
        const key = sequence[showIdx];
        litZone = key;
        audio.tone(ZONES[key].freq, 0.12, 'square');
        showIdx++;
        draw();
      } else {
        startInputPhase();
      }
    } else if (phase === 'INPUT') {
      // Padamkan kilatan tombol pemain setelah 1 tick
      if (litZone !== null) {
        litZone = null;
        draw();
      }

      timeLeft--;
      renderTimerBar();
      if (timeLeft <= 0) {
        destroy();
        engine.triggerGameOver();
      }
    }
  }

  function startLoop() {
    const interval = Math.max(130, 340 - speed * 20);
    timer = setInterval(tick, interval);
  }

  function destroy() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      // Awali dengan 1-2 langkah sesuai level
      const initialSteps = Math.min(4, 1 + Math.floor(level / 3));
      for (let i = 0; i < initialSteps; i++) addStepToSequence();
      startShowPhase();
      startLoop();
    },
    pause: destroy,
    resume: startLoop,
    destroy,
    onInput(btn) {
      if (phase !== 'INPUT' || !ALL_KEYS.includes(btn)) return;

      const expected = sequence[playerStep];
      if (btn === expected) {
        // Nyalakan kilatan pada posisi yang ditekan & bunyikan nadanya
        litZone = btn;
        audio.tone(ZONES[btn].freq, 0.09, 'square');
        engine.addScore(40);
        playerStep++;
        timeLeft = 12; // Reset timer untuk langkah berikutnya
        renderTimerBar();
        draw();

        // Jika seluruh urutan dalam ronde ini berhasil diikuti
        if (playerStep >= sequence.length) {
          engine.addScore(sequence.length * 30);
          setTimeout(() => {
            if (!timer) return;
            audio.clear();
            addStepToSequence();
            startShowPhase();
          }, 220);
        }
      } else {
        destroy();
        engine.triggerGameOver();
      }
    }
  };
}
