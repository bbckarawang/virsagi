window.SUP_GAMES['brick'] = (() => {
  const ROWS = 5;
  const COLS = 8;
  const BRICK_W = 34;
  const BRICK_H = 10;
  const BRICK_PAD = 3;
  const OFFSET_X = 13;
  const OFFSET_Y = 34;

  const ROW_COLORS = ['#ff3b3b', '#ff9900', '#ffde00', '#00e640', '#4deeea'];

  let paddle = { x: 135, y: 222, w: 50, h: 7, speed: 210 };
  let ball = { x: 160, y: 214, vx: 110, vy: -130, r: 4, stuck: true };
  let bricks = [];
  let score = 0;
  let lives = 3;
  let stage = 1;
  let gameOver = false;
  let paused = false;

  function buildBricks() {
    bricks = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        bricks.push({
          x: OFFSET_X + c * (BRICK_W + BRICK_PAD),
          y: OFFSET_Y + r * (BRICK_H + BRICK_PAD),
          w: BRICK_W,
          h: BRICK_H,
          color: ROW_COLORS[r % ROW_COLORS.length],
          alive: true
        });
      }
    }
  }

  function resetBall() {
    ball.stuck = true;
    ball.x = paddle.x + paddle.w / 2;
    ball.y = paddle.y - ball.r - 1;
    const speedBoost = 1 + (stage - 1) * 0.12;
    ball.vx = (Math.random() > 0.5 ? 105 : -105) * speedBoost;
    ball.vy = -135 * speedBoost;
  }

  function resetGame() {
    score = 0;
    lives = 3;
    stage = 1;
    gameOver = false;
    paused = false;
    paddle.x = 135;
    buildBricks();
    resetBall();
  }

  function init() {
    resetGame();
  }

  function update(dt, controls) {
    if (gameOver) {
      if (controls.justPressed('START') || controls.justPressed('A')) {
        controls.beep(660, 0.08);
        resetGame();
      }
      return;
    }

    if (controls.justPressed('START')) {
      paused = !paused;
      controls.beep(500, 0.05);
      return;
    }
    if (paused) return;

    // Gerak Paddle
    if (controls.isPressed('LEFT')) paddle.x -= paddle.speed * dt;
    if (controls.isPressed('RIGHT')) paddle.x += paddle.speed * dt;
    paddle.x = Math.max(4, Math.min(320 - paddle.w - 4, paddle.x));

    if (ball.stuck) {
      ball.x = paddle.x + paddle.w / 2;
      if (controls.justPressed('A') || controls.justPressed('UP')) {
        ball.stuck = false;
        controls.beep(600, 0.06);
      }
      return;
    }

    // Gerak Bola
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Pantulan Dinding
    if (ball.x - ball.r <= 2) {
      ball.x = 2 + ball.r;
      ball.vx = Math.abs(ball.vx);
      controls.beep(420, 0.03);
    }
    if (ball.x + ball.r >= 318) {
      ball.x = 318 - ball.r;
      ball.vx = -Math.abs(ball.vx);
      controls.beep(420, 0.03);
    }
    if (ball.y - ball.r <= 24) {
      ball.y = 24 + ball.r;
      ball.vy = Math.abs(ball.vy);
      controls.beep(420, 0.03);
    }

    // Pantulan Paddle
    if (
      ball.vy > 0 &&
      ball.y + ball.r >= paddle.y &&
      ball.y - ball.r <= paddle.y + paddle.h &&
      ball.x >= paddle.x - 2 &&
      ball.x <= paddle.x + paddle.w + 2
    ) {
      const hitOffset = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
      const speed = Math.hypot(ball.vx, ball.vy);
      const angle = hitOffset * (Math.PI / 3);
      ball.vx = speed * Math.sin(angle);
      ball.vy = -Math.abs(speed * Math.cos(angle));
      ball.y = paddle.y - ball.r;
      controls.beep(540, 0.05);
    }

    // Tabrakan Brick
    let remaining = 0;
    for (const b of bricks) {
      if (!b.alive) continue;
      remaining++;

      if (
        ball.x + ball.r > b.x &&
        ball.x - ball.r < b.x + b.w &&
        ball.y + ball.r > b.y &&
        ball.y - ball.r < b.y + b.h
      ) {
        b.alive = false;
        remaining--;
        ball.vy = -ball.vy;
        score += 20;
        controls.beep(760, 0.05);
        break;
      }
    }

    // Stage Clear
    if (remaining === 0) {
      stage++;
      controls.beep(980, 0.18);
      buildBricks();
      resetBall();
      return;
    }

    // Bola Jatuh ke Bawah
    if (ball.y - ball.r > 240) {
      lives--;
      controls.beep(180, 0.25, 'sawtooth');
      if (lives <= 0) {
        gameOver = true;
      } else {
        resetBall();
      }
    }
  }

  function render(ctx) {
    ctx.fillStyle = '#090d1a';
    ctx.fillRect(0, 0, 320, 240);

    // Top HUD
    ctx.fillStyle = '#151d38';
    ctx.fillRect(0, 0, 320, 22);
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffde00';
    ctx.textAlign = 'left';
    ctx.fillText(`SC:${score}`, 8, 15);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4deeea';
    ctx.fillText(`STG:${stage}`, 165, 15);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff5555';
    ctx.fillText(`♥x${lives}`, 312, 15);

    // Bricks
    for (const b of bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(b.x, b.y, b.w, 2);
    }

    // Paddle
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
    ctx.fillStyle = '#e62429';
    ctx.fillRect(paddle.x, paddle.y, 6, paddle.h);
    ctx.fillRect(paddle.x + paddle.w - 6, paddle.y, 6, paddle.h);

    // Ball
    ctx.fillStyle = '#ffde00';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();

    if (ball.stuck && !gameOver) {
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '7px "Press Start 2P", monospace';
      ctx.fillText('PRESS [A] TO LAUNCH', 160, 175);
    }

    if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(90, 105, 140, 30);
      ctx.fillStyle = '#ffde00';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', 160, 124);
    }

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillRect(40, 82, 240, 72);
      ctx.strokeStyle = '#ff3333';
      ctx.strokeRect(40, 82, 240, 72);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff4444';
      ctx.font = '11px "Press Start 2P", monospace';
      ctx.fillText('GAME OVER', 160, 110);
      ctx.fillStyle = '#ffffff';
      ctx.font = '7px "Press Start 2P", monospace';
      ctx.fillText('PRESS START / A', 160, 134);
    }
  }

  return { init, update, render };
})();
