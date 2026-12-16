window.SUP_GAMES['mario'] = (() => {
  const GRAVITY = 560;
  const TILE = 16;

  // Legend Peta:
  // 'G' = Tanah (Ground), 'B' = Bata (Brick), '?' = Blok Koin, 'E' = Blok Kosong,
  // 'P' = Pipa Hijau, 'C' = Koin Melayang, 'F' = Tiang Bendera Finis
  const STAGES = [
    {
      sky: '#5c94fc',
      groundTop: '#00a800',
      groundFill: '#c84c0c',
      map: [
        '                                                                                ',
        '                                                                                ',
        '                                                                                ',
        '                                                                                ',
        '                                                                                ',
        '                   ?   B?B                     C C C                            ',
        '                                              BBBBBBB           ?               ',
        '                                                                                ',
        '             ?              PP                                      F           ',
        '                            PP          PP                   BB    FFF          ',
        '                     PP     PP          PP                  BBB     F           ',
        '                     PP     PP          PP                 BBBB     F           ',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG  GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG  GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG  GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG'
      ],
      enemies: [
        { x: 18 * 16, y: 11 * 16, dir: -1 },
        { x: 31 * 16, y: 11 * 16, dir: -1 },
        { x: 46 * 16, y: 11 * 16, dir: -1 },
        { x: 55 * 16, y: 11 * 16, dir: -1 }
      ]
    },
    {
      sky: '#10142c',
      groundTop: '#3cbcfc',
      groundFill: '#1c3c88',
      map: [
        '                                                                                          ',
        '                                                                                          ',
        '                                                                                          ',
        '                                                                                          ',
        '                                       C C C                                              ',
        '                  B?B                 BBBBBBB               ?                             ',
        '                                                                     C C                  ',
        '           ?               PP                       PP              BBBBB          F      ',
        '                           PP                       PP                            FFF     ',
        '                   PP      PP        BBBB           PP             BBBB            F      ',
        '                   PP      PP                       PP            BBBBB            F      ',
        '                   PP      PP                       PP           BBBBBB            F      ',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG  GGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG  GGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG  GGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG'
      ],
      enemies: [
        { x: 15 * 16, y: 11 * 16, dir: -1 },
        { x: 24 * 16, y: 11 * 16, dir: -1 },
        { x: 38 * 16, y: 11 * 16, dir: -1 },
        { x: 58 * 16, y: 11 * 16, dir: -1 },
        { x: 64 * 16, y: 11 * 16, dir: -1 }
      ]
    }
  ];

  let stageIndex = 0;
  let grid = [];
  let enemies = [];
  let popCoins = [];
  let cameraX = 0;

  let mario = {
    x: 32,
    y: 160,
    w: 12,
    h: 15,
    vx: 0,
    vy: 0,
    onGround: false,
    facing: 1,
    walkFrame: 0
  };

  let score = 0;
  let coins = 0;
  let lives = 3;
  let gameOver = false;
  let gameWin = false;
  let paused = false;

  function loadStage(idx) {
    const template = STAGES[idx % STAGES.length];
    grid = template.map.map(row => row.split(''));
    enemies = template.enemies.map(e => ({
      x: e.x,
      y: e.y,
      w: 14,
      h: 14,
      vx: e.dir * 38,
      vy: 0,
      alive: true
    }));
    popCoins = [];
    cameraX = 0;
    mario.x = 32;
    mario.y = 160;
    mario.vx = 0;
    mario.vy = 0;
    mario.onGround = false;
    mario.facing = 1;
  }

  function resetGame() {
    stageIndex = 0;
    score = 0;
    coins = 0;
    lives = 3;
    gameOver = false;
    gameWin = false;
    paused = false;
    loadStage(0);
  }

  function init() {
    resetGame();
  }

  function isSolidTile(ch) {
    return ch === 'G' || ch === 'B' || ch === '?' || ch === 'E' || ch === 'P';
  }

  function getTile(tx, ty) {
    if (ty < 0 || ty >= grid.length || tx < 0 || tx >= grid[0].length) return ' ';
    return grid[ty][tx];
  }

  function checkCollision(rect) {
    const left = Math.floor(rect.x / TILE);
    const right = Math.floor((rect.x + rect.w - 0.1) / TILE);
    const top = Math.floor(rect.y / TILE);
    const bottom = Math.floor((rect.y + rect.h - 0.1) / TILE);

    for (let ty = top; ty <= bottom; ty++) {
      for (let tx = left; tx <= right; tx++) {
        if (isSolidTile(getTile(tx, ty))) {
          return { tx, ty, tile: getTile(tx, ty) };
        }
      }
    }
    return null;
  }

  function spawnPopCoin(tx, ty) {
    popCoins.push({
      x: tx * TILE + 4,
      y: ty * TILE - 10,
      vy: -130,
      life: 0.45
    });
  }

  function killMario(controls) {
    lives--;
    controls.beep(160, 0.3, 'sawtooth');
    if (lives <= 0) {
      gameOver = true;
    } else {
      loadStage(stageIndex);
    }
  }

  function update(dt, controls) {
    if (gameOver || gameWin) {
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

    // Gerak Horizontal Mario
    const maxSpeed = controls.isPressed('B') ? 135 : 95;
    if (controls.isPressed('LEFT')) {
      mario.vx = -maxSpeed;
      mario.facing = -1;
      mario.walkFrame += dt * 12;
    } else if (controls.isPressed('RIGHT')) {
      mario.vx = maxSpeed;
      mario.facing = 1;
      mario.walkFrame += dt * 12;
    } else {
      mario.vx = 0;
      mario.walkFrame = 0;
    }

    // Lompat
    if ((controls.justPressed('A') || controls.justPressed('UP')) && mario.onGround) {
      mario.vy = -255;
      mario.onGround = false;
      controls.beep(520, 0.08);
    }

    // Potong ketinggian lompat jika tombol dilepas cepat
    if (!controls.isPressed('A') && !controls.isPressed('UP') && mario.vy < -110) {
      mario.vy = -110;
    }

    // Terapkan Gerak X + Kolisi
    mario.x += mario.vx * dt;
    if (mario.x < 0) mario.x = 0;
    const hitX = checkCollision(mario);
    if (hitX) {
      if (mario.vx > 0) mario.x = hitX.tx * TILE - mario.w;
      else if (mario.vx < 0) mario.x = (hitX.tx + 1) * TILE;
    }

    // Terapkan Gravitasi & Gerak Y + Kolisi
    mario.vy += GRAVITY * dt;
    mario.y += mario.vy * dt;
    mario.onGround = false;

    const hitY = checkCollision(mario);
    if (hitY) {
      if (mario.vy > 0) {
        mario.y = hitY.ty * TILE - mario.h;
        mario.vy = 0;
        mario.onGround = true;
      } else if (mario.vy < 0) {
        mario.y = (hitY.ty + 1) * TILE;
        mario.vy = 0;

        // Sundul Blok '?' atau 'B' dari bawah
        if (hitY.tile === '?') {
          grid[hitY.ty][hitY.tx] = 'E';
          coins++;
          score += 100;
          spawnPopCoin(hitY.tx, hitY.ty);
          controls.beep(960, 0.09);
        } else if (hitY.tile === 'B') {
          controls.beep(240, 0.05);
        }
      }
    }

    // Jatuh ke Jurang
    if (mario.y > 245) {
      killMario(controls);
      return;
    }

    // Cek Koin Melayang & Bendera Finis
    const centerTx = Math.floor((mario.x + mario.w / 2) / TILE);
    const centerTy = Math.floor((mario.y + mario.h / 2) / TILE);
    const centerTile = getTile(centerTx, centerTy);

    if (centerTile === 'C') {
      grid[centerTy][centerTx] = ' ';
      coins++;
      score += 50;
      controls.beep(920, 0.07);
    } else if (centerTile === 'F') {
      score += 500;
      controls.beep(780, 0.1);
      setTimeout(() => controls.beep(1040, 0.2), 100);
      stageIndex++;
      if (stageIndex >= STAGES.length) {
        gameWin = true;
      } else {
        loadStage(stageIndex);
      }
      return;
    }

    // Update Animasi Pop Coin
    for (let i = popCoins.length - 1; i >= 0; i--) {
      popCoins[i].y += popCoins[i].vy * dt;
      popCoins[i].vy += 380 * dt;
      popCoins[i].life -= dt;
      if (popCoins[i].life <= 0) popCoins.splice(i, 1);
    }

    // Update Musuh (Goomba)
    for (const e of enemies) {
      if (!e.alive) continue;
      // Aktifkan musuh saat dekat layar
      if (Math.abs(e.x - mario.x) > 280) continue;

      e.x += e.vx * dt;
      const eHitX = checkCollision(e);
      if (eHitX || e.x <= 0) {
        e.vx *= -1;
        e.x += e.vx * dt;
      }

      e.vy += GRAVITY * dt;
      e.y += e.vy * dt;
      const eHitY = checkCollision(e);
      if (eHitY && e.vy > 0) {
        e.y = eHitY.ty * TILE - e.h;
        e.vy = 0;
      }

      // Cek Interaksi Mario & Goomba
      if (
        mario.x < e.x + e.w &&
        mario.x + mario.w > e.x &&
        mario.y < e.y + e.h &&
        mario.y + mario.h > e.y
      ) {
        // Jika Mario menginjak dari atas
        if (mario.vy > 0 && mario.y + mario.h - e.y < 9) {
          e.alive = false;
          mario.vy = -170;
          score += 100;
          controls.beep(680, 0.08);
        } else {
          killMario(controls);
          return;
        }
      }
    }

    // Update Kamera Side-Scrolling
    const maxCam = grid[0].length * TILE - 320;
    cameraX = Math.max(cameraX, Math.min(maxCam, mario.x - 110));
  }

  function render(ctx) {
    const theme = STAGES[stageIndex % STAGES.length];
    ctx.fillStyle = theme.sky;
    ctx.fillRect(0, 0, 320, 240);

    // Awan Dekoratif Parallax
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 8; i++) {
      const cx = ((i * 150 - cameraX * 0.35) % 1200 + 1200) % 1200 - 40;
      const cy = 36 + (i % 3) * 18;
      ctx.fillRect(cx, cy, 26, 8);
      ctx.fillRect(cx + 5, cy - 4, 16, 4);
    }

    ctx.save();
    ctx.translate(-Math.floor(cameraX), 0);

    // Render Tile Peta
    const startCol = Math.max(0, Math.floor(cameraX / TILE));
    const endCol = Math.min(grid[0].length - 1, startCol + 22);

    for (let ty = 0; ty < grid.length; ty++) {
      for (let tx = startCol; tx <= endCol; tx++) {
        const ch = grid[ty][tx];
        const px = tx * TILE;
        const py = ty * TILE;

        if (ch === 'G') {
          ctx.fillStyle = theme.groundFill;
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = theme.groundTop;
          ctx.fillRect(px, py, TILE, 4);
        } else if (ch === 'B') {
          ctx.fillStyle = '#b83c08';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
          ctx.beginPath();
          ctx.moveTo(px, py + 8);
          ctx.lineTo(px + TILE, py + 8);
          ctx.stroke();
        } else if (ch === '?') {
          ctx.fillStyle = '#ffaa00';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = '#7a3b00';
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
          ctx.fillStyle = '#ffffff';
          ctx.font = '9px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('?', px + 8, py + 13);
        } else if (ch === 'E') {
          ctx.fillStyle = '#7c5c44';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = '#2b1d12';
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
        } else if (ch === 'P') {
          ctx.fillStyle = '#00b800';
          ctx.fillRect(px + 1, py, TILE - 2, TILE);
          ctx.fillStyle = '#58f858';
          ctx.fillRect(px + 3, py, 3, TILE);
        } else if (ch === 'C') {
          ctx.fillStyle = '#ffde00';
          ctx.fillRect(px + 5, py + 3, 6, 10);
        } else if (ch === 'F') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px + 7, py, 2, TILE);
          if (ty === 8) {
            ctx.fillStyle = '#ff2222';
            ctx.fillRect(px - 6, py + 2, 13, 9);
          }
        }
      }
    }

    // Pop Coins
    for (const pc of popCoins) {
      ctx.fillStyle = '#ffde00';
      ctx.fillRect(pc.x, pc.y, 7, 10);
    }

    // Musuh (Goomba)
    for (const e of enemies) {
      if (!e.alive) continue;
      ctx.fillStyle = '#a83800';
      ctx.fillRect(e.x, e.y + 2, e.w, e.h - 4);
      ctx.fillRect(e.x + 2, e.y, e.w - 4, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(e.x + 3, e.y + 4, 2, 3);
      ctx.fillRect(e.x + 9, e.y + 4, 2, 3);
      ctx.fillStyle = '#000000';
      ctx.fillRect(e.x + 2, e.y + e.h - 2, 4, 2);
      ctx.fillRect(e.x + 8, e.y + e.h - 2, 4, 2);
    }

    // Karakter Mario
    ctx.fillStyle = '#e62429'; // Topi & Baju Merah
    ctx.fillRect(mario.x + 1, mario.y, 10, 3);
    ctx.fillRect(mario.x + 2, mario.y + 7, 8, 5);
    ctx.fillStyle = '#ffcc99'; // Wajah
    ctx.fillRect(mario.x + 2, mario.y + 3, 8, 4);
    ctx.fillStyle = '#1e40ff'; // Celana Biru
    ctx.fillRect(mario.x + 2, mario.y + 11, 8, 4);

    ctx.restore();

    // HUD Atas
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, 320, 20);
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(`MARIO:${score}`, 8, 13);
    ctx.fillStyle = '#ffde00';
    ctx.textAlign = 'center';
    ctx.fillText(`COIN:${coins}`, 168, 13);
    ctx.fillStyle = '#ff6666';
    ctx.textAlign = 'right';
    ctx.fillText(`♥x${lives}`, 312, 13);

    if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(90, 105, 140, 30);
      ctx.fillStyle = '#ffde00';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', 160, 124);
    }

    if (gameOver || gameWin) {
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillRect(35, 80, 250, 75);
      ctx.strokeStyle = gameWin ? '#00e640' : '#ff3333';
      ctx.strokeRect(35, 80, 250, 75);
      ctx.textAlign = 'center';
      ctx.fillStyle = gameWin ? '#00e640' : '#ff4444';
      ctx.font = '11px "Press Start 2P", monospace';
      ctx.fillText(gameWin ? 'COURSE CLEAR!' : 'GAME OVER', 160, 108);
      ctx.fillStyle = '#ffffff';
      ctx.font = '7px "Press Start 2P", monospace';
      ctx.fillText('PRESS START / A', 160, 134);
    }
  }

  return { init, update, render };
})();
