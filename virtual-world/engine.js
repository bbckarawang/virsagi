const canvas = document.getElementById("worldCanvas");
const ctx = canvas.getContext("2d");

const LOGICAL_W = 360;
const LOGICAL_H = 520;

let currentMapId = "stasiun";
let activeZone = null;
let isTraveling = false;
let travelTimer = 0;
let travelTotal = 0;
let targetMapId = "";

const mapImageCache = {};

// ==========================================
// SISTEM KONEKSI ANTI-GAGAL (P2P + TURN + CLOUD PRESENCE FALLBACK)
// ==========================================
const SIGNALING_NPOINT_URL = "https://api.npoint.io/06278a986aee142dc219";

let peer = null;
let conn = null;
let pendingConn = null;
let myRole = "irfan";
let myActivePeerId = "";
let isPeerDirectConnected = false; // Status jalur P2P langsung
let isPartnerOnlineCloud = false;  // Status kehadiran pasangan via Cloud
let isPartnerConnected = false;    // Gabungan: true jika P2P ATAU Cloud Presence aktif
let cloudSyncLoop = null;
let heartbeatInterval = null;
let lastPartnerPong = 0;
let lastDialAttempt = 0;
let lastSeenPartnerChat = "";
let isCloudBusy = false;

// Preset Tampilan Default Irfan & Desy
const DEFAULT_APPEARANCE = {
  irfan: {
    skin: "#f5cba7",
    hairStyle: "blue_cap",
    hairColor: "#1e293b",
    outfitStyle: "casual",
    shirtColor: "#1e3a8a",
    pantsColor: "#111827",
    accessory: "glasses"
  },
  desy: {
    skin: "#fde68a",
    hairStyle: "hijab",
    hairColor: "#111827",
    outfitStyle: "casual",
    shirtColor: "#7f1d1d",
    pantsColor: "#111827",
    accessory: "star_pin"
  }
};

const player = {
  name: "Irfan",
  x: 180, y: 270, speed: 3,
  dir: "down", walkFrame: 0, isMoving: false,
  bubble: "", bubbleTimer: 0, state: "idle",
  hugTimer: 0, sadTimer: 0,
  emote: "none", emoteTimer: 0,
  heldItem: null, heldTimer: 0,
  appearance: { ...DEFAULT_APPEARANCE.irfan }
};

const partner = {
  name: "Desy",
  x: 205, y: 270,
  targetX: 205, targetY: 270,
  dir: "down", walkFrame: 0, isMoving: false,
  bubble: "", bubbleTimer: 0, state: "idle",
  hugTimer: 0, sadTimer: 0,
  emote: "none", emoteTimer: 0,
  heldItem: null, heldTimer: 0,
  appearance: { ...DEFAULT_APPEARANCE.desy }
};

const keys = { up: false, down: false, left: false, right: false };
let floatingHearts = [];

// ==========================================
// SIMPAN & PULIHKAN SESI TERAKHIR (RESUME)
// ==========================================
function saveSessionProgress() {
  if (!myRole) return;
  try {
    localStorage.setItem("virsagi_session_" + myRole, JSON.stringify({
      mapId: currentMapId,
      x: Math.round(player.x),
      y: Math.round(player.y),
      dir: player.dir,
      updatedAt: Date.now()
    }));
  } catch (e) {}
}

function restoreSessionProgress(role) {
  try {
    const raw = localStorage.getItem("virsagi_session_" + role);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (saved && saved.mapId && WORLD_MAPS[saved.mapId]) {
      currentMapId = saved.mapId;
      player.x = Math.max(24, Math.min(LOGICAL_W - 24, saved.x || WORLD_MAPS[saved.mapId].spawn.x));
      player.y = Math.max(45, Math.min(LOGICAL_H - 35, saved.y || WORLD_MAPS[saved.mapId].spawn.y));
      player.dir = saved.dir || "down";
      document.getElementById("location-name").textContent = "📍 " + WORLD_MAPS[saved.mapId].name;
      return true;
    }
  } catch (e) {}
  return false;
}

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
// MINI CHAT LOG & EKSPRESI AVATAR
// ==========================================
function appendChatLog(senderName, text, isPartner = false) {
  const box = document.getElementById("chat-history-overlay");
  if (!box) return;
  const item = document.createElement("div");
  item.className = "chat-log-item" + (isPartner ? " partner" : "");
  item.innerHTML = `<strong>${senderName}:</strong> ${text}`;
  box.appendChild(item);
  while (box.children.length > 3) box.removeChild(box.firstChild);
  setTimeout(() => { if (item.parentNode) item.remove(); }, 15000);
}

function toggleEmoteBar() {
  const bar = document.getElementById("emote-bar");
  if (!bar) return;
  bar.style.display = bar.style.display === "flex" ? "none" : "flex";
}

function triggerEmote(emoteType, broadcast = true) {
  const bar = document.getElementById("emote-bar");
  if (bar) bar.style.display = "none";

  player.emote = emoteType;
  player.emoteTimer = emoteType === "sleep" ? 900 : 260;
  if (emoteType === "kiss") spawnHearts(player.x, player.y - 30);
  playPopSound(emoteType === "kiss" ? 840 : 620);

  if (broadcast) {
    sendPacket({ type: "emote", emote: emoteType });
  }
}

// ==========================================
// KATALOG JAJAN MAKANAN & MINUMAN (ITEMS.JS)
// ==========================================
function openFoodModal() {
  const grid = document.getElementById("food-grid");
  if (!grid || typeof FOOD_DRINK_ITEMS === "undefined") {
    showToast("Katalog jajan belum dimuat");
    return;
  }
  grid.innerHTML = "";
  FOOD_DRINK_ITEMS.forEach(item => {
    const btn = document.createElement("button");
    btn.className = "chip";
    btn.style.cssText = "padding:9px 8px;text-align:left;font-size:11.5px;display:flex;align-items:center;gap:6px;";
    btn.innerHTML = `<span style="font-size:16px;">${item.icon}</span><span>${item.name}</span>`;
    btn.onclick = () => useFoodDrinkItem(item, true);
    grid.appendChild(btn);
  });
  document.getElementById("food-modal").classList.add("active");
}

function closeFoodModal() {
  document.getElementById("food-modal").classList.remove("active");
}

function useFoodDrinkItem(item, broadcast = true) {
  closeFoodModal();
  player.heldItem = item;
  player.heldTimer = 1200;
  player.state = "eat";
  player.bubble = item.msg;
  player.bubbleTimer = 360;
  appendChatLog(player.name, item.msg, false);
  spawnHearts(player.x, player.y - 30);
  playPopSound(740);

  if (broadcast) {
    sendPacket({ type: "use_item", item: item });
  }
}

// ==========================================
// NOTIFIKASI BESAR SAAT KELUAR & EMOT SEDIH
// ==========================================
function triggerPartnerLeftAlert(partnerName, isNetworkDrop = false) {
  player.sadTimer = 240;
  document.getElementById("leave-title").textContent = isNetworkDrop
    ? `Sinyal ${partnerName} Terputus`
    : `${partnerName} Keluar dari Virsagiland`;
  document.getElementById("leave-desc").textContent = isNetworkDrop
    ? `Menunggu ${partnerName} kembali tersambung...`
    : `Yah, ${partnerName} baru saja pamit dari Virsagiland...`;
  const banner = document.getElementById("leave-banner");
  banner.classList.add("show");
  playPopSound(320);

  setTimeout(() => {
    banner.classList.remove("show");
  }, 3200);
}

function openExitModal() {
  document.getElementById("exit-modal").classList.add("active");
}
function closeExitModal() {
  document.getElementById("exit-modal").classList.remove("active");
}
function confirmExitWorld() {
  saveSessionProgress();
  sendPacket({ type: "leave", name: player.name });
  syncCloudPresence(true); // Tandai offline di cloud

  setTimeout(() => {
    if (cloudSyncLoop) clearInterval(cloudSyncLoop);
    if (heartbeatInterval) clearInterval(heartbeatInterval);
    if (conn && conn.open) conn.close();
    if (peer) peer.destroy();
    window.location.href = "../index.html";
  }, 220);
}

window.addEventListener("beforeunload", () => {
  saveSessionProgress();
  sendPacket({ type: "leave", name: player.name });
});

window.addEventListener("online", () => {
  if (!myRole) return;
  showToast("🌐 Jaringan aktif kembali!");
  forceResetAndReconnect();
});

// ==========================================
// SINKRONISASI PRESENCE & POSISI VIA CLOUD (ANTI RACE-CONDITION)
// ==========================================
async function syncCloudPresence(isLeaving = false) {
  if (!myRole || isCloudBusy) return;
  isCloudBusy = true;

  const partnerRole = myRole === "irfan" ? "desy" : "irfan";

  try {
    const res = await fetch(`${SIGNALING_NPOINT_URL}?t=${Date.now()}`, { cache: "no-store" });
    const data = res.ok ? await res.json() : {};
    const peers = (data && typeof data.activePeers === "object") ? data.activePeers : {};

    // 1. Cek status kehadiran pasangan dari Cloud (dianggap online jika aktif dalam 18 detik terakhir)
    const pInfo = peers[partnerRole];
    const partnerFresh = pInfo && pInfo.online && (Date.now() - pInfo.updatedAt < 18000);

    if (partnerFresh) {
      if (!isPartnerOnlineCloud) {
        isPartnerOnlineCloud = true;
        refreshOverallStatus();
        if (!isPeerDirectConnected) {
          showToast(`🟢 ${partner.name} sudah masuk ke Virsagiland!`);
          playPopSound(780);
          spawnHearts(player.x, player.y - 25);
        }
      }

      // Jika jalur P2P langsung belum tembus (misal beda operator seluler), gunakan data Cloud sebagai jembatan real-time!
      if (!isPeerDirectConnected) {
        if (typeof pInfo.x === "number" && typeof pInfo.y === "number") {
          partner.targetX = pInfo.x;
          partner.targetY = pInfo.y;
          partner.dir = pInfo.dir || "down";
          partner.state = pInfo.state || "idle";
          if (Math.hypot(partner.x - pInfo.x, partner.y - pInfo.y) > 90) {
            partner.x = pInfo.x;
            partner.y = pInfo.y;
          }
        }
        if (pInfo.appearance) {
          partner.appearance = { ...partner.appearance, ...pInfo.appearance };
        }
        if (pInfo.chat && pInfo.chatId && pInfo.chatId !== lastSeenPartnerChat) {
          lastSeenPartnerChat = pInfo.chatId;
          partner.bubble = pInfo.chat;
          partner.bubbleTimer = 540;
          appendChatLog(partner.name, pInfo.chat, true);
          playPopSound(720);
        }
        if (pInfo.mapId && pInfo.mapId !== currentMapId && !isTraveling) {
          loadMap(pInfo.mapId, false, true);
        }
      }

      // Coba sambungkan jalur P2P langsung jika ID pasangan tersedia & belum P2P
      if (!isPeerDirectConnected && pInfo.id && (Date.now() - lastDialAttempt > 5000)) {
        // Hanya Irfan yang melakukan dial agar tidak tabrakan panggilan dua arah
        if (myRole === "irfan") {
          dialPartnerPeer(pInfo.id);
        }
      }
    } else if (isPartnerOnlineCloud) {
      isPartnerOnlineCloud = false;
      isPeerDirectConnected = false;
      refreshOverallStatus();
      triggerPartnerLeftAlert(partner.name, false);
    }

    // 2. Tulis status terbaru saya ke Cloud (hanya memperbarui slot milik saya sendiri!)
    peers[myRole] = isLeaving ? {
      online: false,
      id: "",
      updatedAt: 0
    } : {
      online: true,
      id: myActivePeerId,
      mapId: currentMapId,
      x: Math.round(player.x),
      y: Math.round(player.y),
      dir: player.dir,
      state: player.state,
      appearance: player.appearance,
      chat: player.bubbleTimer > 0 ? player.bubble : "",
      chatId: player.bubbleTimer > 0 ? (player.bubble + "_" + Math.floor(Date.now() / 15000)) : "",
      updatedAt: Date.now()
    };

    const updatedPayload = { ...data, activePeers: peers };
    await fetch(SIGNALING_NPOINT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedPayload)
    });
  } catch (e) {}
  finally {
    isCloudBusy = false;
  }
}

function refreshOverallStatus() {
  isPartnerConnected = isPeerDirectConnected || isPartnerOnlineCloud;
  if (isPeerDirectConnected) {
    updateConnectionUI(true, `🟢 ${partner.name} (P2P)`);
  } else if (isPartnerOnlineCloud) {
    updateConnectionUI(true, `🟢 ${partner.name} (Online)`);
  } else {
    updateConnectionUI(false, `🟡 Menunggu ${partner.name}`);
  }
}

function dialPartnerPeer(targetPeerId) {
  if (!peer || peer.destroyed || isPeerDirectConnected || !targetPeerId) return;
  lastDialAttempt = Date.now();

  if (pendingConn) {
    try { pendingConn.close(); } catch (e) {}
    pendingConn = null;
  }

  try {
    const outgoing = peer.connect(targetPeerId, {
      reliable: true,
      serialization: "json"
    });
    if (outgoing) {
      pendingConn = outgoing;
      setupConnection(outgoing);
    }
  } catch (e) {}
}

function forceResetAndReconnect() {
  isPeerDirectConnected = false;
  lastDialAttempt = 0;
  if (pendingConn) { try { pendingConn.close(); } catch (e) {} pendingConn = null; }
  if (conn) { try { conn.close(); } catch (e) {} conn = null; }
  refreshOverallStatus();
  initMultiplayer(myRole, true);
}

function initMultiplayer(role, isAutoRetry = false) {
  myRole = role;
  document.getElementById("login-overlay").style.display = "none";

  if (cloudSyncLoop) clearInterval(cloudSyncLoop);
  if (heartbeatInterval) clearInterval(heartbeatInterval);
  if (pendingConn) { try { pendingConn.close(); } catch (e) {} pendingConn = null; }
  if (conn) { try { conn.close(); } catch (e) {} conn = null; }
  if (peer) { try { peer.destroy(); } catch (e) {} peer = null; }

  const savedApp = localStorage.getItem("virsagi_avatar_v2_" + role);

  if (role === "irfan") {
    player.name = "Irfan";
    player.appearance = savedApp ? { ...DEFAULT_APPEARANCE.irfan, ...JSON.parse(savedApp) } : { ...DEFAULT_APPEARANCE.irfan };
    partner.name = "Desy";
    partner.appearance = { ...DEFAULT_APPEARANCE.desy };
  } else {
    player.name = "Desy";
    player.appearance = savedApp ? { ...DEFAULT_APPEARANCE.desy, ...JSON.parse(savedApp) } : { ...DEFAULT_APPEARANCE.desy };
    partner.name = "Irfan";
    partner.appearance = { ...DEFAULT_APPEARANCE.irfan };
  }

  if (!isAutoRetry) {
    const resumed = restoreSessionProgress(role);
    if (resumed) {
      showToast(`📍 Melanjutkan dari ${WORLD_MAPS[currentMapId].name}`);
    }
  }

  const badge = document.getElementById("conn-status");
  if (badge) {
    badge.style.cursor = "pointer";
    badge.title = "Ketuk untuk segarkan koneksi";
    badge.onclick = () => {
      showToast(`🔄 Menyegarkan koneksi dengan ${partner.name}...`);
      syncCloudPresence(false);
    };
  }

  const uniqueSuffix = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  myActivePeerId = `virsagiland26-${role}-${uniqueSuffix}`;

  // Tambahkan Server TURN Publik agar bisa menembus jaringan Seluler <-> Wi-Fi
  peer = new Peer(myActivePeerId, {
    debug: 0,
    config: {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun.relay.metered.ca:80" },
        {
          urls: "turn:global.relay.metered.ca:80",
          username: "e8dd65b92f62d3e365b807c9",
          credential: "uWdWNmkhvyqTEAcO"
        },
        {
          urls: "turn:global.relay.metered.ca:443?transport=tcp",
          username: "e8dd65b92f62d3e365b807c9",
          credential: "uWdWNmkhvyqTEAcO"
        }
      ],
      iceCandidatePoolSize: 10
    }
  });

  peer.on("open", (id) => {
    myActivePeerId = id;
    refreshOverallStatus();
    syncCloudPresence(false);

    // Loop sinkronisasi Cloud setiap 2.2 detik (menggerakkan avatar & menyalakan indikator hijau)
    cloudSyncLoop = setInterval(() => {
      syncCloudPresence(false);
    }, 2200);

    // Heartbeat P2P langsung tiap 2 detik
    heartbeatInterval = setInterval(() => {
      if (isPeerDirectConnected && conn && conn.open) {
        sendPacket({ type: "ping", t: Date.now() });
        if (Date.now() - lastPartnerPong > 5500) {
          isPeerDirectConnected = false;
          try { conn.close(); } catch (e) {}
          conn = null;
          refreshOverallStatus();
        }
      }
    }, 2000);
  });

  peer.on("connection", (incomingConn) => {
    if (isPeerDirectConnected && conn && conn.open && (Date.now() - lastPartnerPong < 4500)) {
      try { incomingConn.close(); } catch (e) {}
      return;
    }
    setupConnection(incomingConn);
  });

  peer.on("disconnected", () => {
    if (peer && !peer.destroyed) {
      try { peer.reconnect(); } catch (e) {}
    }
  });
}

function setupConnection(connection) {
  connection.on("open", () => {
    if (conn && conn !== connection) {
      try { conn.close(); } catch (e) {}
    }
    if (pendingConn && pendingConn !== connection) {
      try { pendingConn.close(); } catch (e) {}
    }

    conn = connection;
    pendingConn = null;
    isPeerDirectConnected = true;
    isPartnerOnlineCloud = true;
    lastPartnerPong = Date.now();
    player.sadTimer = 0;
    partner.sadTimer = 0;
    document.getElementById("leave-banner").classList.remove("show");

    spawnHearts(player.x, player.y - 25);
    refreshOverallStatus();
    showToast(`✨ ${partner.name} terhubung langsung!`);
    playPopSound(780);

    sendPacket({
      type: "sync_state",
      mapId: currentMapId,
      x: player.x,
      y: player.y,
      dir: player.dir,
      appearance: player.appearance
    });
  });

  connection.on("data", (data) => {
    lastPartnerPong = Date.now();
    handleIncomingData(data);
  });

  connection.on("close", () => {
    if (conn === connection) {
      isPeerDirectConnected = false;
      conn = null;
      refreshOverallStatus();
    }
  });
}

function sendPacket(payload) {
  if (conn && conn.open) {
    try { conn.send(payload); } catch (e) {}
  }
}

function handleIncomingData(data) {
  switch (data.type) {
    case "ping":
      sendPacket({ type: "pong", t: data.t });
      break;

    case "pong":
      lastPartnerPong = Date.now();
      break;

    case "move":
      partner.targetX = data.x;
      partner.targetY = data.y;
      partner.dir = data.dir || "down";
      partner.state = data.state || "idle";
      if (partner.emote === "sleep") {
        partner.emote = "none";
        partner.emoteTimer = 0;
      }
      break;

    case "sync_state":
      partner.targetX = data.x;
      partner.targetY = data.y;
      partner.dir = data.dir || "down";
      if (Math.hypot(partner.x - data.x, partner.y - data.y) > 80) {
        partner.x = data.x;
        partner.y = data.y;
      }
      if (data.appearance) partner.appearance = { ...partner.appearance, ...data.appearance };
      if (data.mapId && data.mapId !== currentMapId && !isTraveling) {
        loadMap(data.mapId, false, true);
        player.x = Math.max(24, Math.min(LOGICAL_W - 24, data.x - 32));
        player.y = data.y;
        saveSessionProgress();
      }
      break;

    case "appearance":
      partner.appearance = { ...partner.appearance, ...data.appearance };
      showToast(`✨ ${partner.name} berganti gaya baru!`);
      break;

    case "chat":
      partner.bubble = data.text;
      partner.bubbleTimer = 540;
      appendChatLog(partner.name, data.text, true);
      playPopSound(720);
      break;

    case "emote":
      partner.emote = data.emote;
      partner.emoteTimer = data.emote === "sleep" ? 900 : 260;
      if (data.emote === "kiss") spawnHearts(partner.x, partner.y - 30);
      playPopSound(680);
      break;

    case "use_item":
      partner.heldItem = data.item;
      partner.heldTimer = 1200;
      partner.state = "eat";
      partner.bubble = data.item.msg;
      partner.bubbleTimer = 360;
      appendChatLog(partner.name, data.item.msg, true);
      spawnHearts(partner.x, partner.y - 30);
      playPopSound(740);
      break;

    case "hug":
      player.hugTimer = 90;
      partner.hugTimer = 90;
      player.sadTimer = 0;
      partner.sadTimer = 0;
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

    case "leave":
      isPeerDirectConnected = false;
      isPartnerOnlineCloud = false;
      if (conn) { try { conn.close(); } catch (e) {} conn = null; }
      refreshOverallStatus();
      triggerPartnerLeftAlert(data.name || partner.name, false);
      break;

    default:
      if (typeof handleHousePacket === "function" && handleHousePacket(data)) break;
      if (typeof handleMiniGamePacket === "function") handleMiniGamePacket(data);
      break;
  }
}

function updateConnectionUI(online, text) {
  const badge = document.getElementById("conn-status");
  if (!badge) return;
  badge.textContent = text;
  badge.className = "badge " + (online ? "online" : "offline");
}

// ==========================================
// LEMARI KUSTOMISASI AVATAR (TERMASUK BATAL)
// ==========================================
const CUSTOM_OPTIONS = {
  skins: ["#fde68a", "#f5cba7", "#e0ac69", "#c68642"],
  hairStyles: [
    { id: "blue_cap", label: "🧢 Topi Biru" },
    { id: "hijab", label: "🧕 Kerudung" },
    { id: "short_spiky", label: "Pendek Rapi" },
    { id: "side_part", label: "Belah Samping" },
    { id: "long_wavy", label: "Panjang Terurai" },
    { id: "ponytail", label: "Kuncir Kuda" }
  ],
  hairColors: ["#111827", "#271c19", "#4a2c18", "#7f1d1d", "#334155", "#d97706"],
  shirts: ["#111827", "#4a2c18", "#7f1d1d", "#1e3a8a", "#3b82f6", "#ec4899", "#10b981", "#6d28d9"],
  accessories: [
    { id: "none", label: "Polos" },
    { id: "glasses", label: "👓 Kacamata" },
    { id: "star_pin", label: "⭐ Jepit Bintang" },
    { id: "scarf", label: "🧣 Syal" }
  ]
};

let savedAppearanceBackup = null;

function openWardrobeModal() {
  savedAppearanceBackup = JSON.parse(JSON.stringify(player.appearance));
  renderWardrobeUI();
  document.getElementById("wardrobe-modal").classList.add("active");
  drawWardrobePreview();
}

function closeWardrobeModal() {
  if (savedAppearanceBackup) {
    player.appearance = savedAppearanceBackup;
  }
  document.getElementById("wardrobe-modal").classList.remove("active");
}

function saveAndCloseWardrobe() {
  savedAppearanceBackup = null;
  document.getElementById("wardrobe-modal").classList.remove("active");
  localStorage.setItem("virsagi_avatar_v2_" + myRole, JSON.stringify(player.appearance));
  sendPacket({ type: "appearance", appearance: player.appearance });
  syncCloudPresence(false);
  showToast("✨ Gaya avatar disimpan!");
  playPopSound(750);
}

function renderWardrobeUI() {
  const app = player.appearance;
  const hasExtra = typeof EXTRA_WARDROBE !== "undefined";

  const skinRow = document.getElementById("opt-skin");
  skinRow.innerHTML = "";
  CUSTOM_OPTIONS.skins.forEach(c => {
    const s = document.createElement("div");
    s.className = "swatch" + (app.skin === c ? " active" : "");
    s.style.background = c;
    s.onclick = () => { app.skin = c; renderWardrobeUI(); drawWardrobePreview(); };
    skinRow.appendChild(s);
  });

  const hsRow = document.getElementById("opt-hair-style");
  hsRow.innerHTML = "";
  CUSTOM_OPTIONS.hairStyles.forEach(item => {
    const btn = document.createElement("button");
    btn.className = "chip" + (app.hairStyle === item.id ? " active" : "");
    btn.textContent = item.label;
    btn.onclick = () => { app.hairStyle = item.id; renderWardrobeUI(); drawWardrobePreview(); };
    hsRow.appendChild(btn);
  });

  const hcRow = document.getElementById("opt-hair-color");
  hcRow.innerHTML = "";
  CUSTOM_OPTIONS.hairColors.forEach(c => {
    const s = document.createElement("div");
    s.className = "swatch" + (app.hairColor === c ? " active" : "");
    s.style.background = c;
    s.onclick = () => { app.hairColor = c; renderWardrobeUI(); drawWardrobePreview(); };
    hcRow.appendChild(s);
  });

  const outfitRow = document.getElementById("opt-outfit-style");
  if (outfitRow && hasExtra) {
    outfitRow.innerHTML = "";
    EXTRA_WARDROBE.outfitStyles.forEach(item => {
      const btn = document.createElement("button");
      btn.className = "chip" + ((app.outfitStyle || "casual") === item.id ? " active" : "");
      btn.textContent = item.label;
      btn.onclick = () => { app.outfitStyle = item.id; renderWardrobeUI(); drawWardrobePreview(); };
      outfitRow.appendChild(btn);
    });
  }

  const allShirts = [...CUSTOM_OPTIONS.shirts, ...(hasExtra ? EXTRA_WARDROBE.extraShirts : [])];
  const shirtRow = document.getElementById("opt-shirt");
  shirtRow.innerHTML = "";
  allShirts.forEach(c => {
    const s = document.createElement("div");
    s.className = "swatch" + (app.shirtColor === c ? " active" : "");
    s.style.background = c;
    s.onclick = () => { app.shirtColor = c; renderWardrobeUI(); drawWardrobePreview(); };
    shirtRow.appendChild(s);
  });

  const allAcc = [...CUSTOM_OPTIONS.accessories, ...(hasExtra ? EXTRA_WARDROBE.extraAccessories : [])];
  const accRow = document.getElementById("opt-acc");
  accRow.innerHTML = "";
  allAcc.forEach(item => {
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
    bubble: "", bubbleTimer: 0, state: "idle",
    hugTimer: 0, sadTimer: 0, emote: "none", emoteTimer: 0,
    heldItem: player.heldItem, heldTimer: player.heldTimer,
    appearance: player.appearance
  };
  drawCharacterSprite(pCtx, previewAvatar, 1.35);
}

// ==========================================
// LOGIKA PETA, GAMBAR BACKGROUND & INTERAKSI
// ==========================================
function getMapBgImage(src) {
  if (!src) return null;
  if (!mapImageCache[src]) {
    const img = new Image();
    img.src = src;
    img.loaded = false;
    img.onload = () => { img.loaded = true; };
    mapImageCache[src] = img;
  }
  return mapImageCache[src].loaded ? mapImageCache[src] : null;
}

function loadMap(mapId, broadcast = true, silent = false) {
  const map = WORLD_MAPS[mapId];
  if (!map) return;
  currentMapId = mapId;
  player.x = map.spawn.x;
  player.y = map.spawn.y;
  partner.x = map.spawn.x + 38;
  partner.y = map.spawn.y;
  partner.targetX = partner.x;
  partner.targetY = partner.y;
  player.state = "idle";
  partner.state = "idle";
  document.getElementById("location-name").textContent = "📍 " + map.name;
  if (!silent) showToast("Tiba di " + map.name);
  saveSessionProgress();

  if (broadcast) {
    sendPacket({ type: "sync_state", mapId: currentMapId, x: player.x, y: player.y, dir: player.dir, appearance: player.appearance });
    syncCloudPresence(false);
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
  player.emote = "none";
  player.emoteTimer = 0;
  player.bubble = "Berangkat! 🚆";
  player.bubbleTimer = 180;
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
  if (document.activeElement && document.activeElement.id === "chat-input") return;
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

document.getElementById("chat-form").addEventListener("submit", e => {
  e.preventDefault();
  const input = document.getElementById("chat-input");
  const msg = input.value.trim();
  if (!msg) return;
  player.bubble = msg;
  player.bubbleTimer = 540;
  appendChatLog(player.name, msg, false);
  input.value = "";
  playPopSound(580);

  sendPacket({ type: "chat", text: msg });
  syncCloudPresence(false);
});

// Peluk pasangan (aktif jika P2P ATAU Cloud Online dan jarak < 65px)
document.getElementById("btn-hug").addEventListener("click", () => {
  if (!isPartnerConnected) return;
  const dist = Math.hypot(player.x - partner.x, player.y - partner.y);
  if (dist >= 65) {
    showToast("Dekati pasanganmu dulu untuk memeluk 🤗");
    return;
  }

  player.hugTimer = 90;
  partner.hugTimer = 90;
  player.sadTimer = 0;
  partner.sadTimer = 0;
  player.dir = player.x <= partner.x ? "right" : "left";

  sendPacket({ type: "move", x: player.x, y: player.y, dir: player.dir, state: "hug" });
  sendPacket({ type: "hug" });
  spawnHearts((player.x + partner.x) / 2, player.y - 30);
  showToast("🤗 Berpelukan hangat!");
  playPopSound(780);
});

document.getElementById("btn-interact").addEventListener("click", () => {
  if (!activeZone) return;
  if (activeZone.actionType === "open_travel") {
    openTravelModal();
  } else if (typeof handleHouseZoneAction === "function" && handleHouseZoneAction(activeZone)) {
    return;
  } else {
    const offset = myRole === "irfan" ? -18 : 18;
    player.x = activeZone.x + activeZone.width / 2 + offset;
    player.y = activeZone.y + activeZone.height / 2;
    player.state = activeZone.actionType;
    player.dir = "down";
    saveSessionProgress();

    spawnHearts(player.x, player.y - 30);
    showToast(activeZone.message || "Beraktivitas santai!");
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

  const isRidingMotorbike = (typeof activeMiniGame !== "undefined" && activeMiniGame.type === "motorbike");

  let moved = false;
  if (!isRidingMotorbike) {
    if (keys.up) { player.y -= player.speed; player.dir = "up"; moved = true; }
    if (keys.down) { player.y += player.speed; player.dir = "down"; moved = true; }
    if (keys.left) { player.x -= player.speed; player.dir = "left"; moved = true; }
    if (keys.right) { player.x += player.speed; player.dir = "right"; moved = true; }
  }

  player.isMoving = moved;
  if (moved) {
    player.walkFrame += 0.25;
    if (player.emote === "sleep") {
      player.emote = "none";
      player.emoteTimer = 0;
    }
  }

  player.x = Math.max(24, Math.min(LOGICAL_W - 24, player.x));
  player.y = Math.max(45, Math.min(LOGICAL_H - 35, player.y));

  if (moved && frameCount % 30 === 0) {
    saveSessionProgress();
  }

  if (moved && isPeerDirectConnected && frameCount % 3 === 0) {
    sendPacket({
      type: "move",
      x: Math.round(player.x),
      y: Math.round(player.y),
      dir: player.dir,
      state: player.state
    });
  }

  if (isPartnerConnected) {
    const pdx = partner.targetX - partner.x;
    const pdy = partner.targetY - partner.y;
    partner.isMoving = Math.hypot(pdx, pdy) > 1.5;
    if (partner.isMoving) partner.walkFrame += 0.25;
    partner.x += pdx * 0.22;
    partner.y += pdy * 0.22;
  }

  const distToPartner = Math.hypot(player.x - partner.x, player.y - partner.y);
  const btnHug = document.getElementById("btn-hug");
  if (btnHug) {
    btnHug.style.display = (isPartnerConnected && !isRidingMotorbike && distToPartner < 65) ? "inline-flex" : "none";
  }

  const map = WORLD_MAPS[currentMapId];
  activeZone = null;
  if (map && map.zones && (typeof activeMiniGame === "undefined" || !activeMiniGame.type)) {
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

  const isTypingChat = document.activeElement && document.activeElement.id === "chat-input";
  if (!isTypingChat) {
    if (player.bubbleTimer > 0) player.bubbleTimer--;
    if (partner.bubbleTimer > 0) partner.bubbleTimer--;
  }

  if (player.hugTimer > 0) player.hugTimer--;
  if (partner.hugTimer > 0) partner.hugTimer--;
  if (player.sadTimer > 0) player.sadTimer--;
  if (partner.sadTimer > 0) partner.sadTimer--;

  if (player.emoteTimer > 0) {
    player.emoteTimer--;
    if (player.emoteTimer === 0) player.emote = "none";
  }
  if (partner.emoteTimer > 0) {
    partner.emoteTimer--;
    if (partner.emoteTimer === 0) partner.emote = "none";
  }

  if (player.heldTimer > 0) {
    player.heldTimer--;
    if (player.heldTimer === 0) {
      player.heldItem = null;
      if (player.state === "eat") player.state = "idle";
    }
  }
  if (partner.heldTimer > 0) {
    partner.heldTimer--;
    if (partner.heldTimer === 0) {
      partner.heldItem = null;
      if (partner.state === "eat") partner.state = "idle";
    }
  }

  if (typeof updateHouseFeatures === "function") updateHouseFeatures();
  if (typeof updateMiniGameLogic === "function") updateMiniGameLogic();
}

// ==========================================
// RENDERER KARAKTER CHIBI (BAJU, ITEM & EKSPRESI)
// ==========================================
function drawCharacterSprite(targetCtx, av, scale = 1) {
  const app = av.appearance;
  const bounce = av.isMoving ? Math.abs(Math.sin(av.walkFrame)) * 2.5 : 0;
  const legSwing = av.isMoving ? Math.sin(av.walkFrame) * 4 : 0;
  const isSitting = av.state === "sit" || av.state === "eat" || av.state === "ride" || isTraveling;

  targetCtx.save();
  targetCtx.translate(av.x, av.y);
  targetCtx.scale(scale, scale);

  // 1. Bayangan bawah kaki
  targetCtx.fillStyle = "rgba(0,0,0,0.45)";
  targetCtx.beginPath();
  targetCtx.ellipse(0, 18, 13, 5, 0, 0, Math.PI * 2);
  targetCtx.fill();

  // 2. Lapisan Belakang Rambut / Kerudung
  targetCtx.fillStyle = app.hairColor;
  if (app.hairStyle === "hijab") {
    targetCtx.beginPath();
    targetCtx.arc(0, -18 - bounce, 14.5, Math.PI, 0);
    targetCtx.lineTo(15, 2 - bounce);
    targetCtx.quadraticCurveTo(0, 8 - bounce, -15, 2 - bounce);
    targetCtx.closePath();
    targetCtx.fill();
  } else if (app.hairStyle === "long_wavy") {
    targetCtx.beginPath();
    targetCtx.roundRect(-14, -22 - bounce, 28, 30, 10);
    targetCtx.fill();
  } else if (app.hairStyle === "ponytail") {
    targetCtx.beginPath();
    targetCtx.arc(11, -18 - bounce, 7, 0, Math.PI * 2);
    targetCtx.fill();
  }

  // 3. Kaki
  targetCtx.fillStyle = app.pantsColor;
  if (isSitting) {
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

  const outfit = app.outfitStyle || "casual";
  if (outfit === "hoodie") {
    targetCtx.strokeStyle = "rgba(255,255,255,0.45)";
    targetCtx.lineWidth = 1.2;
    targetCtx.beginPath();
    targetCtx.moveTo(-3, -5 - bounce); targetCtx.lineTo(-3, 2 - bounce);
    targetCtx.moveTo(3, -5 - bounce); targetCtx.lineTo(3, 2 - bounce);
    targetCtx.stroke();
  } else if (outfit === "denim") {
    targetCtx.fillStyle = "#1e40af";
    targetCtx.fillRect(-10, -6 - bounce, 6, 17);
    targetCtx.fillRect(4, -6 - bounce, 6, 17);
  } else if (outfit === "sweater") {
    targetCtx.strokeStyle = "rgba(255,255,255,0.28)";
    targetCtx.lineWidth = 1.4;
    targetCtx.beginPath();
    targetCtx.moveTo(-9, 1 - bounce); targetCtx.lineTo(9, 1 - bounce);
    targetCtx.moveTo(-9, 6 - bounce); targetCtx.lineTo(9, 6 - bounce);
    targetCtx.stroke();
  } else if (outfit === "shirt") {
    targetCtx.fillStyle = "#ffffff";
    targetCtx.beginPath();
    targetCtx.moveTo(-4, -6 - bounce); targetCtx.lineTo(0, -1 - bounce); targetCtx.lineTo(4, -6 - bounce);
    targetCtx.fill();
  }

  if (app.hairStyle === "hijab") {
    targetCtx.fillStyle = app.hairColor;
    targetCtx.beginPath();
    targetCtx.moveTo(-12, -10 - bounce);
    targetCtx.lineTo(12, -10 - bounce);
    targetCtx.lineTo(13, 1 - bounce);
    targetCtx.quadraticCurveTo(0, 6 - bounce, -13, 1 - bounce);
    targetCtx.closePath();
    targetCtx.fill();
  }

  if (app.accessory === "scarf") {
    targetCtx.fillStyle = "#f43f5e";
    targetCtx.beginPath();
    targetCtx.roundRect(-10, -7 - bounce, 20, 5, 3);
    targetCtx.roundRect(3, -5 - bounce, 5, 11, 2);
    targetCtx.fill();
  }

  // 5. Tangan
  targetCtx.fillStyle = app.skin;
  const armY = av.hugTimer > 0 ? -7 : -3 - bounce;
  targetCtx.beginPath();
  targetCtx.arc(-12, armY - legSwing * 0.4, 3.5, 0, Math.PI * 2);
  targetCtx.arc(12, armY + legSwing * 0.4, 3.5, 0, Math.PI * 2);
  targetCtx.fill();

  // 6. Kepala
  targetCtx.fillStyle = app.skin;
  targetCtx.beginPath();
  targetCtx.arc(0, -18 - bounce, app.hairStyle === "hijab" ? 10.5 : 12, 0, Math.PI * 2);
  targetCtx.fill();

  // 7. Ekspresi Wajah Hidup
  const isBlinking = (frameCount % 140 > 134);
  if (av.dir !== "up") {
    const eyeOffsetX = av.dir === "left" ? -2.5 : av.dir === "right" ? 2.5 : 0;
    const activeEmote = av.sadTimer > 0 ? "cry" : (av.emoteTimer > 0 ? av.emote : "normal");

    if (activeEmote === "sleep") {
      targetCtx.strokeStyle = "#0f172a";
      targetCtx.lineWidth = 1.5;
      targetCtx.beginPath();
      targetCtx.arc(-3.8 + eyeOffsetX, -18 - bounce, 2.2, 0, Math.PI);
      targetCtx.stroke();
      targetCtx.beginPath();
      targetCtx.arc(3.8 + eyeOffsetX, -18 - bounce, 2.2, 0, Math.PI);
      targetCtx.stroke();

      targetCtx.fillStyle = "#be123c";
      targetCtx.beginPath();
      targetCtx.arc(eyeOffsetX, -13 - bounce, 1.3, 0, Math.PI * 2);
      targetCtx.fill();

      const zFloat = (frameCount % 60) * 0.35;
      targetCtx.fillStyle = "#e0e7ff";
      targetCtx.font = "bold 10px sans-serif";
      targetCtx.fillText("z", 12, -26 - zFloat);
      targetCtx.font = "bold 12px sans-serif";
      targetCtx.fillText("Z", 18, -34 - zFloat);

    } else if (activeEmote === "kiss") {
      targetCtx.strokeStyle = "#0f172a";
      targetCtx.lineWidth = 1.6;
      targetCtx.beginPath();
      targetCtx.arc(-3.8 + eyeOffsetX, -18 - bounce, 2.1, Math.PI, 0);
      targetCtx.stroke();
      targetCtx.beginPath();
      targetCtx.arc(3.8 + eyeOffsetX, -18 - bounce, 2.1, Math.PI, 0);
      targetCtx.stroke();

      targetCtx.fillStyle = "rgba(244, 63, 94, 0.55)";
      targetCtx.beginPath();
      targetCtx.ellipse(-5.5 + eyeOffsetX, -15 - bounce, 2.5, 1.4, 0, 0, Math.PI * 2);
      targetCtx.ellipse(5.5 + eyeOffsetX, -15 - bounce, 2.5, 1.4, 0, 0, Math.PI * 2);
      targetCtx.fill();

      targetCtx.fillStyle = "#e11d48";
      targetCtx.beginPath();
      targetCtx.arc(eyeOffsetX, -13 - bounce, 1.8, 0, Math.PI * 2);
      targetCtx.fill();

      const kissFloat = (frameCount % 45) * 0.4;
      targetCtx.font = "11px sans-serif";
      targetCtx.fillText("💋", 10, -24 - kissFloat);

    } else if (activeEmote === "laugh") {
      const laughShake = Math.sin(frameCount * 0.8) * 0.8;
      targetCtx.strokeStyle = "#0f172a";
      targetCtx.lineWidth = 1.7;
      targetCtx.beginPath();
      targetCtx.arc(-3.8 + eyeOffsetX, -18.5 - bounce + laughShake, 2.2, Math.PI, 0);
      targetCtx.stroke();
      targetCtx.beginPath();
      targetCtx.arc(3.8 + eyeOffsetX, -18.5 - bounce + laughShake, 2.2, Math.PI, 0);
      targetCtx.stroke();

      targetCtx.fillStyle = "#be123c";
      targetCtx.beginPath();
      targetCtx.arc(eyeOffsetX, -14.5 - bounce + laughShake, 3.2, 0, Math.PI);
      targetCtx.fill();

    } else if (activeEmote === "smirk") {
      targetCtx.strokeStyle = "#0f172a";
      targetCtx.lineWidth = 1.4;
      targetCtx.beginPath();
      targetCtx.moveTo(-6 + eyeOffsetX, -21 - bounce);
      targetCtx.lineTo(-2 + eyeOffsetX, -21 - bounce);
      targetCtx.moveTo(2 + eyeOffsetX, -21 - bounce);
      targetCtx.lineTo(6.5 + eyeOffsetX, -23 - bounce);
      targetCtx.stroke();

      targetCtx.fillStyle = "#0f172a";
      targetCtx.beginPath();
      targetCtx.arc(-3.8 + eyeOffsetX, -18 - bounce, 1.7, 0, Math.PI * 2);
      targetCtx.arc(3.8 + eyeOffsetX, -18 - bounce, 1.7, 0, Math.PI * 2);
      targetCtx.fill();

      targetCtx.strokeStyle = "#7f1d1d";
      targetCtx.lineWidth = 1.5;
      targetCtx.beginPath();
      targetCtx.moveTo(-2 + eyeOffsetX, -13.5 - bounce);
      targetCtx.quadraticCurveTo(2 + eyeOffsetX, -12.5 - bounce, 5 + eyeOffsetX, -15.5 - bounce);
      targetCtx.stroke();

    } else if (activeEmote === "cry") {
      targetCtx.strokeStyle = "#0f172a";
      targetCtx.lineWidth = 1.5;
      targetCtx.beginPath();
      targetCtx.moveTo(-6 + eyeOffsetX, -20.5 - bounce);
      targetCtx.lineTo(-2 + eyeOffsetX, -22 - bounce);
      targetCtx.moveTo(6 + eyeOffsetX, -20.5 - bounce);
      targetCtx.lineTo(2 + eyeOffsetX, -22 - bounce);
      targetCtx.stroke();

      targetCtx.fillStyle = "#0f172a";
      targetCtx.beginPath();
      targetCtx.arc(-3.8 + eyeOffsetX, -18 - bounce, 1.8, 0, Math.PI * 2);
      targetCtx.arc(3.8 + eyeOffsetX, -18 - bounce, 1.8, 0, Math.PI * 2);
      targetCtx.fill();

      targetCtx.fillStyle = "#38bdf8";
      const tearDrop = (frameCount % 20) * 0.3;
      targetCtx.beginPath();
      targetCtx.arc(-5 + eyeOffsetX, -15 + tearDrop - bounce, 1.5, 0, Math.PI * 2);
      targetCtx.arc(5 + eyeOffsetX, -15 + tearDrop - bounce, 1.5, 0, Math.PI * 2);
      targetCtx.fill();

      targetCtx.strokeStyle = "#7f1d1d";
      targetCtx.lineWidth = 1.5;
      targetCtx.beginPath();
      targetCtx.arc(eyeOffsetX, -11.5 - bounce, 2.5, Math.PI * 1.15, Math.PI * 1.85);
      targetCtx.stroke();

    } else {
      targetCtx.fillStyle = "#0f172a";
      if (isBlinking || av.hugTimer > 0) {
        targetCtx.lineWidth = 1.6;
        targetCtx.strokeStyle = "#0f172a";
        targetCtx.beginPath();
        targetCtx.arc(-3.8 + eyeOffsetX, -18 - bounce, 2.1, Math.PI, 0);
        targetCtx.stroke();
        targetCtx.beginPath();
        targetCtx.arc(3.8 + eyeOffsetX, -18 - bounce, 2.1, Math.PI, 0);
        targetCtx.stroke();
      } else {
        targetCtx.beginPath();
        targetCtx.arc(-3.8 + eyeOffsetX, -18 - bounce, 1.7, 0, Math.PI * 2);
        targetCtx.arc(3.8 + eyeOffsetX, -18 - bounce, 1.7, 0, Math.PI * 2);
        targetCtx.fill();
      }

      if (av.hugTimer > 0 || av.state === "eat" || (av.heldItem && av.heldTimer > 0)) {
        targetCtx.fillStyle = "rgba(244, 63, 94, 0.45)";
        targetCtx.beginPath();
        targetCtx.ellipse(-5.5 + eyeOffsetX, -15 - bounce, 2.3, 1.3, 0, 0, Math.PI * 2);
        targetCtx.ellipse(5.5 + eyeOffsetX, -15 - bounce, 2.3, 1.3, 0, 0, Math.PI * 2);
        targetCtx.fill();
      }

      targetCtx.fillStyle = "#be123c";
      if ((av.bubbleTimer > 0 || (av.heldItem && av.heldTimer > 0)) && Math.floor(frameCount / 8) % 2 === 0) {
        targetCtx.beginPath();
        targetCtx.arc(eyeOffsetX, -13 - bounce, 1.9, 0, Math.PI * 2);
        targetCtx.fill();
      } else {
        targetCtx.strokeStyle = "#7f1d1d";
        targetCtx.lineWidth = 1.4;
        targetCtx.beginPath();
        targetCtx.arc(eyeOffsetX, -14 - bounce, 2.4, 0.15 * Math.PI, 0.85 * Math.PI);
        targetCtx.stroke();
      }
    }

    if (app.accessory === "glasses") {
      targetCtx.strokeStyle = "#e2e8f0";
      targetCtx.lineWidth = 1.2;
      targetCtx.strokeRect(-7 + eyeOffsetX, -20.5 - bounce, 5.5, 4.2);
      targetCtx.strokeRect(1.5 + eyeOffsetX, -20.5 - bounce, 5.5, 4.2);
      targetCtx.beginPath();
      targetCtx.moveTo(-1.5 + eyeOffsetX, -18.5 - bounce);
      targetCtx.lineTo(1.5 + eyeOffsetX, -18.5 - bounce);
      targetCtx.stroke();
    } else if (app.accessory === "sunglasses") {
      targetCtx.fillStyle = "#090d16";
      targetCtx.fillRect(-7.5 + eyeOffsetX, -20.5 - bounce, 6, 4.5);
      targetCtx.fillRect(1.5 + eyeOffsetX, -20.5 - bounce, 6, 4.5);
      targetCtx.fillRect(-1.5 + eyeOffsetX, -19.5 - bounce, 3, 1.5);
    }
  }

  // 8. Rambut Depan / Topi Biru / Kerudung Atas
  targetCtx.fillStyle = app.hairColor;
  if (app.hairStyle === "hijab") {
    targetCtx.beginPath();
    targetCtx.arc(0, -19.5 - bounce, 11.5, Math.PI * 1.05, Math.PI * 1.95);
    targetCtx.fill();
  } else if (app.hairStyle === "blue_cap") {
    targetCtx.beginPath();
    targetCtx.arc(0, -19 - bounce, 12.1, Math.PI, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = "#2563eb";
    targetCtx.beginPath();
    targetCtx.arc(0, -21 - bounce, 12.6, Math.PI, 0);
    targetCtx.fill();
    targetCtx.fillStyle = "#1d4ed8";
    const visorOffset = av.dir === "left" ? -5 : av.dir === "right" ? 5 : 0;
    targetCtx.beginPath();
    targetCtx.ellipse(visorOffset, -21 - bounce, 11, 3.5, 0, 0, Math.PI * 2);
    targetCtx.fill();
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

  if (app.accessory === "star_pin" && av.dir !== "up") {
    targetCtx.fillStyle = "#facc15";
    targetCtx.beginPath();
    targetCtx.arc(7, -25 - bounce, 2.8, 0, Math.PI * 2);
    targetCtx.fill();
  } else if (app.accessory === "cat_ears") {
    targetCtx.fillStyle = "#1e293b";
    targetCtx.beginPath();
    targetCtx.moveTo(-10, -26 - bounce); targetCtx.lineTo(-6, -34 - bounce); targetCtx.lineTo(-2, -27 - bounce);
    targetCtx.moveTo(10, -26 - bounce); targetCtx.lineTo(6, -34 - bounce); targetCtx.lineTo(2, -27 - bounce);
    targetCtx.fill();
  } else if (app.accessory === "flower_crown") {
    ["#f43f5e", "#facc15", "#38bdf8", "#a855f7"].forEach((fc, idx) => {
      targetCtx.fillStyle = fc;
      targetCtx.beginPath();
      targetCtx.arc(-7.5 + idx * 5, -27 - bounce, 2.3, 0, Math.PI * 2);
      targetCtx.fill();
    });
  } else if (app.accessory === "headset") {
    targetCtx.strokeStyle = "#38bdf8";
    targetCtx.lineWidth = 2.2;
    targetCtx.beginPath();
    targetCtx.arc(0, -19 - bounce, 12.8, Math.PI, 0);
    targetCtx.stroke();
    targetCtx.fillStyle = "#0284c7";
    targetCtx.fillRect(-14, -22 - bounce, 3.5, 7);
    targetCtx.fillRect(10.5, -22 - bounce, 3.5, 7);
  }

  if (av.heldItem && av.heldTimer > 0) {
    const bobFood = Math.sin(frameCount * 0.15) * 1.5;
    targetCtx.font = "15px sans-serif";
    targetCtx.textAlign = "center";
    targetCtx.fillText(av.heldItem.icon, 16, -2 - bounce + bobFood);
  }

  targetCtx.restore();

  // 9. Label Nama & Speech Bubble
  if (scale === 1) {
    targetCtx.fillStyle = "rgba(15, 23, 42, 0.72)";
    targetCtx.beginPath();
    targetCtx.roundRect(av.x - 22, av.y + 20, 44, 14, 7);
    targetCtx.fill();

    targetCtx.fillStyle = "#f8fafc";
    targetCtx.font = "bold 10.5px sans-serif";
    targetCtx.textAlign = "center";
    targetCtx.fillText(av.name, av.x, av.y + 30);

    if (av.bubbleTimer > 0 && av.bubble) {
      targetCtx.font = "11.5px sans-serif";
      const textWidth = targetCtx.measureText(av.bubble).width;
      const boxW = Math.max(50, textWidth + 18);
      const boxH = 26;
      const bx = Math.max(8, Math.min(LOGICAL_W - boxW - 8, av.x - boxW / 2));
      const by = av.y - 70;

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
      targetCtx.fillText(av.bubble, bx + boxW / 2, by + 17);
    }
  }
}

// ==========================================
// ADEGAN INTERIOR KERETA & PARALLAX JENDELA
// ==========================================
function drawTrainInteriorScene(time) {
  const now = Date.now();

  ctx.fillStyle = "#171c2e";
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  ctx.fillStyle = "#261d1b";
  ctx.fillRect(0, 0, LOGICAL_W, 65);
  ctx.fillRect(0, 265, LOGICAL_W, LOGICAL_H - 265);

  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(20, 42); ctx.lineTo(LOGICAL_W - 20, 42);
  ctx.stroke();

  ctx.fillStyle = "#b45309";
  ctx.beginPath();
  ctx.roundRect(52, 22, 38, 19, 4);
  ctx.fill();
  ctx.fillStyle = "#be185d";
  ctx.beginPath();
  ctx.roundRect(265, 24, 34, 17, 4);
  ctx.fill();

  const winX = 24, winY = 68, winW = LOGICAL_W - 48, winH = 188;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(winX, winY, winW, winH, 16);
  ctx.clip();

  const skyGrad = ctx.createLinearGradient(0, winY, 0, winY + winH);
  if (targetMapId === "pantai") {
    skyGrad.addColorStop(0, "#311042");
    skyGrad.addColorStop(0.55, "#db2777");
    skyGrad.addColorStop(1, "#f97316");
  } else if (targetMapId === "aquarium") {
    skyGrad.addColorStop(0, "#0284c7");
    skyGrad.addColorStop(1, "#082f49");
  } else if (targetMapId === "gunung" || targetMapId === "dufan") {
    skyGrad.addColorStop(0, "#090d1f");
    skyGrad.addColorStop(1, "#1e1b4b");
  } else {
    skyGrad.addColorStop(0, "#1e1b4b");
    skyGrad.addColorStop(0.6, "#7c2d12");
    skyGrad.addColorStop(1, "#ea580c");
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(winX, winY, winW, winH);

  ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
  for (let s = 0; s < 14; s++) {
    const sx = winX + ((s * 47) % winW);
    const sy = winY + 14 + ((s * 23) % 65);
    const twinkle = Math.sin(time * 4 + s) * 0.8 + 1.2;
    ctx.beginPath();
    ctx.arc(sx, sy, twinkle, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = targetMapId === "gunung" ? "#fef08a" : "#fde047";
  ctx.beginPath();
  ctx.arc(winX + winW - 58, winY + 46, 18, 0, Math.PI * 2);
  ctx.fill();

  const hillOffset = (now * 0.04) % 180;
  ctx.fillStyle = targetMapId === "pantai" ? "#0369a1" : "#1e293b";
  for (let hx = winX - 180; hx < winX + winW + 180; hx += 180) {
    ctx.beginPath();
    ctx.moveTo(hx - hillOffset, winY + 145);
    ctx.lineTo(hx + 90 - hillOffset, winY + 82);
    ctx.lineTo(hx + 180 - hillOffset, winY + 145);
    ctx.fill();
  }

  ctx.fillStyle = targetMapId === "pantai" ? "#0284c7" : "#064e3b";
  ctx.fillRect(winX, winY + 138, winW, 50);

  const fastOffset = (now * 0.28) % 130;
  for (let tx = winX - 130; tx < winX + winW + 130; tx += 130) {
    const px = tx - fastOffset;
    ctx.fillStyle = "#451a03";
    ctx.fillRect(px + 18, winY + 124, 6, 22);
    ctx.fillStyle = targetMapId === "pantai" ? "#15803d" : "#10b981";
    ctx.beginPath();
    ctx.arc(px + 21, winY + 116, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.beginPath();
  ctx.moveTo(winX + 40, winY);
  ctx.lineTo(winX + 95, winY);
  ctx.lineTo(winX + 35, winY + winH);
  ctx.lineTo(winX - 20, winY + winH);
  ctx.fill();

  ctx.restore();

  ctx.strokeStyle = "#78350f";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(winX, winY, winW, winH, 16);
  ctx.stroke();

  ctx.fillStyle = "#7f1d1d";
  ctx.beginPath();
  ctx.roundRect(winX + 2, winY + 2, 18, winH - 4, [12, 0, 14, 12]);
  ctx.roundRect(winX + winW - 20, winY + 2, 18, winH - 4, [0, 12, 12, 14]);
  ctx.fill();

  const trainShake = Math.sin(time * 12) * 1.4;

  ctx.fillStyle = "#312e81";
  ctx.beginPath();
  ctx.roundRect(LOGICAL_W / 2 - 66, 232 + trainShake, 132, 48, 12);
  ctx.fill();
  ctx.strokeStyle = "#4f46e5";
  ctx.lineWidth = 2;
  ctx.stroke();

  if (isPartnerConnected) {
    player.x = LOGICAL_W / 2 - 26;
    player.y = 266 + trainShake;
    player.dir = "down";
    partner.x = LOGICAL_W / 2 + 26;
    partner.y = 266 + trainShake;
    partner.dir = "down";
    drawCharacterSprite(ctx, player, 1);
    drawCharacterSprite(ctx, partner, 1);
  } else {
    player.x = LOGICAL_W / 2;
    player.y = 266 + trainShake;
    player.dir = "down";
    drawCharacterSprite(ctx, player, 1);
  }

  ctx.fillStyle = "#92400e";
  ctx.beginPath();
  ctx.roundRect(LOGICAL_W / 2 - 52, 294 + trainShake, 104, 14, 6);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(LOGICAL_W / 2 - 22, 286 + trainShake, 8, 8);
  ctx.fillRect(LOGICAL_W / 2 + 14, 286 + trainShake, 8, 8);

  const progress = 1 - (travelTimer / travelTotal);
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.beginPath();
  ctx.roundRect(24, 345, LOGICAL_W - 48, 72, 16);
  ctx.fill();
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#e0e7ff";
  ctx.font = "bold 12.5px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`🚆 Menuju ${WORLD_MAPS[targetMapId].name}`, LOGICAL_W / 2, 370);

  const barX = 42, barY = 384, barW = LOGICAL_W - 84, barH = 10;
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 5);
  ctx.fill();

  ctx.fillStyle = "#6366f1";
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(10, barW * progress), barH, 5);
  ctx.fill();

  ctx.fillStyle = "#94a3b8";
  ctx.font = "11px sans-serif";
  ctx.fillText(`Tiba dalam ${Math.ceil(travelTimer / 60)} detik...`, LOGICAL_W / 2, 410);
}

function draw() {
  const time = Date.now() * 0.002;

  if (isTraveling) {
    drawTrainInteriorScene(time);
    return;
  }

  const inMiniGameScene = (typeof drawMiniGameBackground === "function") && drawMiniGameBackground(ctx, LOGICAL_W, LOGICAL_H, time);

  if (!inMiniGameScene) {
    const map = WORLD_MAPS[currentMapId];
    ctx.fillStyle = map.bgColor;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    const bgImg = getMapBgImage(map.bgImage);
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, LOGICAL_W, LOGICAL_H);
    } else if (map.onRender) {
      map.onRender(ctx, LOGICAL_W, LOGICAL_H, time);
    }

    if (map.zones) {
      map.zones.forEach(z => {
        ctx.fillStyle = "rgba(15, 23, 42, 0.52)";
        ctx.strokeStyle = z.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(z.x, z.y, z.width, z.height, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fff";
        ctx.font = "bold 10.5px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(z.label, z.x + z.width / 2, z.y + z.height / 2 + 4);
      });
    }
  }

  if (typeof drawVirtualPet === "function") drawVirtualPet(ctx);

  if (typeof activeMiniGame === "undefined" || activeMiniGame.type !== "motorbike") {
    if (isPartnerConnected) {
      if (partner.y < player.y) {
        drawCharacterSprite(ctx, partner, 1);
        drawCharacterSprite(ctx, player, 1);
      } else {
        drawCharacterSprite(ctx, player, 1);
        drawCharacterSprite(ctx, partner, 1);
      }
    } else {
      drawCharacterSprite(ctx, player, 1);
    }
  }

  if (typeof drawMiniGameOverlay === "function") drawMiniGameOverlay(ctx);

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

loadMap(WORLD_MAPS["rumah"] ? "rumah" : "stasiun", false);
loop();
