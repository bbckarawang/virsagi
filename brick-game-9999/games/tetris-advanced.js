// games/tetris-advanced.js - Fase 4: Kloter Tetris Lanjutan & Pentomino (Huruf Q sampai Z)

const TETROMINOES = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 1, 0], [0, 1, 1]]
];

// 12 Bentuk Pentomino Klasik (5 Kotak)
const PENTOMINOES = [
  [[1, 1, 1, 1, 1]],                         // I5
  [[0, 1, 1], [1, 1, 0], [0, 1, 0]],         // F
  [[1, 0], [1, 0], [1, 0], [1, 1]],          // L5
  [[0, 1], [1, 1], [1, 0], [1, 0]],          // N
  [[1, 1], [1, 1], [1, 0]],                  // P
  [[1, 1, 1], [0, 1, 0], [0, 1, 0]],         // T5
  [[1, 0, 1], [1, 1, 1]],                    // U
  [[1, 0, 0], [1, 0, 0], [1, 1, 1]],         // V
  [[1, 0, 0], [1, 1, 0], [0, 1, 1]],         // W
  [[0, 1, 0], [1, 1, 1], [0, 1, 0]],         // X
  [[0, 1], [1, 1], [0, 1], [0, 1]],          // Y
  [[1, 1, 0], [0, 1, 0], [0, 1, 1]]          // Z5
];

export function createGame(engine, config) {
  const { mode, speed, level, audio } = config;
  const COLS = 10;
  const ROWS = 20;

  const rules = {
    pentomino:     ['Q', 'R', 'X', 'Y', 'Z'].includes(mode),
    risingFloor:   ['R', 'W', 'Z'].includes(mode),
    bomberMode:    ['S', 'W'].includes(mode),
    stealthMode:   mode === 'T',
    mirrorMode:    mode === 'U',
    reverseMode:   mode === 'V',
    morphOnRotate: ['X', 'Z'].includes(mode),
    terrainShift:  ['Y', 'Z'].includes(mode)
  };

  const SHAPE_POOL = rules.pentomino ? PENTOMINOES : TETROMINOES;

  let board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  let current = null;      // Balok aktif utama
  let mirrorPiece = null;  // Balok kedua khusus Mode U (Mirror)
  let nextItem = generateNext();
  let timer = null;
  let tickCount = 0;
  let dropCount = 0;
  let linesClearedTotal = 0;
  let currentSpeed = speed;

  function initLevelGarbage() {
    const startRows = Math.min(8, level - 1);
    if (rules.reverseMode) {
      for (let y = 0; y < startRows; y++) {
        for (let x = 0; x < COLS; x++) {
          board[y][x] = Math.random() > 0.42 ? 1 : 0;
        }
        board[y][Math.floor(Math.random() * COLS)] = 0;
      }
    } else {
      for (let y = ROWS - startRows; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          board[y][x] = Math.random() > 0.42 ? 1 : 0;
        }
        board[y][Math.floor(Math.random() * COLS)] = 0;
      }
    }
  }

  function randomShape(exclude = null) {
    let candidate;
    do {
      const idx = Math.floor(Math.random() * SHAPE_POOL.length);
      candidate = SHAPE_POOL[idx].map((r) => [...r]);
    } while (exclude && JSON.stringify(candidate) === JSON.stringify(exclude));
    return candidate;
  }

  function generateNext() {
    // Pada mode S & W, 25% peluang memunculkan balok Bom/Penembak 1x1
    if (rules.bomberMode && Math.random() < 0.25) {
      return { shape: [[1]], isBomb: true };
    }
    return { shape: randomShape(), isBomb: false };
  }

  function renderPreview(item) {
    // Karena Pentomino bisa berukuran hingga 5x1, tampilkan versi muat di grid 4x4
    const mat = Array.from({ length: 4 }, () => Array(4).fill(0));
    if (item.isBomb) {
      mat[1][1] = 1; mat[1][2] = 1;
      mat[2][1] = 1; mat[2][2] = 1;
    } else {
      for (let y = 0; y < Math.min(4, item.shape.length); y++) {
        for (let x = 0; x < Math.min(4, item.shape[y].length); x++) {
          mat[y][x] = item.shape[y][x];
        }
      }
    }
    engine.renderNext(mat);
  }

  function rotateMatrix(mat) {
    return mat[0].map((_, idx) => mat.map((row) => row[idx]).reverse());
  }

  function collide(px, py, shape) {
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y].length; x++) {
        if (!shape[y][x]) continue;
        const bx = px + x;
        const by = py + y;
        if (bx < 0 || bx >= COLS || by < 0 || by >= ROWS) return true;
        if (board[by][bx]) return true;
      }
    }
    return false;
  }

  function tryApplyShape(piece, newShape) {
    if (!piece) return false;
    const kicks = [0, -1, 1, -2, 2];
    for (const dx of kicks) {
      if (!collide(piece.x + dx, piece.y, newShape)) {
        piece.x += dx;
        piece.shape = newShape;
        return true;
      }
    }
    return false;
  }

  function spawn() {
    const item = nextItem;
    nextItem = generateNext();
    renderPreview(nextItem);

    if (rules.mirrorMode) {
      // Gunakan balok kecil (maks lebar 2) agar muat simetris kiri & kanan
      const smallShapes = [[[1, 1]], [[1, 1], [1, 1]], [[1, 0], [1, 1]], [[0, 1], [1, 1]]];
      const base = smallShapes[Math.floor(Math.random() * smallShapes.length)];
      current = { shape: base.map((r) => [...r]), x: 1, y: 0, isBomb: false };
      mirrorPiece = { shape: base.map((r) => [...r].reverse()), x: 7, y: 0, isBomb: false };

      if (collide(current.x, current.y, current.shape) || collide(mirrorPiece.x, mirrorPiece.y, mirrorPiece.shape)) {
        destroy();
        engine.triggerGameOver();
      }
      return;
    }

    const startY = rules.reverseMode ? ROWS - item.shape.length : 0;
    const startX = Math.floor((COLS - item.shape[0].length) / 2);

    current = {
      shape: item.shape,
      x: startX,
      y: startY,
      isBomb: item.isBomb
    };

    if (collide(current.x, current.y, current.shape)) {
      destroy();
      engine.triggerGameOver();
    }
  }

  function detonateBomb(bx, by) {
    audio.clear();
    let destroyed = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = bx + dx;
        const ty = by + dy;
        if (tx >= 0 && tx < COLS && ty >= 0 && ty < ROWS && board[ty][tx]) {
          board[ty][tx] = 0;
          destroyed++;
        }
      }
    }
    engine.addScore(destroyed * 40 + 100);
  }

  function fireBombLaser(bx, by) {
    audio.rotate();
    // Hancurkan balok pertama tepat di bawah posisi bom
    for (let y = by + 1; y < ROWS; y++) {
      if (board[y][bx] === 1) {
        board[y][bx] = 0;
        engine.addScore(30);
        break;
      }
    }
  }

  function clearFullLines() {
    let cleared = 0;
    if (rules.reverseMode) {
      for (let y = 0; y < ROWS; y++) {
        if (board[y].every((cell) => cell === 1)) {
          board.splice(y, 1);
          board.push(Array(COLS).fill(0));
          cleared++;
          y--;
        }
      }
    } else {
      for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every((cell) => cell === 1)) {
          board.splice(y, 1);
          board.unshift(Array(COLS).fill(0));
          cleared++;
          y++;
        }
      }
    }

    if (cleared > 0) {
      audio.clear();
      const bonus = [0, 150, 400, 800, 1200, 2000][cleared] || cleared * 350;
      engine.addScore(bonus);
      linesClearedTotal += cleared;

      const targetSpeed = Math.min(10, speed + Math.floor(linesClearedTotal / 8));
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

  function lockPiece(piece) {
    if (!piece) return;
    if (piece.isBomb) {
      detonateBomb(piece.x, piece.y);
      return;
    }

    piece.shape.forEach((row, y) => {
      row.forEach((val, x) => {
        const py = piece.y + y;
        const px = piece.x + x;
        if (val && py >= 0 && py < ROWS && px >= 0 && px < COLS) {
          board[py][px] = 1;
        }
      });
    });
  }

  function finishTurn() {
    clearFullLines();

    if (rules.terrainShift) {
      board = board.map((row) => {
        const last = row.pop();
        row.unshift(last);
        return row;
      });
      audio.tone(310, 0.04, 'triangle');
    }

    dropCount++;
    if (rules.risingFloor && dropCount % 5 === 0) {
      if (board[0].some((cell) => cell === 1)) {
        destroy();
        engine.triggerGameOver();
        return;
      }
      board.shift();
      const newRow = Array.from({ length: COLS }, () => (Math.random() > 0.38 ? 1 : 0));
      newRow[Math.floor(Math.random() * COLS)] = 0;
      board.push(newRow);
      audio.tone(180, 0.08, 'sawtooth');
    }

    spawn();
  }

  function drawPiece(view, piece, visible = true) {
    if (!piece || !visible) return;
    piece.shape.forEach((row, y) => {
      row.forEach((val, x) => {
        const py = piece.y + y;
        const px = piece.x + x;
        if (val && py >= 0 && py < ROWS && px >= 0 && px < COLS) {
          view[py][px] = 1;
        }
      });
    });
  }

  function draw() {
    const view = board.map((r) => [...r]);

    // Mode S/W: Balok bom berkedip cepat agar mudah dibedakan
    // Mode T (Stealth): Balok hanya terlihat sekilas di bagian atas lalu menghilang saat turun
    let showActive = true;
    if (current?.isBomb) {
      showActive = tickCount % 2 === 0;
    } else if (rules.stealthMode && current) {
      showActive = current.y < 6 || tickCount % 5 === 0;
    }

    drawPiece(view, current, showActive);
    if (rules.mirrorMode) drawPiece(view, mirrorPiece, true);

    engine.renderMatrix(view);
  }

  function tick() {
    tickCount++;
    const stepY = rules.reverseMode ? -1 : 1;

    if (rules.mirrorMode) {
      let leftLocked = false;
      let rightLocked = false;

      if (current) {
        if (!collide(current.x, current.y + stepY, current.shape)) {
          current.y += stepY;
        } else {
          lockPiece(current);
          current = null;
          leftLocked = true;
        }
      } else {
        leftLocked = true;
      }

      if (mirrorPiece) {
        if (!collide(mirrorPiece.x, mirrorPiece.y + stepY, mirrorPiece.shape)) {
          mirrorPiece.y += stepY;
        } else {
          lockPiece(mirrorPiece);
          mirrorPiece = null;
          rightLocked = true;
        }
      } else {
        rightLocked = true;
      }

      if (leftLocked && rightLocked) {
        finishTurn();
      }
      draw();
      return;
    }

    if (!current) return;
    if (!collide(current.x, current.y + stepY, current.shape)) {
      current.y += stepY;
    } else {
      lockPiece(current);
      finishTurn();
    }
    draw();
  }

  function startLoop() {
    const interval = Math.max(100, 700 - currentSpeed * 56);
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
      const stepY = rules.reverseMode ? -1 : 1;
      const forwardBtn = rules.reverseMode ? 'UP' : 'DOWN';
      const hardDropBtn = rules.reverseMode ? 'DOWN' : 'UP';

      if (btn === 'LEFT') {
        let moved = false;
        if (current && !collide(current.x - 1, current.y, current.shape)) {
          current.x--;
          moved = true;
        }
        // Pada Mirror Mode (U), balok kanan bergerak berlawanan (ke kanan)
        if (rules.mirrorMode && mirrorPiece && !collide(mirrorPiece.x + 1, mirrorPiece.y, mirrorPiece.shape)) {
          mirrorPiece.x++;
          moved = true;
        }
        if (moved) audio.move();
      } else if (btn === 'RIGHT') {
        let moved = false;
        if (current && !collide(current.x + 1, current.y, current.shape)) {
          current.x++;
          moved = true;
        }
        if (rules.mirrorMode && mirrorPiece && !collide(mirrorPiece.x - 1, mirrorPiece.y, mirrorPiece.shape)) {
          mirrorPiece.x--;
          moved = true;
        }
        if (moved) audio.move();
      } else if (btn === forwardBtn) {
        if (rules.mirrorMode) {
          tick();
        } else if (current) {
          if (!collide(current.x, current.y + stepY, current.shape)) {
            current.y += stepY;
            engine.addScore(1);
            audio.move();
          } else {
            lockPiece(current);
            finishTurn();
          }
        }
      } else if (btn === hardDropBtn) {
        if (rules.mirrorMode) {
          while (current || mirrorPiece) {
            tick();
          }
        } else if (current) {
          let dropped = 0;
          while (!collide(current.x, current.y + stepY, current.shape)) {
            current.y += stepY;
            dropped++;
          }
          engine.addScore(dropped * 2);
          lockPiece(current);
          finishTurn();
        }
      } else if (btn === 'ROTATE') {
        if (current?.isBomb) {
          fireBombLaser(current.x, current.y);
          draw();
          return;
        }

        if (current) {
          const cand1 = rules.morphOnRotate
            ? randomShape(current.shape)
            : rotateMatrix(current.shape);
          if (tryApplyShape(current, cand1)) audio.rotate();
        }
        if (rules.mirrorMode && mirrorPiece) {
          const cand2 = rotateMatrix(mirrorPiece.shape);
          tryApplyShape(mirrorPiece, cand2);
        }
      }

      draw();
    }
  };
}
