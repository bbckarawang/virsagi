window.SUP_GAMES['snake'] = (() => {
  const GRID = 10;
  const COLS = 30;
  const ROWS = 20;
  const OFFSET_X = 10;
  const OFFSET_Y = 30;

  let snake = [];
  let dir = { x: 1, y: 0 };
  let nextDir = { x: 1, y: 0 };
  let food = { x: 15, y: 10 };
  let score = 0;
  let highScore = 0;
  let moveTimer = 0;
  let gameOver = false;
  let paused = false;

  function placeFood() {
    while (true) {
      const fx = Math.floor(Math.random() * COLS);
      const fy = Math.floor(Math.random() * ROWS);
      const onSnake = snake.some(s => s.x === fx && s.y === fy);
      if (!onSnake) {
        food = { x: fx, y: fy };
        break;
      }
    }
  }

  function resetGame() {
    snake = [
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 }
    ];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    moveTimer = 0;
    gameOver = false;
    paused = false;
    placeFood();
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

    // Input Arah (Cegah balik arah 180 derajat langsung)
    if (controls.justPressed('UP') && dir.y === 0) nextDir = { x: 0, y: -1 };
    if (controls.justPressed('DOWN') && dir.y === 0) nextDir = { x: 0, y: 1 };
    if (controls.justPressed('LEFT') && dir.x === 0) nextDir = { x: -1, y: 0 };
    if (controls.justPressed('RIGHT') && dir.x === 0) nextDir = { x: 1, y: 0 };

    const baseInterval = Math.max(0.055, 0.13 - Math.floor(score / 50) * 0.01);
    const interval = controls.isPressed('A') ? baseInterval * 0.5 : baseInterval;

    moveTimer += dt;
    if (moveTimer >= interval) {
      moveTimer = 0;
      dir = nextDir;

      const head = {
        x: snake[0].x + dir.x,
        y: snake[0].y + dir.y
      };

      // Cek tabrakan dinding atau tubuh sendiri
      const hitWall = head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS;
      const hitSelf = snake.some(s => s.x === head.x && s.y === head.y);

      if (hitWall || hitSelf) {
        gameOver = true;
        if (score > highScore) highScore = score;
        controls.beep(140, 0.35, 'sawtooth');
        return;
      }

      snake.unshift(head);

      if (head.x === food.x && head.y === food.y) {
        score += 10;
        if (score > highScore) highScore = score;
        controls.beep(880, 0.08);
        placeFood();
      } else {
        snake.pop();
      }
    }
  }

  function render(ctx) {
    // Gaya layar LCD hijau retro Nokia/Gimbot
    ctx.fillStyle = '#9bbc0f';
    ctx.fillRect(0, 0, 320, 240);

    // Header Skor
    ctx.fillStyle = '#0f380f';
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE:${score}`, 10, 18);
    ctx.textAlign = 'right';
    ctx.fillText(`BEST:${highScore}`, 310, 18);

    // Bingkai Arena
    ctx.strokeStyle = '#0f380f';
    ctx.lineWidth = 2;
    ctx.strokeRect(OFFSET_X - 2, OFFSET_Y - 2, COLS * GRID + 4, ROWS * GRID + 4);

    // Makanan
    ctx.fillStyle = '#306230';
    ctx.fillRect(OFFSET_X + food.x * GRID + 2, OFFSET_Y + food.y * GRID + 2, GRID - 4, GRID - 4);
    ctx.fillStyle = '#0f380f';
    ctx.fillRect(OFFSET_X + food.x * GRID + 3, OFFSET_Y + food.y * GRID, 4, 2);

    // Tubuh Ular
    snake.forEach((seg, idx) => {
      ctx.fillStyle = idx === 0 ? '#0f380f' : '#306230';
      ctx.fillRect(
        OFFSET_X + seg.x * GRID + 1,
        OFFSET_Y + seg.y * GRID + 1,
        GRID - 2,
        GRID - 2
      );
    });

    if (paused) {
      ctx.fillStyle = '#0f380f';
      ctx.fillRect(95, 105, 130, 30);
      ctx.fillStyle = '#9bbc0f';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', 160, 124);
    }

    if (gameOver) {
      ctx.fillStyle = '#0f380f';
      ctx.fillRect(40, 82, 240, 72);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#9bbc0f';
      ctx.font = '11px "Press Start 2P", monospace';
      ctx.fillText('GAME OVER', 160, 110);
      ctx.font = '7px "Press Start 2P", monospace';
      ctx.fillText('PRESS START / A', 160, 134);
    }
  }

  return { init, update, render };
})();
