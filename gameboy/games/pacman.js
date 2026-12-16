window.SUP_GAMES['pacman'] = (() => {
  const TILE = 14;
  const OFFSET_X = 27;
  const OFFSET_Y = 24;

  // 1 = Dinding, 0 = Titik (Dot), 2 = Power Pellet, 3 = Kosong
  const BASE_MAP = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,2,1],
    [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,0,1],
    [1,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,1,1,1,0,1,1,1,3,1,3,1,1,1,0,1,1,1,1],
    [3,3,3,1,0,1,3,3,3,3,3,3,3,1,0,1,3,3,3],
    [1,1,1,1,0,1,3,1,1,3,1,1,3,1,0,1,1,1,1],
    [3,3,3,3,0,3,3,1,3,3,3,1,3,3,0,3,3,3,3],
    [1,1,1,1,0,1,3,1,1,1,1,1,3,1,0,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
    [1,2,0,1,0,0,0,0,0,3,0,0,0,0,0,1,0,2,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
  ];

  const ROWS = BASE_MAP.length;
  const COLS = BASE_MAP[0].length;

  let map = [];
  let pac = { x: 9, y: 13, dir: { x: 0, y: 0 }, nextDir: { x: 0, y: 0 }, mouth: 0 };
  let ghosts = [];
  let score = 0;
  let lives = 3;
  let frightTimer = 0;
  let moveTimer = 0;
  let ghostTimer = 0;
  let gameOver = false;
  let paused = false;

  function cloneMap() {
    map = BASE_MAP.map(row => [...row]);
  }

  function resetPositions() {
    pac = { x: 9, y: 13, dir: { x: 0, y: 0 }, nextDir: { x: 0, y: 0 }, mouth: 0 };
    ghosts = [
      { x: 9, y: 7, dir: { x: 1, y: 0 }, color: '#ff3333' },
      { x: 8, y: 9, dir: { x: -1, y: 0 }, color: '#ff88cc' },
      { x: 10, y: 9, dir: { x: 1, y: 0 }, color: '#00f0f0' }
    ];
    frightTimer = 0;
  }

  function resetGame() {
    score = 0;
    lives = 3;
    gameOver = false;
    paused = false;
    cloneMap();
    resetPositions();
  }

  function init() {
    resetGame();
  }

  function isWalkable(tx, ty) {
    if (ty < 0 || ty >= ROWS) return false;
    const wx = (tx + COLS) % COLS;
    return map[ty][wx] !== 1;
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

    if (controls.isPressed('UP')) pac.nextDir = { x: 0, y: -1 };
    if (controls.isPressed('DOWN')) pac.nextDir = { x: 0, y: 1 };
    if (controls.isPressed('LEFT')) pac.nextDir = { x: -1, y: 0 };
    if (controls.isPressed('RIGHT')) pac.nextDir = { x: 1, y: 0 };

    if (frightTimer > 0) frightTimer = Math.max(0, frightTimer - dt);
    pac.mouth += dt * 10;

    // Gerak Pac-Man
    moveTimer += dt;
    if (moveTimer >= 0.14) {
      moveTimer = 0;

      if ((pac.nextDir.x !== 0 || pac.nextDir.y !== 0) && isWalkable(pac.x + pac.nextDir.x, pac.y + pac.nextDir.y)) {
        pac.dir = { ...pac.nextDir };
      }

      if (isWalkable(pac.x + pac.dir.x, pac.y + pac.dir.y)) {
        pac.x = (pac.x + pac.dir.x + COLS) % COLS;
        pac.y += pac.dir.y;
      }

      // Makan Dot / Pellet
      const cell = map[pac.y][pac.x];
      if (cell === 0) {
        map[pac.y][pac.x] = 3;
        score += 10;
        controls.beep(640, 0.025);
      } else if (cell === 2) {
        map[pac.y][pac.x] = 3;
        score += 50;
        frightTimer = 7.0;
        controls.beep(920, 0.12);
      }

      // Cek Menang Stage (Semua Dot Habis)
      const dotsLeft = map.some(row => row.some(c => c === 0 || c === 2));
      if (!dotsLeft) {
        controls.beep(1040, 0.2);
        cloneMap();
        resetPositions();
        return;
      }
    }

    // Gerak Hantu
    ghostTimer += dt;
    const gSpeed = frightTimer > 0 ? 0.24 : 0.17;
    if (ghostTimer >= gSpeed) {
      ghostTimer = 0;
      const dirs = [
        { x: 1, y: 0 },
        { x: -1, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: -1 }
      ];

      for (const g of ghosts) {
        const valid = dirs.filter(d => {
          const isReverse = d.x === -g.dir.x && d.y === -g.dir.y;
          return !isReverse && isWalkable(g.x + d.x, g.y + d.y);
        });

        const options = valid.length > 0 ? valid : dirs.filter(d => isWalkable(g.x + d.x, g.y + d.y));
        if (options.length > 0) {
          // Pilih arah mendekati/menjauhi Pac-Man dengan sedikit variasi acak
          options.sort((a, b) => {
            const da = Math.hypot((g.x + a.x) - pac.x, (g.y + a.y) - pac.y);
            const db = Math.hypot((g.x + b.x) - pac.x, (g.y + b.y) - pac.y);
            return frightTimer > 0 ? db - da : da - db;
          });
          g.dir = Math.random() < 0.75 ? options[0] : options[Math.floor(Math.random() * options.length)];
          g.x = (g.x + g.dir.x + COLS) % COLS;
          g.y += g.dir.y;
        }
      }
    }

    // Cek Tabrakan Pac-Man & Hantu
    for (const g of ghosts) {
      if (g.x === pac.x && g.y === pac.y) {
        if (frightTimer > 0) {
          score += 200;
          g.x = 9;
          g.y = 9;
          controls.beep(980, 0.1);
        } else {
          lives--;
          controls.beep(150, 0.3, 'sawtooth');
          if (lives <= 0) {
            gameOver = true;
          } else {
            resetPositions();
          }
          return;
        }
      }
    }
  }

  function render(ctx) {
    ctx.fillStyle = '#05050a';
    ctx.fillRect(0, 0, 320, 240);

    // Top HUD
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffde00';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE:${score}`, 10, 15);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff5555';
    ctx.fillText(`♥x${lives}`, 310, 15);

    // Gambar Labirin & Titik
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const px = OFFSET_X + c * TILE;
        const py = OFFSET_Y + r * TILE;
        const cell = map[r][c];

        if (cell === 1) {
          ctx.fillStyle = '#1b3bff';
          ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
        } else if (cell === 0) {
          ctx.fillStyle = '#ffb897';
          ctx.fillRect(px + 6, py + 6, 2, 2);
        } else if (cell === 2) {
          ctx.fillStyle = '#ffde00';
          ctx.beginPath();
          ctx.arc(px + TILE / 2, py + TILE / 2, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Gambar Hantu
    for (const g of ghosts) {
      const gx = OFFSET_X + g.x * TILE + 2;
      const gy = OFFSET_Y + g.y * TILE + 2;
      ctx.fillStyle = frightTimer > 0 ? '#2b5cff' : g.color;
      ctx.fillRect(gx, gy + 2, TILE - 4, TILE - 4);
      ctx.fillRect(gx + 2, gy, TILE - 8, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx + 2, gy + 3, 2, 2);
      ctx.fillRect(gx + 6, gy + 3, 2, 2);
    }

    // Gambar Pac-Man
    const cx = OFFSET_X + pac.x * TILE + TILE / 2;
    const cy = OFFSET_Y + pac.y * TILE + TILE / 2;
    const chomp = Math.abs(Math.sin(pac.mouth)) * 0.35;
    let baseAngle = 0;
    if (pac.dir.x === -1) baseAngle = Math.PI;
    else if (pac.dir.y === -1) baseAngle = -Math.PI / 2;
    else if (pac.dir.y === 1) baseAngle = Math.PI / 2;

    ctx.fillStyle = '#ffde00';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 5.5, baseAngle + chomp, baseAngle + Math.PI * 2 - chomp);
    ctx.closePath();
    ctx.fill();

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
