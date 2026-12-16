window.SUP_GAMES['invaders'] = (() => {
  let player = { x: 148, y: 216, w: 22, h: 10, speed: 165 };
  let bullets = [];
  let enemyBullets = [];
  let aliens = [];
  let alienDir = 1;
  let alienSpeed = 24;
  let shootCooldown = 0;
  let enemyShootTimer = 0;
  let score = 0;
  let lives = 3;
  let wave = 1;
  let gameOver = false;
  let paused = false;

  const ALIEN_COLORS = ['#ff3b3b', '#ff9900', '#ffde00', '#00e640'];

  function spawnWave() {
    aliens = [];
    alienDir = 1;
    alienSpeed = 22 + (wave - 1) * 7;
    const rows = 4;
    const cols = 8;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        aliens.push({
          x: 28 + c * 32,
          y: 34 + r * 20,
          w: 18,
          h: 12,
          color: ALIEN_COLORS[r],
          points: (rows - r) * 10,
          alive: true
        });
      }
    }
  }

  function resetGame() {
    player.x = 148;
    bullets = [];
    enemyBullets = [];
    score = 0;
    lives = 3;
    wave = 1;
    gameOver = false;
    paused = false;
    spawnWave();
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

    // Gerak Pesawat
    if (controls.isPressed('LEFT')) player.x -= player.speed * dt;
    if (controls.isPressed('RIGHT')) player.x += player.speed * dt;
    player.x = Math.max(8, Math.min(312 - player.w, player.x));

    // Tembak Player
    shootCooldown = Math.max(0, shootCooldown - dt);
    if ((controls.isPressed('A') || controls.isPressed('B')) && shootCooldown === 0 && bullets.length < 3) {
      bullets.push({ x: player.x + player.w / 2 - 1.5, y: player.y - 6, w: 3, h: 7 });
      shootCooldown = 0.26;
      controls.beep(860, 0.04);
    }

    // Update Peluru Player
    for (let i = bullets.length - 1; i >= 0; i--) {
      bullets[i].y -= 260 * dt;
      if (bullets[i].y < 20) bullets.splice(i, 1);
    }

    // Gerak Formasi Alien
    let hitEdge = false;
    let aliveAliens = [];
    for (const a of aliens) {
      if (!a.alive) continue;
      aliveAliens.push(a);
      a.x += alienDir * alienSpeed * dt;
      if (a.x <= 8 || a.x + a.w >= 312) hitEdge = true;
    }

    if (hitEdge) {
      alienDir *= -1;
      for (const a of aliveAliens) {
        a.y += 9;
        if (a.y + a.h >= player.y) {
          gameOver = true;
          controls.beep(130, 0.35, 'sawtooth');
          return;
        }
      }
    }

    // Alien Menembak Balik
    enemyShootTimer += dt;
    const shootInterval = Math.max(0.45, 1.35 - wave * 0.12);
    if (enemyShootTimer >= shootInterval && aliveAliens.length > 0) {
      enemyShootTimer = 0;
      const shooter = aliveAliens[Math.floor(Math.random() * aliveAliens.length)];
      enemyBullets.push({ x: shooter.x + shooter.w / 2 - 1.5, y: shooter.y + shooter.h, w: 3, h: 7 });
    }

    // Update Peluru Alien
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const eb = enemyBullets[i];
      eb.y += 145 * dt;
      if (eb.y > 240) {
        enemyBullets.splice(i, 1);
        continue;
      }
      if (
        eb.x < player.x + player.w &&
        eb.x + eb.w > player.x &&
        eb.y < player.y + player.h &&
        eb.y + eb.h > player.y
      ) {
        enemyBullets.splice(i, 1);
        lives--;
        controls.beep(160, 0.25, 'sawtooth');
        if (lives <= 0) {
          gameOver = true;
          return;
        }
      }
    }

    // Deteksi Peluru Player Mengenai Alien
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      for (const a of aliveAliens) {
        if (
          b.x < a.x + a.w &&
          b.x + b.w > a.x &&
          b.y < a.y + a.h &&
          b.y + b.h > a.y
        ) {
          a.alive = false;
          bullets.splice(i, 1);
          score += a.points;
          alienSpeed += 1.4;
          controls.beep(520, 0.05);
          break;
        }
      }
    }

    // Wave Berikutnya
    if (aliens.every(a => !a.alive)) {
      wave++;
      bullets = [];
      enemyBullets = [];
      controls.beep(980, 0.18);
      spawnWave();
    }
  }

  function render(ctx) {
    ctx.fillStyle = '#060714';
    ctx.fillRect(0, 0, 320, 240);

    // Bintang Latar
    ctx.fillStyle = '#39436b';
    for (let i = 0; i < 20; i++) {
      ctx.fillRect((i * 53) % 320, ((i * 97) % 210) + 24, 2, 2);
    }

    // Top HUD
    ctx.fillStyle = '#121633';
    ctx.fillRect(0, 0, 320, 22);
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffde00';
    ctx.textAlign = 'left';
    ctx.fillText(`SC:${score}`, 8, 15);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4deeea';
    ctx.fillText(`WAVE:${wave}`, 160, 15);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff5555';
    ctx.fillText(`♥x${lives}`, 312, 15);

    // Alien Pixel Sprite
    for (const a of aliens) {
      if (!a.alive) continue;
      ctx.fillStyle = a.color;
      ctx.fillRect(a.x + 2, a.y, a.w - 4, a.h - 2);
      ctx.fillRect(a.x, a.y + 3, a.w, a.h - 5);
      ctx.fillStyle = '#060714';
      ctx.fillRect(a.x + 4, a.y + 4, 3, 3);
      ctx.fillRect(a.x + a.w - 7, a.y + 4, 3, 3);
    }

    // Pesawat Player
    ctx.fillStyle = '#4deeea';
    ctx.fillRect(player.x, player.y + 4, player.w, 6);
    ctx.fillRect(player.x + 8, player.y, 6, 4);

    // Peluru
    ctx.fillStyle = '#ffffff';
    for (const b of bullets) ctx.fillRect(b.x, b.y, b.w, b.h);

    ctx.fillStyle = '#ff4444';
    for (const eb of enemyBullets) ctx.fillRect(eb.x, eb.y, eb.w, eb.h);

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
