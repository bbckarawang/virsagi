window.SUP_GAMES['mario'] = (() => {
  const GRAVITY = 520;
  const TILE = 16;

  // Legend Peta:
  // 'G' = Tanah, 'B' = Bata, '?' = Blok Koin, 'E' = Blok Kosong,
  // 'L'/'R' = Pipa Kiri/Kanan, 'T'/'U' = Bibir Atas Pipa Kiri/Kanan,
  // 'C' = Koin Melayang, 'S' = Blok Tangga Batu, 'F' = Tiang Bendera Finis
  const STAGES = [
    {
      sky: '#5c94fc',
      groundTop: '#00a800',
      groundFill: '#c84c0c',
      groundDark: '#7c2400',
      map: [
        '                                                                                     ',
        '                                                                                     ',
        '                                                                                     ',
        '                                                                                     ',
        '                                                                                     ',
        '                    ?   B?B                     C C C                                ',
        '                                               BBBBBBB           ?                   ',
        '                                                                                     ',
        '             ?               TU                                         F            ',
        '                     TU      LR          TU                   SS        F            ',
        '                     LR      LR          LR                  SSS        F            ',
        '                     LR      LR          LR                 SSSS        F            ',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG'
      ],
      enemies: [
        { x: 17 * 16, y: 11 * 16, dir: -1 },
        { x: 31 * 16, y: 11 * 16, dir: -1 },
        { x: 47 * 16, y: 11 * 16, dir: -1 },
        { x: 56 * 16, y: 11 * 16, dir: -1 }
      ]
    },
    {
      sky: '#0c1024',
      groundTop: '#3cbcfc',
      groundFill: '#1c3c88',
      groundDark: '#0c1c48',
      map: [
        '                                                                                           ',
        '                                                                                           ',
        '                                                                                           ',
        '                                                                                           ',
        '                                        C C C                                              ',
        '                   B?B                 BBBBBBB               ?                             ',
        '                                                                      C C                  ',
        '            ?               TU                       TU              BBBBB          F      ',
        '                    TU      LR                       LR                             F      ',
        '                    LR      LR        BBBB           LR             SSSS            F      ',
        '                    LR      LR                       LR            SSSSS            F      ',
        '                    LR      LR                       LR           SSSSSS            F      ',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG'
      ],
      enemies: [
        { x: 15 * 16, y: 11 * 16, dir: -1 },
        { x: 24 * 16, y: 11 * 16, dir: -1 },
        { x: 39 * 16, y: 11 * 16, dir: -1 },
        { x: 59 * 16, y: 11 * 16, dir: -1 },
        { x: 65 * 16, y: 11 * 16, dir: -1 }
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
    h: 16,
    vx: 0,
    vy: 0,
    onGround: false,
    coyoteTimer: 0,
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
    grid = template.map(row => row.split(''));
    enemies = template.enemies.map(e => ({
      x: e.x,
      y: e.y,
      w: 14,
      h: 14,
      vx: e.dir * 36,
      vy: 0,
      alive: true,
      anim: 0
    }));
    popCoins = [];
    cameraX = 0;
    mario.x = 32;
    mario.y = 160;
    mario.vx = 0;
    mario.vy = 0;
    mario.onGround = false;
    mario.coyoteTimer = 0;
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
    return (
      ch === 'G' ||
      ch === 'B' ||
      ch === '?' ||
      ch === 'E' ||
      ch === 'L' ||
      ch === 'R' ||
      ch === 'T' ||
      ch === 'U' ||
      ch === 'S'
    );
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
      x: tx * TILE + 5,
      y: ty * TILE - 10,
      vy: -150,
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

    // Gerak Horizontal Mario dengan akselerasi halus
    const maxSpeed = controls.isPressed('B') ? 140 : 100;
    if (controls.isPressed('LEFT')) {
      mario.vx = -maxSpeed;
      mario.facing = -1;
      mario.walkFrame += dt * 14;
    } else if (controls.isPressed('RIGHT')) {
      mario.vx = maxSpeed;
      mario.facing = 1;
      mario.walkFrame += dt * 14;
    } else {
      mario.vx = 0;
      mario.walkFrame = 0;
    }

    // Coyote time (memudahkan lompat di tepi platform)
    if (mario.onGround) {
      mario.coyoteTimer = 0.09;
    } else {
      mario.coyoteTimer = Math.max(0, mario.coyoteTimer - dt);
    }

    // Lompat tinggi ala NES (sanggup melewati pipa 4-5 blok)
    if ((controls.justPressed('A') || controls.justPressed('UP')) && mario.coyoteTimer > 0) {
      mario.vy = -315;
      mario.onGround = false;
      mario.coyoteTimer = 0;
      controls.beep(540, 0.09);
    }

    // Variable jump height (tekan singkat = lompat pendek, tahan = lompat tinggi)
    if (!controls.isPressed('A') && !controls.isPressed('UP') && mario.vy < -130) {
      mario.vy = -130;
    }

    // Terapkan Gerak X + Kolisi
    mario.x += mario.vx * dt;
    if (mario.x < cameraX) mario.x = cameraX; // Tidak bisa mundur keluar kamera kiri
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

    // Cek Koin Melayang & Tiang Bendera Finis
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
      popCoins[i].vy += 420 * dt;
      popCoins[i].life -= dt;
      if (popCoins[i].life <= 0) popCoins.splice(i, 1);
    }

    // Update Musuh (Goomba)
    for (const e of enemies) {
      if (!e.alive) continue;
      if (Math.abs(e.x - mario.x) > 300) continue;

      e.anim += dt * 8;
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
        mario.x + 2 < e.x + e.w &&
        mario.x + mario.w - 2 > e.x &&
        mario.y < e.y + e.h &&
        mario.y + mario.h > e.y
      ) {
        if (mario.vy > 0 && mario.y + mario.h - e.y < 10) {
          e.alive = false;
          mario.vy = -195;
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

  function drawMarioSprite(ctx) {
    const x = Math.floor(mario.x);
    const y = Math.floor(mario.y);
    const f = mario.facing;
    const isMoving = Math.abs(mario.vx) > 0 && mario.onGround;
    const step = isMoving ? Math.floor(mario.walkFrame) % 2 : 0;

    // Topi Merah
    ctx.fillStyle = '#e62429';
    ctx.fillRect(x + 2, y, 8, 2);
    ctx.fillRect(f === 1 ? x + 2 : x, y + 2, 10, 2);

    // Wajah & Rambut
    ctx.fillStyle = '#ffcc99';
    ctx.fillRect(x + 2, y + 4, 8, 4);
    ctx.fillStyle = '#6b3300';
    ctx.fillRect(f === 1 ? x + 2 : x + 8, y + 4, 2, 3); // Rambut samping
    ctx.fillStyle = '#000000';
    ctx.fillRect(f === 1 ? x + 7 : x + 3, y + 4, 1, 2); // Mata

    // Baju Merah & Overalls Biru
    ctx.fillStyle = '#e62429';
    ctx.fillRect(x + 1, y + 8, 10, 4);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(x + 3, y + 8, 6, 5);
    ctx.fillStyle = '#ffde00'; // Kancing kuning
    ctx.fillRect(x + 4, y + 9, 1, 1);
    ctx.fillRect(x + 7, y + 9, 1, 1);

    // Kaki & Sepatu Cokelat
    ctx.fillStyle = '#6b3300';
    if (!mario.onGround) {
      // Pose Melompat
      ctx.fillRect(x + 1, y + 13, 4, 3);
      ctx.fillRect(x + 7, y + 12, 4, 3);
    } else if (step === 1) {
      // Pose Berlari
      ctx.fillRect(x + 1, y + 13, 4, 3);
      ctx.fillRect(x + 8, y + 13, 4, 3);
    } else {
      // Pose Berdiri
      ctx.fillRect(x + 2, y + 13, 3, 3);
      ctx.fillRect(x + 7, y + 13, 3, 3);
    }
  }

  function render(ctx) {
    const theme = STAGES[stageIndex % STAGES.length];
    ctx.fillStyle = theme.sky;
    ctx.fillRect(0, 0, 320, 240);

    // Bukit Latar & Awan Parallax
    for (let i = 0; i < 8; i++) {
      const hillX = ((i * 220 - cameraX * 0.45) % 1600 + 1600) % 1600 - 60;
      ctx.fillStyle = stageIndex % 2 === 0 ? '#009000' : '#16285c';
      ctx.beginPath();
      ctx.moveTo(hillX, 192);
      ctx.lineTo(hillX + 35, 152);
      ctx.lineTo(hillX + 70, 192);
      ctx.fill();

      const cloudX = ((i * 165 - cameraX * 0.3) % 1300 + 1300) % 1300 - 40;
      const cloudY = 34 + (i % 3) * 18;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(cloudX + 4, cloudY - 4, 18, 5);
      ctx.fillRect(cloudX, cloudY, 26, 7);
    }

    ctx.save();
    ctx.translate(-Math.floor(cameraX), 0);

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
          // Tekstur batu tanah NES
          ctx.fillStyle = theme.groundDark;
          ctx.fillRect(px, py + 7, TILE, 1);
          ctx.fillRect(px + 7, py, 1, 7);
          ctx.fillRect(px + 15, py + 8, 1, 8);
          // Rumput hijau hanya pada lapisan permukaan atas (ty === 12)
          if (ty === 12) {
            ctx.fillStyle = theme.groundTop;
            ctx.fillRect(px, py, TILE, 4);
            ctx.fillStyle = '#000000';
            ctx.fillRect(px, py + 4, TILE, 1);
          }
        } else if (ch === 'B') {
          ctx.fillStyle = '#c84c0c';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#fc9838';
          ctx.fillRect(px, py, TILE, 1);
          ctx.fillStyle = '#000000';
          ctx.fillRect(px, py + 7, TILE, 1);
          ctx.fillRect(px, py + 15, TILE, 1);
          ctx.fillRect(px + 7, py, 1, 7);
          ctx.fillRect(px + 15, py + 8, 1, 7);
        } else if (ch === '?') {
          ctx.fillStyle = '#fc9838';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
          ctx.fillStyle = '#7c2400';
          ctx.fillRect(px + 2, py + 2, 1, 1);
          ctx.fillRect(px + 13, py + 2, 1, 1);
          ctx.fillRect(px + 2, py + 13, 1, 1);
          ctx.fillRect(px + 13, py + 13, 1, 1);
          ctx.fillStyle = '#ffffff';
          ctx.font = '9px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('?', px + 8, py + 13);
        } else if (ch === 'E') {
          ctx.fillStyle = '#8c6239';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = '#000000';
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
        } else if (ch === 'S') {
          ctx.fillStyle = '#b84818';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#fc9838';
          ctx.fillRect(px + 1, py + 1, TILE - 2, 2);
          ctx.strokeStyle = '#000000';
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
        } else if (ch === 'T') {
          // Bibir Pipa Atas Kiri
          ctx.fillStyle = '#00a800';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#80d010';
          ctx.fillRect(px + 3, py + 1, 4, TILE - 2);
          ctx.fillStyle = '#000000';
          ctx.fillRect(px, py, TILE, 1);
          ctx.fillRect(px, py + TILE - 1, TILE, 1);
          ctx.fillRect(px, py, 1, TILE);
        } else if (ch === 'U') {
          // Bibir Pipa Atas Kanan
          ctx.fillStyle = '#00a800';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#005800';
          ctx.fillRect(px + 10, py + 1, 5, TILE - 2);
          ctx.fillStyle = '#000000';
          ctx.fillRect(px, py, TILE, 1);
          ctx.fillRect(px, py + TILE - 1, TILE, 1);
          ctx.fillRect(px + TILE - 1, py, 1, TILE);
        } else if (ch === 'L') {
          // Badan Pipa Kiri
          ctx.fillStyle = '#00a800';
          ctx.fillRect(px + 2, py, TILE - 2, TILE);
          ctx.fillStyle = '#80d010';
          ctx.fillRect(px + 4, py, 4, TILE);
          ctx.fillStyle = '#000000';
          ctx.fillRect(px + 2, py, 1, TILE);
        } else if (ch === 'R') {
          // Badan Pipa Kanan
          ctx.fillStyle = '#00a800';
          ctx.fillRect(px, py, TILE - 2, TILE);
          ctx.fillStyle = '#005800';
          ctx.fillRect(px + 9, py, 5, TILE);
          ctx.fillStyle = '#000000';
          ctx.fillRect(px + TILE - 3, py, 1, TILE);
        } else if (ch === 'C') {
          // Koin Bulat Berkilau
          ctx.fillStyle = '#ffde00';
          ctx.fillRect(px + 5, py + 2, 6, 12);
          ctx.fillRect(px + 4, py + 4, 8, 8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px + 6, py + 4, 2, 6);
        } else if (ch === 'F') {
          // Tiang & Bendera Finis
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px + 7, py, 2, TILE);
          if (ty === 8) {
            ctx.fillStyle = '#00e640';
            ctx.beginPath();
            ctx.arc(px + 8, py, 4, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#e62429';
            ctx.beginPath();
            ctx.moveTo(px + 7, py + 3);
            ctx.lineTo(px - 10, py + 9);
            ctx.lineTo(px + 7, py + 15);
            ctx.fill();
          }
        }
      }
    }

    // Pop Coins
    for (const pc of popCoins) {
      ctx.fillStyle = '#ffde00';
      ctx.fillRect(pc.x, pc.y, 6, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(pc.x + 1, pc.y + 2, 2, 5);
    }

    // Musuh (Goomba Klasik)
    for (const e of enemies) {
      if (!e.alive) continue;
      const step = Math.floor(e.anim) % 2;
      ctx.fillStyle = '#b83800';
      ctx.fillRect(e.x + 2, e.y, e.w - 4, 3);
      ctx.fillRect(e.x, e.y + 3, e.w, 6);
      ctx.fillStyle = '#ffcc99';
      ctx.fillRect(e.x + 3, e.y + 9, e.w - 6, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(e.x + 3, e.y + 4, 2, 3);
      ctx.fillRect(e.x + 9, e.y + 4, 2, 3);
      ctx.fillStyle = '#000000';
      ctx.fillRect(e.x + 4, e.y + 5, 1, 2);
      ctx.fillRect(e.x + 9, e.y + 5, 1, 2);
      // Kaki bergantian
      ctx.fillRect(e.x + (step === 0 ? 1 : 3), e.y + 12, 4, 2);
      ctx.fillRect(e.x + (step === 0 ? 9 : 7), e.y + 12, 4, 2);
    }

    // Karakter Mario
    drawMarioSprite(ctx);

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
