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

// Data Avatar Lokal (Kamu) & Remote (Pasangan)
const player = {
  name: "Irfan", color: "#60a5fa", x: 160, y: 260, speed: 3,
  bubble: "", bubbleTimer: 0, state: "idle"
};

const partner = {
  name: "Desy", color: "#f472b6", x: 205, y: 260,
  targetX: 205, targetY: 260, // Untuk pergerakan halus (lerp)
  bubble: "", bubbleTimer: 0, state: "idle"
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

  if (role === "irfan") {
    player.name = "Irfan"; player.color = "#60a5fa";
    partner.name = "Desy"; partner.color = "#f472b6";
  } else {
    player.name = "Desy"; player.color = "#f472b6";
    partner.name = "Irfan"; partner.color = "#60a5fa";
  }

  const myPeerId = "virsagi-world-2026-" + role;
  const partnerPeerId = "virsagi-world-2026-" + (role === "irfan" ? "desy" : "irfan");

  peer = new Peer(myPeerId);

  peer.on("open", () => {
    updateConnectionUI(false, `🟡 Menunggu ${partner.name}...`);
    connectToPartner(partnerPeerId);

    // Coba hubungkan ulang otomatis setiap 3 detik jika belum tersambung
    reconnectInterval = setInterval(() => {
      if (!isPartnerConnected) {
        connectToPartner(partnerPeerId);
      }
    }, 3000);
  });

  // Jika pasangan yang lebih dulu masuk dan memanggil kita
  peer.on("connection", (incomingConn) => {
    setupConnection(incomingConn);
  });

  peer.on("error", (err) => {
    // Abaikan error peer-unavailable saat pasangan belum membuka aplikasi
    if (err.type !== "peer-unavailable") {
      console.warn("PeerJS info:", err.type);
    }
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

    // Kirim posisi dan peta kita saat ini agar langsung sinkron
    sendPacket({
      type: "sync_state",
      mapId: currentMapId,
      x: player.x,
      y: player.y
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
      partner.state = data.state || "idle";
      break;

    case "sync_state":
      partner.targetX = data.x;
      partner.targetY = data.y;
      if (data.mapId && data.mapId !== currentMapId && !isTraveling) {
        loadMap(data.mapId, false);
      }
      break;

    case "chat":
      partner.bubble = data.text;
      partner.bubbleTimer = 260;
      playPopSound(720);
      break;

    case "hug":
      spawnHearts((player.x + partner.x) / 2, player.y - 25);
      showToast(`🤗 ${partner.name} memelukmu!`);
      playPopSound(820);
      break;

    case "travel":
      // Ikut naik kereta bersama pasangan secara otomatis
      startTravel(data.destId, data.seconds, false);
      break;

    case "zone_action":
      partner.targetX = data.x;
      partner.targetY = data.y;
      partner.state = data.actionType;
      spawnHearts(data.x, data.y - 25);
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
// LOGIKA PETA, PERJALANAN & INTERAKSI
// ==========================================
function loadMap(mapId, broadcast = true) {
  const map = WORLD_MAPS[mapId];
  if (!map) return;
  currentMapId = mapId;
  player.x = map.spawn.x;
  player.y = map.spawn.y;
  partner.x = map.spawn.x + 42;
  partner.y = map.spawn.y;
  partner.targetX = partner.x;
  partner.targetY = partner.y;
  player.state = "idle";
  partner.state = "idle";
  document.getElementById("location-name").textContent = "📍 " + map.name;
  showToast("Tiba di " + map.name);

  if (broadcast) {
    sendPacket({ type: "sync_state", mapId: currentMapId, x: player.x, y: player.y });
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

// Sistem Chat -> Speech Bubble Real-Time ke HP Pasangan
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
  if (isPartnerConnected) {
    // Mendekat ke posisi pasangan saat online
    player.x = partner.x - 24;
    player.y = partner.y;
    sendPacket({ type: "move", x: player.x, y: player.y, state: "hug" });
    sendPacket({ type: "hug" });
  } else {
    partner.x = player.x + 24;
    partner.y = player.y;
  }
  spawnHearts(player.x + 12, player.y - 25);
  showToast("🤗 Berpelukan hangat!");
  playPopSound(780);
});

// Tombol Interaksi Zona Peta
document.getElementById("btn-interact").addEventListener("click", () => {
  if (!activeZone) return;
  if (activeZone.actionType === "open_travel") {
    openTravelModal();
  } else {
    const offset = myRole === "irfan" ? -18 : 18;
    player.x = activeZone.x + activeZone.width / 2 + offset;
    player.y = activeZone.y + activeZone.height / 2;
    player.state = activeZone.actionType;

    if (!isPartnerConnected) {
      partner.x = player.x + 36;
      partner.y = player.y;
    }

    spawnHearts(player.x, player.y - 25);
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
  if (keys.up) { player.y -= player.speed; moved = true; }
  if (keys.down) { player.y += player.speed; moved = true; }
  if (keys.left) { player.x -= player.speed; moved = true; }
  if (keys.right) { player.x += player.speed; moved = true; }

  player.x = Math.max(25, Math.min(canvas.width - 25, player.x));
  player.y = Math.max(40, Math.min(canvas.height - 25, player.y));

  // Kirim koordinat ke HP pasangan saat bergerak (maksimal 20x per detik agar hemat kuota & mulus)
  if (moved && isPartnerConnected && frameCount % 3 === 0) {
    sendPacket({ type: "move", x: Math.round(player.x), y: Math.round(player.y), state: player.state });
  }

  // Gerak Pasangan: jika online ikuti koordinat asli HP-nya, jika offline ikuti pelan di samping
  if (isPartnerConnected) {
    partner.x += (partner.targetX - partner.x) * 0.25;
    partner.y += (partner.targetY - partner.y) * 0.25;
  } else {
    const dx = (player.x + 38) - partner.x;
    const dy = player.y - partner.y;
    if (Math.hypot(dx, dy) > 45 && player.state === "idle") {
      partner.x += dx * 0.04;
      partner.y += dy * 0.04;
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
}

function drawAvatar(av) {
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(av.x, av.y + 16, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = av.color;
  ctx.beginPath();
  ctx.roundRect(av.x - 11, av.y - 8, 22, 22, 8);
  ctx.fill();

  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(av.x, av.y - 16, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(av.name, av.x, av.y + 30);

  if (av.bubbleTimer > 0 && av.bubble) {
    ctx.font = "12px sans-serif";
    const textWidth = ctx.measureText(av.bubble).width;
    const boxW = Math.max(50, textWidth + 20);
    const boxH = 28;
    const bx = Math.max(8, Math.min(canvas.width - boxW - 8, av.x - boxW / 2));
    const by = av.y - 64;

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 12);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(av.x - 5, by + boxH);
    ctx.lineTo(av.x + 5, by + boxH);
    ctx.lineTo(av.x, by + boxH + 7);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.fillText(av.bubble, bx + boxW / 2, by + 18);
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
    drawAvatar(player);
    drawAvatar(partner);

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

  drawAvatar(partner);
  drawAvatar(player);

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
