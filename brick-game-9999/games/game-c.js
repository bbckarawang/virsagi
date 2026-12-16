// games/game-c.js - C: Car Racing
export function createGame(engine, config) {
  const { speed, level, audio } = config;
  const LANES = [2, 5]; // Lajur kiri (x=2..4) dan kanan (x=5..7)
  if (level >= 5) LANES.splice(0, 2, 1, 4, 7); // Mode 3 lajur di level tinggi!

  const CAR_SPRITE = [
    [0, 1, 0],
    [1, 1, 1],
    [0, 1, 0],
    [1, 0, 1]
  ];

  let laneIdx = 0;
  let enemies = [];
  let roadOffset = 0;
  let spawnGap = 0;
  let timer = null;

  function drawCar(x, y) {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        if (CAR_SPRITE[r][c]) engine.setPixel(x + c, y + r, true);
      }
    }
  }

  function draw() {
    engine.clearMain();

    // Garis pembatas jalan animasi di kolom 0 dan 9
    for (let y = 0; y < 20; y++) {
      if ((y + roadOffset) % 4 !== 0) {
        engine.setPixel(0, y, true);
        engine.setPixel(9, y, true);
      }
    }

    // Mobil pemain
    drawCar(LANES[laneIdx], 15);

    // Mobil lawan
    enemies.forEach((e) => drawCar(LANES[e.lane], e.y));
  }

  function tick() {
    roadOffset = (roadOffset + 1) % 4;
    spawnGap++;

    const minGap = Math.max(7, 11 - Math.floor(level / 2));
    if (spawnGap >= minGap) {
      spawnGap = 0;
      const randomLane = Math.floor(Math.random() * LANES.length);
      enemies.push({ lane: randomLane, y: -4 });
    }

    enemies.forEach((e) => e.y++);

    // Cek tabrakan & skor menyalip
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.lane === laneIdx && e.y + 3 >= 15 && e.y <= 18) {
        destroy();
        engine.triggerGameOver();
        return;
      }
      if (e.y >= 20) {
        enemies.splice(i, 1);
        engine.addScore(50);
        audio.move();
      }
    }

    draw();
  }

  function startLoop() {
    timer = setInterval(tick, Math.max(55, 175 - speed * 12));
  }

  function destroy() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      engine.renderNext(CAR_SPRITE);
      draw();
      startLoop();
    },
    pause: destroy,
    resume: startLoop,
    destroy,
    onInput(btn) {
      if (btn === 'LEFT' && laneIdx > 0) {
        laneIdx--;
        audio.rotate();
        draw();
      } else if (btn === 'RIGHT' && laneIdx < LANES.length - 1) {
        laneIdx++;
        audio.rotate();
        draw();
      } else if (btn === 'UP' || btn === 'ROTATE') {
        tick(); // Akselerasi / Turbo
      }
    }
  };
}