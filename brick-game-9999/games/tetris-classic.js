// games/tetris-classic.js - Fase 3: Kloter Tetris Klasik (Huruf I sampai P)
const TETROMINOES = [
  [[1, 1, 1, 1]],               // I
  [[1, 1], [1, 1]],             // O
  [[0, 1, 0], [1, 1, 1]],       // T
  [[1, 0, 0], [1, 1, 1]],       // J
  [[0, 0, 1], [1, 1, 1]],       // L
  [[0, 1, 1], [1, 1, 0]],       // S
  [[1, 1, 0], [0, 1, 1]]        // Z
];

export function createGame(engine, config) {
  const { mode, speed, level, audio } = config;
  const COLS = 10;
  const ROWS = 20;

  // Pemetaan aturan berdasarkan huruf I - P
  const rules = {
    risingFloor:   ['J', 'L', 'N', 'P'].includes(mode),
    morphOnRotate: ['K', 'L', 'O', 'P'].includes(mode),
    terrainShift:  ['M', 'N', 'O', 'P'].includes(mode)
  };

  let board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  let current = null;
  let nextShape = randomShape();
  let timer = null;
  let dropCount = 0;
  let linesClearedTotal = 0;
  let currentSpeed = speed;

  // Isi tumpukan awal di dasar layar sesuai pilihan Level (1-10)
  function initLevelGarbage() {
    const startRows = Math.min(10, level - 1);
    for (let y = ROWS - startRows; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        board[y][x] = Math.random() > 0.38 ? 1 : 0;
      }
      // Pastikan minimal ada 1 celah kosong per baris
      board[y][Math.floor(Math.random() * COLS)] = 0;
    }
  }

  function randomShape(excludeShape = null) {
    let candidate;
    do {
      const idx = Math.floor(Math.random() * TETROMINOES.length);
      candidate = TETROMINOES[idx].map((row) => [...row]);
    } while (
      excludeShape &&
      JSON.stringify(candidate) === JSON.stringify(excludeShape)
    );
    return candidate;
  }

  function rotateMatrix(mat) {
    return mat[0].map((_, colIdx) => mat.map((row) => row[colIdx]).reverse());
  }

  function collide(px, py, shape) {
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y].length; x++) {
        if (!shape[y][x]) continue;
        const bx = px + x;
        const by = py + y;
        if (bx < 0 || bx >= COLS || by >= ROWS) return true;
        if (by >= 0 && board[by][bx]) return true;
      }
    }
    return false;
  }

  // Wall kick agar balok tetap bisa berputar / berubah bentuk meski dekat dinding
  function tryApplyShape(newShape) {
    const kicks = [0, -1, 1, -2, 2];
    for (const dx of kicks) {
      if (!collide(current.x + dx, current.y, newShape)) {
        current.x += dx;
        current.shape = newShape;
        return true;
      }
    }
    return false;
  }

  function spawn() {
    current = {
      shape: nextShape,
      x: Math.floor((COLS - nextShape[0].length) / 2),
      y: 0
    };
    nextShape = randomShape();
    engine.renderNext(nextShape);

    if (collide(current.x, current.y, current.shape)) {
      destroy();
      engine.triggerGameOver();
    }
  }

  function pushRisingFloor() {
    // Jika baris paling atas sudah terisi, permainan berakhir
    if (board[0].some((cell) => cell === 1)) {
      destroy();
      engine.triggerGameOver();
      return false;
    }
    board.shift();
    const newRow = Array.from({ length: COLS }, () => (Math.random() > 0.35 ? 1 : 0));
    newRow[Math.floor(Math.random() * COLS)] = 0;
    board.push(newRow);
    audio.tone(180, 0.08, 'sawtooth');
    return true;
  }

  function shiftTerrainRight() {
    board = board.map((row) => {
      const last = row.pop();
      row.unshift(last);
      return row;
    });
    audio.tone(310, 0.04, 'triangle');
  }

  function clearFullLines() {
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (board[y].every((cell) => cell === 1)) {
        board.splice(y, 1);
        board.unshift(Array(COLS).fill(0));
        cleared++;
        y++;
      }
    }

    if (cleared > 0) {
      audio.clear();
      const bonus = [0, 100, 300, 600, 1000][cleared] || cleared * 250;
      engine.addScore(bonus);
      linesClearedTotal += cleared;

      // Naik kecepatan setiap 10 baris hancur
      const targetSpeed = Math.min(10, speed + Math.floor(linesClearedTotal / 10));
      if (targetSpeed > currentSpeed) {
        currentSpeed = targetSpeed;
        engine.speed = currentSpeed;
        engine.updateHUD();
        restartLoop();
      }
    } else {
      audio.drop();
    }
  }

  function lockPiece() {
    current.shape.forEach((row, y) => {
      row.forEach((val, x) => {
        if (val && current.y + y >= 0 && current.y + y < ROWS) {
          board[current.y + y][current.x + x] = 1;
        }
      });
    });

    clearFullLines();

    // Aturan M, N, O, P: Geser susunan dasar 1 langkah ke samping
    if (rules.terrainShift) {
      shiftTerrainRight();
    }

    // Aturan J, L, N, P: Lantai naik tiap 5 balok mendarat
    dropCount++;
    if (rules.risingFloor && dropCount % 5 === 0) {
      if (!pushRisingFloor()) return;
    }

    spawn();
  }

  function draw() {
    const view = board.map((row) => [...row]);
    if (current) {
      current.shape.forEach((row, y) => {
        row.forEach((val, x) => {
          const py = current.y + y;
          const px = current.x + x;
          if (val && py >= 0 && py < ROWS && px >= 0 && px < COLS) {
            view[py][px] = 1;
          }
        });
      });
    }
    engine.renderMatrix(view);
  }

  function tick() {
    if (!current) return;
    if (!collide(current.x, current.y + 1, current.shape)) {
      current.y++;
    } else {
      lockPiece();
    }
    draw();
  }

  function startLoop() {
    const interval = Math.max(95, 680 - currentSpeed * 56);
    timer = setInterval(tick, interval);
  }

  function restartLoop() {
    destroy();
    startLoop();
  }

  function destroy() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      initLevelGarbage();
      spawn();
      draw();
      startLoop();
    },
    pause: destroy,
    resume: startLoop,
    destroy,
    onInput(btn) {
      if (!current) return;

      if (btn === 'LEFT') {
        if (!collide(current.x - 1, current.y, current.shape)) {
          current.x--;
          audio.move();
        }
      } else if (btn === 'RIGHT') {
        if (!collide(current.x + 1, current.y, current.shape)) {
          current.x++;
          audio.move();
        }
      } else if (btn === 'DOWN') {
        if (!collide(current.x, current.y + 1, current.shape)) {
          current.y++;
          engine.addScore(1);
          audio.move();
        } else {
          lockPiece();
        }
      } else if (btn === 'UP') {
        // Hard drop langsung ke dasar
        let dropped = 0;
        while (!collide(current.x, current.y + 1, current.shape)) {
          current.y++;
          dropped++;
        }
        engine.addScore(dropped * 2);
        lockPiece();
      } else if (btn === 'ROTATE') {
        const nextCandidate = rules.morphOnRotate
          ? randomShape(current.shape)
          : rotateMatrix(current.shape);

        if (tryApplyShape(nextCandidate)) {
          audio.rotate();
        }
      }

      draw();
    }
  };
}
