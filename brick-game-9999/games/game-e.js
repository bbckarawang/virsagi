// games/game-e.js - E: Snake
export function createGame(engine, config) {
  const { speed, level, audio } = config;
  const COLS = 10;
  const ROWS = 20;

  let snake = [
    { x: 4, y: 10 },
    { x: 3, y: 10 },
    { x: 2, y: 10 }
  ];
  let dir = { x: 1, y: 0 };
  let nextDir = { x: 1, y: 0 };
  let walls = [];
  let food = { x: 7, y: 10 };
  let blink = true;
  let timer = null;

  function initWalls() {
    walls = [];
    if (level >= 3) {
      // Tambah rintangan sudut sesuai level
      const obstacles = [
        { x: 2, y: 4 }, { x: 3, y: 4 },
        { x: 6, y: 4 }, { x: 7, y: 4 },
        { x: 2, y: 15 }, { x: 3, y: 15 },
        { x: 6, y: 15 }, { x: 7, y: 15 }
      ];
      walls = obstacles.slice(0, Math.min(8, (level - 2) * 2));
    }
  }

  function spawnFood() {
    while (true) {
      const fx = Math.floor(Math.random() * COLS);
      const fy = Math.floor(Math.random() * ROWS);
      const onSnake = snake.some((s) => s.x === fx && s.y === fy);
      const onWall = walls.some((w) => w.x === fx && w.y === fy);
      if (!onSnake && !onWall) {
        food = { x: fx, y: fy };
        break;
      }
    }
  }

  function draw() {
    engine.clearMain();
    walls.forEach((w) => engine.setPixel(w.x, w.y, true));
    snake.forEach((s) => engine.setPixel(s.x, s.y, true));
    if (blink) engine.setPixel(food.x, food.y, true);
  }

  function tick() {
    blink = !blink;
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

    // Cek nabrak dinding arena, rintangan, atau badan sendiri
    const hitBorder = head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS;
    const hitWall = walls.some((w) => w.x === head.x && w.y === head.y);
    const hitSelf = snake.some((s) => s.x === head.x && s.y === head.y);

    if (hitBorder || hitWall || hitSelf) {
      destroy();
      engine.triggerGameOver();
      return;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      engine.addScore(100);
      audio.clear();
      spawnFood();
    } else {
      snake.pop();
    }

    draw();
  }

  function startLoop() {
    timer = setInterval(tick, Math.max(85, 280 - speed * 19));
  }

  function destroy() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      initWalls();
      spawnFood();
      draw();
      startLoop();
    },
    pause: destroy,
    resume: startLoop,
    destroy,
    onInput(btn) {
      if (btn === 'UP' && dir.y === 0) nextDir = { x: 0, y: -1 };
      else if (btn === 'DOWN' && dir.y === 0) nextDir = { x: 0, y: 1 };
      else if (btn === 'LEFT' && dir.x === 0) nextDir = { x: -1, y: 0 };
      else if (btn === 'RIGHT' && dir.x === 0) nextDir = { x: 1, y: 0 };
      else if (btn === 'ROTATE') {
        // Putar searah jarum jam
        nextDir = { x: -dir.y, y: dir.x };
      }
      audio.move();
    }
  };
}