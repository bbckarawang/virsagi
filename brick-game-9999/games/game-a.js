// games/game-a.js - A: Tank Battle
export function createGame(engine, config) {
  const { speed, level, audio } = config;
  const COLS = 10;
  const ROWS = 20;

  let lives = 3;
  let player = { x: 4, y: 17, dir: 'UP' };
  let bullets = [];
  let enemies = [];
  let walls = [];
  let boss = null;
  let kills = 0;
  let tickCount = 0;
  let timer = null;

  const TANK_SHAPES = {
    UP:    [[0,1,0],[1,1,1],[1,0,1]],
    DOWN:  [[1,0,1],[1,1,1],[0,1,0]],
    LEFT:  [[0,1,1],[1,1,0],[0,1,1]],
    RIGHT: [[1,1,0],[0,1,1],[1,1,0]]
  };

  function initArena() {
    walls = [];
    // Buat rintangan bata acak sesuai level
    const wallCount = Math.min(24, 6 + level * 2);
    for (let i = 0; i < wallCount; i++) {
      const wx = Math.floor(Math.random() * 8) + 1;
      const wy = Math.floor(Math.random() * 11) + 4;
      if (wy < 15) walls.push({ x: wx, y: wy });
    }
    spawnEnemy();
    spawnEnemy();
  }

  function renderLives() {
    const mat = Array.from({ length: 4 }, () => Array(4).fill(0));
    for (let i = 0; i < Math.min(4, lives); i++) {
      mat[1][i] = 1;
      mat[2][i] = 1;
    }
    engine.renderNext(mat);
  }

  function tankHitsWall(tx, ty) {
    if (tx < 0 || tx > 7 || ty < 0 || ty > 17) return true;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (walls.some((w) => w.x === tx + c && w.y === ty + r)) return true;
      }
    }
    return false;
  }

  function spawnEnemy() {
    if (boss || enemies.length >= 3) return;
    const spots = [0, 3, 7];
    const sx = spots[Math.floor(Math.random() * spots.length)];
    if (!tankHitsWall(sx, 0)) {
      enemies.push({ x: sx, y: 0, dir: 'DOWN', cooldown: 6 });
    }
  }

  function spawnBoss() {
    boss = { x: 3, y: 0, hp: 5 + level, dir: 1 };
    walls = walls.filter((w) => w.y > 5);
  }

  function fireBullet(x, y, dir, owner) {
    const offsets = { UP: [1, -1], DOWN: [1, 3], LEFT: [-1, 1], RIGHT: [3, 1] };
    const [ox, oy] = offsets[dir];
    bullets.push({ x: x + ox, y: y + oy, dir, owner });
    if (owner === 'PLAYER') audio.rotate();
  }

  function draw() {
    engine.clearMain();

    // Gambar dinding
    walls.forEach((w) => engine.setPixel(w.x, w.y, true));

    // Gambar player
    const pShape = TANK_SHAPES[player.dir];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (pShape[r][c]) engine.setPixel(player.x + c, player.y + r, true);
      }
    }

    // Gambar musuh
    enemies.forEach((e) => {
      const eShape = TANK_SHAPES[e.dir];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          if (eShape[r][c]) engine.setPixel(e.x + c, e.y + r, true);
        }
      }
    });

    // Gambar Bos Besar (4x3)
    if (boss) {
      const bossShape = [
        [1, 1, 1, 1],
        [1, 0, 0, 1],
        [1, 1, 1, 1]
      ];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          if (bossShape[r][c]) engine.setPixel(boss.x + c, boss.y + r, true);
        }
      }
    }

    // Gambar peluru
    bullets.forEach((b) => engine.setPixel(b.x, b.y, true));
  }

  function hitPlayer() {
    lives--;
    renderLives();
    audio.gameOver();
    if (lives <= 0) {
      destroy();
      engine.triggerGameOver();
    } else {
      player = { x: 4, y: 17, dir: 'UP' };
      bullets = [];
    }
  }

  function tick() {
    tickCount++;

    // Gerakkan peluru (2x lebih cepat dari tank)
    for (let step = 0; step < 2; step++) {
      bullets.forEach((b) => {
        if (b.dir === 'UP') b.y--;
        if (b.dir === 'DOWN') b.y++;
        if (b.dir === 'LEFT') b.x--;
        if (b.dir === 'RIGHT') b.x++;
      });

      bullets = bullets.filter((b) => {
        if (b.x < 0 || b.x >= COLS || b.y < 0 || b.y >= ROWS) return false;

        // Kena tembok
        const wIdx = walls.findIndex((w) => w.x === b.x && w.y === b.y);
        if (wIdx !== -1) {
          walls.splice(wIdx, 1);
          audio.drop();
          return false;
        }

        if (b.owner === 'PLAYER') {
          // Kena musuh
          const eIdx = enemies.findIndex(
            (e) => b.x >= e.x && b.x < e.x + 3 && b.y >= e.y && b.y < e.y + 3
          );
          if (eIdx !== -1) {
            enemies.splice(eIdx, 1);
            kills++;
            engine.addScore(150);
            audio.clear();
            if (kills % 6 === 0 && !boss) spawnBoss();
            return false;
          }

          // Kena Bos
          if (boss && b.x >= boss.x && b.x < boss.x + 4 && b.y >= boss.y && b.y < boss.y + 3) {
            boss.hp--;
            audio.drop();
            if (boss.hp <= 0) {
              boss = null;
              engine.addScore(1000);
              audio.clear();
            }
            return false;
          }
        } else {
          // Peluru musuh kena player
          if (b.x >= player.x && b.x < player.x + 3 && b.y >= player.y && b.y < player.y + 3) {
            hitPlayer();
            return false;
          }
        }
        return true;
      });
    }

    // AI Musuh bergerak setiap 3 tick
    if (tickCount % 3 === 0) {
      if (!boss && Math.random() < 0.25) spawnEnemy();

      enemies.forEach((e) => {
        if (Math.random() < 0.35) {
          const dirs = ['DOWN', 'LEFT', 'RIGHT', 'UP'];
          e.dir = dirs[Math.floor(Math.random() * dirs.length)];
        }
        const nx = e.x + (e.dir === 'LEFT' ? -1 : e.dir === 'RIGHT' ? 1 : 0);
        const ny = e.y + (e.dir === 'UP' ? -1 : e.dir === 'DOWN' ? 1 : 0);
        if (!tankHitsWall(nx, ny)) {
          e.x = nx;
          e.y = ny;
        }
        if (Math.random() < 0.35) fireBullet(e.x, e.y, e.dir, 'ENEMY');
      });

      if (boss) {
        boss.x += boss.dir;
        if (boss.x <= 0 || boss.x >= 6) boss.dir *= -1;
        if (Math.random() < 0.6) fireBullet(boss.x, boss.y, 'DOWN', 'ENEMY');
      }
    }

    draw();
  }

  function startLoop() {
    timer = setInterval(tick, Math.max(90, 240 - speed * 14));
  }

  function destroy() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      initArena();
      renderLives();
      draw();
      startLoop();
    },
    pause: destroy,
    resume: startLoop,
    destroy,
    onInput(btn) {
      if (btn === 'ROTATE') {
        fireBullet(player.x, player.y, player.dir, 'PLAYER');
        draw();
        return;
      }
      if (['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(btn)) {
        if (player.dir !== btn) {
          player.dir = btn;
          audio.move();
        } else {
          const nx = player.x + (btn === 'LEFT' ? -1 : btn === 'RIGHT' ? 1 : 0);
          const ny = player.y + (btn === 'UP' ? -1 : btn === 'DOWN' ? 1 : 0);
          if (!tankHitsWall(nx, ny)) {
            player.x = nx;
            player.y = ny;
            audio.move();
          }
        }
        draw();
      }
    }
  };
}
