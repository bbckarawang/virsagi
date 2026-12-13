const canvas = document.getElementById("worldCanvas");
const ctx = canvas.getContext("2d");

let currentMapId = "stasiun";
let activeZone = null;
let isTraveling = false;
let travelTimer = 0;
let travelTotal = 0;
let targetMapId = "";

// Variabel Multiplayer PeerJS
let peer = null;
let conn = null;
let myRole = "irfan";
let isPartnerConnected = false;
let reconnectInterval = null;

// Preset Tampilan Default Irfan & Desy
const DEFAULT_APPEARANCE = {
  irfan: {
    skin: "#f5cba7",
    hairStyle: "short_spiky",
    hairColor: "#1e293b",
    shirtColor: "#3b82f6",
    pantsColor: "#1e293b",
    accessory: "glasses"
  },
  desy: {
    skin: "#fde68a",
    hairStyle: "long_wavy",
    hairColor: "#271c19",
    shirtColor: "#ec4899",
    pantsColor: "#334155",
    accessory: "star_pin"
  }
};

// Data Avatar Lokal (Kamu) & Remote (Pasangan)
const player = {
  name: "Irfan",
  x: 160, y: 260, speed: 3,
  dir: "down", walkFrame: 0, isMoving: false,
  bubble: "", bubbleTimer: 0, state: "idle",
  hugTimer: 0,
  appearance: { ...DEFAULT_APPEARANCE.irfan }
};

const partner = {
  name: "Desy",
  x: 205, y: 260,
  targetX: 205, targetY: 260,
  dir: "down", walkFrame: 0, isMoving: false,
  bubble: "", bubbleTimer: 0, state: "idle",
  hugTimer: 0,
  appearance: { ...DEFAULT_APPEARANCE.desy }
};

const keys = { up: false, down: false, left: false, right: false };
let floatingHearts = [];

function resizeCanvas() {
  canvas.width = canvas.parentElement.clientWidth;
  canvas.height = canvas.parentElement.clientHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// Efek Suara Lembut (Web Audio API)
function playPopSound(freq = 520) {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + 0.15);
  } catch (e) {}
}

function showToast(text) {
  const toast = document.getElementById("toast");
  toast.textContent = text;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

// ==========================================
// SISTEM MULTIPLAYER PEERJS (2 HP REAL-TIME)
// ==========================================
function initMultiplayer(role) {
  myRole = role;
  document.getElementById("login-overlay").style.display = "none";

  // Muat tampilan tersimpan di perangkat jika ada
  const savedApp = localStorage.getItem("virsagi_avatar_" + role);

  if (role === "irfan") {
    player.name = "Irfan";
    player.appearance = savedApp ? JSON.parse(savedApp) : { ...DEFAULT_APPEARANCE.irfan };
    partner.name = "Desy";
    partner.appearance = { ...DEFAULT_APPEARANCE.desy };
  } else {
    player.name = "Desy";
    player.appearance = savedApp ? JSON.parse(savedApp) : { ...DEFAULT_APPEARANCE.desy };
    partner.name = "Irfan";
    partner.appearance = { ...DEFAULT_APPEARANCE.irfan };
  }

  const myPeerId = "virsagi-world-2026-" + role;
  const partnerPeerId = "virsagi-world-2026-" + (role === "irfan" ? "desy" : "irfan");

  peer = new Peer(myPeerId);

  peer.on("open", () => {
    updateConnectionUI(false, `🟡 Menunggu ${partner.name}...`);
    connectToPartner(partnerPeerId);

    reconnectInterval = setInterval(() => {
      if (!isPartnerConnected) {
        connectToPartner(partnerPeerId);
      }
    }, 3000);
  });

  peer.on("connection", (incomingConn) => {
    setupConnection(incomingConn);
  });

  peer.on("error", (err) => {
    if (err.type !== "peer-unavailable") console.warn("PeerJS info:", err.type);
  });
}

function connectToPartner(partnerPeerId) {
  if (conn && conn.open) return;
  const outgoingConn = peer.connect(partnerPeerId, { reliable: true });
  setupConnection(outgoingConn);
}

function setupConnection(connection) {
  conn = connection;

  conn.on("open", () => {
    isPartnerConnected = true;
    updateConnectionUI(true, `🟢 Terhubung dengan ${partner.name}`);
    showToast(`✨ ${partner.name} bergabung di dunia virtual!`);
    playPopSound(780);

    // Kirim posisi, peta, dan tampilan pakaian kita saat ini
    sendPacket({
      type: "sync_state",
      mapId: currentMapId,
      x: player.x,
      y: player.y,
      appearance: player.appearance
    });
  });

  conn.on("data", (data) => {
    handleIncomingData(data);
  });

  conn.on("close", () => {
    isPartnerConnected = false;
    updateConnectionUI(false, `🟡 ${partner.name} terputus...`);
  });
}

function sendPacket(payload) {
  if (conn && conn.open) {
    conn.send(payload);
  }
}

function handleIncomingData(data) {
  switch (data.type) {
    case "move":
      partner.targetX = data.x;
      partner.targetY = data.y;
      partner.dir = data.dir || "down";
      partner.state = data.state || "idle";
      break;

    case "sync_state":
      partner.targetX = data.x;
      partner.targetY = data.y;
      if (data.appearance) partner.appearance = data.appearance;
      if (data.mapId && data.mapId !== currentMapId && !isTraveling) {
        loadMap(data.mapId, false);
      }
      break;

    case "appearance":
      partner.appearance = data.appearance;
      showToast(`✨ ${partner.name} berganti gaya baru!`);
      break;

    case "chat":
      partner.bubble = data.text;
      partner.bubbleTimer = 260;
      playPopSound(720);
      break;

    case "hug":
      player.hugTimer = 90;
      partner.hugTimer = 90;
      spawnHearts((player.x + partner.x) / 2, player.y - 30);
      showToast(`🤗 ${partner.name} memelukmu!`);
      playPopSound(820);
      break;

    case "travel":
      startTravel(data.destId, data.seconds, false);
      break;

    case "zone_action":
      partner.targetX = data.x;
      partner.targetY = data.y;
      partner.state = data.actionType;
      spawnHearts(data.x, data.y - 30);
      if (data.message) showToast(`${partner.name}: ${data.message}`);
      playPopSound(680);
      break;
  }
}

function updateConnectionUI(online, text) {
  const badge = document.getElementById("conn-status");
  badge.textContent = text;
  badge.className = "badge " + (online ? "online" : "offline");
}

// ==========================================
// LEMARI KUSTOMISASI AVATAR (WARDROBE)
// ==========================================
const CUSTOM_OPTIONS = {
  skins: ["#fde68a", "#f5cba7", "#e0ac69", "#c68642"],
  hairStyles: [
    { id: "short_spiky", label: "Pendek Rapi" },
    { id: "side_part", label: "Belah Samping" },
    { id: "long_wavy", label: "Panjang Terurai" },
    { id: "ponytail", label: "Kuncir Kuda" },
    { id: "beanie", label: "Topi Beanie" }
  ],
  hairColors: ["#1e293b", "#271c19", "#5c3a21", "#9a3412", "#d97706"],
  shirts: ["#3b82f6", "#ec4899", "#10b981", "#8b5cf6", "#f59e0b", "#ef4444", "#f8fafc"],
  accessories: [
    { id: "none", label: "Polos" },
    { id: "glasses", label: "👓 Kacamata" },
    { id: "star_pin", label: "⭐ Jepit Bintang" },
    { id: "scarf", label: "🧣 Syal" }
  ]
};

function openWardrobeModal() {
  renderWardrobeUI();
  document.getElementById("wardrobe-modal").classList.add("active");
  drawWardrobePreview();
}

function saveAndCloseWardrobe() {
  document.getElementById("wardrobe-modal").classList.remove("active");
  localStorage.setItem("virsagi_avatar_" + myRole, JSON.stringify(player.appearance));
  sendPacket({ type: "appearance", appearance: player.appearance });
  showToast("✨ Gaya avatar disimpan!");
  playPopSound(750);
}

function renderWardrobeUI() {
  const app = player.appearance;

  // 1. Warna Kulit
  const skinRow = document.getElementById("opt-skin");
  skinRow.innerHTML = "";
  CUSTOM_OPTIONS.skins.forEach(c => {
    const s = document.createElement("div");
    s.className = "swatch" + (app.skin === c ? " active" : "");
    s.style.background = c;
    s.onclick = () => { app.skin = c; renderWardrobeUI(); drawWardrobePreview(); };
    skinRow.appendChild(s);
  });

  // 2. Gaya Rambut
  const hsRow = document.getElementById("opt-hair-style");
  hsRow.innerHTML = "";
  CUSTOM_OPTIONS.hairStyles.forEach(item => {
    const btn = document.createElement("button");
    btn.className = "chip" + (app.hairStyle === item.id ? " active" : "");
    btn.textContent = item.label;
    btn.onclick = () => { app.hairStyle = item.id; renderWardrobeUI(); drawWardrobePreview(); };
    hsRow.appendChild(btn);
  });

  // 3. Warna Rambut
  const hcRow = document.getElementById("opt-hair-color");
  hcRow.innerHTML = "";
  CUSTOM_OPTIONS.hairColors.forEach(c => {
    const s = document.createElement("div");
    s.className = "swatch" + (app.hairColor === c ? " active" : "");
    s.style.background = c;
    s.onclick = () => { app.hairColor = c; renderWardrobeUI(); drawWardrobePreview(); };
    hcRow.appendChild(s);
  });

  // 4. Warna Baju
  const shirtRow = document.getElementById("opt-shirt");
  shirtRow.innerHTML = "";
  CUSTOM_OPTIONS.shirts.forEach(c => {
    const s = document.createElement("div");
    s.className = "swatch" + (app.shirtColor === c ? " active" : "");
    s.style.background = c;
    s.onclick = () => { app.shirtColor = c; renderWardrobeUI(); drawWardrobePreview(); };
    shirtRow.appendChild(s);
  });

  // 5. Aksesori
  const accRow = document.getElementById("opt-acc");
  accRow.innerHTML = "";
  CUSTOM_OPTIONS.accessories.forEach(item => {
    const btn = document.createElement("button");
    btn.className = "chip" + (app.accessory === item.id ? " active" : "");
    btn.textContent = item.label;
    btn.onclick = () => { app.accessory = item.id; renderWardrobeUI(); drawWardrobePreview(); };
    accRow.appendChild(btn);
  });
}

function drawWardrobePreview() {
  const pCanvas = document.getElementById("previewCanvas");
  const pCtx = pCanvas.getContext("2d");
  pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);

  const previewAvatar = {
    name: player.name,
    x: 60, y: 62,
    dir: "down", walkFrame: 0, isMoving: false,
    bubble: "", bubbleTimer: 0, state: "idle", hugTimer: 0,
    appearance: player.appearance
  };
  drawCharacterSprite(pCtx, previewAvatar, 1.35);
}

// ==========================================
// LOGIKA PETA, PERJALANAN & INTERAKSI
// ==========================================
function loadMap(mapId, broadcast = true) {
  const map = WORLD_MAPS[mapId];
  if (!map) return;
  currentMapId = mapId;
  player.x = map.spawn.x;
  player.y = map.spawn.y;
  partner.x = map.spawn.x + 45;
  partner.y = map.spawn.y;
  partner.targetX = partner.x;
  partner.targetY = partner.y;
  player.state = "idle";
  partner.state = "idle";
  document.getElementById("location-name").textContent = "📍 " + map.name;
  showToast("Tiba di " + map.name);

  if (broadcast) {
    sendPacket({ type: "sync_state", mapId: currentMapId, x: player.x, y: player.y, appearance: player.appearance });
  }
}

function startTravel(destId, seconds, broadcast = true) {
  closeTravelModal();
  if (destId === currentMapId) {
    showToast("Kamu sudah berada di lokasi ini!");
    return;
  }
  isTraveling = true;
  targetMapId = destId;
  travelTotal = seconds * 60;
  travelTimer = travelTotal;
  player.bubble = "Berangkat! 🚆";
  player.bubbleTimer = 150;
  playPopSound(660);

  if (broadcast) {
    sendPacket({ type: "travel", destId: destId, seconds: seconds });
  }
}

function openTravelModal() {
  const list = document.getElementById("destination-list");
  list.innerHTML = "";
  MAP_REGISTRY.forEach(dest => {
    const btn = document.createElement("button");
    btn.className = "dest-btn";
    btn.innerHTML = `<span>${dest.label}</span><small>${dest.travelSeconds} dtk</small>`;
    btn.onclick = () => startTravel(dest.id, dest.travelSeconds, true);
    list.appendChild(btn);
  });
  document.getElementById("travel-modal").classList.add("active");
}
function closeTravelModal() {
  document.getElementById("travel-modal").classList.remove("active");
}

// Kontrol D-Pad & Keyboard
document.querySelectorAll(".dpad button").forEach(btn => {
  const dir = btn.dataset.dir;
  btn.addEventListener("pointerdown", () => { keys[dir] = true; player.state = "idle"; });
  btn.addEventListener("pointerup", () => { keys[dir] = false; });
  btn.addEventListener("pointerleave", () => { keys[dir] = false; });
});

window.addEventListener("keydown", e => {
  if (e.key === "ArrowUp") keys.up = true;
  if (e.key === "ArrowDown") keys.down = true;
  if (e.key === "ArrowLeft") keys.left = true;
  if (e.key === "ArrowRight") keys.right = true;
});
window.addEventListener("keyup", e => {
  if (e.key === "ArrowUp") keys.up = false;
  if (e.key === "ArrowDown") keys.down = false;
  if (e.key === "ArrowLeft") keys.left = false;
  if (e.key === "ArrowRight") keys.right = false;
});

// Sistem Chat -> Speech Bubble Real-Time
document.getElementById("chat-form").addEventListener("submit", e => {
  e.preventDefault();
  const input = document.getElementById("chat-input");
  const msg = input.value.trim();
  if (!msg) return;
  player.bubble = msg;
  player.bubbleTimer = 260;
  input.value = "";
  playPopSound(580);

  sendPacket({ type: "chat", text: msg });
});

// Tombol Peluk Pasangan
document.getElementById("btn-hug").addEventListener("click", () => {
  player.hugTimer = 90;
  partner.hugTimer = 90;
  if (isPartnerConnected) {
    player.x = partner.x - 24;
    player.y = partner.y;
    player.dir = "right";
    sendPacket({ type: "move", x: player.x, y: player.y, dir: "right", state: "hug" });
    sendPacket({ type: "hug" });
  } else {
    partner.x = player.x + 24;
    partner.y = player.y;
  }
  spawnHearts(player.x + 12, player.y - 30);
  showToast("🤗 Berpelukan hangat!");
  playPopSound(780);
});

// Tombol Interaksi Zona Peta
document.getElementById("btn-interact").addEventListener("click", () => {
  if (!activeZone) return;
  if (activeZone.actionType === "open_travel") {
    openTravelModal();
  } else {
    const offset = myRole === "irfan" ? -20 : 20;
    player.x = activeZone.x + activeZone.width / 2 + offset;
    player.y = activeZone.y + activeZone.height / 2;
    player.state = activeZone.actionType;
    player.dir = "down";

    if (!isPartnerConnected) {
      partner.x = player.x + 40;
      partner.y = player.y;
      partner.state = activeZone.actionType;
    }

    spawnHearts(player.x, player.y - 30);
    showToast(activeZone.message || "Beraktivitas bersama!");
    playPopSound(680);

    sendPacket({
      type: "zone_action",
      x: player.x,
      y: player.y,
      actionType: activeZone.actionType,
      message: activeZone.message
    });
  }
});

function spawnHearts(x, y) {
  for (let i = 0; i < 6; i++) {
    floatingHearts.push({
      x: x + (Math.random() * 30 - 15),
      y: y,
      vy: -1 - Math.random(),
      alpha: 1
    });
  }
}

let frameCount = 0;
function update() {
  frameCount++;

  if (isTraveling) {
    travelTimer--;
    if (travelTimer <= 0) {
      isTraveling = false;
      loadMap(targetMapId, false);
    }
    return;
  }

  let moved = false;
  if (keys.up) { player.y -= player.speed; player.dir = "up"; moved = true; }
  if (keys.down) { player.y += player.speed; player.dir = "down"; moved = true; }
  if (keys.left) { player.x -= player.speed; player.dir = "left"; moved = true; }
  if (keys.right) { player.x += player.speed; player.dir = "right"; moved = true; }

  player.isMoving = moved;
  if (moved) player.walkFrame += 0.25;

  player.x = Math.max(25, Math.min(canvas.width - 25, player.x));
  player.y = Math.max(45, Math.min(canvas.height - 30, player.y));

  if (moved && isPartnerConnected && frameCount % 3 === 0) {
    sendPacket({
      type: "move",
      x: Math.round(player.x),
      y: Math.round(player.y),
      dir: player.dir,
      state: player.state
    });
  }

  // Update pergerakan pasangan
  if (isPartnerConnected) {
    const pdx = partner.targetX - partner.x;
    const pdy = partner.targetY - partner.y;
    partner.isMoving = Math.hypot(pdx, pdy) > 1.5;
    if (partner.isMoving) partner.walkFrame += 0.25;
    partner.x += pdx * 0.25;
    partner.y += pdy * 0.25;
  } else {
    const dx = (player.x + 42) - partner.x;
    const dy = player.y - partner.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 48 && player.state === "idle") {
      partner.x += dx * 0.04;
      partner.y += dy * 0.04;
      partner.isMoving = true;
      partner.walkFrame += 0.2;
      partner.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    } else {
      partner.isMoving = false;
    }
  }

  // Cek Zona Interaksi Peta
  const map = WORLD_MAPS[currentMapId];
  activeZone = null;
  if (map && map.zones) {
    for (const z of map.zones) {
      if (player.x > z.x && player.x < z.x + z.width && player.y > z.y && player.y < z.y + z.height) {
        activeZone = z;
        break;
      }
    }
  }

  const btnInteract = document.getElementById("btn-interact");
  if (activeZone) {
    btnInteract.style.display = "block";
    btnInteract.textContent = activeZone.label;
  } else {
    btnInteract.style.display = "none";
  }

  if (player.bubbleTimer > 0) player.bubbleTimer--;
  if (partner.bubbleTimer > 0) partner.bubbleTimer--;
  if (player.hugTimer > 0) player.hugTimer--;
  if (partner.hugTimer > 0) partner.hugTimer--;
}

// ==========================================
// RENDERER KARAKTER CHIBI & SPEECH BUBBLE
// ==========================================
function drawCharacterSprite(targetCtx, av, scale = 1) {
  const app = av.appearance;
  const bounce = av.isMoving ? Math.abs(Math.sin(av.walkFrame)) * 2.5 : 0;
  const legSwing = av.isMoving ? Math.sin(av.walkFrame) * 4 : 0;
  const isSitting = av.state === "sit" || av.state === "eat" || isTraveling;

  targetCtx.save();
  targetCtx.translate(av.x, av.y);
  targetCtx.scale(scale, scale);

  // 1. Bayangan bawah kaki
  targetCtx.fillStyle = "rgba(0,0,0,0.35)";
  targetCtx.beginPath();
  targetCtx.ellipse(0, 18, 13, 5, 0, 0, Math.PI * 2);
  targetCtx.fill();

  // 2. Rambut Belakang (jika gaya rambut panjang / ponytail)
  targetCtx.fillStyle = app.hairColor;
  if (app.hairStyle === "long_wavy") {
    targetCtx.beginPath();
    targetCtx.roundRect(-14, -22 - bounce, 28, 30, 10);
    targetCtx.fill();
  } else if (app.hairStyle === "ponytail") {
    targetCtx.beginPath();
    targetCtx.arc(11, -18 - bounce, 7, 0, Math.PI * 2);
    targetCtx.fill();
  }

  // 3. Kaki (animasi jalan atau posisi duduk)
  targetCtx.fillStyle = app.pantsColor;
  if (isSitting) {
    // Kaki tertekuk ke depan saat duduk
    targetCtx.beginPath();
    targetCtx.roundRect(-8, 8, 6, 7, 3);
    targetCtx.roundRect(2, 8, 6, 7, 3);
    targetCtx.fill();
  } else {
    targetCtx.beginPath();
    targetCtx.roundRect(-7, 8 + legSwing * 0.5, 5, 10, 2.5);
    targetCtx.roundRect(2, 8 - legSwing * 0.5, 5, 10, 2.5);
    targetCtx.fill();
  }

  // 4. Badan / Baju
  targetCtx.fillStyle = app.shirtColor;
  targetCtx.beginPath();
  targetCtx.roundRect(-10, -6 - bounce, 20, 17, 6);
  targetCtx.fill();

  // Aksesori Syal
  if (app.accessory === "scarf") {
    targetCtx.fillStyle = "#f43f5e";
    targetCtx.beginPath();
    targetCtx.roundRect(-10, -7 - bounce, 20, 5, 3);
    targetCtx.roundRect(3, -5 - bounce, 5, 11, 2);
    targetCtx.fill();
  }

  // 5. Tangan (mengayun saat jalan / terangkat saat peluk)
  targetCtx.fillStyle = app.skin;
  const armY = av.hugTimer > 0 ? -7 : -3 - bounce;
  targetCtx.beginPath();
  targetCtx.arc(-12, armY - legSwing * 0.4, 3.5, 0, Math.PI * 2);
  targetCtx.arc(12, armY + legSwing * 0.4, 3.5, 0, Math.PI * 2);
  targetCtx.fill();

  // 6. Kepala
  targetCtx.fillStyle = app.skin;
  targetCtx.beginPath();
  targetCtx.arc(0, -18 - bounce, 12, 0, Math.PI * 2);
  targetCtx.fill();

  // 7. Wajah (Mata berkedip, Pipi Merona & Mulut Ekspresif)
  const isBlinking = (Math.floor(frameCount / 140) % 1 === 0) && (frameCount % 140 > 134);
  if (av.dir !== "up") {
    const eyeOffsetX = av.dir === "left" ? -3 : av.dir === "right" ? 3 : 0;

    // Mata
    targetCtx.fillStyle = "#0f172a";
    if (isBlinking || av.hugTimer > 0) {
      // Mata melengkung bahagia saat kedip / dipeluk
      targetCtx.lineWidth = 1.6;
      targetCtx.strokeStyle = "#0f172a";
      targetCtx.beginPath();
      targetCtx.arc(-4 + eyeOffsetX, -18 - bounce, 2.2, Math.PI, 0);
      targetCtx.stroke();
      targetCtx.beginPath();
      targetCtx.arc(4 + eyeOffsetX, -18 - bounce, 2.2, Math.PI, 0);
      targetCtx.stroke();
    } else {
      targetCtx.beginPath();
      targetCtx.arc(-4 + eyeOffsetX, -18 - bounce, 1.8, 0, Math.PI * 2);
      targetCtx.arc(4 + eyeOffsetX, -18 - bounce, 1.8, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Pipi merona (blush) saat berpelukan atau makan
    if (av.hugTimer > 0 || av.state === "eat") {
      targetCtx.fillStyle = "rgba(244, 63, 94, 0.45)";
      targetCtx.beginPath();
      targetCtx.ellipse(-6 + eyeOffsetX, -15 - bounce, 2.5, 1.4, 0, 0, Math.PI * 2);
      targetCtx.ellipse(6 + eyeOffsetX, -15 - bounce, 2.5, 1.4, 0, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Mulut (terbuka bergerak saat sedang bicara/bubble muncul)
    targetCtx.fillStyle = "#be123c";
    if (av.bubbleTimer > 0 && Math.floor(frameCount / 8) % 2 === 0) {
      targetCtx.beginPath();
      targetCtx.arc(eyeOffsetX, -13 - bounce, 2, 0, Math.PI * 2);
      targetCtx.fill();
    } else {
      targetCtx.strokeStyle = "#7f1d1d";
      targetCtx.lineWidth = 1.4;
      targetCtx.beginPath();
      targetCtx.arc(eyeOffsetX, -14 - bounce, 2.5, 0.15 * Math.PI, 0.85 * Math.PI);
      targetCtx.stroke();
    }

    // Aksesori Kacamata
    if (app.accessory === "glasses") {
      targetCtx.strokeStyle = "#e2e8f0";
      targetCtx.lineWidth = 1.2;
      targetCtx.strokeRect(-7.5 + eyeOffsetX, -20.5 - bounce, 6, 4.5);
      targetCtx.strokeRect(1.5 + eyeOffsetX, -20.5 - bounce, 6, 4.5);
      targetCtx.beginPath();
      targetCtx.moveTo(-1.5 + eyeOffsetX, -18.5 - bounce);
      targetCtx.lineTo(1.5 + eyeOffsetX, -18.5 - bounce);
      targetCtx.stroke();
    }
  }

  // 8. Rambut Depan / Poni / Topi
  targetCtx.fillStyle = app.hairColor;
  if (app.hairStyle === "beanie") {
    targetCtx.fillStyle = "#6366f1";
    targetCtx.beginPath();
    targetCtx.arc(0, -21 - bounce, 12.5, Math.PI, 0);
    targetCtx.fill();
    targetCtx.fillStyle = "#a5b4fc";
    targetCtx.fillRect(-12.5, -23 - bounce, 25, 3.5);
  } else {
    targetCtx.beginPath();
    targetCtx.arc(0, -20 - bounce, 12.3, Math.PI * 0.95, Math.PI * 2.05);
    targetCtx.fill();

    if (app.hairStyle === "short_spiky") {
      targetCtx.beginPath();
      targetCtx.moveTo(-6, -30 - bounce); targetCtx.lineTo(-2, -35 - bounce); targetCtx.lineTo(2, -30 - bounce);
      targetCtx.moveTo(0, -30 - bounce); targetCtx.lineTo(5, -35 - bounce); targetCtx.lineTo(8, -29 - bounce);
      targetCtx.fill();
    } else if (app.hairStyle === "side_part") {
      targetCtx.beginPath();
      targetCtx.moveTo(-11, -21 - bounce);
      targetCtx.quadraticCurveTo(0, -16 - bounce, 11, -24 - bounce);
      targetCtx.lineTo(11, -28 - bounce);
      targetCtx.lineTo(-11, -28 - bounce);
      targetCtx.fill();
    }
  }

  // Aksesori Jepit Bintang Virgo/Sagittarius
  if (app.accessory === "star_pin" && av.dir !== "up") {
    targetCtx.fillStyle = "#facc15";
    targetCtx.beginPath();
    targetCtx.arc(7, -25 - bounce, 2.8, 0, Math.PI * 2);
    targetCtx.fill();
  }

  targetCtx.restore();

  // 9. Nama & Speech Bubble (hanya di canvas utama, bukan preview)
  if (scale === 1) {
    targetCtx.fillStyle = "#e2e8f0";
    targetCtx.font = "bold 11px sans-serif";
    targetCtx.textAlign = "center";
    targetCtx.fillText(av.name, av.x, av.y + 30);

    if (av.bubbleTimer > 0 && av.bubble) {
      targetCtx.font = "12px sans-serif";
      const textWidth = targetCtx.measureText(av.bubble).width;
      const boxW = Math.max(50, textWidth + 20);
      const boxH = 28;
      const bx = Math.max(8, Math.min(canvas.width - boxW - 8, av.x - boxW / 2));
      const by = av.y - 72;

      targetCtx.fillStyle = "#ffffff";
      targetCtx.beginPath();
      targetCtx.roundRect(bx, by, boxW, boxH, 12);
      targetCtx.fill();

      targetCtx.beginPath();
      targetCtx.moveTo(av.x - 5, by + boxH);
      targetCtx.lineTo(av.x + 5, by + boxH);
      targetCtx.lineTo(av.x, by + boxH + 7);
      targetCtx.fill();

      targetCtx.fillStyle = "#0f172a";
      targetCtx.fillText(av.bubble, bx + boxW / 2, by + 18);
    }
  }
}

function draw() {
  const time = Date.now() * 0.002;

  if (isTraveling) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(20, 80, canvas.width - 40, 160);
    const treeX = (canvas.width - ((Date.now() * 0.3) % (canvas.width + 100)));
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.arc(treeX, 190, 35, 0, Math.PI * 2);
    ctx.fill();

    player.x = canvas.width / 2 - 22;
    player.y = 260 + Math.sin(time * 8) * 1.5;
    partner.x = canvas.width / 2 + 22;
    partner.y = 260 + Math.sin(time * 8) * 1.5;
    drawCharacterSprite(ctx, player, 1);
    drawCharacterSprite(ctx, partner, 1);

    const progress = 1 - (travelTimer / travelTotal);
    ctx.fillStyle = "#334155";
    ctx.fillRect(40, 330, canvas.width - 80, 12);
    ctx.fillStyle = "#6366f1";
    ctx.fillRect(40, 330, (canvas.width - 80) * progress, 12);

    ctx.fillStyle = "#fff";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`🚆 Menuju ${WORLD_MAPS[targetMapId].name}... (${Math.ceil(travelTimer / 60)}d)`, canvas.width / 2, 365);
    return;
  }

  const map = WORLD_MAPS[currentMapId];
  ctx.fillStyle = map.bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (map.onRender) map.onRender(ctx, canvas.width, canvas.height, time);

  if (map.zones) {
    map.zones.forEach(z => {
      ctx.fillStyle = z.color + "33";
      ctx.strokeStyle = z.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(z.x, z.y, z.width, z.height, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(z.label, z.x + z.width / 2, z.y + z.height / 2 + 4);
    });
  }

  // Urutkan kedalaman layar (Y-sorting) agar karakter di depan menutupi yang di belakang secara alami
  if (partner.y < player.y) {
    drawCharacterSprite(ctx, partner, 1);
    drawCharacterSprite(ctx, player, 1);
  } else {
    drawCharacterSprite(ctx, player, 1);
    drawCharacterSprite(ctx, partner, 1);
  }

  floatingHearts.forEach((h, i) => {
    h.y += h.vy;
    h.alpha -= 0.015;
    ctx.globalAlpha = Math.max(0, h.alpha);
    ctx.font = "16px sans-serif";
    ctx.fillText("❤️", h.x, h.y);
    ctx.globalAlpha = 1;
    if (h.alpha <= 0) floatingHearts.splice(i, 1);
  });
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

loadMap("stasiun", false);
loop();
