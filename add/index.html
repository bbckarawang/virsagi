<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>VirSagi • Game Portal</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg-deep: #050711;
      --bg-card: rgba(15, 20, 40, 0.72);
      --accent-virgo: #38bdf8;
      --accent-sagi: #c084fc;
      --accent-gold: #f472b6;
      --text-main: #f8fafc;
      --text-muted: #94a3b8;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
    }

    body {
      font-family: 'Outfit', sans-serif;
      background: radial-gradient(circle at 50% 20%, #111633 0%, var(--bg-deep) 65%, #020308 100%);
      color: var(--text-main);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      overflow-x: hidden;
      position: relative;
    }

    /* Space Battle Canvas */
    #spaceBattle {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
    }

    .container {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: 440px;
      padding: 20px 20px 48px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    /* Top Bar with Back Button */
    .top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .back-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      text-decoration: none;
      color: #e2e8f0;
      background: rgba(15, 23, 42, 0.75);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.14);
      padding: 8px 14px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      transition: transform 0.2s, border-color 0.2s, background 0.2s;
    }

    .back-btn:hover {
      background: rgba(30, 41, 59, 0.9);
      border-color: rgba(56, 189, 248, 0.5);
    }

    .back-btn:active {
      transform: scale(0.95);
    }

    .badge {
      font-size: 11px;
      letter-spacing: 1.8px;
      text-transform: uppercase;
      padding: 6px 12px;
      border-radius: 999px;
      background: rgba(192, 132, 252, 0.14);
      border: 1px solid rgba(192, 132, 252, 0.32);
      color: #e9d5ff;
    }

    header {
      text-align: center;
      margin-top: 2px;
      margin-bottom: 4px;
    }

    h1 {
      font-size: 26px;
      font-weight: 700;
      background: linear-gradient(135deg, #ffffff 20%, var(--accent-virgo) 65%, var(--accent-sagi) 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      letter-spacing: -0.5px;
      text-shadow: 0 4px 24px rgba(56, 189, 248, 0.15);
    }

    header p {
      font-size: 13.5px;
      color: #cbd5e1;
      margin-top: 4px;
    }

    /* Main Hub Cards */
    .hub-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .hub-card {
      position: relative;
      background: var(--bg-card);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 22px;
      padding: 20px;
      display: flex;
      align-items: center;
      gap: 16px;
      text-decoration: none;
      color: inherit;
      cursor: pointer;
      transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s, box-shadow 0.25s;
      overflow: hidden;
      text-align: left;
      font-family: inherit;
    }

    .hub-card::before {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(120deg, transparent, rgba(255, 255, 255, 0.06), transparent);
      transform: translateX(-100%);
      transition: transform 0.6s ease;
    }

    .hub-card:hover::before,
    .hub-card:active::before {
      transform: translateX(100%);
    }

    .hub-card:active {
      transform: scale(0.97);
    }

    .hub-card.reflex:hover {
      border-color: rgba(56, 189, 248, 0.55);
      box-shadow: 0 10px 30px -10px rgba(56, 189, 248, 0.35);
    }

    .hub-card.clone:hover {
      border-color: rgba(192, 132, 252, 0.55);
      box-shadow: 0 10px 30px -10px rgba(192, 132, 252, 0.35);
    }

    .hub-card.infinity:hover {
      border-color: rgba(244, 114, 182, 0.55);
      box-shadow: 0 10px 30px -10px rgba(244, 114, 182, 0.35);
    }

    .icon-box {
      width: 56px;
      height: 56px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      flex-shrink: 0;
    }

    .reflex .icon-box {
      background: linear-gradient(135deg, rgba(56, 189, 248, 0.24), rgba(59, 130, 246, 0.12));
      border: 1px solid rgba(56, 189, 248, 0.35);
    }

    .clone .icon-box {
      background: linear-gradient(135deg, rgba(192, 132, 252, 0.24), rgba(139, 92, 246, 0.12));
      border: 1px solid rgba(192, 132, 252, 0.35);
    }

    .infinity .icon-box {
      background: linear-gradient(135deg, rgba(244, 114, 182, 0.24), rgba(236, 72, 153, 0.12));
      border: 1px solid rgba(244, 114, 182, 0.35);
    }

    .card-info {
      flex: 1;
    }

    .card-info h2 {
      font-size: 18px;
      font-weight: 600;
      margin-bottom: 3px;
    }

    .card-info p {
      font-size: 13px;
      color: var(--text-muted);
      line-height: 1.35;
    }

    .arrow-pill {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.08);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      color: var(--text-muted);
      transition: transform 0.25s, color 0.25s;
    }

    .hub-card:hover .arrow-pill {
      transform: translateX(3px);
      color: #fff;
    }

    /* Overlay & Submenu Modal */
    .portal-overlay {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgba(4, 6, 15, 0.92);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.35s ease;
    }

    .portal-overlay.active {
      opacity: 1;
      pointer-events: auto;
    }

    /* Animation Stage */
    .anim-stage {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      transition: opacity 0.4s ease, transform 0.4s ease;
    }

    .anim-stage.hidden {
      display: none;
    }

    .anim-label {
      margin-top: 14px;
      font-size: 14px;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      color: #cbd5e1;
      animation: pulseText 1.1s infinite alternate;
    }

    @keyframes pulseText {
      from { opacity: 0.45; }
      to { opacity: 1; }
    }

    #dnaCanvas {
      width: 240px;
      height: 180px;
    }

    #infinityCanvas {
      width: 280px;
      height: 150px;
    }

    /* Submenu Container */
    .submenu-box {
      width: 100%;
      max-width: 420px;
      max-height: 86vh;
      display: none;
      flex-direction: column;
      gap: 14px;
      animation: popUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    .submenu-box.visible {
      display: flex;
    }

    @keyframes popUp {
      from { opacity: 0; transform: translateY(20px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .submenu-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-shrink: 0;
    }

    .submenu-title {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 20px;
      font-weight: 700;
    }

    .close-btn {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #fff;
      padding: 8px 14px;
      border-radius: 999px;
      font-family: inherit;
      font-size: 13px;
      cursor: pointer;
      transition: background 0.2s;
    }

    .close-btn:hover {
      background: rgba(255, 255, 255, 0.16);
    }

    .game-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 11px;
      overflow-y: auto;
      padding-right: 2px;
      padding-bottom: 6px;
    }

    .game-item {
      background: rgba(24, 30, 58, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 18px;
      padding: 14px;
      text-decoration: none;
      color: var(--text-main);
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 7px;
      transition: transform 0.2s, border-color 0.2s, background 0.2s;
      opacity: 0;
      animation: cardStagger 0.35s ease forwards;
    }

    .game-item:hover {
      transform: translateY(-2px);
      background: rgba(38, 48, 92, 0.88);
      border-color: rgba(192, 132, 252, 0.45);
    }

    .game-item:active {
      transform: scale(0.96);
    }

    .game-emoji {
      font-size: 22px;
      width: 38px;
      height: 38px;
      border-radius: 11px;
      background: rgba(255, 255, 255, 0.06);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .game-name {
      font-size: 14.5px;
      font-weight: 600;
      line-height: 1.2;
    }

    .game-tag {
      font-size: 11px;
      color: var(--text-muted);
    }

    @keyframes cardStagger {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: translateY(0); }
    }
  </style>
</head>
<body>
  <canvas id="spaceBattle"></canvas>

  <main class="container">
    <div class="top-bar">
      <a href="https://bbckarawang.github.io/virsagi/" class="back-btn" onclick="playTone(420, 0.08)">
        <span>←</span> VirSagi
      </a>
      <div class="badge">Arcade Connector</div>
    </div>

    <header>
      <h1>Pilih Dimensi Game</h1>
      <p>Ketuk salah satu gerbang di bawah untuk mulai bermain</p>
    </header>

    <section class="hub-list">
      <!-- 1. Reflex Game (Direct Link) -->
      <a href="https://bbckarawang.github.io/virsagi/add/reflex_game.html" class="hub-card reflex" onclick="playTone(580, 0.08)">
        <div class="icon-box">💫</div>
        <div class="card-info">
          <h2>Reflex Game</h2>
          <p>Uji kecepatan mata & ketepatan jarimu dalam hitungan milidetik.</p>
        </div>
        <div class="arrow-pill">➜</div>
      </a>

      <!-- 2. Clone Game (DNA Helix Animation -> Submenu) -->
      <button type="button" class="hub-card clone" onclick="openPortal('clone')">
        <div class="icon-box">🧬</div>
        <div class="card-info">
          <h2>Clone Game</h2>
          <p>6 game klasik legendaris hasil replikasi memori nostalgia.</p>
        </div>
        <div class="arrow-pill">•••</div>
      </button>

      <!-- 3. Infinity Game (2x Realistic Infinity Loop -> Submenu) -->
      <button type="button" class="hub-card infinity" onclick="openPortal('infinity')">
        <div class="icon-box">♾️</div>
        <div class="card-info">
          <h2>Infinity Game</h2>
          <p>8 teka-teki logika tanpa batas untuk dimainkan santai.</p>
        </div>
        <div class="arrow-pill">•••</div>
      </button>
    </section>
  </main>

  <!-- Portal Overlay for DNA & Infinity Animations -->
  <div id="portalOverlay" class="portal-overlay">
    <!-- DNA Animation Stage -->
    <div id="dnaStage" class="anim-stage hidden">
      <canvas id="dnaCanvas" width="240" height="180"></canvas>
      <div class="anim-label">Menyusun Untaian DNA...</div>
    </div>

    <!-- Realistic 2x Orbit Infinity Animation Stage -->
    <div id="infinityStage" class="anim-stage hidden">
      <canvas id="infinityCanvas" width="280" height="150"></canvas>
      <div class="anim-label" id="infLabel">Menghubungkan Simpul Infinity (1/2)...</div>
    </div>

    <!-- Submenu List -->
    <div id="submenuBox" class="submenu-box">
      <div class="submenu-header">
        <div class="submenu-title" id="submenuTitle">🧬 Clone Game</div>
        <button type="button" class="close-btn" onclick="closePortal()">✕ Tutup</button>
      </div>
      <div class="game-grid" id="gameGrid"></div>
    </div>
  </div>

  <script>
    const GAME_DATA = {
      clone: {
        title: "🧬 Clone Game",
        games: [
          { name: "Chuzzle", icon: "🟣", tag: "Match & Pop", url: "https://bbckarawang.github.io/virsagi/add/chuzzle.html" },
          { name: "Feeding Frenzy", icon: "🐠", tag: "Ocean Arcade", url: "https://bbckarawang.github.io/virsagi/add/feedingfrenzy.html" },
          { name: "Igglepop", icon: "👾", tag: "Maze Rescue", url: "https://bbckarawang.github.io/virsagi/add/igglepop.html" },
          { name: "Onet", icon: "🀄", tag: "Tile Connect", url: "https://bbckarawang.github.io/virsagi/add/onet.html" },
          { name: "Quadrapop", icon: "🎶", tag: "Beat Drop", url: "https://bbckarawang.github.io/virsagi/add/quadrapop.html" },
          { name: "Zuma", icon: "🐸", tag: "Marble Shooter", url: "https://bbckarawang.github.io/virsagi/add/zuma.html" }
        ]
      },
      infinity: {
        title: "♾️ Infinity Game",
        games: [
          { name: "Infinity Loop", icon: "🔄", tag: "Pattern Connect", url: "https://bbckarawang.github.io/virsagi/add/infinity_loop.html" },
          { name: "Flow", icon: "🌈", tag: "Pipe Lines", url: "https://bbckarawang.github.io/virsagi/add/flow.html" },
          { name: "Hashi", icon: "🌉", tag: "Island Bridges", url: "https://bbckarawang.github.io/virsagi/add/hashi.html" },
          { name: "Nonogram", icon: "🖼️", tag: "Logic Grid", url: "https://bbckarawang.github.io/virsagi/add/nonogram.html" },
          { name: "Tents and Trees", icon: "⛺", tag: "Camp Puzzle", url: "https://bbckarawang.github.io/virsagi/add/tents_and_trees.html" },
          { name: "Water Sort", icon: "🧪", tag: "Color Alchemy", url: "https://bbckarawang.github.io/virsagi/add/water_sort.html" },
          { name: "Unblock Me", icon: "🟥", tag: "Slide Escape", url: "https://bbckarawang.github.io/virsagi/add/brick_master.html" },
          { name: "Brick Master", icon: "🧱", tag: "Block Puzzle", url: "https://bbckarawang.github.io/virsagi/add/brick_master.html" }
        ]
      }
    };

    /* Subtle Web Audio Synthesizer */
    let audioCtx = null;
    function playTone(freq = 440, duration = 0.12, type = "sine") {
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === "suspended") audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.35, audioCtx.currentTime + duration);
        gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
      } catch (e) {}
    }

    /* ==========================================================
       STAR WARS STYLE SPACE BATTLE BACKGROUND ENGINE
    ========================================================== */
    const battleCanvas = document.getElementById("spaceBattle");
    const bCtx = battleCanvas.getContext("2d");

    let stars = [];
    let lasers = [];
    let fighters = [];
    let explosions = [];

    function resizeBattle() {
      battleCanvas.width = window.innerWidth;
      battleCanvas.height = window.innerHeight;
      stars = Array.from({ length: 75 }, () => ({
        x: Math.random() * battleCanvas.width,
        y: Math.random() * battleCanvas.height,
        speed: Math.random() * 1.4 + 0.3,
        size: Math.random() * 1.6 + 0.4,
        alpha: Math.random() * 0.7 + 0.2
      }));
    }

    function spawnLaser() {
      const fromLeft = Math.random() < 0.5;
      const isRebel = Math.random() < 0.5;
      const color = isRebel ? "#ff3b5c" : "#38f89e";
      const startX = fromLeft ? -30 : battleCanvas.width + 30;
      const startY = Math.random() * battleCanvas.height * 0.85 + 20;
      const angle = fromLeft
        ? (Math.random() * 0.45 - 0.22)
        : (Math.PI + (Math.random() * 0.45 - 0.22));
      const speed = Math.random() * 6 + 9;

      lasers.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: Math.random() * 24 + 22,
        color,
        explodeAt: Math.random() < 0.35 ? (battleCanvas.width * (0.2 + Math.random() * 0.6)) : null
      });
    }

    function spawnFighter() {
      const leftToRight = Math.random() < 0.5;
      const y = Math.random() * (battleCanvas.height * 0.75) + 40;
      const speed = (Math.random() * 2.2 + 2.6) * (leftToRight ? 1 : -1);
      const isWing = Math.random() < 0.5;
      fighters.push({
        x: leftToRight ? -40 : battleCanvas.width + 40,
        y,
        vx: speed,
        vy: (Math.random() - 0.5) * 0.6,
        isWing,
        shootCooldown: Math.floor(Math.random() * 35) + 15
      });
    }

    function spawnExplosion(x, y, color) {
      const particles = Array.from({ length: 14 }, () => {
        const ang = Math.random() * Math.PI * 2;
        const spd = Math.random() * 2.8 + 0.6;
        return {
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 1,
          decay: Math.random() * 0.03 + 0.025,
          color
        };
      });
      explosions.push({ particles, flash: 1 });
    }

    function drawFighter(f) {
      bCtx.save();
      bCtx.translate(f.x, f.y);
      if (f.vx < 0) bCtx.scale(-1, 1);

      bCtx.fillStyle = "rgba(148, 163, 184, 0.35)";
      bCtx.strokeStyle = "rgba(226, 232, 240, 0.45)";
      bCtx.lineWidth = 1;

      if (f.isWing) {
        bCtx.beginPath();
        bCtx.moveTo(14, 0);
        bCtx.lineTo(-10, -7);
        bCtx.lineTo(-6, 0);
        bCtx.lineTo(-10, 7);
        bCtx.closePath();
        bCtx.fill();
        bCtx.stroke();

        bCtx.fillStyle = "#38bdf8";
        bCtx.shadowColor = "#38bdf8";
        bCtx.shadowBlur = 8;
        bCtx.beginPath();
        bCtx.arc(-9, 0, 2.2, 0, Math.PI * 2);
        bCtx.fill();
      } else {
        bCtx.beginPath();
        bCtx.arc(0, 0, 4.5, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.fillRect(-2, -10, 4, 20);
        bCtx.strokeRect(-2, -10, 4, 20);
      }
      bCtx.restore();
    }

    function renderSpaceBattle() {
      bCtx.clearRect(0, 0, battleCanvas.width, battleCanvas.height);

      for (const s of stars) {
        s.x -= s.speed;
        if (s.x < 0) {
          s.x = battleCanvas.width;
          s.y = Math.random() * battleCanvas.height;
        }
        bCtx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
        bCtx.fillRect(s.x, s.y, s.size * 1.8, s.size);
      }

      if (Math.random() < 0.08) spawnLaser();
      if (fighters.length < 3 && Math.random() < 0.015) spawnFighter();

      for (let i = fighters.length - 1; i >= 0; i--) {
        const f = fighters[i];
        f.x += f.vx;
        f.y += f.vy;
        f.shootCooldown--;

        if (f.shootCooldown <= 0) {
          f.shootCooldown = Math.floor(Math.random() * 45) + 25;
          const dir = f.vx > 0 ? 1 : -1;
          lasers.push({
            x: f.x + dir * 14,
            y: f.y,
            vx: dir * 10.5,
            vy: f.vy * 0.5,
            len: 26,
            color: f.isWing ? "#ff3b5c" : "#38f89e",
            explodeAt: null
          });
        }

        drawFighter(f);

        if (f.x < -60 || f.x > battleCanvas.width + 60) {
          fighters.splice(i, 1);
        }
      }

      for (let i = lasers.length - 1; i >= 0; i--) {
        const l = lasers[i];
        l.x += l.vx;
        l.y += l.vy;

        const norm = Math.hypot(l.vx, l.vy) || 1;
        const tailX = l.x - (l.vx / norm) * l.len;
        const tailY = l.y - (l.vy / norm) * l.len;

        bCtx.save();
        bCtx.strokeStyle = l.color;
        bCtx.lineWidth = 2.4;
        bCtx.lineCap = "round";
        bCtx.shadowColor = l.color;
        bCtx.shadowBlur = 10;
        bCtx.beginPath();
        bCtx.moveTo(tailX, tailY);
        bCtx.lineTo(l.x, l.y);
        bCtx.stroke();

        bCtx.strokeStyle = "#ffffff";
        bCtx.lineWidth = 1;
        bCtx.beginPath();
        bCtx.moveTo(tailX + (l.x - tailX) * 0.3, tailY + (l.y - tailY) * 0.3);
        bCtx.lineTo(l.x, l.y);
        bCtx.stroke();
        bCtx.restore();

        if (l.explodeAt && Math.abs(l.x - l.explodeAt) < 12) {
          spawnExplosion(l.x, l.y, l.color);
          lasers.splice(i, 1);
          continue;
        }

        if (l.x < -60 || l.x > battleCanvas.width + 60 || l.y < -60 || l.y > battleCanvas.height + 60) {
          lasers.splice(i, 1);
        }
      }

      for (let i = explosions.length - 1; i >= 0; i--) {
        const ex = explosions[i];
        if (ex.flash > 0) {
          bCtx.save();
          bCtx.fillStyle = `rgba(255, 220, 150, ${ex.flash * 0.45})`;
          bCtx.beginPath();
          bCtx.arc(ex.particles[0].x, ex.particles[0].y, (1.2 - ex.flash) * 22, 0, Math.PI * 2);
          bCtx.fill();
          bCtx.restore();
          ex.flash -= 0.08;
        }

        let alive = false;
        for (const p of ex.particles) {
          if (p.life > 0) {
            alive = true;
            p.x += p.vx;
            p.y += p.vy;
            p.life -= p.decay;
            bCtx.fillStyle = p.color;
            bCtx.globalAlpha = Math.max(0, p.life);
            bCtx.fillRect(p.x, p.y, 2.2, 2.2);
          }
        }
        bCtx.globalAlpha = 1;
        if (!alive) explosions.splice(i, 1);
      }

      requestAnimationFrame(renderSpaceBattle);
    }

    window.addEventListener("resize", resizeBattle);
    resizeBattle();
    renderSpaceBattle();

    /* ==========================================================
       DNA DOUBLE HELIX CANVAS ANIMATION
    ========================================================== */
    let dnaAnimId = null;
    function startDnaAnimation() {
      const canvas = document.getElementById("dnaCanvas");
      const ctx = canvas.getContext("2d");
      let phase = 0;
      let progress = 0;

      function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const nodes = 14;
        const startX = 24;
        const endX = canvas.width - 24;
        const stepX = (endX - startX) / (nodes - 1);
        const centerY = canvas.height / 2;
        const amp = 44;

        progress = Math.min(1, progress + 0.032);
        const visibleCount = Math.ceil(nodes * progress);

        for (let i = 0; i < visibleCount; i++) {
          const x = startX + i * stepX;
          const angle = phase + i * 0.55;
          const y1 = centerY + Math.sin(angle) * amp;
          const y2 = centerY + Math.sin(angle + Math.PI) * amp;
          const depth = Math.cos(angle);

          ctx.beginPath();
          ctx.moveTo(x, y1);
          ctx.lineTo(x, y2);
          ctx.strokeStyle = "rgba(192, 132, 252, 0.35)";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(x, y1, depth > 0 ? 6.5 : 4.5, 0, Math.PI * 2);
          ctx.fillStyle = "#38bdf8";
          ctx.shadowColor = "#38bdf8";
          ctx.shadowBlur = 10;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(x, y2, depth < 0 ? 6.5 : 4.5, 0, Math.PI * 2);
          ctx.fillStyle = "#e879f9";
          ctx.shadowColor = "#e879f9";
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        phase += 0.085;
        dnaAnimId = requestAnimationFrame(draw);
      }
      draw();
    }

    function stopDnaAnimation() {
      if (dnaAnimId) {
        cancelAnimationFrame(dnaAnimId);
        dnaAnimId = null;
      }
    }

    /* ==========================================================
       REALISTIC 3D RIBBON INFINITY ANIMATION (2 FULL LOOPS)
    ========================================================== */
    let infAnimId = null;
    function startInfinityAnimation(onComplete) {
      const canvas = document.getElementById("infinityCanvas");
      const ctx = canvas.getContext("2d");
      const label = document.getElementById("infLabel");
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const scaleX = 96;
      const scaleY = 58;

      const totalLoops = 2;
      const durationMs = 2200; // 2 putaran halus & realistis
      const startTime = performance.now();
      let sparks = [];
      let lap2SoundPlayed = false;

      // Parametric Lemniscate of Bernoulli
      function getInfPoint(t) {
        const denom = 1 + Math.sin(t) * Math.sin(t);
        const x = cx + (scaleX * Math.cos(t)) / denom;
        const y = cy + (scaleY * Math.sin(t) * Math.cos(t)) / denom;
        const z = Math.sin(t); // Kedalaman 3D saat persilangan di tengah
        return { x, y, z };
      }

      function draw(now) {
        const elapsed = now - startTime;
        const rawProgress = Math.min(1, elapsed / durationMs);
        // Smooth ease-in-out
        const eased = rawProgress < 0.5
          ? 2 * rawProgress * rawProgress
          : 1 - Math.pow(-2 * rawProgress + 2, 2) / 2;

        const currentTheta = eased * (Math.PI * 2 * totalLoops);
        const currentLap = eased < 0.5 ? 1 : 2;
        label.textContent = `Menghubungkan Simpul Infinity (${currentLap}/2)...`;

        if (currentLap === 2 && !lap2SoundPlayed) {
          lap2SoundPlayed = true;
          playTone(520, 0.14, "sine");
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 1. Jalur kaca transparan (glass track) di dasar simbol infinity
        ctx.save();
        ctx.beginPath();
        const trackSteps = 120;
        for (let i = 0; i <= trackSteps; i++) {
          const t = (i / trackSteps) * Math.PI * 2;
          const p = getInfPoint(t);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // 2. Jejak pita cahaya plasma bergradasi dengan efek kedalaman 3D
        const tailLength = Math.PI * 1.45;
        const trailSegments = 70;
        const startTheta = Math.max(0, currentTheta - tailLength);

        for (let i = 0; i < trailSegments; i++) {
          const f1 = i / trailSegments;
          const f2 = (i + 1) / trailSegments;
          const t1 = startTheta + f1 * (currentTheta - startTheta);
          const t2 = startTheta + f2 * (currentTheta - startTheta);

          const p1 = getInfPoint(t1);
          const p2 = getInfPoint(t2);

          // Efek ketebalan pita 3D berdasarkan sumbu Z
          const depthFactor = 0.78 + ((p2.z + 1) / 2) * 0.45;
          const width = (2 + f2 * 7.5) * depthFactor;
          const alpha = Math.pow(f2, 1.5) * (0.65 + ((p2.z + 1) / 2) * 0.35);

          // Pergeseran warna kosmik Virgo (cyan) -> Sagi (violet/pink)
          const hue = 195 + f2 * 125 + (currentLap - 1) * 20;

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `hsla(${hue}, 92%, 68%, ${alpha})`;
          ctx.lineWidth = width;
          ctx.lineCap = "round";
          ctx.stroke();
        }

        // 3. Inti cahaya kepala (energy head) + percikan partikel
        const head = getInfPoint(currentTheta);
        if (Math.random() < 0.75) {
          sparks.push({
            x: head.x + (Math.random() - 0.5) * 6,
            y: head.y + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 1.8,
            vy: (Math.random() - 0.5) * 1.8,
            life: 1,
            r: Math.random() * 2 + 0.8
          });
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.life -= 0.045;
          if (sp.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(244, 114, 182, ${sp.life * 0.85})`;
          ctx.fill();
        }

        // Glow halo di titik ujung energi
        const grad = ctx.createRadialGradient(head.x, head.y, 1, head.x, head.y, 18);
        grad.addColorStop(0, "rgba(255, 255, 255, 1)");
        grad.addColorStop(0.35, "rgba(244, 114, 182, 0.85)");
        grad.addColorStop(0.7, "rgba(56, 189, 248, 0.35)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 18, 0, Math.PI * 2);
        ctx.fill();

        if (rawProgress < 1) {
          infAnimId = requestAnimationFrame(draw);
        } else {
          infAnimId = null;
          if (onComplete) onComplete();
        }
      }

      infAnimId = requestAnimationFrame(draw);
    }

    function stopInfinityAnimation() {
      if (infAnimId) {
        cancelAnimationFrame(infAnimId);
        infAnimId = null;
      }
    }

    /* Portal Opening & Submenu Rendering */
    let revealTimer = null;

    function openPortal(type) {
      playTone(390, 0.25, "triangle");
      const overlay = document.getElementById("portalOverlay");
      const dnaStage = document.getElementById("dnaStage");
      const infStage = document.getElementById("infinityStage");
      const submenuBox = document.getElementById("submenuBox");

      clearTimeout(revealTimer);
      stopDnaAnimation();
      stopInfinityAnimation();
      dnaStage.classList.add("hidden");
      infStage.classList.add("hidden");
      submenuBox.classList.remove("visible");

      overlay.classList.add("active");

      if (type === "clone") {
        dnaStage.classList.remove("hidden");
        startDnaAnimation();
        revealTimer = setTimeout(() => {
          playTone(660, 0.16, "sine");
          stopDnaAnimation();
          dnaStage.classList.add("hidden");
          renderSubmenu("clone");
          submenuBox.classList.add("visible");
        }, 1500);
      } else {
        infStage.classList.remove("hidden");
        startInfinityAnimation(() => {
          playTone(720, 0.18, "sine");
          infStage.classList.add("hidden");
          renderSubmenu("infinity");
          submenuBox.classList.add("visible");
        });
      }
    }

    function renderSubmenu(type) {
      const data = GAME_DATA[type];
      document.getElementById("submenuTitle").textContent = data.title;
      const grid = document.getElementById("gameGrid");
      grid.innerHTML = "";

      data.games.forEach((g, idx) => {
        const a = document.createElement("a");
        a.href = g.url;
        a.className = "game-item";
        a.style.animationDelay = `${idx * 45}ms`;
        a.onclick = () => playTone(540 + idx * 35, 0.08);
        a.innerHTML = `
          <div class="game-emoji">${g.icon}</div>
          <div class="game-name">${g.name}</div>
          <div class="game-tag">${g.tag}</div>
        `;
        grid.appendChild(a);
      });
    }

    function closePortal() {
      playTone(300, 0.09);
      clearTimeout(revealTimer);
      stopDnaAnimation();
      stopInfinityAnimation();
      document.getElementById("portalOverlay").classList.remove("active");
    }

    document.getElementById("portalOverlay").addEventListener("click", (e) => {
      if (e.target.id === "portalOverlay") closePortal();
    });
  </script>
</body>
</html>
