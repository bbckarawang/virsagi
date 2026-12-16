// games/game-d.js - D: Wall Shooter (Tembak Penambah Balok)
export function createGame(engine, config) {
  const { speed, level, audio } = config;
  const COLS = 10;
  const ROWS = 20;

  let grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  let gunX = 4;
  let shots = [];
  let dropCounter = 0;
  let timer = null;

  function generateRow() {
    const row = Array(COLS).fill(1);
    const holes = Math.min(4, 1 + Math.floor(Math.random() * 3));
    for (let i = 0; i < holes; i++) {
      row[Math.floor(Math.random() * COLS)] = 0;
    }
    return row;
  }

  function initWall() {
    const startRows = Math.min(8, 3 + Math.floor(level / 2));
    for (let y = 0; y < startRows; y++) {
      grid[y] = generateRow();
    }
  }

  function clearFullRows() {
    let cleared = 0;
    for (let y = ROWS - 3; y >= 0; y--) {
      if (grid[y].every((cell) => cell === 1)) {
        grid.splice(y, 1);
        grid.unshift(Array(COLS).fill(0));
        cleared++;
        y++;
      }
    }
    if (cleared > 0) {
      audio.clear();
      engine.addScore(cleared * 150);
    }
  }

  function draw() {
    engine.clearMain();
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (grid[y][x]) engine.setPixel(x, y, true);
      }
    }
    shots.forEach((s) => engine.setPixel(s.x, s.y, true));

    // Meriam pemain di dasar
    engine.setPixel(gunX, 18, true);
    if (gunX > 0) engine.setPixel(gunX - 1, 19, true);
    engine.setPixel(gunX, 19, true);
    if (gunX < COLS - 1) engine.setPixel(gunX + 1, 19, true);
  }

  function tick() {
    // Peluru balok naik ke atas
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      s.y--;
      if (s.y < 0 || (s.y > 0 && grid[s.y - 1][s.x] === 1)) {
        const placeY = Math.max(0, s.y);
        grid[placeY][s.x] = 1;
        shots.splice(i, 1);
        audio.drop();
        clearFullRows();
      }
    }

    // Dinding turun berkala
    dropCounter++;
    const dropInterval = Math.max(12, 34 - speed * 2);
    if (dropCounter >= dropInterval) {
      dropCounter = 0;
      if (grid[17].some((cell) => cell === 1)) {
        destroy();
        engine.triggerGameOver();
        return;
      }
      grid.pop();
      grid.unshift(generateRow());
    }

    draw();
  }

  function startLoop() {
    timer = setInterval(tick, 75);
  }

  function destroy() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      initWall();
      draw();
      startLoop();
    },
    pause: destroy,
    resume: startLoop,
    destroy,
    onInput(btn) {
      if (btn === 'LEFT' && gunX > 0) {
        gunX--;
        audio.move();
      } else if (btn === 'RIGHT' && gunX < COLS - 1) {
        gunX++;
        audio.move();
      } else if (btn === 'ROTATE' || btn === 'UP') {
        shots.push({ x: gunX, y: 17 });
        audio.rotate();
      }
      draw();
    }
  };
}