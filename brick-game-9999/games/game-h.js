// games/game-h.js - H: Dance / Hit the Target
export function createGame(engine, config) {
  const { speed, level, audio } = config;

  const TARGETS = {
    UP:     { x: 3, y: 2 },
    DOWN:   { x: 3, y: 14 },
    LEFT:   { x: 1, y: 8 },
    RIGHT:  { x: 6, y: 8 },
    ROTATE: { x: 3, y: 8 }
  };

  const KEYS = Object.keys(TARGETS);
  let currentTarget = 'UP';
  let timeLeft = 10; // Ditampilkan sebagai bar waktu di layar NEXT (4x4)
  let timer = null;

  function pickNextTarget() {
    const pool = level >= 4 ? KEYS : ['UP', 'DOWN', 'LEFT', 'RIGHT'];
    currentTarget = pool[Math.floor(Math.random() * pool.length)];
    timeLeft = 10;
    renderTimerBar();
    draw();
  }

  function renderTimerBar() {
    const mat = Array.from({ length: 4 }, () => Array(4).fill(0));
    const lit = Math.ceil((timeLeft / 10) * 16);
    for (let i = 0; i < lit; i++) {
      mat[Math.floor(i / 4)][i % 4] = 1;
    }
    engine.renderNext(mat);
  }

  function draw() {
    engine.clearMain();

    // Bingkai titik sudut referensi
    engine.setPixel(0, 0, true);
    engine.setPixel(9, 0, true);
    engine.setPixel(0, 19, true);
    engine.setPixel(9, 19, true);

    // Gambar blok target aktif (3x3 dengan pusat berlubang)
    const pos = TARGETS[currentTarget];
    const pattern = [
      [1, 1, 1],
      [1, 0, 1],
      [1, 1, 1]
    ];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (pattern[r][c]) engine.setPixel(pos.x + c, pos.y + r, true);
      }
    }
  }

  function tick() {
    timeLeft--;
    renderTimerBar();
    if (timeLeft <= 0) {
      destroy();
      engine.triggerGameOver();
    }
  }

  function startLoop() {
    timer = setInterval(tick, Math.max(70, 220 - speed * 14));
  }

  function destroy() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      pickNextTarget();
      startLoop();
    },
    pause: destroy,
    resume: startLoop,
    destroy,
    onInput(btn) {
      if (!KEYS.includes(btn)) return;

      if (btn === currentTarget) {
        engine.addScore(50 + timeLeft * 5);
        audio.clear();
        pickNextTarget();
      } else {
        destroy();
        engine.triggerGameOver();
      }
    }
  };
}