// ==========================================
// MINI-GAME SANTAI BERDUA (DENGAN LAYAR START)
// ==========================================
const activeMiniGame = {
  type: null,       // "fishing" | "stars" | "motorbike" | null
  isStarted: false, // Menunggu tombol "▶️ Mulai Main" ditekan
  myScore: 0,
  partnerScore: 0,

  // State Mancing
  fishPhase: "waiting",
  fishTimer: 0,
  swimFish: [],

  // State Tangkap Bintang
  starTimer: 0,
  stars: [],

  // State Naik Motor Berdua (Top-Down)
  motoX: 180,
  motoY: 355,
  roadOffset: 0,
  speed: 4.5,
  potholes: [],
  slowBikes: [],
  fastBikes: [],
  warnings: [],
  invulnTimer: 0,
  distPoints: 0
};

const FISH_LOOT = [
  { name: "Ikan Badut Lucu", icon: "🐠", pts: 10 },
  { name: "Ikan Buntal Gemoy", icon: "🐡", pts: 15 },
  { name: "Gurita Pink", icon: "🐙", pts: 20 },
  { name: "Kuda Laut Emas", icon: "🦄", pts: 25 },
  { name: "Pari Biru Mini", icon: "🐟", pts: 15 },
  { name: "Kerang Mutiara", icon: "🦪", pts: 35 },
  { name: "Harta Karun VirSagi", icon: "💎", pts: 50 }
];

const MG_INFO = {
  fishing: {
    title: "🎣 Mancing Santai di Dermaga",
    desc: "Tunggu tanda ❗ di pelampung lalu tekan Tarik Kail!"
  },
  stars: {
    title: "🌠 Tangkap Bintang Jatuh",
    desc: "Geser kiri/kanan pakai D-Pad untuk menangkap bintang selama 35 detik."
  },
  motorbike: {
    title: "🛵 Naik Motor Berdua",
    desc: "Hindari lubang jalan & motor ngebut dari belakang, salip motor pelan di depan!"
  }
};

function openMiniGameModal() {
  const modal = document.getElementById("minigame-modal");
  if (modal) modal.classList.add("active");
}

function closeMiniGameModal() {
  const modal = document.getElementById("minigame-modal");
  if (modal) modal.classList.remove("active");
}

// 1. Buka arena mini-game (menunggu klik Mulai Main)
function startMiniGame(gameType, broadcast = true) {
  closeMiniGameModal();
  activeMiniGame.type = gameType;
  activeMiniGame.isStarted = false;
  activeMiniGame.myScore = 0;
  activeMiniGame.partnerScore = 0;

  if (typeof player !== "undefined") {
    player.state = "idle";
    player.emote = "none";
  }

  if (gameType === "fishing") {
    activeMiniGame.fishPhase = "waiting";
    activeMiniGame.fishTimer = 95;
    activeMiniGame.swimFish = [
      { x: 60, y: 170, vx: 0.7 },
      { x: 270, y: 215, vx: -0.6 },
      { x: 140, y: 120, vx: 0.5 }
    ];
    if (typeof player !== "undefined") {
      player.x = 152;
      player.y = 335;
      player.dir = "up";
    }
  } else if (gameType === "stars") {
    activeMiniGame.starTimer = 35 * 60;
    activeMiniGame.stars = [];
    if (typeof player !== "undefined") {
      player.x = 180;
      player.y = 435;
      player.dir = "up";
    }
  } else if (gameType === "motorbike") {
    activeMiniGame.motoX = 180;
    activeMiniGame.motoY = 355;
    activeMiniGame.roadOffset = 0;
    activeMiniGame.speed = 4.5;
    activeMiniGame.potholes = [];
    activeMiniGame.slowBikes = [];
    activeMiniGame.fastBikes = [];
    activeMiniGame.warnings = [];
    activeMiniGame.invulnTimer = 0;
    activeMiniGame.distPoints = 0;
  }

  showMiniGameReadyBox(gameType);
  updateMiniGameHUD();

  if (broadcast && typeof sendPacket === "function") {
    sendPacket({ type: "mg_start", gameType: gameType });
  }
}

// 2. Benar-benar memulai hitungan & rintangan setelah tombol Start ditekan
function beginMiniGamePlay(broadcast = true) {
  if (!activeMiniGame.type) return;
  activeMiniGame.isStarted = true;
  hideMiniGameReadyBox();
  updateMiniGameHUD();
  if (typeof playPopSound === "function") playPopSound(780);

  if (broadcast && typeof sendPacket === "function") {
    sendPacket({ type: "mg_begin" });
  }
}

function showMiniGameReadyBox(gameType) {
  let box = document.getElementById("mg-ready-overlay");
  if (!box) {
    box = document.createElement("div");
    box.id = "mg-ready-overlay";
    box.style.cssText = "position:absolute;inset:0;background:rgba(9,13,22,0.68);backdrop-filter:blur(2px);display:flex;justify-content:center;align-items:center;z-index:22;padding:16px;";
    const wrap = document.querySelector(".canvas-wrap");
    if (wrap) wrap.appendChild(box);
  }
  const info = MG_INFO[gameType] || { title: "Mini-Game", desc: "" };
  box.innerHTML = `
    <div style="background:#131826;border:1px solid #4f46e5;border-radius:16px;padding:16px;text-align:center;max-width:265px;box-shadow:0 8px 25px rgba(0,0,0,0.55);">
      <div style="font-size:14px;font-weight:700;color:#e0e7ff;margin-bottom:6px;">${info.title}</div>
      <div style="font-size:11.5px;color:#cbd5e1;line-height:1.4;margin-bottom:14px;">${info.desc}</div>
      <button onclick="beginMiniGamePlay(true)" style="width:100%;background:#10b981;color:#064e3b;border:none;border-radius:12px;padding:10px;font-size:13px;font-weight:800;cursor:pointer;">▶️ Mulai Main</button>
      <button onclick="stopMiniGame(true)" style="width:100%;background:transparent;color:#94a3b8;border:none;padding:7px 0 0;font-size:11px;cursor:pointer;">Batal</button>
    </div>
  `;
  box.style.display = "flex";
}

function hideMiniGameReadyBox() {
  const box = document.getElementById("mg-ready-overlay");
  if (box) box.style.display = "none";
}

function stopMiniGame(broadcast = true) {
  if (!activeMiniGame.type) return;
  const finishedType = activeMiniGame.type;
  const wasStarted = activeMiniGame.isStarted;
  activeMiniGame.type = null;
  activeMiniGame.isStarted = false;
  activeMiniGame.stars = [];
  activeMiniGame.potholes = [];
  activeMiniGame.slowBikes = [];
  activeMiniGame.fastBikes = [];
  activeMiniGame.warnings = [];
  hideMiniGameReadyBox();
  updateMiniGameHUD();

  if (typeof WORLD_MAPS !== "undefined" && typeof currentMapId !== "undefined" && WORLD_MAPS[currentMapId]) {
    player.x = WORLD_MAPS[currentMapId].spawn.x;
    player.y = WORLD_MAPS[currentMapId].spawn.y;
  }

  if (wasStarted && typeof showToast === "function") {
    const names = { fishing: "Mancing", stars: "Tangkap Bintang", motorbike: "Naik Motor" };
    showToast(`🏁 ${names[finishedType] || "Mini-game"} selesai! Skor: ${activeMiniGame.myScore}`);
  }

  if (broadcast && typeof sendPacket === "function") {
    sendPacket({ type: "mg_stop" });
  }
}

function pullFishingRod() {
  if (activeMiniGame.type !== "fishing" || !activeMiniGame.isStarted) return;

  if (activeMiniGame.fishPhase === "bite") {
    const catchItem = FISH_LOOT[Math.floor(Math.random() * FISH_LOOT.length)];
    activeMiniGame.myScore += catchItem.pts;
    activeMiniGame.fishPhase = "waiting";
    activeMiniGame.fishTimer = 85 + Math.floor(Math.random() * 120);

    if (typeof player !== "undefined") {
      player.bubble = `Dapat ${catchItem.icon} ${catchItem.name}! (+${catchItem.pts})`;
      player.bubbleTimer = 260;
      if (typeof spawnHearts === "function") spawnHearts(player.x, player.y - 30);
      if (typeof appendChatLog === "function") {
        appendChatLog(player.name, `Menangkap ${catchItem.icon} ${catchItem.name} (+${catchItem.pts} poin)`, false);
      }
    }
    if (typeof playPopSound === "function") playPopSound(860);
    if (typeof sendPacket === "function") {
      sendPacket({ type: "mg_score", score: activeMiniGame.myScore, catchText: `${catchItem.icon} ${catchItem.name}` });
    }
  } else {
    if (typeof showToast === "function") showToast("Belum ada ikan yang nyangkut, tunggu tanda ❗");
    if (typeof playPopSound === "function") playPopSound(340);
  }

  updateMiniGameHUD();
}

function handleMiniGamePacket(data) {
  if (data.type === "mg_start") {
    startMiniGame(data.gameType, false);
    if (typeof showToast === "function" && typeof partner !== "undefined") {
      showToast(`🎮 ${partner.name} mengajak main bareng!`);
    }
  } else if (data.type === "mg_begin") {
    beginMiniGamePlay(false);
  } else if (data.type === "mg_stop") {
    stopMiniGame(false);
  } else if (data.type === "mg_score") {
    activeMiniGame.partnerScore = data.score;
    if (data.catchText && typeof partner !== "undefined") {
      partner.bubble = `Dapat ${data.catchText}!`;
      partner.bubbleTimer = 240;
      if (typeof appendChatLog === "function") {
        appendChatLog(partner.name, `Menangkap ${data.catchText}!`, true);
      }
    }
    updateMiniGameHUD();
  }
}

function updateMiniGameHUD() {
  const hud = document.getElementById("mg-hud");
  const actionBtn = document.getElementById("btn-mg-action");
  if (!hud) return;

  if (!activeMiniGame.type || !activeMiniGame.isStarted) {
    hud.style.display = "none";
    if (actionBtn) actionBtn.style.display = "none";
    return;
  }

  hud.style.display = "flex";
  const pName = typeof player !== "undefined" ? player.name : "Kamu";
  const ptName = typeof partner !== "undefined" ? partner.name : "Pasangan";

  if (activeMiniGame.type === "motorbike") {
    document.getElementById("mg-score-text").textContent = `🛵 Jarak & Salip: ${activeMiniGame.myScore}m`;
  } else {
    const timeInfo = activeMiniGame.type === "stars" ? ` • ⏱️ ${Math.ceil(activeMiniGame.starTimer / 60)}d` : "";
    document.getElementById("mg-score-text").textContent =
      `${pName}: ${activeMiniGame.myScore} | ${ptName}: ${activeMiniGame.partnerScore}${timeInfo}`;
  }

  if (actionBtn) {
    if (activeMiniGame.type === "fishing") {
      actionBtn.style.display = "inline-flex";
      actionBtn.textContent = activeMiniGame.fishPhase === "bite" ? "❗ TARIK KAIL!" : "🎣 Tunggu Ikan...";
      actionBtn.style.background = activeMiniGame.fishPhase === "bite" ? "#ef4444" : "#0284c7";
    } else {
      actionBtn.style.display = "none";
    }
  }
}

// ==========================================
// UPDATE LOGIKA TIAP MINI-GAME
// ==========================================
function updateMiniGameLogic() {
  if (!activeMiniGame.type) return;

  // Animasi ikan di danau tetap berenang lembut sebelum start
  if (activeMiniGame.type === "fishing") {
    activeMiniGame.swimFish.forEach(f => {
      f.x += f.vx;
      if (f.x < 30 || f.x > 330) f.vx *= -1;
    });
  }

  // Jangan mulai rintangan/timer sebelum tombol Start ditekan
  if (!activeMiniGame.isStarted) return;

  // --- 1. MANCING DI DERMAGA ---
  if (activeMiniGame.type === "fishing") {
    if (typeof player !== "undefined") {
      player.x = Math.max(85, Math.min(275, player.x));
      player.y = Math.max(305, Math.min(440, player.y));
      player.dir = "up";
    }

    activeMiniGame.fishTimer--;
    if (activeMiniGame.fishPhase === "waiting" && activeMiniGame.fishTimer <= 0) {
      activeMiniGame.fishPhase = "bite";
      activeMiniGame.fishTimer = 95;
      if (typeof playPopSound === "function") playPopSound(920);
      updateMiniGameHUD();
    } else if (activeMiniGame.fishPhase === "bite" && activeMiniGame.fishTimer <= 0) {
      activeMiniGame.fishPhase = "waiting";
      activeMiniGame.fishTimer = 95 + Math.floor(Math.random() * 120);
      if (typeof showToast === "function") showToast("Yah, ikannya lepas! Coba lagi 🎣");
      updateMiniGameHUD();
    }

  // --- 2. TANGKAP BINTANG ---
  } else if (activeMiniGame.type === "stars") {
    if (typeof player !== "undefined") {
      player.y = Math.max(365, Math.min(475, player.y));
    }

    activeMiniGame.starTimer--;
    if (activeMiniGame.starTimer % 12 === 0) updateMiniGameHUD();

    if (Math.random() < 0.085) {
      const isSpecial = Math.random() < 0.24;
      activeMiniGame.stars.push({
        x: 28 + Math.random() * 304,
        y: 25,
        vy: 1.8 + Math.random() * 1.4,
        pts: isSpecial ? 25 : 10,
        icon: isSpecial ? "🌟" : "⭐"
      });
    }

    for (let i = activeMiniGame.stars.length - 1; i >= 0; i--) {
      const st = activeMiniGame.stars[i];
      st.y += st.vy;

      let caught = false;
      if (typeof player !== "undefined" && Math.hypot(st.x - player.x, st.y - (player.y - 10)) < 28) {
        activeMiniGame.myScore += st.pts;
        caught = true;
        if (typeof playPopSound === "function") playPopSound(st.pts > 10 ? 880 : 680);
        if (typeof sendPacket === "function") {
          sendPacket({ type: "mg_score", score: activeMiniGame.myScore });
        }
        updateMiniGameHUD();
      } else if (typeof isPartnerConnected !== "undefined" && isPartnerConnected && Math.hypot(st.x - partner.x, st.y - (partner.y - 10)) < 28) {
        caught = true;
      }

      if (caught || st.y > 495) {
        activeMiniGame.stars.splice(i, 1);
      }
    }

    if (activeMiniGame.starTimer <= 0) {
      stopMiniGame(true);
    }

  // --- 3. NAIK MOTOR BERDUA (TOP-DOWN) ---
  } else if (activeMiniGame.type === "motorbike") {
    if (typeof keys !== "undefined") {
      if (keys.left) activeMiniGame.motoX -= 3.6;
      if (keys.right) activeMiniGame.motoX += 3.6;
      if (keys.up) activeMiniGame.speed = Math.min(7.2, activeMiniGame.speed + 0.08);
      else if (keys.down) activeMiniGame.speed = Math.max(2.6, activeMiniGame.speed - 0.1);
      else activeMiniGame.speed += (4.5 - activeMiniGame.speed) * 0.04;
    }

    activeMiniGame.motoX = Math.max(78, Math.min(282, activeMiniGame.motoX));
    activeMiniGame.roadOffset = (activeMiniGame.roadOffset + activeMiniGame.speed) % 48;

    if (activeMiniGame.invulnTimer > 0) activeMiniGame.invulnTimer--;

    activeMiniGame.distPoints += activeMiniGame.speed * 0.05;
    if (Math.floor(activeMiniGame.distPoints) > activeMiniGame.myScore) {
      activeMiniGame.myScore = Math.floor(activeMiniGame.distPoints);
      if (activeMiniGame.myScore % 10 === 0) updateMiniGameHUD();
    }

    // A. Lubang Jalan
    if (Math.random() < 0.022) {
      const lanes = [95, 145, 215, 265];
      const lx = lanes[Math.floor(Math.random() * lanes.length)];
      activeMiniGame.potholes.push({ x: lx, y: -25, r: 14 });
    }

    // B. Motor Pelan di Depan (bisa disalip)
    if (Math.random() < 0.015 && activeMiniGame.slowBikes.length < 2) {
      const lanes = [100, 150, 210, 260];
      const lx = lanes[Math.floor(Math.random() * lanes.length)];
      const colors = ["#10b981", "#f59e0b", "#8b5cf6", "#06b6d4"];
      activeMiniGame.slowBikes.push({
        x: lx,
        y: -45,
        ownSpeed: 2.0,
        color: colors[Math.floor(Math.random() * colors.length)],
        overtaken: false
      });
    }

    // C. Motor Ngebut dari Belakang
    if (Math.random() < 0.012 && activeMiniGame.warnings.length === 0 && activeMiniGame.fastBikes.length < 2) {
      const lanes = [95, 150, 210, 265];
      const lx = lanes[Math.floor(Math.random() * lanes.length)];
      activeMiniGame.warnings.push({ x: lx, timer: 55 });
    }

    for (let i = activeMiniGame.warnings.length - 1; i >= 0; i--) {
      const w = activeMiniGame.warnings[i];
      w.timer--;
      if (w.timer <= 0) {
        activeMiniGame.fastBikes.push({
          x: w.x,
          y: 555,
          ownSpeed: 8.6,
          color: "#ef4444"
        });
        if (typeof playPopSound === "function") playPopSound(760);
        activeMiniGame.warnings.splice(i, 1);
      }
    }

    for (let i = activeMiniGame.potholes.length - 1; i >= 0; i--) {
      const p = activeMiniGame.potholes[i];
      p.y += activeMiniGame.speed;

      if (activeMiniGame.invulnTimer === 0 && Math.hypot(p.x - activeMiniGame.motoX, p.y - activeMiniGame.motoY) < 22) {
        activeMiniGame.invulnTimer = 75;
        activeMiniGame.distPoints = Math.max(0, activeMiniGame.distPoints - 15);
        activeMiniGame.myScore = Math.floor(activeMiniGame.distPoints);
        updateMiniGameHUD();
        if (typeof showToast === "function") showToast("💥 Kejeblos lubang jalan! Hati-hati sayang!");
        if (typeof playPopSound === "function") playPopSound(220);
      }

      if (p.y > 550) activeMiniGame.potholes.splice(i, 1);
    }

    for (let i = activeMiniGame.slowBikes.length - 1; i >= 0; i--) {
      const sb = activeMiniGame.slowBikes[i];
      sb.y += (activeMiniGame.speed - sb.ownSpeed);

      if (!sb.overtaken && sb.y > activeMiniGame.motoY + 25) {
        sb.overtaken = true;
        activeMiniGame.distPoints += 15;
        activeMiniGame.myScore = Math.floor(activeMiniGame.distPoints);
        updateMiniGameHUD();
        if (typeof spawnHearts === "function") spawnHearts(activeMiniGame.motoX, activeMiniGame.motoY - 25);
        if (typeof showToast === "function") showToast("💨 Berhasil nyalip motor di depan! (+15m)");
        if (typeof playPopSound === "function") playPopSound(820);
      }

      if (activeMiniGame.invulnTimer === 0 && Math.abs(sb.x - activeMiniGame.motoX) < 22 && Math.abs(sb.y - activeMiniGame.motoY) < 34) {
        activeMiniGame.invulnTimer = 75;
        activeMiniGame.distPoints = Math.max(0, activeMiniGame.distPoints - 15);
        activeMiniGame.myScore = Math.floor(activeMiniGame.distPoints);
        updateMiniGameHUD();
        if (typeof showToast === "function") showToast("⚠️ Keserempet motor depan! Pelan-pelan!");
        if (typeof playPopSound === "function") playPopSound(240);
      }

      if (sb.y > 560 || sb.y < -120) activeMiniGame.slowBikes.splice(i, 1);
    }

    for (let i = activeMiniGame.fastBikes.length - 1; i >= 0; i--) {
      const fb = activeMiniGame.fastBikes[i];
      fb.y -= (fb.ownSpeed - activeMiniGame.speed);

      if (activeMiniGame.invulnTimer === 0 && Math.abs(fb.x - activeMiniGame.motoX) < 22 && Math.abs(fb.y - activeMiniGame.motoY) < 34) {
        activeMiniGame.invulnTimer = 75;
        activeMiniGame.distPoints = Math.max(0, activeMiniGame.distPoints - 20);
        activeMiniGame.myScore = Math.floor(activeMiniGame.distPoints);
        updateMiniGameHUD();
        if (typeof showToast === "function") showToast("🚨 Awas motor ngebut dari belakang!");
        if (typeof playPopSound === "function") playPopSound(200);
      }

      if (fb.y < -70) activeMiniGame.fastBikes.splice(i, 1);
    }
  }
}

// ==========================================
// RENDERER LATAR KHUSUS TIAP MINI-GAME
// ==========================================
function drawMiniGameBackground(targetCtx, W, H, time) {
  if (!activeMiniGame.type) return false;

  // --- LATAR 1: DERMAGA KAYU & DANAU BIRU (MANCING) ---
  if (activeMiniGame.type === "fishing") {
    const sky = targetCtx.createLinearGradient(0, 0, 0, 95);
    sky.addColorStop(0, "#1e3a8a");
    sky.addColorStop(1, "#38bdf8");
    targetCtx.fillStyle = sky;
    targetCtx.fillRect(0, 0, W, 95);

    targetCtx.fillStyle = "#064e3b";
    for (let tx = 0; tx < W + 40; tx += 36) {
      targetCtx.beginPath();
      targetCtx.arc(tx, 92, 22, 0, Math.PI * 2);
      targetCtx.fill();
    }

    const water = targetCtx.createLinearGradient(0, 95, 0, H);
    water.addColorStop(0, "#0284c7");
    water.addColorStop(0.5, "#0369a1");
    water.addColorStop(1, "#0c4a6e");
    targetCtx.fillStyle = water;
    targetCtx.fillRect(0, 95, W, H - 95);

    targetCtx.strokeStyle = "rgba(186, 230, 253, 0.25)";
    targetCtx.lineWidth = 1.5;
    for (let wy = 115; wy < 280; wy += 28) {
      const shift = Math.sin(time * 2 + wy) * 12;
      targetCtx.beginPath();
      targetCtx.moveTo(40 + shift, wy);
      targetCtx.lineTo(120 + shift, wy);
      targetCtx.moveTo(210 - shift, wy + 10);
      targetCtx.lineTo(295 - shift, wy + 10);
      targetCtx.stroke();
    }

    targetCtx.fillStyle = "rgba(7, 89, 133, 0.65)";
    activeMiniGame.swimFish.forEach(f => {
      targetCtx.beginPath();
      targetCtx.ellipse(f.x, f.y, 12, 5, 0, 0, Math.PI * 2);
      targetCtx.fill();
    });

    targetCtx.fillStyle = "#78350f";
    targetCtx.fillRect(72, 285, 216, H - 285);
    targetCtx.strokeStyle = "#451a03";
    targetCtx.lineWidth = 2;
    for (let py = 295; py < H; py += 18) {
      targetCtx.beginPath();
      targetCtx.moveTo(72, py);
      targetCtx.lineTo(288, py);
      targetCtx.stroke();
    }
    targetCtx.fillStyle = "#451a03";
    targetCtx.fillRect(68, 280, 10, 26);
    targetCtx.fillRect(282, 280, 10, 26);

    return true;
  }

  // --- LATAR 2: LANGIT MALAM & BUKIT (TANGKAP BINTANG) ---
  if (activeMiniGame.type === "stars") {
    const night = targetCtx.createLinearGradient(0, 0, 0, H);
    night.addColorStop(0, "#050714");
    night.addColorStop(0.55, "#1e1b4b");
    night.addColorStop(1, "#312e81");
    targetCtx.fillStyle = night;
    targetCtx.fillRect(0, 0, W, H);

    targetCtx.fillStyle = "rgba(255, 255, 255, 0.7)";
    for (let i = 0; i < 32; i++) {
      const sx = (i * 53) % W;
      const sy = 25 + ((i * 37) % 320);
      const r = (Math.sin(time * 3 + i) + 1.5) * 0.8;
      targetCtx.beginPath();
      targetCtx.arc(sx, sy, r, 0, Math.PI * 2);
      targetCtx.fill();
    }

    targetCtx.fillStyle = "#fef08a";
    targetCtx.beginPath();
    targetCtx.arc(295, 78, 22, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = "#111336";
    targetCtx.beginPath();
    targetCtx.arc(286, 72, 20, 0, Math.PI * 2);
    targetCtx.fill();

    targetCtx.fillStyle = "#0f172a";
    targetCtx.beginPath();
    targetCtx.moveTo(0, 385);
    targetCtx.quadraticCurveTo(W / 2, 345, W, 385);
    targetCtx.lineTo(W, H);
    targetCtx.lineTo(0, H);
    targetCtx.fill();

    return true;
  }

  // --- LATAR 3: JALAN RAYA TOP-DOWN (NAIK MOTOR BERDUA) ---
  if (activeMiniGame.type === "motorbike") {
    targetCtx.fillStyle = "#14532d";
    targetCtx.fillRect(0, 0, W, H);

    for (let ty = -48 + activeMiniGame.roadOffset; ty < H + 48; ty += 96) {
      targetCtx.fillStyle = "#166534";
      targetCtx.beginPath();
      targetCtx.arc(26, ty, 18, 0, Math.PI * 2);
      targetCtx.arc(W - 26, ty + 48, 18, 0, Math.PI * 2);
      targetCtx.fill();
    }

    targetCtx.fillStyle = "#94a3b8";
    targetCtx.fillRect(54, 0, W - 108, H);
    targetCtx.fillStyle = "#1e293b";
    targetCtx.fillRect(60, 0, W - 120, H);

    targetCtx.fillStyle = "#facc15";
    for (let my = -48 + activeMiniGame.roadOffset; my < H; my += 48) {
      targetCtx.fillRect(W / 2 - 2, my, 4, 24);
    }
    targetCtx.fillStyle = "rgba(255,255,255,0.35)";
    for (let my = -48 + activeMiniGame.roadOffset; my < H; my += 48) {
      targetCtx.fillRect(120, my, 2, 20);
      targetCtx.fillRect(240, my, 2, 20);
    }

    return true;
  }

  return false;
}

// ==========================================
// RENDERER OBJEK & MOTOR TOP-DOWN
// ==========================================
function drawTopDownMotorbike(targetCtx, x, y, bodyColor, isCouple = false) {
  targetCtx.save();
  targetCtx.translate(x, y);

  targetCtx.fillStyle = "rgba(0,0,0,0.4)";
  targetCtx.beginPath();
  targetCtx.ellipse(0, 2, 11, 22, 0, 0, Math.PI * 2);
  targetCtx.fill();

  targetCtx.fillStyle = "#090d16";
  targetCtx.fillRect(-3, -22, 6, 10);
  targetCtx.fillRect(-3, 13, 6, 10);

  targetCtx.fillStyle = bodyColor;
  targetCtx.beginPath();
  targetCtx.roundRect(-7, -15, 14, 30, 6);
  targetCtx.fill();

  targetCtx.strokeStyle = "#cbd5e1";
  targetCtx.lineWidth = 2.5;
  targetCtx.beginPath();
  targetCtx.moveTo(-11, -10);
  targetCtx.lineTo(11, -10);
  targetCtx.stroke();

  targetCtx.fillStyle = "rgba(254, 240, 138, 0.25)";
  targetCtx.beginPath();
  targetCtx.moveTo(-4, -20);
  targetCtx.lineTo(-16, -52);
  targetCtx.lineTo(16, -52);
  targetCtx.lineTo(4, -20);
  targetCtx.fill();

  if (isCouple) {
    // Pengendara depan (Irfan - Topi/Helm Biru)
    targetCtx.fillStyle = "#1e3a8a";
    targetCtx.beginPath();
    targetCtx.arc(0, -4, 7.5, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = "#2563eb";
    targetCtx.beginPath();
    targetCtx.arc(0, -5, 6.5, 0, Math.PI * 2);
    targetCtx.fill();

    // Pembonceng belakang (Desy - Kerudung Burgundi)
    targetCtx.fillStyle = "#7f1d1d";
    targetCtx.beginPath();
    targetCtx.arc(0, 8, 7.5, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = "#111827";
    targetCtx.beginPath();
    targetCtx.arc(0, 8, 6.2, 0, Math.PI * 2);
    targetCtx.fill();
  } else {
    targetCtx.fillStyle = "#334155";
    targetCtx.beginPath();
    targetCtx.arc(0, 0, 7, 0, Math.PI * 2);
    targetCtx.fill();
  }

  targetCtx.restore();
}

function drawMiniGameOverlay(targetCtx) {
  if (!activeMiniGame.type) return;

  if (activeMiniGame.type === "fishing" && typeof player !== "undefined") {
    const bobberX = player.x;
    const bobberY = 205;
    const shake = activeMiniGame.fishPhase === "bite" ? Math.sin(Date.now() * 0.05) * 4 : Math.sin(Date.now() * 0.005) * 1.5;

    targetCtx.strokeStyle = "#e2e8f0";
    targetCtx.lineWidth = 1.4;
    targetCtx.beginPath();
    targetCtx.moveTo(player.x + 8, player.y - 12);
    targetCtx.quadraticCurveTo(player.x + 14, 250, bobberX, bobberY + shake);
    targetCtx.stroke();

    targetCtx.strokeStyle = "rgba(224, 242, 254, 0.75)";
    targetCtx.beginPath();
    targetCtx.ellipse(bobberX, bobberY + 3, 12 + Math.abs(shake), 4.5, 0, 0, Math.PI * 2);
    targetCtx.stroke();

    targetCtx.fillStyle = "#ef4444";
    targetCtx.beginPath();
    targetCtx.arc(bobberX, bobberY + shake, 5, 0, Math.PI * 2);
    targetCtx.fill();

    if (activeMiniGame.fishPhase === "bite") {
      targetCtx.fillStyle = "#facc15";
      targetCtx.font = "bold 18px sans-serif";
      targetCtx.textAlign = "center";
      targetCtx.fillText("❗", bobberX, bobberY - 14);
    }

  } else if (activeMiniGame.type === "stars") {
    activeMiniGame.stars.forEach(st => {
      targetCtx.font = st.pts > 10 ? "21px sans-serif" : "17px sans-serif";
      targetCtx.textAlign = "center";
      targetCtx.fillText(st.icon, st.x, st.y);
    });

  } else if (activeMiniGame.type === "motorbike") {
    activeMiniGame.potholes.forEach(p => {
      targetCtx.fillStyle = "#090d16";
      targetCtx.beginPath();
      targetCtx.ellipse(p.x, p.y, p.r, p.r * 0.75, 0, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.strokeStyle = "#475569";
      targetCtx.lineWidth = 1.5;
      targetCtx.stroke();
    });

    activeMiniGame.slowBikes.forEach(sb => {
      drawTopDownMotorbike(targetCtx, sb.x, sb.y, sb.color, false);
    });

    activeMiniGame.fastBikes.forEach(fb => {
      drawTopDownMotorbike(targetCtx, fb.x, fb.y, fb.color, false);
    });

    activeMiniGame.warnings.forEach(w => {
      if (Math.floor(Date.now() / 100) % 2 === 0) {
        targetCtx.fillStyle = "rgba(239, 68, 68, 0.9)";
        targetCtx.beginPath();
        targetCtx.roundRect(w.x - 16, 476, 32, 24, 8);
        targetCtx.fill();
        targetCtx.fillStyle = "#fff";
        targetCtx.font = "bold 12px sans-serif";
        targetCtx.textAlign = "center";
        targetCtx.fillText("⚠️⬆️", w.x, 492);
      }
    });

    if (activeMiniGame.invulnTimer === 0 || Math.floor(Date.now() / 80) % 2 === 0) {
      drawTopDownMotorbike(targetCtx, activeMiniGame.motoX, activeMiniGame.motoY, "#3b82f6", true);

      targetCtx.fillStyle = "rgba(15, 23, 42, 0.75)";
      targetCtx.beginPath();
      targetCtx.roundRect(activeMiniGame.motoX - 34, activeMiniGame.motoY + 24, 68, 14, 7);
      targetCtx.fill();
      targetCtx.fillStyle = "#f8fafc";
      targetCtx.font = "bold 9.5px sans-serif";
      targetCtx.textAlign = "center";
      targetCtx.fillText("Irfan & Desy", activeMiniGame.motoX, activeMiniGame.motoY + 34);
    }
  }
}
