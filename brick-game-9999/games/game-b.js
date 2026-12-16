// games/game-b.js - B: Brick Breaker
export function createGame(engine, config) {
  const { speed, level, audio } = config;
  const COLS = 10;
  const ROWS = 20;

  let lives = 3;
  let paddleX = 3;
  const paddleW = 3;
  let ball = { x: 4, y: 18, vx: 1, vy: -1, stuck: true };
  let bricks = [];
  let timer = null;

  function buildBricks() {
    bricks = [];
    const rows = Math.min(8, 3 + Math.floor(level / 2));
    for (let y = 1; y <= rows; y++) {
      for (let x = 0; x < COLS; x++) {
        if ((x + y + level) % 4 !== 0) {
          bricks.push({ x, y });
        }
      }
    }
  }

  function renderLives() {
    const mat = Array.from({ length: 4 }, () => Array(4).fill(0));
    for (let i = 0; i < Math.min(4, lives); i++) mat[1][i] = 1;
    engine.renderNext(mat);
  }

  function resetBall() {
    ball = { x: paddleX + 1, y: 18, vx: Math.random() > 0.5 ? 1 : -1, vy: -1, stuck: true };
  }

  function draw() {
    engine.clearMain();
    bricks.forEach((b) => engine.setPixel(b.x, b.y, true));
    for (let i = 0; i < paddleW; i++) engine.setPixel(paddleX + i, 19, true);
    engine.setPixel(ball.x, ball.y, true);
  }

  function tick() {
    if (ball.stuck) {
      ball.x = paddleX + 1;
      draw();
      return;
    }

    let nx = ball.x + ball.vx;
    let ny = ball.y + ball.vy;

    // Pantul dinding kiri/kanan
    if (nx < 0 || nx >= COLS) {
      ball.vx *= -1;
      nx = ball.x + ball.vx;
      audio.move();
    }

    // Pantul langit-langit
    if (ny < 0) {
      ball.vy *= -1;
      ny = ball.y + ball.vy;
      audio.move();
    }

    // Kena balok bata
    const hitIdx = bricks.findIndex((b) => b.x === nx && b.y === ny);
    if (hitIdx !== -1) {
      bricks.splice(hitIdx, 1);
      ball.vy *= -1;
      ny = ball.y + ball.vy;
      engine.addScore(50);
      audio.drop();

      if (bricks.length === 0) {
        audio.clear();
        engine.addScore(500);
        buildBricks();
        resetBall();
      }
    }

    // Pantul papan bawah
    if (ny === 19 && nx >= paddleX - 1 && nx <= paddleX + paddleW) {
      ball.vy = -1;
      if (nx <= paddleX) ball.vx = -1;
      else if (nx >= paddleX + paddleW - 1) ball.vx = 1;
      ny = 18;
      audio.rotate();
    } else if (ny >= ROWS) {
      lives--;
      renderLives();
      audio.gameOver();
      if (lives <= 0) {
        destroy();
        engine.triggerGameOver();
        return;
      }
      resetBall();
      draw();
      return;
    }

    ball.x = nx;
    ball.y = ny;
    draw();
  }

  function startLoop() {
    timer = setInterval(tick, Math.max(70, 210 - speed * 13));
  }

  function destroy() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      buildBricks();
      renderLives();
      draw();
      startLoop();
    },
    pause: destroy,
    resume: startLoop,
    destroy,
    onInput(btn) {
      if (btn === 'LEFT' && paddleX > 0) {
        paddleX--;
        if (ball.stuck) ball.x = paddleX + 1;
        audio.move();
      } else if (btn === 'RIGHT' && paddleX < COLS - paddleW) {
        paddleX++;
        if (ball.stuck) ball.x = paddleX + 1;
        audio.move();
      } else if (btn === 'ROTATE' || btn === 'UP') {
        if (ball.stuck) {
          ball.stuck = false;
          audio.rotate();
        } else {
          tick(); // Turbo step
        }
      }
      draw();
    }
  };
}