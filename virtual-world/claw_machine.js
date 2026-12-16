// ==========================================
// TAHAP 4: MALL / ARCADE + MESIN CAPIT + RAK PAJANGAN BONEKA (REVISI FULL)
// ==========================================

const PLUSHIE_CATALOG = [
  { id: "bear",    icon: "🧸", name: "Beruang Madu",    rarity: "Umum",   color: "#d97706" },
  { id: "bunny",   icon: "🐰", name: "Kelinci Pink",    rarity: "Umum",   color: "#f472b6" },
  { id: "cat",     icon: "🐱", name: "Kucing Mochi",    rarity: "Umum",   color: "#fb923c" },
  { id: "panda",   icon: "🐼", name: "Panda Bambu",     rarity: "Langka", color: "#94a3b8" },
  { id: "penguin", icon: "🐧", name: "Pinguin Salju",   rarity: "Langka", color: "#38bdf8" },
  { id: "fox",     icon: "🦊", name: "Rubah Senja",     rarity: "Langka", color: "#ea580c" },
  { id: "frog",    icon: "🐸", name: "Katak Hujan",     rarity: "Umum",   color: "#22c55e" },
  { id: "unicorn", icon: "🦄", name: "Unicorn Bintang", rarity: "Epik",   color: "#c084fc" },
  { id: "owl",     icon: "🦉", name: "Burung Hantu",    rarity: "Epik",   color: "#facc15" }
];

// State Fisika Mesin Capit
const clawState = {
  isOpen: false,
  phase: "idle", // idle | dropping | grabbing | rising | returning | celebrating
  clawX: 150,
  clawY: 42,
  vx: 0,
  swayAngle: 0,
  swayVel: 0,
  gripClose: 0, // 0 = terbuka, 1 = mencengkeram
  grabbedDoll: null,
  machineDolls: [],
  animId: null,
  moveLeft: false,
  moveRight: false
};

// ==========================================
// 1. DAFTARKAN PETA MALL / ARCADE
// ==========================================
function registerMallWorld() {
  if (typeof WORLD_MAPS === "undefined") return;

  WORLD_MAPS["mall"] = {
    name: "🕹️ Mall & Arcade",
    bgColor: "#1e1b4b",
    bgImage: "images/mall.jpg",
    spawn: { x: 180, y: 310 },
    zones: [
      {
        x: 112, y: 155, width: 136, height: 76,
        label: "🕹️ Mesin Capit",
        color: "#ec4899",
        actionType: "open_claw_machine"
      },
      {
        x: 132, y: 430, width: 96, height: 60,
        label: "🚆 Ke Stasiun",
        color: "#38bdf8",
        actionType: "open_travel"
      }
    ],
    onRender: (ctx, W, H) => {
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#312e81";
      ctx.fillRect(24, 90, W - 48, 320);
      ctx.fillStyle = "#f472b6";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✨ VIRSAGI ARCADE ✨", W / 2, 70);
    }
  };

  if (typeof MAP_REGISTRY !== "undefined") {
    const exists = MAP_REGISTRY.some(m => m.id === "mall");
    if (!exists) {
      MAP_REGISTRY.push({
        id: "mall",
        label: "🕹️ Mall & Arcade",
        travelSeconds: 7
      });
    }
  }
}

// ==========================================
// 2. MODAL & FISIKA MESIN CAPIT (CLAW MACHINE)
// ==========================================
function injectClawMachineUI() {
  if (document.getElementById("virsagi-claw-modal")) return;

  const modal = document.createElement("div");
  modal.id = "virsagi-claw-modal";
  modal.style.cssText = `
    position: fixed; inset: 0; background: rgba(9, 13, 22, 0.86);
    display: none; align-items: center; justify-content: center;
    z-index: 9999; padding: 14px; backdrop-filter: blur(4px);
  `;

  modal.innerHTML = `
    <div style="background:#1e1b4b;border:2px solid #ec4899;border-radius:20px;width:100%;max-width:344px;padding:14px;color:#fff;box-shadow:0 20px 50px rgba(0,0,0,0.65);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <div>
          <strong style="font-size:15px;color:#fbcfe8;">🕹️ Mesin Capit VirSagi</strong>
          <div style="font-size:11px;color:#c4b5fd;">Geser capit lalu jatuhkan pas di atas boneka!</div>
        </div>
        <button onclick="closeClawMachineModal()" style="background:#312e81;color:#fff;border:none;border-radius:10px;padding:6px 10px;font-weight:bold;cursor:pointer;">✕</button>
      </div>

      <canvas id="clawCanvas" width="300" height="270"
        style="width:100%;height:auto;border-radius:14px;border:3px solid #f472b6;background:#0f172a;display:block;">
      </canvas>

      <div id="claw-status-bar" style="text-align:center;font-size:12px;font-weight:bold;color:#fde047;margin:8px 0;">
        🎯 Arahkan capit ke boneka incaranmu!
      </div>

      <div style="display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:8px;align-items:center;">
        <button id="btn-claw-left"
          style="background:#312e81;color:#fff;border:1px solid #6366f1;border-radius:12px;padding:12px 0;font-size:16px;font-weight:bold;cursor:pointer;user-select:none;">
          ◀ Kiri
        </button>
        <button id="btn-claw-drop" onclick="dropClawNow()"
          style="background:linear-gradient(135deg,#ec4899,#f43f5e);color:#fff;border:none;border-radius:14px;padding:13px 6px;font-size:13px;font-weight:bold;cursor:pointer;box-shadow:0 4px 15px rgba(236,72,153,0.45);">
          ⬇️ CAPIT!
        </button>
        <button id="btn-claw-right"
          style="background:#312e81;color:#fff;border:1px solid #6366f1;border-radius:12px;padding:12px 0;font-size:16px;font-weight:bold;cursor:pointer;user-select:none;">
          Kanan ▶
        </button>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px solid #312e81;font-size:11px;color:#cbd5e1;">
        <span id="claw-collection-count">🧸 Koleksi Rumah: 0 boneka</span>
        <button onclick="resetMachineDolls()" style="background:none;border:1px solid #4f46e5;color:#a5b4fc;border-radius:8px;padding:3px 8px;font-size:10.5px;cursor:pointer;">🔄 Acak Boneka</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  // Kontrol tahan tombol kiri/kanan agar capit berayun halus
  const btnL = document.getElementById("btn-claw-left");
  const btnR = document.getElementById("btn-claw-right");

  btnL.addEventListener("pointerdown", (e) => { e.preventDefault(); clawState.moveLeft = true; });
  btnL.addEventListener("pointerup", () => { clawState.moveLeft = false; });
  btnL.addEventListener("pointerleave", () => { clawState.moveLeft = false; });

  btnR.addEventListener("pointerdown", (e) => { e.preventDefault(); clawState.moveRight = true; });
  btnR.addEventListener("pointerup", () => { clawState.moveRight = false; });
  btnR.addEventListener("pointerleave", () => { clawState.moveRight = false; });

  // Modal Koleksi Rak Pajangan Boneka di Rumah Virsagi
  const shelfModal = document.createElement("div");
  shelfModal.id = "virsagi-shelf-modal";
  shelfModal.style.cssText = `
    position: fixed; inset: 0; background: rgba(9, 13, 22, 0.84);
    display: none; align-items: center; justify-content: center;
    z-index: 9999; padding: 14px; backdrop-filter: blur(4px);
  `;
  shelfModal.innerHTML = `
    <div style="background:#1e293b;border:1.5px solid #f59e0b;border-radius:18px;width:100%;max-width:340px;max-height:85vh;display:flex;flex-direction:column;padding:15px;color:#fff;box-shadow:0 18px 40px rgba(0,0,0,0.55);">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:15px;">🧸 Rak Pajangan Boneka</strong>
        <button onclick="closePlushieShelfModal()" style="background:#334155;color:#fff;border:none;border-radius:10px;padding:5px 10px;font-weight:bold;cursor:pointer;">✕</button>
      </div>
      <small style="color:#94a3b8;margin-top:2px;">Hasil tangkapan mesin capit Irfan & Desy di Mall</small>
      <div id="plushie-shelf-grid" style="overflow-y:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0;max-height:260px;"></div>
      <div style="font-size:11px;color:#fde68a;text-align:center;">
        💡 Klik tanda ✕ pada boneka jika ingin melepasnya dari rak
      </div>
    </div>
  `;
  document.body.appendChild(shelfModal);
}

function resetMachineDolls() {
  clawState.machineDolls = [];
  const shuffled = [...PLUSHIE_CATALOG].sort(() => Math.random() - 0.5);
  for (let i = 0; i < 8; i++) {
    const item = shuffled[i % shuffled.length];
    const row = i < 4 ? 0 : 1;
    const col = i % 4;
    clawState.machineDolls.push({
      ...item,
      uid: Date.now() + "_" + i,
      x: 92 + col * 52 + (Math.random() * 14 - 7),
      y: row === 0 ? 228 : 204,
      bobOffset: Math.random() * Math.PI * 2,
      tilt: (Math.random() - 0.5) * 0.35
    });
  }
}

function openClawMachineModal() {
  injectClawMachineUI();
  if (clawState.machineDolls.length === 0) resetMachineDolls();

  clawState.isOpen = true;
  clawState.phase = "idle";
  clawState.clawX = 160;
  clawState.clawY = 44;
  clawState.vx = 0;
  clawState.swayAngle = 0;
  clawState.swayVel = 0;
  clawState.gripClose = 0;
  clawState.grabbedDoll = null;

  updateClawCountLabel();
  document.getElementById("claw-status-bar").textContent = "🎯 Arahkan capit ke boneka incaranmu!";
  document.getElementById("virsagi-claw-modal").style.display = "flex";

  if (clawState.animId) cancelAnimationFrame(clawState.animId);
  clawLoop();
}

function closeClawMachineModal() {
  clawState.isOpen = false;
  clawState.moveLeft = false;
  clawState.moveRight = false;
  if (clawState.animId) {
    cancelAnimationFrame(clawState.animId);
    clawState.animId = null;
  }
  const m = document.getElementById("virsagi-claw-modal");
  if (m) m.style.display = "none";
}

function updateClawCountLabel() {
  const lbl = document.getElementById("claw-collection-count");
  const total = (typeof houseCloudData !== "undefined" && Array.isArray(houseCloudData.plushies))
    ? houseCloudData.plushies.length
    : 0;
  if (lbl) lbl.textContent = `🧸 Koleksi Rumah: ${total} boneka`;
}

function dropClawNow() {
  if (clawState.phase !== "idle") return;
  clawState.phase = "dropping";
  clawState.moveLeft = false;
  clawState.moveRight = false;
  document.getElementById("claw-status-bar").textContent = "⬇️ Menurunkan capit...";
  if (typeof playPopSound === "function") playPopSound(480);
}

function updateClawPhysics() {
  const springK = 0.045;
  const damping = 0.92;
  const accelAngular = -springK * clawState.swayAngle - clawState.vx * 0.008;
  clawState.swayVel = (clawState.swayVel + accelAngular) * damping;
  clawState.swayAngle += clawState.swayVel;

  if (clawState.phase === "idle") {
    let targetVx = 0;
    if (clawState.moveLeft) targetVx = -2.6;
    if (clawState.moveRight) targetVx = 2.6;
    clawState.vx += (targetVx - clawState.vx) * 0.25;
    clawState.clawX = Math.max(78, Math.min(268, clawState.clawX + clawState.vx));
  } else {
    clawState.vx *= 0.85;
  }

  const tipX = clawState.clawX + Math.sin(clawState.swayAngle) * 24;
  const tipY = clawState.clawY + Math.cos(clawState.swayAngle) * 24;

  if (clawState.phase === "dropping") {
    clawState.clawY += 3.2;
    if (clawState.clawY >= 178) {
      clawState.phase = "grabbing";
    }
  } else if (clawState.phase === "grabbing") {
    clawState.gripClose = Math.min(1, clawState.gripClose + 0.08);
    if (clawState.gripClose >= 1) {
      let closestIdx = -1;
      let closestDist = 26;
      clawState.machineDolls.forEach((doll, idx) => {
        const d = Math.hypot(doll.x - tipX, doll.y - (tipY + 14));
        if (d < closestDist) {
          closestDist = d;
          closestIdx = idx;
        }
      });

      if (closestIdx !== -1) {
        const gripChance = closestDist < 12 ? 0.88 : 0.58;
        if (Math.random() < gripChance) {
          clawState.grabbedDoll = clawState.machineDolls.splice(closestIdx, 1)[0];
          document.getElementById("claw-status-bar").textContent = `✨ Dapat ${clawState.grabbedDoll.icon} ${clawState.grabbedDoll.name}!`;
          if (typeof playPopSound === "function") playPopSound(760);
        } else {
          document.getElementById("claw-status-bar").textContent = "😅 Hampir dapat! Capitnya tergelincir~";
          if (typeof playPopSound === "function") playPopSound(340);
        }
      } else {
        document.getElementById("claw-status-bar").textContent = "💨 Wah meleset, coba lagi!";
      }
      clawState.phase = "rising";
    }
  } else if (clawState.phase === "rising") {
    clawState.clawY -= 2.8;
    if (clawState.grabbedDoll) {
      clawState.grabbedDoll.x = tipX;
      clawState.grabbedDoll.y = tipY + 16;
    }
    if (clawState.clawY <= 44) {
      clawState.clawY = 44;
      if (clawState.grabbedDoll) {
        clawState.phase = "returning";
      } else {
        clawState.gripClose = 0;
        clawState.phase = "idle";
      }
    }
  } else if (clawState.phase === "returning") {
    if (clawState.clawX > 44) {
      clawState.clawX -= 2.4;
      if (clawState.grabbedDoll) {
        clawState.grabbedDoll.x = tipX;
        clawState.grabbedDoll.y = tipY + 16;
      }
    } else {
      clawState.gripClose = 0;
      const wonDoll = clawState.grabbedDoll;
      clawState.grabbedDoll = null;
      clawState.phase = "idle";
      onClawPrizeWon(wonDoll);
    }
  }
}

async function onClawPrizeWon(doll) {
  if (!doll) return;
  const catcherName = typeof player !== "undefined" ? player.name : "Irfan";
  const today = new Date().toISOString().slice(0, 10);
  const uniquePlushId = "plush_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);

  if (typeof houseCloudData !== "undefined") {
    if (!Array.isArray(houseCloudData.plushies)) houseCloudData.plushies = [];
    const newPlushie = {
      id: uniquePlushId,
      icon: doll.icon,
      name: doll.name,
      rarity: doll.rarity,
      caughtBy: catcherName,
      date: today
    };
    houseCloudData.plushies.unshift(newPlushie);
    updateClawCountLabel();
    if (typeof saveHouseCloudData === "function") {
      await saveHouseCloudData(`🎉 ${doll.icon} ${doll.name} masuk ke Rak Pajangan Rumah!`);
    }
    if (typeof sendPacket === "function") {
      sendPacket({
        type: "claw_won",
        doll: newPlushie
      });
    }
  }

  if (typeof spawnHearts === "function" && typeof player !== "undefined") {
    spawnHearts(player.x, player.y - 30);
  }
  if (clawState.machineDolls.length < 3) {
    resetMachineDolls();
  }
}

function renderClawCanvas() {
  const c = document.getElementById("clawCanvas");
  if (!c) return;
  const g = c.getContext("2d");
  const W = c.width, H = c.height;

  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#1e1b4b");
  bg.addColorStop(1, "#0f172a");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  g.fillStyle = "#64748b";
  g.fillRect(24, 24, W - 48, 8);
  g.fillStyle = "#ec4899";
  g.fillRect(24, 20, W - 48, 4);

  g.fillStyle = "#334155";
  g.fillRect(16, 175, 52, 95);
  g.strokeStyle = "#f472b6";
  g.lineWidth = 2;
  g.strokeRect(16, 175, 52, 95);
  g.fillStyle = "#fbcfe8";
  g.font = "bold 9px sans-serif";
  g.textAlign = "center";
  g.fillText("HADIAH", 42, 222);

  g.fillStyle = "#1e293b";
  g.fillRect(68, 245, W - 84, 25);

  clawState.machineDolls.forEach(doll => {
    g.save();
    g.translate(doll.x, doll.y);
    g.rotate(doll.tilt);
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.beginPath();
    g.ellipse(0, 14, 15, 5, 0, 0, Math.PI * 2);
    g.fill();

    g.font = "30px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(doll.icon, 0, 0);
    g.restore();
  });

  const tipX = clawState.clawX + Math.sin(clawState.swayAngle) * 24;
  const tipY = clawState.clawY + Math.cos(clawState.swayAngle) * 24;

  g.fillStyle = "#f43f5e";
  g.beginPath();
  g.roundRect(clawState.clawX - 14, 18, 28, 16, 5);
  g.fill();

  g.strokeStyle = "#cbd5e1";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(clawState.clawX, 34);
  g.lineTo(tipX, tipY);
  g.stroke();

  g.save();
  g.translate(tipX, tipY);
  g.rotate(-clawState.swayAngle * 0.6);

  const openAngle = 0.52 * (1 - clawState.gripClose * 0.68);
  g.strokeStyle = "#e2e8f0";
  g.lineWidth = 4;
  g.lineCap = "round";

  g.beginPath();
  g.moveTo(-4, 2);
  g.lineTo(-15 * Math.cos(openAngle), 14);
  g.lineTo(-6, 24);
  g.stroke();

  g.beginPath();
  g.moveTo(4, 2);
  g.lineTo(15 * Math.cos(openAngle), 14);
  g.lineTo(6, 24);
  g.stroke();

  g.fillStyle = "#facc15";
  g.beginPath();
  g.arc(0, 0, 6, 0, Math.PI * 2);
  g.fill();
  g.restore();

  if (clawState.grabbedDoll) {
    g.font = "30px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(clawState.grabbedDoll.icon, clawState.grabbedDoll.x, clawState.grabbedDoll.y);
  }
}

function clawLoop() {
  if (!clawState.isOpen) return;
  updateClawPhysics();
  renderClawCanvas();
  clawState.animId = requestAnimationFrame(clawLoop);
}

// ==========================================
// 3. RAK PAJANGAN BONEKA DI RUMAH VIRSAGI
// ==========================================
function injectPlushieShelfIntoHouse() {
  if (typeof WORLD_MAPS === "undefined" || !WORLD_MAPS["rumah"]) return;
  const zones = WORLD_MAPS["rumah"].zones;
  const exists = zones.some(z => z.actionType === "house_plushies");
  if (!exists) {
    zones.push({
      x: 34, y: 266, width: 78, height: 54,
      label: "🧸 Rak Boneka",
      color: "#f472b6",
      actionType: "house_plushies"
    });
  }
}

function drawHousePlushieShelf(ctx) {
  if (typeof currentMapId === "undefined" || currentMapId !== "rumah") return;

  const shelfX = 36, shelfY = 268, shelfW = 74, shelfH = 48;

  ctx.save();
  ctx.fillStyle = "#78350f";
  ctx.beginPath();
  ctx.roundRect(shelfX, shelfY, shelfW, shelfH, 6);
  ctx.fill();
  ctx.strokeStyle = "#451a03";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#92400e";
  ctx.fillRect(shelfX + 3, shelfY + 22, shelfW - 6, 4);

  const plushies = (typeof houseCloudData !== "undefined" && Array.isArray(houseCloudData.plushies))
    ? houseCloudData.plushies
    : [];

  if (plushies.length === 0) {
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Rak Kosong", shelfX + shelfW / 2, shelfY + 15);
    ctx.fillText("Main Capit!", shelfX + shelfW / 2, shelfY + 38);
  } else {
    ctx.font = "15px sans-serif";
    ctx.textAlign = "center";
    plushies.slice(0, 6).forEach((p, idx) => {
      const row = idx < 3 ? 0 : 1;
      const col = idx % 3;
      const px = shelfX + 15 + col * 22;
      const py = shelfY + (row === 0 ? 17 : 41);
      ctx.fillText(p.icon, px, py);
    });
  }
  ctx.restore();
}

async function openPlushieShelfModal(fetchLatest = true) {
  injectClawMachineUI();
  document.getElementById("virsagi-shelf-modal").style.display = "flex";
  if (fetchLatest && typeof loadHouseCloudData === "function") {
    await loadHouseCloudData();
  }

  const grid = document.getElementById("plushie-shelf-grid");
  const plushies = (typeof houseCloudData !== "undefined" && Array.isArray(houseCloudData.plushies))
    ? houseCloudData.plushies
    : [];

  if (plushies.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:#94a3b8;padding:20px 8px;font-size:12px;">
      Rak pajangan masih kosong 🧸<br>Yuk naik kereta ke <b>🕹️ Mall & Arcade</b> untuk main Mesin Capit!
    </div>`;
  } else {
    grid.innerHTML = plushies.map(p => `
      <div style="position:relative;background:#0f172a;border:1px solid #334155;border-radius:12px;padding:8px 4px;text-align:center;">
        <button onclick="deletePlushieFromShelf('${p.id}')"
          style="position:absolute;top:4px;right:5px;background:none;border:none;color:#f87171;font-size:11px;font-weight:bold;cursor:pointer;"
          title="Hapus dari rak">✕</button>
        <div style="font-size:26px;">${p.icon}</div>
        <div style="font-size:10.5px;font-weight:bold;color:#f8fafc;margin-top:2px;">${p.name}</div>
        <div style="font-size:9px;color:#f472b6;">${p.rarity || "Lucu"} • ${p.caughtBy || ""}</div>
      </div>
    `).join("");
  }
}

async function deletePlushieFromShelf(plushieId) {
  if (typeof deletedIds !== "undefined") {
    deletedIds.add(plushieId);
    if (typeof saveDeletedIdsLocal === "function") {
      saveDeletedIdsLocal();
    }
  }
  if (typeof houseCloudData !== "undefined" && Array.isArray(houseCloudData.plushies)) {
    houseCloudData.plushies = houseCloudData.plushies.filter(p => p.id !== plushieId);
    openPlushieShelfModal(false);
    if (typeof saveHouseCloudData === "function") {
      await saveHouseCloudData("🗑️ Boneka dilepas dari rak", false, plushieId);
    }
  }
}

function closePlushieShelfModal() {
  const m = document.getElementById("virsagi-shelf-modal");
  if (m) m.style.display = "none";
}

// ==========================================
// 4. HOOK INTEGRASI DENGAN ENGINE.JS
// ==========================================
function handleClawZoneAction(zone) {
  if (!zone) return false;
  if (zone.actionType === "open_claw_machine") {
    openClawMachineModal();
    return true;
  }
  if (zone.actionType === "house_plushies") {
    openPlushieShelfModal(true);
    return true;
  }
  return false;
}

function handleClawPacket(data) {
  if (!data || !data.type) return false;
  if (data.type === "claw_won" && data.doll) {
    if (typeof houseCloudData !== "undefined") {
      if (!Array.isArray(houseCloudData.plushies)) houseCloudData.plushies = [];
      if (typeof smartMergeHouseData === "function") {
        smartMergeHouseData({ plushies: [data.doll] });
      }
    }
    if (typeof showToast === "function") {
      showToast(`🧸 ${data.doll.caughtBy} dapat ${data.doll.icon} ${data.doll.name} di Mall!`);
    }
    if (typeof playPopSound === "function") playPopSound(820);
    return true;
  }
  return false;
}

registerMallWorld();
injectPlushieShelfIntoHouse();
injectClawMachineUI();
