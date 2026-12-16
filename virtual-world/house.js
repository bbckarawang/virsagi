// ==========================================
// TAHAP 1 & 2: RUMAH VIRSAGI + ANTI-LOSS CLOUD (NPOINT.IO) + DUAL MQTT SYNC
// ==========================================

const NPOINT_API_URL = "https://api.npoint.io/06278a986aee142dc219";
const MQTT_HOUSE_STATE_TOPIC = "virsagiland26/karawang/room1/house_state_v3";
const MQTT_HOUSE_LEGACY_TOPIC = "virsagiland26/karawang/room1/house_state_v2";

let houseCloudData = {
  wallNotes: [
    { id: "init_1", author: "Irfan", text: "Selamat datang di Rumah Virsagi!", date: "2026-12-13" }
  ],
  mailbox: [],
  furniture: [],
  canvasDrawing: "",
  petName: "Mochi",
  plushies: []
};

// Hanya mencatat ID yang benar-benar dihapus lewat tombol X di sesi ini
let deletedIds = new Set(JSON.parse(localStorage.getItem("virsagi_explicit_deleted_v3") || "[]"));
let isSyncingCloud = false;
let pendingCloudSave = false;
let pendingToastMsg = "";
let wallPaintingImg = null;
let lastLoadedPaintingData = "";
let houseMqttSubscribed = false;

const virtualPet = {
  x: 180,
  y: 235,
  targetX: 180,
  targetY: 235,
  dir: "down",
  walkFrame: 0,
  isMoving: false,
  waitTimer: 90,
  heartTimer: 0,
  meowBubble: "",
  meowTimer: 0
};

const sharedCanvasState = {
  isDrawing: false,
  lastX: 0,
  lastY: 0,
  color: "#ec4899",
  size: 4,
  isEraser: false
};

// ==========================================
// 1. SMART MERGE (ANTI-HILANG KECUALI KLIK X)
// ==========================================
function persistLocalHouseBackup() {
  try {
    localStorage.setItem("virsagi_house_backup_v3", JSON.stringify(houseCloudData));
  } catch (e) {}
}

function saveDeletedIdsLocal() {
  try {
    const arr = Array.from(deletedIds).slice(-100);
    deletedIds = new Set(arr);
    localStorage.setItem("virsagi_explicit_deleted_v3", JSON.stringify(arr));
  } catch (e) {}
}

function ensureItemIds(arr, prefix) {
  if (!Array.isArray(arr)) return [];
  return arr.map((item, idx) => {
    if (!item || typeof item !== "object") return null;
    if (!item.id) {
      item.id = `${prefix}_${item.date || "0"}_${idx}_${(item.text || item.name || "").slice(0, 12)}`;
    }
    return item;
  }).filter(Boolean);
}

function mergeArrayById(localArr, incomingArr, prefix) {
  const map = new Map();
  ensureItemIds(localArr, prefix).forEach(item => {
    if (!deletedIds.has(item.id)) map.set(item.id, item);
  });
  ensureItemIds(incomingArr, prefix).forEach(item => {
    if (deletedIds.has(item.id)) return;
    if (map.has(item.id)) {
      const existing = map.get(item.id);
      const mergedReadBy = Array.from(new Set([
        ...(Array.isArray(existing.readBy) ? existing.readBy : []),
        ...(Array.isArray(item.readBy) ? item.readBy : [])
      ]));
      map.set(item.id, { ...existing, ...item, ...(mergedReadBy.length ? { readBy: mergedReadBy } : {}) });
    } else {
      map.set(item.id, item);
    }
  });
  return Array.from(map.values());
}

function smartMergeHouseData(incoming, trustRemoteDeletions = false) {
  if (!incoming || typeof incoming !== "object") return;

  if (trustRemoteDeletions && Array.isArray(incoming.explicitDeletedIds)) {
    incoming.explicitDeletedIds.forEach(id => deletedIds.add(id));
    saveDeletedIdsLocal();
  }

  if (Array.isArray(incoming.wallNotes)) {
    houseCloudData.wallNotes = mergeArrayById(houseCloudData.wallNotes, incoming.wallNotes, "note");
  }
  if (Array.isArray(incoming.mailbox)) {
    houseCloudData.mailbox = mergeArrayById(houseCloudData.mailbox, incoming.mailbox, "mail");
  }
  if (Array.isArray(incoming.plushies)) {
    houseCloudData.plushies = mergeArrayById(houseCloudData.plushies, incoming.plushies, "plush");
  }
  if (Array.isArray(incoming.furniture) && incoming.furniture.length > 0) {
    houseCloudData.furniture = incoming.furniture;
  }
  if (typeof incoming.canvasDrawing === "string" && incoming.canvasDrawing.startsWith("data:image")) {
    houseCloudData.canvasDrawing = incoming.canvasDrawing;
  }
  if (incoming.petName) {
    houseCloudData.petName = incoming.petName;
  }

  persistLocalHouseBackup();
  syncWallPaintingImage();
  refreshHouseModalsIfOpen();
}

function syncWallPaintingImage() {
  const dataUrl = houseCloudData.canvasDrawing || "";
  if (!dataUrl) {
    wallPaintingImg = null;
    lastLoadedPaintingData = "";
    return;
  }
  if (dataUrl === lastLoadedPaintingData && wallPaintingImg) return;
  lastLoadedPaintingData = dataUrl;
  const img = new Image();
  img.onload = () => {
    wallPaintingImg = img;
  };
  img.src = dataUrl;
}

// ==========================================
// 2. KONEKSI CLOUD PERMANEN (NPOINT.IO) + RETAINED MQTT (V2 & V3)
// ==========================================
function publishRetainedHouseState(explicitDeletedId = null) {
  if (typeof mqttClient === "undefined" || !mqttClient || !mqttClient.connected) return;
  try {
    const payload = JSON.stringify({
      wallNotes: houseCloudData.wallNotes,
      mailbox: houseCloudData.mailbox,
      plushies: houseCloudData.plushies,
      canvasDrawing: houseCloudData.canvasDrawing,
      petName: houseCloudData.petName,
      explicitDeletedIds: explicitDeletedId ? [explicitDeletedId] : [],
      updatedAt: Date.now()
    });
    mqttClient.publish(MQTT_HOUSE_STATE_TOPIC, payload, { qos: 1, retain: true });
    mqttClient.publish(MQTT_HOUSE_LEGACY_TOPIC, payload, { qos: 1, retain: true });
  } catch (e) {}
}

function attachHouseMqttListener() {
  if (houseMqttSubscribed) return;
  if (typeof mqttClient !== "undefined" && mqttClient && mqttClient.connected) {
    houseMqttSubscribed = true;
    mqttClient.subscribe(MQTT_HOUSE_STATE_TOPIC, { qos: 1 });
    mqttClient.subscribe(MQTT_HOUSE_LEGACY_TOPIC, { qos: 1 });

    mqttClient.on("message", (topic, message) => {
      if (topic !== MQTT_HOUSE_STATE_TOPIC && topic !== MQTT_HOUSE_LEGACY_TOPIC) return;
      try {
        const data = JSON.parse(message.toString());
        const beforeMail = houseCloudData.mailbox.length;
        smartMergeHouseData(data, false);
        // Jika menerima surat lama dari retained MQTT (seperti yang muncul di widget), simpan permanen ke npoint
        if (houseCloudData.mailbox.length > beforeMail) {
          saveHouseCloudData();
        }
      } catch (e) {}
    });
  }
}

setInterval(attachHouseMqttListener, 1200);

async function loadHouseCloudData() {
  // 1. Pulihkan dari semua backup lokal yang mungkin ada
  try {
    ["virsagi_house_backup", "virsagi_house_backup_v2", "virsagi_house_backup_v3"].forEach(key => {
      const raw = localStorage.getItem(key);
      if (raw) smartMergeHouseData(JSON.parse(raw), false);
    });
    // Pulihkan juga dari cache widget jika dibuka di browser yang sama
    const widgetRaw = localStorage.getItem("virsagi_widget_mailbox_cache_v1");
    if (widgetRaw) {
      const parsedWidget = JSON.parse(widgetRaw);
      if (parsedWidget && Array.isArray(parsedWidget.mailbox)) {
        smartMergeHouseData({ mailbox: parsedWidget.mailbox }, false);
      }
    }
  } catch (err) {}

  // 2. Ambil data permanen dari npoint.io
  try {
    const res = await fetch(`${NPOINT_API_URL}?t=${Date.now()}`, {
      method: "GET",
      cache: "no-store"
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (data && typeof data === "object") {
      smartMergeHouseData(data, false);

      const remoteMailCount = Array.isArray(data.mailbox) ? data.mailbox.length : 0;
      const remotePlushCount = Array.isArray(data.plushies) ? data.plushies.length : 0;
      const remoteHasArt = typeof data.canvasDrawing === "string" && data.canvasDrawing.length > 30;

      // Jika data lokal/MQTT lebih lengkap daripada npoint, langsung tulis ulang ke npoint agar sinkron
      if (
        houseCloudData.mailbox.length > remoteMailCount ||
        houseCloudData.plushies.length > remotePlushCount ||
        (houseCloudData.canvasDrawing.length > 30 && !remoteHasArt)
      ) {
        saveHouseCloudData();
      }
    }
  } catch (e) {
    console.warn("Gagal memuat npoint, memakai cache lokal:", e);
  }
}

async function saveHouseCloudData(toastMsg = "", includeDrawingPayload = false, explicitDeletedId = null) {
  persistLocalHouseBackup();
  syncWallPaintingImage();
  refreshHouseModalsIfOpen();

  if (typeof sendPacket === "function") {
    const packet = {
      type: "house_sync",
      wallNotes: houseCloudData.wallNotes,
      mailbox: houseCloudData.mailbox,
      plushies: houseCloudData.plushies,
      petName: houseCloudData.petName,
      explicitDeletedIds: explicitDeletedId ? [explicitDeletedId] : []
    };
    if (includeDrawingPayload || houseCloudData.canvasDrawing) {
      packet.canvasDrawing = houseCloudData.canvasDrawing;
    }
    sendPacket(packet);
  }
  publishRetainedHouseState(explicitDeletedId);

  if (isSyncingCloud) {
    pendingCloudSave = true;
    if (toastMsg) pendingToastMsg = toastMsg;
    return;
  }

  isSyncingCloud = true;
  try {
    const getRes = await fetch(`${NPOINT_API_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (getRes.ok) {
      const remoteData = await getRes.json();
      smartMergeHouseData(remoteData, false);
    }

    if (explicitDeletedId) {
      houseCloudData.wallNotes = houseCloudData.wallNotes.filter(n => n.id !== explicitDeletedId);
      houseCloudData.mailbox = houseCloudData.mailbox.filter(m => m.id !== explicitDeletedId);
      houseCloudData.plushies = houseCloudData.plushies.filter(p => p.id !== explicitDeletedId);
    }

    const postRes = await fetch(NPOINT_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(houseCloudData)
    });

    if (!postRes.ok) {
      throw new Error("Npoint POST gagal: " + postRes.status);
    }

    persistLocalHouseBackup();
    publishRetainedHouseState(explicitDeletedId);

    if (toastMsg && typeof showToast === "function") {
      showToast(toastMsg);
    }
  } catch (e) {
    console.error("Gagal menyimpan ke npoint.io:", e);
    if (toastMsg && typeof showToast === "function") {
      showToast(toastMsg + " (Tersimpan lokal)");
    }
  } finally {
    isSyncingCloud = false;
    if (pendingCloudSave) {
      const nextMsg = pendingToastMsg;
      pendingCloudSave = false;
      pendingToastMsg = "";
      saveHouseCloudData(nextMsg);
    }
  }
}

function refreshHouseModalsIfOpen() {
  const notesModal = document.getElementById("virsagi-notes-modal");
  if (notesModal && notesModal.style.display === "flex") renderWallNotesList();
  const mailModal = document.getElementById("virsagi-mailbox-modal");
  if (mailModal && mailModal.style.display === "flex") renderMailboxList();
  const shelfModal = document.getElementById("virsagi-shelf-modal");
  if (shelfModal && shelfModal.style.display === "flex" && typeof openPlushieShelfModal === "function") {
    openPlushieShelfModal(false);
  }
  const drawModal = document.getElementById("virsagi-canvas-modal");
  if (drawModal && drawModal.style.display === "flex" && !sharedCanvasState.isDrawing) {
    restoreDrawingToBoard();
  }
}

// ==========================================
// 3. PENDAFTARAN PETA RUMAH VIRSAGI & ZONA INTERAKSI
// ==========================================
function registerHouseWorld() {
  if (typeof WORLD_MAPS === "undefined") return;

  WORLD_MAPS["rumah"] = {
    name: "🏡 Rumah Virsagi",
    bgColor: "#1e1b2e",
    bgImage: "images/rumah.jpg",
    spawn: { x: 180, y: 295 },
    zones: [
      {
        x: 34, y: 95, width: 96, height: 55,
        label: "📌 Papan Catatan",
        color: "#f59e0b",
        actionType: "house_notes"
      },
      {
        x: 136, y: 186, width: 88, height: 56,
        label: "🎨 Kanvas Lukis",
        color: "#a855f7",
        actionType: "house_canvas"
      },
      {
        x: 224, y: 120, width: 112, height: 56,
        label: "🛋️ Sofa Santai",
        color: "#ec4899",
        actionType: "sit",
        message: "Bersantai bareng di sofa Rumah Virsagi 💕"
      },
      {
        x: 56, y: 382, width: 82, height: 64,
        label: "📬 Kotak Surat",
        color: "#ef4444",
        actionType: "house_mailbox"
      },
      {
        x: 222, y: 425, width: 88, height: 65,
        label: "🚆 Ke Stasiun",
        color: "#38bdf8",
        actionType: "open_travel"
      }
    ],
    onRender: renderHouseFallbackCanvas
  };

  if (typeof MAP_REGISTRY !== "undefined") {
    const exists = MAP_REGISTRY.some(m => m.id === "rumah");
    if (!exists) {
      MAP_REGISTRY.unshift({
        id: "rumah",
        label: "🏡 Rumah Virsagi",
        travelSeconds: 5
      });
    }
  }
}

function renderHouseFallbackCanvas(ctx, W, H) {
  ctx.fillStyle = "#2d243f";
  ctx.fillRect(0, 0, W, 110);
  ctx.fillStyle = "#9a6b43";
  ctx.fillRect(0, 110, W, 240);
  ctx.fillStyle = "#15803d";
  ctx.fillRect(0, 350, W, H - 350);
}

// ==========================================
// 4. LOGIKA & RENDER KUCING VIRTUAL + LUKISAN DINDING + NOTIF SURAT
// ==========================================
function updateVirtualPet() {
  if (currentMapId !== "rumah") return;

  if (virtualPet.heartTimer > 0) virtualPet.heartTimer--;
  if (virtualPet.meowTimer > 0) virtualPet.meowTimer--;

  const dx = virtualPet.targetX - virtualPet.x;
  const dy = virtualPet.targetY - virtualPet.y;
  const dist = Math.hypot(dx, dy);

  if (dist > 2) {
    virtualPet.isMoving = true;
    virtualPet.walkFrame += 0.25;
    virtualPet.x += (dx / dist) * 1.15;
    virtualPet.y += (dy / dist) * 1.15;
    virtualPet.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
  } else {
    virtualPet.isMoving = false;
    virtualPet.waitTimer--;
    if (virtualPet.waitTimer <= 0) {
      virtualPet.targetX = 52 + Math.random() * 256;
      virtualPet.targetY = 155 + Math.random() * 165;
      virtualPet.waitTimer = 110 + Math.floor(Math.random() * 140);
    }
  }
}

function drawVirtualPet(ctx) {
  if (currentMapId !== "rumah") return;

  if (wallPaintingImg && wallPaintingImg.complete) {
    ctx.save();
    const frameX = 151, frameY = 98, frameW = 58, frameH = 42;
    ctx.fillStyle = "#78350f";
    ctx.beginPath();
    ctx.roundRect(frameX - 3, frameY - 3, frameW + 6, frameH + 6, 4);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.drawImage(wallPaintingImg, frameX, frameY, frameW, frameH);
    ctx.restore();
  }

  const currentUserRole = typeof myRole !== "undefined" ? myRole : "irfan";
  const hasUnreadMail = houseCloudData.mailbox && houseCloudData.mailbox.some(m => !m.readBy || !m.readBy.includes(currentUserRole));
  if (hasUnreadMail) {
    const floatY = Math.sin(Date.now() * 0.006) * 3;
    ctx.save();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.roundRect(70, 362 + floatY, 54, 18, 9);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 9.5px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("💌 Surat!", 97, 374 + floatY);
    ctx.restore();
  }

  const bounce = virtualPet.isMoving ? Math.abs(Math.sin(virtualPet.walkFrame)) * 2 : 0;
  const tailWag = Math.sin(Date.now() * 0.008) * 4;

  ctx.save();
  ctx.translate(virtualPet.x, virtualPet.y);

  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 10, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#f97316";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(6, 4 - bounce);
  ctx.quadraticCurveTo(14, -4 + tailWag, 12, -10 + tailWag);
  ctx.stroke();

  ctx.fillStyle = "#fb923c";
  ctx.beginPath();
  ctx.ellipse(0, 2 - bounce, 9, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fdba74";
  ctx.beginPath();
  ctx.arc(0, -7 - bounce, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(-7, -11 - bounce); ctx.lineTo(-5, -18 - bounce); ctx.lineTo(-1, -13 - bounce);
  ctx.moveTo(7, -11 - bounce); ctx.lineTo(5, -18 - bounce); ctx.lineTo(1, -13 - bounce);
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  if (virtualPet.heartTimer > 0) {
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-3, -7 - bounce, 1.8, Math.PI, 0);
    ctx.arc(3, -7 - bounce, 1.8, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-3, -7 - bounce, 1.3, 0, Math.PI * 2);
    ctx.arc(3, -7 - bounce, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#f43f5e";
  ctx.beginPath();
  ctx.arc(0, -5 - bounce, 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(15,23,42,0.75)";
  ctx.beginPath();
  ctx.roundRect(-18, 12, 36, 12, 6);
  ctx.fill();
  ctx.fillStyle = "#fef08a";
  ctx.font = "bold 9px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(houseCloudData.petName || "Mochi", 0, 21);

  if (virtualPet.meowTimer > 0 && virtualPet.meowBubble) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(-28, -36, 56, 18, 9);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText(virtualPet.meowBubble, 0, -24);
  }

  ctx.restore();
}

function petTheCat(broadcast = true) {
  virtualPet.heartTimer = 140;
  virtualPet.meowBubble = "Meow~ 💕";
  virtualPet.meowTimer = 140;
  virtualPet.waitTimer = 140;
  if (typeof spawnHearts === "function") spawnHearts(virtualPet.x, virtualPet.y - 20);
  if (typeof playPopSound === "function") playPopSound(880);
  if (typeof showToast === "function") showToast(`🐱 ${houseCloudData.petName || "Mochi"} senang dielus!`);

  if (broadcast && typeof sendPacket === "function") {
    sendPacket({ type: "pet_cat" });
  }
}

// ==========================================
// 5. MODAL PAPAN CATATAN, KOTAK SURAT & KANVAS GAMBAR BERSAMA
// ==========================================
function injectHouseUIModals() {
  if (document.getElementById("virsagi-notes-modal")) return;

  const style = document.createElement("style");
  style.textContent = `
    .house-modal-backdrop {
      position: fixed; inset: 0; background: rgba(9, 13, 22, 0.8);
      display: none; align-items: center; justify-content: center;
      z-index: 9999; padding: 14px; backdrop-filter: blur(4px);
    }
    .house-modal-card {
      background: #1e293b; border: 1.5px solid #475569; border-radius: 18px;
      width: 100%; max-width: 344px; max-height: 88vh; display: flex;
      flex-direction: column; padding: 15px; color: #f8fafc;
      box-shadow: 0 18px 40px rgba(0,0,0,0.55);
    }
    .house-list-scroll {
      overflow-y: auto; flex: 1; display: flex; flex-direction: column;
      gap: 8px; margin: 10px 0; max-height: 250px; padding-right: 4px;
    }
    .sticky-note-card {
      background: #fef3c7; color: #1e293b; padding: 10px 12px;
      border-radius: 10px; font-size: 12.5px; position: relative;
      border-left: 4px solid #f59e0b;
    }
    .mail-card {
      background: #0f172a; border: 1px solid #334155; padding: 10px 12px;
      border-radius: 10px; font-size: 12.5px;
    }
    .house-input-row {
      display: flex; gap: 6px; margin-top: 6px;
    }
    .house-input-row input, .house-textarea {
      flex: 1; background: #0f172a; border: 1px solid #475569;
      color: #fff; border-radius: 10px; padding: 9px 11px; font-size: 12.5px;
    }
    .house-btn {
      background: #ec4899; color: #fff; border: none; border-radius: 10px;
      padding: 8px 12px; font-weight: bold; font-size: 12px; cursor: pointer;
    }
    .house-btn.secondary { background: #334155; }
    .house-btn.danger { background: #b91c1c; }
    .brush-swatch {
      width: 24px; height: 24px; border-radius: 50%; border: 2px solid transparent;
      cursor: pointer; flex-shrink: 0;
    }
    .brush-swatch.active {
      border-color: #ffffff; transform: scale(1.15); box-shadow: 0 0 8px rgba(255,255,255,0.6);
    }
    .brush-tool-chip {
      background: #0f172a; color: #e2e8f0; border: 1px solid #475569;
      border-radius: 8px; padding: 5px 9px; font-size: 11px; font-weight: bold; cursor: pointer;
    }
    .brush-tool-chip.active {
      background: #a855f7; border-color: #e9d5ff; color: #fff;
    }
  `;
  document.head.appendChild(style);

  const notesModal = document.createElement("div");
  notesModal.id = "virsagi-notes-modal";
  notesModal.className = "house-modal-backdrop";
  notesModal.innerHTML = `
    <div class="house-modal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:15px;">📌 Papan Catatan Dinding</strong>
        <button class="house-btn secondary" style="padding:5px 10px;" onclick="closeHouseNotesModal()">✕</button>
      </div>
      <small style="color:#94a3b8;margin-top:2px;">Klik tanda ✕ di pojok catatan jika ingin menghapusnya</small>
      <div id="wall-notes-list" class="house-list-scroll"></div>
      <div class="house-input-row">
        <input id="new-wall-note-input" type="text" maxlength="140" placeholder="Tulis catatan tempel baru..." />
        <button class="house-btn" onclick="addWallNote()">Tempel</button>
      </div>
    </div>
  `;
  document.body.appendChild(notesModal);

  const mailModal = document.createElement("div");
  mailModal.id = "virsagi-mailbox-modal";
  mailModal.className = "house-modal-backdrop";
  mailModal.innerHTML = `
    <div class="house-modal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:15px;">📬 Kotak Surat Virsagi</strong>
        <button class="house-btn secondary" style="padding:5px 10px;" onclick="closeMailboxModal()">✕</button>
      </div>
      <small style="color:#94a3b8;margin-top:2px;">Klik tanda ✕ di pojok surat jika ingin menghapusnya</small>
      <div id="mailbox-list" class="house-list-scroll"></div>
      <textarea id="new-mail-input" class="house-textarea" rows="2" maxlength="250" placeholder="Tulis surat manis untuk pasanganmu..."></textarea>
      <div style="display:flex;justify-content:flex-end;margin-top:8px;">
        <button class="house-btn" onclick="sendMailboxLetter()">💌 Masukkan Surat</button>
      </div>
    </div>
  `;
  document.body.appendChild(mailModal);

  const canvasModal = document.createElement("div");
  canvasModal.id = "virsagi-canvas-modal";
  canvasModal.className = "house-modal-backdrop";
  canvasModal.innerHTML = `
    <div class="house-modal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:15px;">🎨 Kanvas Gambar Bersama</strong>
        <button class="house-btn secondary" style="padding:5px 10px;" onclick="closeSharedCanvasModal()">✕</button>
      </div>
      <small id="canvas-sync-hint" style="color:#94a3b8;margin:2px 0 8px;">Coret-coret bareng realtime & simpan ke dinding rumah!</small>

      <canvas id="sharedDrawingBoard" width="300" height="220"
        style="background:#ffffff;border-radius:12px;border:3px solid #78350f;width:100%;height:auto;touch-action:none;cursor:crosshair;">
      </canvas>

      <div id="brush-colors-row" style="display:flex;gap:7px;justify-content:center;margin-top:10px;flex-wrap:wrap;"></div>

      <div style="display:flex;gap:6px;justify-content:center;align-items:center;margin-top:8px;flex-wrap:wrap;">
        <button id="tool-size-sm" class="brush-tool-chip" onclick="setBrushSize(2)">Tipis</button>
        <button id="tool-size-md" class="brush-tool-chip active" onclick="setBrushSize(5)">Sedang</button>
        <button id="tool-size-lg" class="brush-tool-chip" onclick="setBrushSize(10)">Tebal</button>
        <button id="tool-eraser" class="brush-tool-chip" onclick="toggleCanvasEraser()">🧼 Penghapus</button>
      </div>

      <div style="display:flex;justify-content:space-between;gap:8px;margin-top:12px;">
        <button class="house-btn danger" onclick="clearSharedCanvas(true)">🗑️ Bersihkan</button>
        <button class="house-btn" style="flex:1;background:linear-gradient(135deg,#a855f7,#ec4899);" onclick="saveSharedCanvasToWall()">🖼️ Simpan ke Dinding</button>
      </div>
    </div>
  `;
  document.body.appendChild(canvasModal);

  setupSharedCanvasEvents();

  const petBtn = document.createElement("button");
  petBtn.id = "btn-pet-cat";
  petBtn.textContent = "🐱 Elus Mochi";
  petBtn.style.cssText = `
    position: fixed; bottom: 138px; right: 16px; z-index: 80;
    background: linear-gradient(135deg, #f97316, #ec4899);
    color: #fff; border: none; border-radius: 999px;
    padding: 8px 14px; font-weight: bold; font-size: 12px;
    box-shadow: 0 6px 16px rgba(0,0,0,0.4); display: none; cursor: pointer;
  `;
  petBtn.onclick = () => petTheCat(true);
  document.body.appendChild(petBtn);
}

// --- Logika Papan Catatan ---
function openHouseNotesModal() {
  injectHouseUIModals();
  renderWallNotesList();
  document.getElementById("virsagi-notes-modal").style.display = "flex";
  loadHouseCloudData();
}
function closeHouseNotesModal() {
  const m = document.getElementById("virsagi-notes-modal");
  if (m) m.style.display = "none";
}

function renderWallNotesList() {
  const list = document.getElementById("wall-notes-list");
  if (!list) return;
  if (!houseCloudData.wallNotes.length) {
    list.innerHTML = `<div style="text-align:center;color:#94a3b8;padding:18px 0;font-size:12px;">Belum ada catatan di papan. Yuk tempel yang pertama!</div>`;
    return;
  }
  list.innerHTML = houseCloudData.wallNotes.map(n => `
    <div class="sticky-note-card">
      <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#78350f;margin-bottom:3px;">
        <strong>✍️ ${n.author}</strong>
        <span>${n.date || ""} <button onclick="deleteWallNote('${n.id}')" style="background:none;border:none;color:#b91c1c;cursor:pointer;font-weight:bold;margin-left:6px;" title="Hapus catatan">✕</button></span>
      </div>
      <div>${n.text}</div>
    </div>
  `).join("");
}

async function addWallNote() {
  const input = document.getElementById("new-wall-note-input");
  const text = input.value.trim();
  if (!text) return;
  const today = new Date().toISOString().slice(0, 10);
  houseCloudData.wallNotes.unshift({
    id: "note_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    author: typeof player !== "undefined" ? player.name : "Irfan",
    text: text,
    date: today
  });
  input.value = "";
  renderWallNotesList();
  await saveHouseCloudData("📌 Catatan ditempel ke dinding!");
}

async function deleteWallNote(noteId) {
  deletedIds.add(noteId);
  saveDeletedIdsLocal();
  houseCloudData.wallNotes = houseCloudData.wallNotes.filter(n => n.id !== noteId);
  renderWallNotesList();
  await saveHouseCloudData("🗑️ Catatan dihapus", false, noteId);
}

// --- Logika Kotak Surat ---
async function openMailboxModal() {
  injectHouseUIModals();
  renderMailboxList();
  document.getElementById("virsagi-mailbox-modal").style.display = "flex";
  await loadHouseCloudData();

  const currentUserRole = typeof myRole !== "undefined" ? myRole : "irfan";
  let changed = false;
  houseCloudData.mailbox.forEach(m => {
    if (!m.readBy) m.readBy = [];
    if (!m.readBy.includes(currentUserRole)) {
      m.readBy.push(currentUserRole);
      changed = true;
    }
  });
  renderMailboxList();
  if (changed) saveHouseCloudData();
}
function closeMailboxModal() {
  const m = document.getElementById("virsagi-mailbox-modal");
  if (m) m.style.display = "none";
}

function renderMailboxList() {
  const list = document.getElementById("mailbox-list");
  if (!list) return;
  if (!houseCloudData.mailbox.length) {
    list.innerHTML = `<div style="text-align:center;color:#94a3b8;padding:18px 0;font-size:12px;">Kotak surat masih kosong 📭</div>`;
    return;
  }
  list.innerHTML = houseCloudData.mailbox.map(m => `
    <div class="mail-card">
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#f472b6;margin-bottom:4px;">
        <strong>💌 Dari ${m.from}</strong>
        <span style="color:#64748b;">
          ${m.date || ""}
          <button onclick="deleteMailboxLetter('${m.id}')" style="background:none;border:none;color:#f87171;cursor:pointer;font-weight:bold;margin-left:6px;" title="Hapus surat">✕</button>
        </span>
      </div>
      <div style="color:#e2e8f0;line-height:1.4;">${m.text}</div>
    </div>
  `).join("");
}

async function deleteMailboxLetter(mailId) {
  deletedIds.add(mailId);
  saveDeletedIdsLocal();
  houseCloudData.mailbox = houseCloudData.mailbox.filter(m => m.id !== mailId);
  renderMailboxList();
  await saveHouseCloudData("🗑️ Surat dihapus", false, mailId);
}

async function sendMailboxLetter() {
  const input = document.getElementById("new-mail-input");
  const text = input.value.trim();
  if (!text) return;
  const today = new Date().toISOString().slice(0, 10);
  const currentUserRole = typeof myRole !== "undefined" ? myRole : "irfan";
  houseCloudData.mailbox.unshift({
    id: "mail_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    from: typeof player !== "undefined" ? player.name : "Irfan",
    text: text,
    date: today,
    readBy: [currentUserRole]
  });
  input.value = "";
  renderMailboxList();
  await saveHouseCloudData("💌 Surat dimasukkan ke kotak surat!");
}

// --- Logika Kanvas Gambar Bersama ---
const BRUSH_COLORS = ["#0f172a", "#ef4444", "#ec4899", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#a855f7"];

function renderBrushPalette() {
  const row = document.getElementById("brush-colors-row");
  if (!row) return;
  row.innerHTML = "";
  BRUSH_COLORS.forEach(c => {
    const sw = document.createElement("div");
    sw.className = "brush-swatch" + (!sharedCanvasState.isEraser && sharedCanvasState.color === c ? " active" : "");
    sw.style.background = c;
    sw.onclick = () => {
      sharedCanvasState.isEraser = false;
      sharedCanvasState.color = c;
      document.getElementById("tool-eraser").classList.remove("active");
      renderBrushPalette();
    };
    row.appendChild(sw);
  });
}

function setBrushSize(sz) {
  sharedCanvasState.size = sz;
  document.getElementById("tool-size-sm").classList.toggle("active", sz === 2);
  document.getElementById("tool-size-md").classList.toggle("active", sz === 5);
  document.getElementById("tool-size-lg").classList.toggle("active", sz === 10);
}

function toggleCanvasEraser() {
  sharedCanvasState.isEraser = !sharedCanvasState.isEraser;
  document.getElementById("tool-eraser").classList.toggle("active", sharedCanvasState.isEraser);
  renderBrushPalette();
}

function drawStrokeOnBoard(x1, y1, x2, y2, color, size) {
  const board = document.getElementById("sharedDrawingBoard");
  if (!board) return;
  const bCtx = board.getContext("2d");
  bCtx.save();
  bCtx.strokeStyle = color;
  bCtx.lineWidth = size;
  bCtx.lineCap = "round";
  bCtx.lineJoin = "round";
  bCtx.beginPath();
  bCtx.moveTo(x1, y1);
  bCtx.lineTo(x2, y2);
  bCtx.stroke();
  bCtx.restore();
}

function restoreDrawingToBoard() {
  const board = document.getElementById("sharedDrawingBoard");
  if (!board) return;
  const bCtx = board.getContext("2d");
  bCtx.fillStyle = "#ffffff";
  bCtx.fillRect(0, 0, board.width, board.height);

  if (houseCloudData.canvasDrawing) {
    const img = new Image();
    img.onload = () => {
      bCtx.drawImage(img, 0, 0, board.width, board.height);
    };
    img.src = houseCloudData.canvasDrawing;
  }
}

function setupSharedCanvasEvents() {
  const board = document.getElementById("sharedDrawingBoard");
  if (!board) return;

  const getBoardCoords = (e) => {
    const rect = board.getBoundingClientRect();
    const scaleX = board.width / rect.width;
    const scaleY = board.height / rect.height;
    return {
      x: Math.round((e.clientX - rect.left) * scaleX),
      y: Math.round((e.clientY - rect.top) * scaleY)
    };
  };

  board.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    board.setPointerCapture(e.pointerId);
    const pt = getBoardCoords(e);
    sharedCanvasState.isDrawing = true;
    sharedCanvasState.lastX = pt.x;
    sharedCanvasState.lastY = pt.y;

    const strokeColor = sharedCanvasState.isEraser ? "#ffffff" : sharedCanvasState.color;
    const strokeSize = sharedCanvasState.isEraser ? sharedCanvasState.size * 2.2 : sharedCanvasState.size;
    drawStrokeOnBoard(pt.x, pt.y, pt.x + 0.1, pt.y + 0.1, strokeColor, strokeSize);

    if (typeof sendPacket === "function") {
      sendPacket({
        type: "draw_stroke",
        x1: pt.x, y1: pt.y, x2: pt.x + 0.1, y2: pt.y + 0.1,
        color: strokeColor, size: strokeSize
      });
    }
  });

  board.addEventListener("pointermove", (e) => {
    if (!sharedCanvasState.isDrawing) return;
    e.preventDefault();
    const pt = getBoardCoords(e);
    const strokeColor = sharedCanvasState.isEraser ? "#ffffff" : sharedCanvasState.color;
    const strokeSize = sharedCanvasState.isEraser ? sharedCanvasState.size * 2.2 : sharedCanvasState.size;

    drawStrokeOnBoard(sharedCanvasState.lastX, sharedCanvasState.lastY, pt.x, pt.y, strokeColor, strokeSize);

    if (typeof sendPacket === "function") {
      sendPacket({
        type: "draw_stroke",
        x1: sharedCanvasState.lastX,
        y1: sharedCanvasState.lastY,
        x2: pt.x,
        y2: pt.y,
        color: strokeColor,
        size: strokeSize
      });
    }

    sharedCanvasState.lastX = pt.x;
    sharedCanvasState.lastY = pt.y;
  });

  const endStroke = () => {
    sharedCanvasState.isDrawing = false;
  };
  board.addEventListener("pointerup", endStroke);
  board.addEventListener("pointercancel", endStroke);
}

async function openSharedCanvasModal() {
  injectHouseUIModals();
  renderBrushPalette();
  restoreDrawingToBoard();
  document.getElementById("virsagi-canvas-modal").style.display = "flex";
  await loadHouseCloudData();
  restoreDrawingToBoard();
}

function closeSharedCanvasModal() {
  const m = document.getElementById("virsagi-canvas-modal");
  if (m) m.style.display = "none";
}

function clearSharedCanvas(broadcast = true) {
  const board = document.getElementById("sharedDrawingBoard");
  if (!board) return;
  const bCtx = board.getContext("2d");
  bCtx.fillStyle = "#ffffff";
  bCtx.fillRect(0, 0, board.width, board.height);

  if (broadcast && typeof sendPacket === "function") {
    sendPacket({ type: "draw_clear" });
  }
}

async function saveSharedCanvasToWall() {
  const board = document.getElementById("sharedDrawingBoard");
  if (!board) return;

  const miniCanvas = document.createElement("canvas");
  miniCanvas.width = 220;
  miniCanvas.height = 160;
  const mCtx = miniCanvas.getContext("2d");
  mCtx.fillStyle = "#ffffff";
  mCtx.fillRect(0, 0, 220, 160);
  mCtx.drawImage(board, 0, 0, 220, 160);

  const dataUrl = miniCanvas.toDataURL("image/jpeg", 0.45);
  houseCloudData.canvasDrawing = dataUrl;
  await saveHouseCloudData("🖼️ Lukisan disimpan & dipajang di dinding rumah!", true);
  closeSharedCanvasModal();
}

// ==========================================
// 6. HOOK INTEGRASI DENGAN ENGINE.JS
// ==========================================
function updateHouseFeatures() {
  updateVirtualPet();
  const petBtn = document.getElementById("btn-pet-cat");
  if (petBtn && typeof player !== "undefined") {
    const distToCat = Math.hypot(player.x - virtualPet.x, player.y - virtualPet.y);
    petBtn.style.display = (currentMapId === "rumah" && distToCat < 58) ? "block" : "none";
  }
}

function handleHouseZoneAction(zone) {
  if (!zone) return false;
  if (zone.actionType === "house_notes") {
    openHouseNotesModal();
    return true;
  }
  if (zone.actionType === "house_mailbox") {
    openMailboxModal();
    return true;
  }
  if (zone.actionType === "house_canvas") {
    openSharedCanvasModal();
    return true;
  }
  return false;
}

function handleHousePacket(data) {
  if (data.type === "house_sync") {
    smartMergeHouseData(data, true);
    if (typeof showToast === "function") showToast("🏡 Pembaruan baru di Rumah Virsagi!");
    return true;
  }
  if (data.type === "pet_cat") {
    petTheCat(false);
    return true;
  }
  if (data.type === "draw_stroke") {
    drawStrokeOnBoard(data.x1, data.y1, data.x2, data.y2, data.color, data.size);
    return true;
  }
  if (data.type === "draw_clear") {
    clearSharedCanvas(false);
    if (typeof showToast === "function") showToast(`🧹 ${partner.name} membersihkan kanvas`);
    return true;
  }
  return false;
}

registerHouseWorld();
injectHouseUIModals();
loadHouseCloudData();
