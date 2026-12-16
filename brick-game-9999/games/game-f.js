// games/game-f.js - F: Frog Across River
export function createGame(engine, config) {
  const { speed, level, audio } = config;
  const COLS = 10;

  let lives = 3;
  let frog = { x: 4, y: 19 };
  let homes = [false, false, false, false, false]; // 5 sarang di y=0 (x: 1,3,5,7,9)
  const HOME_X = [1, 3, 5, 7, 9];

  // Konfigurasi arus lalu lintas & kayu apung
  let lanes = [
    { y: 2, type: 'LOG', dir: 1, items: [0, 1, 2, 5, 6, 7] },
    { y: 4, type: 'LOG', dir: -1, items: [1, 2, 3, 6, 7, 8] },
    { y: 6, type: 'LOG', dir: 1, items: [0, 1, 4, 5, 8, 9] },
    { y: 11, type: 'CAR', dir: -1, items: [2, 3, 7, 8] },
    { y: 13, type: 'CAR', dir: 1, items: [1, 5, 6] },
    { y: 15, type: 'CAR', dir: -1, items: [0, 1, 4, 5, 8] },
    { y: 17, type: 'CAR', dir: 1, items: [2, 3, 7] }
  ];

  let blink = true;
  let timer = null;

  function renderLives() {
    const mat = Array.from({ length: 4 }, () => Array(4).fill(0));
    for (let i = 0; i < Math.min(4, lives); i++) mat[1][i] = 1;
    engine.renderNext(mat);
  }

  function resetFrog() {
    frog = { x: 4, y: 19 };
  }

  function failFrog() {
    lives--;
    renderLives();
    audio.gameOver();
    if (lives <= 0) {
      destroy();
      engine.triggerGameOver();
    } else {
      resetFrog();
    }
  }

  function checkCollisions() {
    // Cek sampai di puncak sarang (y=0)
    if (frog.y === 0) {
      const hIdx = HOME_X.indexOf(frog.x);
      if (hIdx !== -1 && !homes[hIdx]) {
        homes[hIdx] = true;
        engine.addScore(200);
        audio.clear();
        resetFrog();

        if (homes.every(Boolean)) {
          engine.addScore(500);
          homes = [false, false, false, false, false];
        }
      } else {
        failFrog();
      }
      return;
    }

    const lane = lanes.find((l) => l.y === frog.y);
    if (!lane) return;

    if (lane.type === 'CAR') {
      if (lane.items.includes(frog.x)) failFrog();
    } else if (lane.type === 'LOG') {
      // Di sungai wajib berpijak pada kayu apung
      if (!lane.items.includes(frog.x)) failFrog();
    }
  }

  function draw() {
    engine.clearMain();
    blink = !blink;

    // Gambar dinding sarang atas (y=0)
    for (let x = 0; x < COLS; x++) {
      const hIdx = HOME_X.indexOf(x);
      if (hIdx === -1 || homes[hIdx]) {
        engine.setPixel(x, 0, true);
      }
    }

    // Gambar mobil & kayu
    lanes.forEach((lane) => {
      lane.items.forEach((ix) => engine.setPixel(ix, lane.y, true));
    });

    // Gambar katak berkedip cepat agar kontras di atas kayu
    if (blink) engine.setPixel(frog.x, frog.y, true);
  }

  function tick() {
    lanes.forEach((lane) => {
      lane.items = lane.items.map((x) => (x + lane.dir + COLS) % COLS);
      // Jika katak sedang berdiri di atas kayu, ikut terbawa arus
      if (lane.type === 'LOG' && frog.y === lane.y) {
        frog.x += lane.dir;
        if (frog.x < 0 || frog.x >= COLS) {
          failFrog();
          return;
        }
      }
    });

    checkCollisions();
    draw();
  }

  function startLoop() {
    const interval = Math.max(140, 460 - (speed + level) * 18);
    timer = setInterval(tick, interval);
  }

  function destroy() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      renderLives();
      draw();
      startLoop();
    },
    pause: destroy,
    resume: startLoop,
    destroy,
    onInput(btn) {
      if (btn === 'UP' || btn === 'ROTATE') {
        if (frog.y > 0) frog.y--;
        engine.addScore(10);
        audio.move();
      } else if (btn === 'DOWN' && frog.y < 19) {
        frog.y++;
        audio.move();
      } else if (btn === 'LEFT' && frog.x > 0) {
        frog.x--;
        audio.move();
      } else if (btn === 'RIGHT' && frog.x < COLS - 1) {
        frog.x++;
        audio.move();
      }
      checkCollisions();
      draw();
    }
  };
}