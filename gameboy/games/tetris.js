window.SUP_GAMES['tetris'] = (() => {
  const COLS = 10;
  const ROWS = 20;
  const BLOCK = 11;
  const OFFSET_X = 105; // Papan pas di tengah layar (320 - 110) / 2
  const OFFSET_Y = 10;

  const SHAPES = [
    [],
    [[1, 1, 1, 1]],
    [[2, 0, 0], [2, 2, 2]],
    [[0, 0, 3], [3, 3, 3]],
    [[4, 4], [4, 4]],
    [[0, 5, 5], [5, 5, 0]],
    [[0, 6, 0], [6, 6, 6]],
    [[7, 7, 0], [0, 7, 7]]
  ];

  const COLORS = [
    '#000000',
    '#00f0f0',
    '#3b66ff',
    '#ff9900',
    '#ffde00',
    '#00e640',
    '#b84dff',
    '#ff3333'
  ];

  let board = [];
  let piece = null;
  let nextType = 1;
  let score = 0;
  let highScore = 0;
  let lines = 0;
  let level = 1;
  let dropTimer = 0;
  let moveTimer = 0;
  let gameOver = false;
  let paused = false;

  function createMatrix(w, h) {
    return Array.from({ length: h }, () => Array(w).fill(0));
  }

  function randomType() {
    return Math.floor(Math.random() * 7) + 1;
  }

  function spawnPiece(controls) {
    const type = nextType;
    nextType = randomType();
    const matrix = SHAPES[type].map(row => [...row]);
    piece = {
      x: Math.floor((COLS - matrix[0].length) / 2),
      y: 0,
      matrix,
      type
    };

    if (collide(board, piece)) {
      gameOver = true;
      if (score > highScore) highScore = score;
      if (controls) controls.beep(150, 0.35, 'sawtooth');
    }
  }

  function collide(arena, p) {
    for (let y = 0; y < p.matrix.length; y++) {
      for (let x = 0; x < p.matrix[y].length; x++) {
        if (p.matrix[y][x] !== 0) {
          const bx = p.x + x;
          const by = p.y + y;
          if (bx < 0 || bx >= COLS || by >= ROWS || (by >= 0 && arena[by][bx] !== 0)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function merge(arena, p) {
    p.matrix.forEach((row, y) => {
      row.forEach((val, x) => {
        if (val !== 0 && p.y + y >= 0) {
          arena[p.y + y][p.x + x] = val;
        }
      });
    });
  }

  function rotateMatrix(matrix) {
    const N = matrix.length;
    const M = matrix[0].length;
    const res = Array.from({ length: M }, () => Array(N).fill(0));
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < M; x++) {
        res[x][N - 1 - y] = matrix[y][x];
      }
    }
    return res;
  }

  function sweepLines(controls) {
    let cleared = 0;
    outer: for (let y = ROWS - 1; y >= 0; y--) {
      for (let x = 0; x < COLS; x++) {
        if (board[y][x] === 0) continue outer;
      }
      const row = board.splice(y, 1)[0].fill(0);
      board.unshift(row);
      y++;
      cleared++;
    }

    if (cleared > 0) {
      const points = [0, 100, 300, 500, 800];
      score += points[cleared] * level;
      if (score > highScore) highScore = score;
      lines += cleared;
      level = Math.floor(lines / 10) + 1;
      controls.beep(880, 0.12);
    }
  }

  function resetGame(controls) {
    board = createMatrix(COLS, ROWS);
    score = 0;
    lines = 0;
    level = 1;
    dropTimer = 0;
    gameOver = false;
    paused = false;
    nextType = randomType();
    spawnPiece(controls);
  }

  function init(canvas, ctx, controls) {
    resetGame(controls);
  }

  function update(dt, controls) {
    if (gameOver) {
      if (controls.justPressed('START') || controls.justPressed('A')) {
        controls.beep(660, 0.08);
        resetGame(controls);
      }
      return;
    }

    if (controls.justPressed('START')) {
      paused = !paused;
      controls.beep(500, 0.06);
      return;
    }
    if (paused) return;

    moveTimer += dt;
    if (controls.justPressed('LEFT') || (controls.isPressed('LEFT') && moveTimer > 0.12)) {
      piece.x--;
      if (collide(board, piece)) piece.x++;
      else controls.beep(350, 0.02);
      moveTimer = 0;
    }
    if (controls.justPressed('RIGHT') || (controls.isPressed('RIGHT') && moveTimer > 0.12)) {
      piece.x++;
      if (collide(board, piece)) piece.x--;
      else controls.beep(350, 0.02);
      moveTimer = 0;
    }

    if (controls.justPressed('UP') || controls.justPressed('A')) {
      const prev = piece.matrix;
      piece.matrix = rotateMatrix(piece.matrix);
      if (collide(board, piece)) {
        piece.x++;
        if (collide(board, piece)) {
          piece.x -= 2;
          if (collide(board, piece)) {
            piece.x++;
            piece.matrix = prev;
          }
        }
      } else {
        controls.beep(620, 0.04);
      }
    }

    if (controls.justPressed('B') || controls.justPressed('X')) {
      while (!collide(board, piece)) {
        piece.y++;
      }
      piece.y--;
      merge(board, piece);
      controls.beep(260, 0.06);
      sweepLines(controls);
      spawnPiece(controls);
      dropTimer = 0;
      return;
    }

    const speed = controls.isPressed('DOWN') ? 0.05 : Math.max(0.1, 0.65 - (level - 1) * 0.06);
    dropTimer += dt;
    if (dropTimer >= speed) {
      dropTimer = 0;
      piece.y++;
      if (collide(board, piece)) {
        piece.y--;
        merge(board, piece);
        controls.beep(240, 0.04);
        sweepLines(controls);
        spawnPiece(controls);
      }
    }
  }

  function drawBlock(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, BLOCK - 1, BLOCK - 1);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, y, BLOCK - 1, 2);
  }

  function render(ctx) {
    ctx.fillStyle = '#0c1322';
    ctx.fillRect(0, 0, 320, 240);

    // Frame Arena Tengah
    ctx.strokeStyle = '#4deeea';
    ctx.lineWidth = 2;
    ctx.strokeRect(OFFSET_X - 2, OFFSET_Y - 2, COLS * BLOCK + 4, ROWS * BLOCK + 4);

    ctx.fillStyle = '#060911';
    ctx.fillRect(OFFSET_X, OFFSET_Y, COLS * BLOCK, ROWS * BLOCK);

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (board[y][x] !== 0) {
          drawBlock(ctx, OFFSET_X + x * BLOCK, OFFSET_Y + y * BLOCK, COLORS[board[y][x]]);
        }
      }
    }

    if (piece && !gameOver) {
      piece.matrix.forEach((row, y) => {
        row.forEach((val, x) => {
          if (val !== 0) {
            drawBlock(ctx, OFFSET_X + (piece.x + x) * BLOCK, OFFSET_Y + (piece.y + y) * BLOCK, COLORS[val]);
          }
        });
      });
    }

    // Panel Samping Kiri (LINES & BEST)
    ctx.textAlign = 'left';
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillStyle = '#4deeea';
    ctx.fillText('LINES', 14, 30);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(lines), 14, 45);

    ctx.fillStyle = '#4deeea';
    ctx.fillText('BEST', 14, 75);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(highScore), 14, 90);

    ctx.fillStyle = '#5f6f94';
    ctx.font = '6px "Press Start 2P", monospace';
    ctx.fillText('A:ROTATE', 14, 195);
    ctx.fillText('B:DROP', 14, 210);

    // Panel Samping Kanan (SCORE, LEVEL, NEXT)
    const rightX = OFFSET_X + COLS * BLOCK + 14;
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffde00';
    ctx.fillText('SCORE', rightX, 30);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(score), rightX, 45);

    ctx.fillStyle = '#ffde00';
    ctx.fillText('LEVEL', rightX, 75);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(level), rightX, 90);

    ctx.fillStyle = '#ffde00';
    ctx.fillText('NEXT', rightX, 120);
    const nextShape = SHAPES[nextType];
    nextShape.forEach((row, y) => {
      row.forEach((val, x) => {
        if (val !== 0) {
          drawBlock(ctx, rightX + x * 9, 132 + y * 9, COLORS[val]);
        }
      });
    });

    if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(OFFSET_X, 95, COLS * BLOCK, 30);
      ctx.fillStyle = '#ffde00';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', OFFSET_X + (COLS * BLOCK) / 2, 114);
    }

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillRect(30, 80, 260, 75);
      ctx.strokeStyle = '#ff3333';
      ctx.strokeRect(30, 80, 260, 75);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff4444';
      ctx.font = '11px "Press Start 2P", monospace';
      ctx.fillText('GAME OVER', 160, 108);
      ctx.fillStyle = '#ffffff';
      ctx.font = '7px "Press Start 2P", monospace';
      ctx.fillText('PRESS START / A', 160, 134);
    }
  }

  return { init, update, render };
})();
