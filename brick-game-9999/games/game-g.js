// games/game-g.js - G: Space Invaders
export function createGame(engine, config) {
  const { speed, level, audio } = config;
  const COLS = 10;

  let shipX = 4;
  let invaders = [];
  let invDir = 1;
  let bullets = [];
  let enemyBullets = [];
  let stepCount = 0;
  let timer = null;

  function spawnWave() {
    invaders = [];
    const rows = Math.min(5, 2 + Math.floor(level / 2));
    for (let y = 1; y <= rows; y++) {
      for (let x = 1; x <= 7; x++) {
        invaders.push({ x, y });
      }
    }
  }

  function draw() {
    engine.clearMain();

    invaders.forEach((inv) => engine.setPixel(inv.x, inv.y, true));
    bullets.forEach((b) => engine.setPixel(b.x, b.y, true));
    enemyBullets.forEach((eb) => engine.setPixel(eb.x, eb.y, true));

    // Pesawat pemain
    engine.setPixel(shipX, 18, true);
    if (shipX > 0) engine.setPixel(shipX - 1, 19, true);
    engine.setPixel(shipX, 19, true);
    if (shipX < COLS - 1) engine.setPixel(shipX + 1, 19, true);
  }

  function tick() {
    stepCount++;

    // Peluru pemain naik
    for (let i = bullets.length - 1; i >= 0; i--) {
      bullets[i].y--;
      if (bullets[i].y < 0) {
        bullets.splice(i, 1);
        continue;
      }
      const hitIdx = invaders.findIndex(
        (inv) => inv.x === bullets[i].x && inv.y === bullets[i].y
      );
      if (hitIdx !== -1) {
        invaders.splice(hitIdx, 1);
        bullets.splice(i, 1);
        engine.addScore(100);
        audio.drop();
      }
    }

    // Peluru musuh turun
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      enemyBullets[i].y++;
      const eb = enemyBullets[i];
      if (eb.y >= 20) {
        enemyBullets.splice(i, 1);
      } else if (
        (eb.x === shipX && eb.y === 18) ||
        (Math.abs(eb.x - shipX) <= 1 && eb.y === 19)
      ) {
        destroy();
        engine.triggerGameOver();
        return;
      }
    }

    // Jika gelombang musuh habis
    if (invaders.length === 0) {
      audio.clear();
      engine.addScore(500);
      spawnWave();
    }

    // Gerakan formasi musuh
    const moveDelay = Math.max(3, 8 - Math.floor(speed / 2));
    if (stepCount % moveDelay === 0) {
      const hitEdge = invaders.some(
        (inv) => (invDir === 1 && inv.x >= 9) || (invDir === -1 && inv.x <= 0)
      );

      if (hitEdge) {
        invDir *= -1;
        invaders.forEach((inv) => inv.y++);
      } else {
        invaders.forEach((inv) => (inv.x += invDir));
      }

      // Musuh menembak acak
      if (invaders.length > 0 && Math.random() < 0.35) {
        const shooter = invaders[Math.floor(Math.random() * invaders.length)];
        enemyBullets.push({ x: shooter.x, y: shooter.y + 1 });
      }

      // Cek jika musuh mencapai dasar
      if (invaders.some((inv) => inv.y >= 18)) {
        destroy();
        engine.triggerGameOver();
        return;
      }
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
      spawnWave();
      draw();
      startLoop();
    },
    pause: destroy,
    resume: startLoop,
    destroy,
    onInput(btn) {
      if (btn === 'LEFT' && shipX > 0) {
        shipX--;
        audio.move();
      } else if (btn === 'RIGHT' && shipX < COLS - 1) {
        shipX++;
        audio.move();
      } else if (btn === 'ROTATE' || btn === 'UP') {
        if (bullets.length < 3) {
          bullets.push({ x: shipX, y: 17 });
          audio.rotate();
        }
      }
      draw();
    }
  };
}