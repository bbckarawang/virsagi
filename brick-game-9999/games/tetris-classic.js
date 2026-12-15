// games/tetris-classic.js - Menangani Huruf I sampai P
const SHAPES = [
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

  // Aturan khusus berdasarkan huruf I - P
  const rules = {
    risingFloor: ['J', 'L', 'N', 'P'].includes(mode),
    morphOnRotate: ['K', 'L', 'O', 'P'].includes(mode),
    terrainShift: ['M', 'N', 'O', 'P'].includes(mode)
  };

  let board = Array.from({ length: 20 }, () => Array(10).fill(0));
  let current = null;
  let nextShape = randomShape();
  let timer = null;
  let dropCount = 0;

  // Isi lantai awal sesuai pilihan Level (1-10)
  for (let y = 20 - (level - 1); y < 20; y++) {
    for (let x = 0; x < 10; x++) {
      board[y][x] = Math.random() > 0.35 ? 1 : 0;
    }
    board[y][Math.floor(Math.random() * 10)] = 0; // Sisakan minimal 1 lubang
  }

  function randomShape() {
    return SHAPES[Math.floor(Math.random() * SHAPES.length)].map((r) => [...r]);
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
        if (bx < 0 || bx >= 10 || by >= 20) return true;
        if (by >= 0 && board[by][bx]) return true;
      }
    }
    return false;
  }

  function spawn() {
    current = {
      shape: nextShape,
      x: Math.floor((10 - nextShape[0].length) / 2),
      y: 0
    };
    nextShape = randomShape();
    engine.renderNext(nextShape);

    if (collide(current.x, current.y, current.shape)) {
      destroy();
      engine.triggerGameOver();
    }
  }

  function mergeAndClear() {
    current.shape.forEach((row, y) => {
      row.forEach((val, x) => {
        if (val && current.y + y >= 0) {
          board[current.y + y][current.x + x] = 1;
        }
      });
    });

    // Cek baris penuh
    let cleared = 0;
    for (let y = 19; y >= 0; y--) {
      if (board[y].every((cell) => cell === 1)) {
        board.splice(y, 1);
        board.unshift(Array(10).fill(0));
        cleared++;
        y++;
      }
    }

    if (cleared > 0) {
      audio.clear();
      engine.addScore(cleared * cleared * 100);
    } else {
      audio.drop();
    }

    // Rule M/N/O/P: Geser susunan dasar ke kanan 1 langkah
    if (rules.terrainShift) {
      board = board.map((row) => {
        const last = row.pop();
        row.unshift(last);
        return row;
      });
    }

    // Rule J/L/N/P: Lantai naik tiap 5 balok mendarat
    dropCount++;
    if (rules.risingFloor && dropCount % 5 === 0) {
      if (board[0].some((cell) => cell === 1)) {
        destroy();
        engine.triggerGameOver();
        return;
      }
      board.shift();
      const newRow = Array.from({ length: 10 }, () => (Math.random() > 0.35 ? 1 : 0));
      newRow[Math.floor(Math.random() * 10)] = 0;
      board.push(newRow);
    }

    spawn();
  }

  function draw() {
    const view = board.map((r) => [...r]);
    if (current) {
      current.shape.forEach((row, y) => {
        row.forEach((val, x) => {
          if (val && current.y + y >= 0 && current.y + y < 20) {
            view[current.y + y][current.x + x] = 1;
          }
        });
      });
    }
    engine.renderMatrix(view);
  }

  function tick() {
    if (!collide(current.x, current.y + 1, current.shape)) {
      current.y++;
    } else {
      mergeAndClear();
    }
    draw();
  }

  function startLoop() {
    const interval = Math.max(110, 680 - speed * 55);
    timer = setInterval(tick, interval);
  }

  function destroy() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      spawn();
      draw();
      startLoop();
    },
    pause() {
      destroy();
    },
    resume() {
      startLoop();
    },
    destroy,
    onInput(btn) {
      if (!current) return;
      if (btn === 'LEFT' && !collide(current.x - 1, current.y, current.shape)) {
        current.x--;
        audio.move();
      } else if (btn === 'RIGHT' && !collide(current.x + 1, current.y, current.shape)) {
        current.x++;
        audio.move();
      } else if (btn === 'DOWN') {
        if (!collide(current.x, current.y + 1, current.shape)) {
          current.y++;
          engine.addScore(1);
        }
      } else if (btn === 'UP') {
        // Hard drop langsung jatuh ke dasar
        while (!collide(current.x, current.y + 1, current.shape)) {
          current.y++;
          engine.addScore(2);
        }
        mergeAndClear();
      } else if (btn === 'ROTATE') {
        const nextCandidate = rules.morphOnRotate
          ? randomShape()
          : rotateMatrix(current.shape);
        if (!collide(current.x, current.y, nextCandidate)) {
          current.shape = nextCandidate;
          audio.rotate();
        }
      }
      draw();
    }
  };
}
