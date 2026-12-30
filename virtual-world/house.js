// ==========================================
// TAHAP 1, 2 & 5: RUMAH VIRSAGI LENGKAP + NPOINT.IO + DUAL MQTT SYNC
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
  plushies: [],
  plant: {
    waterCount: 1,
    lastWaterDate: "",
    lastWaterBy: ""
  },
  tableDish: null,
  tvMedia: {
    title: "Lagu Santai Berdua ✨",
    url: "",
    setBy: ""
  },
  dailyCapsule: {
    date: "",
    question: "",
    irfan: "",
    desy: ""
  }
};

const DAILY_CAPSULE_QUESTIONS = [
  "Hal kecil apa hari ini yang bikin kamu senyum?",
  "Kalau ketemu sekarang, pengen jajan apa bareng?",
  "Lagu apa yang lagi terngiang di kepalamu hari ini?",
  "Satu kata buat menggambarkan hari ini?",
  "Kapan momen paling kangen hari ini?",
  "Besok pengen ngapain kalau punya waktu luang?",
  "Apa hal yang paling kamu syukuri minggu ini?"
];

const HOUSE_DISH_MENU = [
  { id: "nasgor", icon: "🍛", name: "Nasi Goreng Spesial" },
  { id: "martabak", icon: "🥞", name: "Martabak Cokelat Keju" },
  { id: "matcha", icon: "🍵", name: "Matcha Latte Hangat" },
  { id: "cendol", icon: "🍧", name: "Es Cendol Segar" },
  { id: "ramen", icon: "🍜", name: "Mie Kuah Hangat" },
  { id: "cake", icon: "🍰", name: "Kue Stroberi Manis" }
];

function getHouseDishMenu() {
  const cooked = Array.isArray(window.COOKED_ITEMS) ? window.COOKED_ITEMS : [];
  const merged = [...HOUSE_DISH_MENU];
  cooked.forEach(item => {
    if (item && item.id && !merged.some(m => m.id === item.id)) {
      merged.push(item);
    }
  });
  return merged;
};

// Hanya mencatat ID yang benar-benar dihapus lewat tombol X
let deletedIds = new Set(JSON.parse(localStorage.getItem("virsagi_explicit_deleted_v3") || "[]"));
let isSyncingCloud = false;
let pendingCloudSave = false;
let pendingToastMsg = "";
let wallPaintingImg = null;
let lastLoadedPaintingData = "";
let houseMqttSubscribed = false;
let isGoodnightMode = false;

const virtualPet = {
  x: 180,
  y: 235,
  targetX: 180,
  targetY: 235,
  dir: "down",
  walkFrame: 0,
  isMoving: false,
  isSleeping: false,
  sleepTimer: 0,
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

function getTodayDateStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getTodayCapsuleQuestion() {
  const dayIndex = Math.floor(Date.now() / 86400000) % DAILY_CAPSULE_QUESTIONS.length;
  return DAILY_CAPSULE_QUESTIONS[dayIndex];
}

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

  // Merge Tanaman Bersama (ambil level tertinggi)
  if (incoming.plant && typeof incoming.plant === "object") {
    const curCount = (houseCloudData.plant && houseCloudData.plant.waterCount) || 1;
    const incCount = incoming.plant.waterCount || 1;
    if (incCount >= curCount) {
      houseCloudData.plant = {
        waterCount: incCount,
        lastWaterDate: incoming.plant.lastWaterDate || (houseCloudData.plant && houseCloudData.plant.lastWaterDate) || "",
        lastWaterBy: incoming.plant.lastWaterBy || (houseCloudData.plant && houseCloudData.plant.lastWaterBy) || ""
      };
    }
  }

  // Merge Hidangan Meja Makan
  if (incoming.tableDish !== undefined) {
    if (incoming.tableDish === null) {
      houseCloudData.tableDish = null;
    } else if (incoming.tableDish && typeof incoming.tableDish === "object") {
      const curTime = (houseCloudData.tableDish && houseCloudData.tableDish.updatedAt) || 0;
      const incTime = incoming.tableDish.updatedAt || 1;
      if (incTime >= curTime) {
        houseCloudData.tableDish = incoming.tableDish;
      }
    }
  }

  // Merge TV & Lagu Berdua
  if (incoming.tvMedia && typeof incoming.tvMedia === "object") {
    const curTvTime = (houseCloudData.tvMedia && houseCloudData.tvMedia.updatedAt) || 0;
    const incTvTime = incoming.tvMedia.updatedAt || 1;
    if (incTvTime >= curTvTime && (incoming.tvMedia.title || incoming.tvMedia.url)) {
      houseCloudData.tvMedia = incoming.tvMedia;
    }
  }

  // Merge Kapsul Harian
  if (incoming.dailyCapsule && typeof incoming.dailyCapsule === "object") {
    const today = getTodayDateStr();
    if (incoming.dailyCapsule.date === today) {
      if (!houseCloudData.dailyCapsule || houseCloudData.dailyCapsule.date !== today) {
        houseCloudData.dailyCapsule = {
          date: today,
          question: incoming.dailyCapsule.question || getTodayCapsuleQuestion(),
          irfan: "",
          desy: ""
        };
      }
      if (incoming.dailyCapsule.irfan) houseCloudData.dailyCapsule.irfan = incoming.dailyCapsule.irfan;
      if (incoming.dailyCapsule.desy) houseCloudData.dailyCapsule.desy = incoming.dailyCapsule.desy;
    }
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
      plant: houseCloudData.plant,
      tableDish: houseCloudData.tableDish,
      tvMedia: houseCloudData.tvMedia,
      dailyCapsule: houseCloudData.dailyCapsule,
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
        if (houseCloudData.mailbox.length > beforeMail) {
          saveHouseCloudData();
        }
      } catch (e) {}
    });
  }
}

setInterval(attachHouseMqttListener, 1200);

async function loadHouseCloudData() {
  try {
    ["virsagi_house_backup", "virsagi_house_backup_v2", "virsagi_house_backup_v3"].forEach(key => {
      const raw = localStorage.getItem(key);
      if (raw) smartMergeHouseData(JSON.parse(raw), false);
    });
    const widgetRaw = localStorage.getItem("virsagi_widget_mailbox_cache_v1");
    if (widgetRaw) {
      const parsedWidget = JSON.parse(widgetRaw);
      if (parsedWidget && Array.isArray(parsedWidget.mailbox)) {
        smartMergeHouseData({ mailbox: parsedWidget.mailbox }, false);
      }
    }
  } catch (err) {}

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

  if (isSyncingCloud) {
    pendingCloudSave = true;
    if (toastMsg) pendingToastMsg = toastMsg;
    return;
  }

  isSyncingCloud = true;
  try {
    // WAJIB berhasil tarik data terbaru dulu sebelum boleh menimpa npoint.io
    const getRes = await fetch(`${NPOINT_API_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!getRes.ok) {
      throw new Error("Gagal membaca npoint (HTTP " + getRes.status + "), simpan dibatalkan agar data tidak tertimpa.");
    }

    const remoteData = await getRes.json();
    smartMergeHouseData(remoteData, false);

    if (explicitDeletedId) {
      houseCloudData.wallNotes = houseCloudData.wallNotes.filter(n => n.id !== explicitDeletedId);
      houseCloudData.mailbox = houseCloudData.mailbox.filter(m => m.id !== explicitDeletedId);
      houseCloudData.plushies = houseCloudData.plushies.filter(p => p.id !== explicitDeletedId);
    }

    // Gabungkan dengan remoteData agar data lain (seperti cooking) tidak ikut terhapus
    const payloadToSave = {
      ...(remoteData && typeof remoteData === "object" ? remoteData : {}),
      ...houseCloudData
    };

    const postRes = await fetch(NPOINT_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payloadToSave)
    });

    if (!postRes.ok) {
      throw new Error("Npoint POST gagal: " + postRes.status);
    }

    persistLocalHouseBackup();
    publishRetainedHouseState(explicitDeletedId);

    if (typeof sendPacket === "function") {
      const packet = {
        type: "house_sync",
        wallNotes: houseCloudData.wallNotes,
        mailbox: houseCloudData.mailbox,
        plushies: houseCloudData.plushies,
        petName: houseCloudData.petName,
        plant: houseCloudData.plant,
        tableDish: houseCloudData.tableDish,
        tvMedia: houseCloudData.tvMedia,
        dailyCapsule: houseCloudData.dailyCapsule,
        explicitDeletedIds: explicitDeletedId ? [explicitDeletedId] : []
      };
      if (includeDrawingPayload || houseCloudData.canvasDrawing) {
        packet.canvasDrawing = houseCloudData.canvasDrawing;
      }
      sendPacket(packet);
    }

    if (toastMsg && typeof showToast === "function") {
      showToast(toastMsg);
    }
  } catch (e) {
    console.warn("Simpan ke cloud ditunda agar aman:", e);
    if (toastMsg && typeof showToast === "function") {
      showToast(toastMsg + " (Menunggu koneksi npoint)");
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
  const plantModal = document.getElementById("virsagi-plant-modal");
  if (plantModal && plantModal.style.display === "flex") renderPlantModal();
  const tableModal = document.getElementById("virsagi-table-modal");
  if (tableModal && tableModal.style.display === "flex") renderDiningTableModal();
  const tvModal = document.getElementById("virsagi-tv-modal");
  if (tvModal && tvModal.style.display === "flex") renderTvMediaModal();
  const capsuleModal = document.getElementById("virsagi-capsule-modal");
  if (capsuleModal && capsuleModal.style.display === "flex") renderDailyCapsuleModal();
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
        x: 30, y: 92, width: 94, height: 52,
        label: "📌 Catatan",
        color: "#f59e0b",
        actionType: "house_notes"
      },
      {
        x: 134, y: 92, width: 90, height: 52,
        label: "📖 Kapsul Harian",
        color: "#38bdf8",
        actionType: "house_capsule"
      },
      {
        x: 232, y: 92, width: 98, height: 52,
        label: "🛋️ Sofa Santai",
        color: "#ec4899",
        actionType: "sit",
        message: "Bersantai bareng di sofa Rumah Virsagi 💕"
      }, 
      {
        x: 30, y: 184, width: 94, height: 54,
        label: "💬 Ruang Ngobrol",
        color: "#ec4899",
        actionType: "house_chatroom"
      },
      {
        x: 134, y: 184, width: 90, height: 54,
        label: "🎨 Kanvas Lukis",
        color: "#a855f7",
        actionType: "house_canvas"
      },
      {
        x: 238, y: 184, width: 90, height: 54,
        label: "📺 TV & Lagu",
        color: "#6366f1",
        actionType: "house_tv"
      },
      {
        x: 134, y: 266, width: 90, height: 54,
        label: "🌱 Tanaman",
        color: "#22c55e",
        actionType: "house_plant"
      },
      {
        x: 238, y: 266, width: 90, height: 54,
        label: "🍲 Meja Makan",
        color: "#fb923c",
        actionType: "house_table"
      },
      {
        x: 48, y: 382, width: 88, height: 62,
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
// 4. OBJEK VISUAL HIDUP DI RUMAH (LUKISAN, TANAMAN, MEJA MAKAN, TV, KUCING)
// ==========================================
function getPlantStageInfo(waterCount) {
  const count = Math.max(1, waterCount || 1);
  if (count >= 15) return { icon: "🌸", name: "Bunga Sakura Mekar", level: 5 };
  if (count >= 10) return { icon: "🌷", name: "Kuncup Bunga Cantik", level: 4 };
  if (count >= 6)  return { icon: "🪴", name: "Tanaman Hias Rimbun", level: 3 };
  if (count >= 3)  return { icon: "🌿", name: "Daun Muda Segar", level: 2 };
  return { icon: "🌱", name: "Tunas Kecil", level: 1 };
}

function updateVirtualPet() {
  if (currentMapId !== "rumah") return;

  if (virtualPet.heartTimer > 0) virtualPet.heartTimer--;
  if (virtualPet.meowTimer > 0) virtualPet.meowTimer--;

  if (virtualPet.isSleeping) {
    virtualPet.isMoving = false;
    virtualPet.sleepTimer--;
    if (virtualPet.sleepTimer <= 0 && !isGoodnightMode) {
      virtualPet.isSleeping = false;
      virtualPet.waitTimer = 60;
    }
    return;
  }

  const dx = virtualPet.targetX - virtualPet.x;
  const dy = virtualPet.targetY - virtualPet.y;
  const dist = Math.hypot(dx, dy);

  if (dist > 2) {
    virtualPet.isMoving = true;
    virtualPet.walkFrame += 0.25;
    virtualPet.x += (dx / dist) * 1.1;
    virtualPet.y += (dy / dist) * 1.1;
    virtualPet.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
  } else {
    virtualPet.isMoving = false;
    virtualPet.waitTimer--;
    if (virtualPet.waitTimer <= 0) {
      const currentUserRole = typeof myRole !== "undefined" ? myRole : "irfan";
      const hasUnreadMail = houseCloudData.mailbox && houseCloudData.mailbox.some(m => !m.readBy || !m.readBy.includes(currentUserRole));

      if (isGoodnightMode || Math.random() < 0.22) {
        virtualPet.isSleeping = true;
        virtualPet.sleepTimer = 260 + Math.floor(Math.random() * 200);
      } else if (hasUnreadMail && Math.random() < 0.5) {
        // Duduk manis di dekat kotak surat kalau ada surat baru
        virtualPet.targetX = 115 + Math.random() * 20;
        virtualPet.targetY = 365 + Math.random() * 15;
        virtualPet.waitTimer = 180;
      } else if (typeof player !== "undefined" && Math.random() < 0.45) {
        // Mendekati kaki pemain
        virtualPet.targetX = Math.max(48, Math.min(312, player.x + (Math.random() * 44 - 22)));
        virtualPet.targetY = Math.max(150, Math.min(335, player.y + 18));
        virtualPet.waitTimer = 140;
      } else {
        virtualPet.targetX = 52 + Math.random() * 256;
        virtualPet.targetY = 155 + Math.random() * 175;
        virtualPet.waitTimer = 110 + Math.floor(Math.random() * 140);
      }
    }
  }
}

function drawVirtualPet(ctx) {
  if (currentMapId !== "rumah") return;

  // 1. Bingkai Lukisan Kanvas di Dinding
  if (wallPaintingImg && wallPaintingImg.complete) {
    ctx.save();
    const frameX = 151, frameY = 148, frameW = 56, frameH = 34;
    ctx.fillStyle = "#78350f";
    ctx.beginPath();
    ctx.roundRect(frameX - 3, frameY - 3, frameW + 6, frameH + 6, 4);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.drawImage(wallPaintingImg, frameX, frameY, frameW, frameH);
    ctx.restore();
  }

  // 2. Visual Tanaman Hias di Zona Tanaman
  const plantStage = getPlantStageInfo(houseCloudData.plant && houseCloudData.plant.waterCount);
  ctx.save();
  ctx.font = "22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(plantStage.icon, 179, 263);
  ctx.restore();

  // 3. Visual Hidangan di Atas Meja Makan
  if (houseCloudData.tableDish && houseCloudData.tableDish.icon) {
    ctx.save();
    ctx.font = "20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(houseCloudData.tableDish.icon, 283, 263);
    ctx.restore();
  }

  // 4. Banner Lagu Berjalan di Atas TV
  if (houseCloudData.tvMedia && houseCloudData.tvMedia.title) {
    const floatNote = Math.sin(Date.now() * 0.005) * 2;
    ctx.save();
    ctx.fillStyle = "rgba(49, 46, 129, 0.88)";
    ctx.beginPath();
    ctx.roundRect(232, 162 + floatNote, 102, 18, 9);
    ctx.fill();
    ctx.fillStyle = "#c7d2fe";
    ctx.font = "bold 8.5px sans-serif";
    ctx.textAlign = "center";
    const shortTitle = houseCloudData.tvMedia.title.slice(0, 16);
    ctx.fillText("🎵 " + shortTitle, 283, 174 + floatNote);
    ctx.restore();
  }

  // 5. Notifikasi Surat Belum Dibaca
  const currentUserRole = typeof myRole !== "undefined" ? myRole : "irfan";
  const hasUnreadMail = houseCloudData.mailbox && houseCloudData.mailbox.some(m => !m.readBy || !m.readBy.includes(currentUserRole));
  if (hasUnreadMail) {
    const floatY = Math.sin(Date.now() * 0.006) * 3;
    ctx.save();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.roundRect(65, 362 + floatY, 56, 18, 9);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 9.5px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("💌 Surat!", 93, 374 + floatY);
    ctx.restore();
  }

  // 6. Render Kucing Mochi
  const bounce = virtualPet.isMoving ? Math.abs(Math.sin(virtualPet.walkFrame)) * 2 : 0;
  const tailWag = Math.sin(Date.now() * (virtualPet.isSleeping ? 0.003 : 0.008)) * (virtualPet.isSleeping ? 1.8 : 4);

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
  ctx.ellipse(0, 2 - bounce, virtualPet.isSleeping ? 10 : 9, virtualPet.isSleeping ? 6 : 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fdba74";
  ctx.beginPath();
  ctx.arc(0, (virtualPet.isSleeping ? -4 : -7) - bounce, 8, 0, Math.PI * 2);
  ctx.fill();

  const headY = (virtualPet.isSleeping ? -4 : -7) - bounce;
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(-7, headY - 4); ctx.lineTo(-5, headY - 11); ctx.lineTo(-1, headY - 6);
  ctx.moveTo(7, headY - 4); ctx.lineTo(5, headY - 11); ctx.lineTo(1, headY - 6);
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  if (virtualPet.isSleeping) {
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-3, headY, 1.8, 0, Math.PI);
    ctx.arc(3, headY, 1.8, 0, Math.PI);
    ctx.stroke();

    const zFloat = (Date.now() * 0.02) % 14;
    ctx.fillStyle = "#e0e7ff";
    ctx.font = "bold 9px sans-serif";
    ctx.fillText("zZ", 11, headY - 6 - zFloat);
  } else if (virtualPet.heartTimer > 0) {
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-3, headY, 1.8, Math.PI, 0);
    ctx.arc(3, headY, 1.8, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-3, headY, 1.3, 0, Math.PI * 2);
    ctx.arc(3, headY, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#f43f5e";
  ctx.beginPath();
  ctx.arc(0, headY + 2, 1.2, 0, Math.PI * 2);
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
    ctx.roundRect(-32, -36, 64, 18, 9);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText(virtualPet.meowBubble, 0, -24);
  }

  ctx.restore();
}

// ==========================================
// 5. SIKLUS CAHAYA PAGI / SENJA / MALAM & MODE TIDUR BARENG
// ==========================================
function drawHouseLightingOverlay(ctx, W, H) {
  if (typeof currentMapId === "undefined" || currentMapId !== "rumah") return;

  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;

  ctx.save();
  if (isGoodnightMode) {
    // Mode Tidur Bareng: Redup berbintang + pendar lampu tidur hangat
    ctx.fillStyle = "rgba(9, 13, 36, 0.56)";
    ctx.fillRect(0, 0, W, H);

    const lampGrad = ctx.createRadialGradient(280, 118, 8, 280, 118, 155);
    lampGrad.addColorStop(0, "rgba(253, 224, 71, 0.28)");
    lampGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = lampGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    for (let i = 0; i < 12; i++) {
      const sx = 24 + ((i * 59) % (W - 48));
      const sy = 18 + ((i * 23) % 68);
      const r = 1 + Math.sin(Date.now() * 0.004 + i) * 0.6;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.4, r), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hour >= 16.5 && hour < 18.5) {
    // Suasana Senja Jingga Hangat
    const duskGrad = ctx.createLinearGradient(0, 0, W, H);
    duskGrad.addColorStop(0, "rgba(249, 115, 22, 0.18)");
    duskGrad.addColorStop(1, "rgba(190, 24, 93, 0.14)");
    ctx.fillStyle = duskGrad;
    ctx.fillRect(0, 0, W, H);
  } else if (hour >= 18.5 || hour < 5.5) {
    // Suasana Malam Hangat
    ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
    ctx.fillRect(0, 0, W, H);

    const warmGlow = ctx.createRadialGradient(180, 180, 15, 180, 180, 210);
    warmGlow.addColorStop(0, "rgba(251, 191, 36, 0.16)");
    warmGlow.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = warmGlow;
    ctx.fillRect(0, 0, W, H);
  } else {
    // Suasana Pagi/Siang: Partikel debu matahari lembut
    ctx.fillStyle = "rgba(254, 249, 195, 0.35)";
    for (let i = 0; i < 6; i++) {
      const px = 60 + i * 45 + Math.sin(Date.now() * 0.001 + i) * 10;
      const py = 120 + ((i * 37 + Date.now() * 0.012) % 180);
      ctx.beginPath();
      ctx.arc(px, py, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function toggleGoodnightMode(broadcast = true) {
  isGoodnightMode = !isGoodnightMode;
  const btn = document.getElementById("btn-goodnight-mode");
  if (btn) {
    btn.textContent = isGoodnightMode ? "☀️ Nyalakan Lampu" : "🌙 Tidur Bareng";
    btn.style.background = isGoodnightMode
      ? "linear-gradient(135deg, #f59e0b, #d97706)"
      : "linear-gradient(135deg, #312e81, #4338ca)";
  }

  if (isGoodnightMode) {
    virtualPet.isSleeping = true;
    virtualPet.sleepTimer = 9999;
    if (typeof player !== "undefined") {
      player.emote = "sleep";
      player.emoteTimer = 9999;
    }
    if (typeof showToast === "function") showToast("🌙 Mode Tidur Bareng aktif. Selamat istirahat~");
  } else {
    virtualPet.isSleeping = false;
    if (typeof player !== "undefined" && player.emote === "sleep") {
      player.emote = "none";
      player.emoteTimer = 0;
    }
    if (typeof showToast === "function") showToast("☀️ Lampu Rumah Virsagi dinyalakan!");
  }

  if (broadcast && typeof sendPacket === "function") {
    sendPacket({ type: "goodnight_toggle", active: isGoodnightMode });
  }
}

function petTheCat(broadcast = true) {
  virtualPet.isSleeping = false;
  virtualPet.heartTimer = 140;
  virtualPet.meowBubble = "Purr~ 💕";
  virtualPet.meowTimer = 140;
  virtualPet.waitTimer = 140;
  if (typeof spawnHearts === "function") spawnHearts(virtualPet.x, virtualPet.y - 20);
  if (typeof playCatPurrSound === "function") {
    playCatPurrSound();
  } else if (typeof playPopSound === "function") {
    playPopSound(880);
  }
  if (typeof showToast === "function") showToast(`🐱 ${houseCloudData.petName || "Mochi"} mendengkur senang!`);

  if (broadcast && typeof sendPacket === "function") {
    sendPacket({ type: "pet_cat" });
  }
}

// ==========================================
// 6. MODAL-MODAL RUMAH VIRSAGI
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
      user-select: text;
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

  // Modal Papan Catatan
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

  // Modal Kotak Surat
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

  // Modal Kanvas Gambar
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

  // Modal Tanaman Hias Bersama
  const plantModal = document.createElement("div");
  plantModal.id = "virsagi-plant-modal";
  plantModal.className = "house-modal-backdrop";
  plantModal.innerHTML = `
    <div class="house-modal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:15px;">🌱 Sudut Tanaman Bersama</strong>
        <button class="house-btn secondary" style="padding:5px 10px;" onclick="closePlantModal()">✕</button>
      </div>
      <div id="plant-modal-body" style="text-align:center;padding:12px 6px;"></div>
    </div>
  `;
  document.body.appendChild(plantModal);

  // Modal Meja Makan & Masak Bareng
  const tableModal = document.createElement("div");
  tableModal.id = "virsagi-table-modal";
  tableModal.className = "house-modal-backdrop";
  tableModal.innerHTML = `
    <div class="house-modal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:15px;">🍲 Meja Makan & Masak Bareng</strong>
        <button class="house-btn secondary" style="padding:5px 10px;" onclick="closeDiningTableModal()">✕</button>
      </div>
      <div id="table-modal-body" style="margin-top:8px;"></div>
    </div>
  `;
  document.body.appendChild(tableModal);

  // Modal TV Nobar & Lagu Berdua
  const tvModal = document.createElement("div");
  tvModal.id = "virsagi-tv-modal";
  tvModal.className = "house-modal-backdrop";
  tvModal.innerHTML = `
    <div class="house-modal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:15px;">📺 TV & Lagu Berdua</strong>
        <button class="house-btn secondary" style="padding:5px 10px;" onclick="closeTvMediaModal()">✕</button>
      </div>
      <div id="tv-modal-body" style="margin-top:8px;"></div>
    </div>
  `;
  document.body.appendChild(tvModal);

  // Modal Kapsul Waktu Harian
  const capsuleModal = document.createElement("div");
  capsuleModal.id = "virsagi-capsule-modal";
  capsuleModal.className = "house-modal-backdrop";
  capsuleModal.innerHTML = `
    <div class="house-modal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:15px;">📖 Kapsul Harian Berdua</strong>
        <button class="house-btn secondary" style="padding:5px 10px;" onclick="closeDailyCapsuleModal()">✕</button>
      </div>
      <div id="capsule-modal-body" style="margin-top:8px;"></div>
    </div>
  `;
  document.body.appendChild(capsuleModal);

  // Tombol Elus Mochi
  const petBtn = document.createElement("button");
  petBtn.id = "btn-pet-cat";
  petBtn.textContent = "🐱 Elus Mochi";
  petBtn.style.cssText = `
    position: fixed; bottom: 168px; right: 14px; z-index: 80;
    background: linear-gradient(135deg, #f97316, #ec4899);
    color: #fff; border: none; border-radius: 999px;
    padding: 7px 13px; font-weight: bold; font-size: 11.5px;
    box-shadow: 0 6px 16px rgba(0,0,0,0.4); display: none; cursor: pointer;
  `;
  petBtn.onclick = () => petTheCat(true);
  document.body.appendChild(petBtn);

  // Tombol Mode Tidur Bareng di dalam Rumah
  const gnBtn = document.createElement("button");
  gnBtn.id = "btn-goodnight-mode";
  gnBtn.textContent = "🌙 Tidur Bareng";
  gnBtn.style.cssText = `
    position: fixed; top: 44px; right: 12px; z-index: 19;
    background: linear-gradient(135deg, #312e81, #4338ca);
    color: #e0e7ff; border: 1px solid #6366f1; border-radius: 999px;
    padding: 5px 11px; font-weight: bold; font-size: 10.5px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.4); display: none; cursor: pointer;
  `;
  gnBtn.onclick = () => toggleGoodnightMode(true);
  document.body.appendChild(gnBtn);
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
  const today = getTodayDateStr();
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
  const today = getTodayDateStr();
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

// --- Logika Sudut Tanaman Hias Bersama ---
function openPlantModal() {
  injectHouseUIModals();
  renderPlantModal();
  document.getElementById("virsagi-plant-modal").style.display = "flex";
  loadHouseCloudData();
}
function closePlantModal() {
  const m = document.getElementById("virsagi-plant-modal");
  if (m) m.style.display = "none";
}

function renderPlantModal() {
  const body = document.getElementById("plant-modal-body");
  if (!body) return;
  const plant = houseCloudData.plant || { waterCount: 1, lastWaterDate: "", lastWaterBy: "" };
  const stage = getPlantStageInfo(plant.waterCount);
  const today = getTodayDateStr();
  const wateredToday = plant.lastWaterDate === today;

  body.innerHTML = `
    <div style="font-size:52px;margin:6px 0;">${stage.icon}</div>
    <div style="font-size:14px;font-weight:bold;color:#86efac;">${stage.name} (Tahap ${stage.level}/5)</div>
    <div style="font-size:11.5px;color:#cbd5e1;margin-top:4px;">Total disiram bersama: <b>${plant.waterCount}x</b></div>
    <div style="font-size:11px;color:#94a3b8;margin-top:2px;">
      ${plant.lastWaterBy ? `Terakhir disiram oleh <b>${plant.lastWaterBy}</b> (${plant.lastWaterDate})` : "Belum pernah disiram hari ini"}
    </div>
    <button class="house-btn" style="width:100%;margin-top:14px;background:${wateredToday ? "#334155" : "#16a34a"};"
      onclick="waterSharedPlant()">
      ${wateredToday ? "💧 Siram Lagi (Ekstra Sayang)" : "💧 Siram Tanaman Hari Ini"}
    </button>
  `;
}

async function waterSharedPlant() {
  if (!houseCloudData.plant) houseCloudData.plant = { waterCount: 1, lastWaterDate: "", lastWaterBy: "" };
  houseCloudData.plant.waterCount = (houseCloudData.plant.waterCount || 1) + 1;
  houseCloudData.plant.lastWaterDate = getTodayDateStr();
  houseCloudData.plant.lastWaterBy = typeof player !== "undefined" ? player.name : "Irfan";

  renderPlantModal();
  if (typeof spawnHearts === "function" && typeof player !== "undefined") {
    spawnHearts(player.x, player.y - 28);
  }
  if (typeof playPopSound === "function") playPopSound(760);
  await saveHouseCloudData("🌱 Tanaman disiram! Makin subur deh~");
}

// --- Logika Meja Makan & Masak Bareng ---
function openDiningTableModal() {
  injectHouseUIModals();
  renderDiningTableModal();
  document.getElementById("virsagi-table-modal").style.display = "flex";
  loadHouseCloudData();
}
function closeDiningTableModal() {
  const m = document.getElementById("virsagi-table-modal");
  if (m) m.style.display = "none";
}

function renderDiningTableModal() {
  const body = document.getElementById("table-modal-body");
  if (!body) return;
  const dish = houseCloudData.tableDish;

  const currentDishHtml = dish ? `
    <div style="background:#0f172a;border:1px solid #f97316;border-radius:12px;padding:10px;text-align:center;margin-bottom:10px;">
      <div style="font-size:32px;">${dish.icon}</div>
      <div style="font-size:13px;font-weight:bold;color:#fed7aa;">${dish.name}</div>
      <div style="font-size:10.5px;color:#94a3b8;">Dihidangkan oleh ${dish.cookedBy || "Pasangan"}</div>
      <div style="display:flex;gap:6px;margin-top:8px;">
        <button class="house-btn" style="flex:1;background:#ea580c;" onclick="eatDishTogether()">😋 Makan Bareng</button>
        <button class="house-btn secondary" onclick="clearDiningTable()">Bersihkan</button>
      </div>
    </div>
  ` : `<div style="text-align:center;font-size:11.5px;color:#94a3b8;margin-bottom:10px;">Meja makan masih kosong. Pilih menu untuk dimasak & dihidangkan:</div>`;

  const menuGrid = getHouseDishMenu().map(item => `
    <button class="house-btn secondary" style="text-align:left;padding:8px;display:flex;align-items:center;gap:6px;font-size:11px;"
      onclick="serveDishOnTable('${item.id}')">
      <span style="font-size:16px;">${item.icon}</span><span>${item.name}</span>
    </button>
  `).join("");

  body.innerHTML = `
    ${currentDishHtml}
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;max-height:210px;overflow-y:auto;padding-right:2px;">
      ${menuGrid}
    </div>
  `;
}

async function serveDishOnTable(dishId) {
  const item = getHouseDishMenu().find(d => d.id === dishId);
  if (!item) return;
  houseCloudData.tableDish = {
    icon: item.icon,
    name: item.name,
    cookedBy: typeof player !== "undefined" ? player.name : "Irfan",
    updatedAt: Date.now()
  };
  renderDiningTableModal();
  await saveHouseCloudData(`🍳 ${item.name} dihidangkan di meja makan!`);
}

function eatDishTogether() {
  const dish = houseCloudData.tableDish;
  if (!dish) return;
  closeDiningTableModal();
  if (typeof player !== "undefined") {
    const offset = (typeof myRole !== "undefined" && myRole === "irfan") ? -16 : 16;
    player.x = 283 + offset;
    player.y = 292;
    player.state = "eat";
    player.bubble = `Nyamm~ enak banget ${dish.name} ${dish.icon}`;
    player.bubbleTimer = 420;
    if (typeof spawnHearts === "function") spawnHearts(player.x, player.y - 28);
    if (typeof playPopSound === "function") playPopSound(780);
    if (typeof sendPacket === "function") {
      sendPacket({
        type: "zone_action",
        x: player.x,
        y: player.y,
        actionType: "eat",
        message: `Menyantap ${dish.name} bareng di meja makan ${dish.icon}`
      });
    }
  }
}

async function clearDiningTable() {
  houseCloudData.tableDish = null;
  renderDiningTableModal();
  await saveHouseCloudData("🍽️ Meja makan sudah dibersihkan");
}

// --- Logika TV Nobar & Lagu Berdua ---
function openTvMediaModal() {
  injectHouseUIModals();
  renderTvMediaModal();
  document.getElementById("virsagi-tv-modal").style.display = "flex";
  loadHouseCloudData();
}
function closeTvMediaModal() {
  const m = document.getElementById("virsagi-tv-modal");
  if (m) m.style.display = "none";
}

function renderTvMediaModal() {
  const body = document.getElementById("tv-modal-body");
  if (!body) return;
  const tv = houseCloudData.tvMedia || { title: "Lagu Santai Berdua ✨", url: "", setBy: "" };

  body.innerHTML = `
    <div style="background:#0f172a;border:1px solid #6366f1;border-radius:12px;padding:10px;margin-bottom:10px;">
      <div style="font-size:10.5px;color:#a5b4fc;">Sedang diputar di TV Rumah:</div>
      <div style="font-size:13px;font-weight:bold;color:#fff;margin-top:2px;">🎵 ${tv.title || "Belum ada lagu"}</div>
      ${tv.setBy ? `<div style="font-size:10px;color:#94a3b8;margin-top:2px;">Dipasang oleh ${tv.setBy}</div>` : ""}
      ${tv.url ? `<a href="${tv.url}" target="_blank" rel="noopener noreferrer"
        style="display:inline-block;margin-top:8px;background:#4f46e5;color:#fff;text-decoration:none;padding:6px 12px;border-radius:8px;font-size:11.5px;font-weight:bold;">
        ▶️ Buka Tautan Lagu / Video
      </a>` : ""}
    </div>
    <div style="display:flex;flex-direction:column;gap:6px;">
      <input id="tv-title-input" type="text" maxlength="60" placeholder="Judul lagu / film (mis. Akad - Tulus)..."
        style="background:#0f172a;border:1px solid #475569;color:#fff;border-radius:10px;padding:8px 10px;font-size:12px;user-select:text;" />
      <input id="tv-url-input" type="url" placeholder="Tempel tautan YouTube / Spotify (opsional)..."
        style="background:#0f172a;border:1px solid #475569;color:#fff;border-radius:10px;padding:8px 10px;font-size:12px;user-select:text;" />
      <button class="house-btn" style="background:#6366f1;" onclick="saveTvMedia()">📺 Pasang di TV Rumah</button>
    </div>
  `;
}

async function saveTvMedia() {
  const titleEl = document.getElementById("tv-title-input");
  const urlEl = document.getElementById("tv-url-input");
  const title = titleEl ? titleEl.value.trim() : "";
  const url = urlEl ? urlEl.value.trim() : "";
  if (!title && !url) return;

  houseCloudData.tvMedia = {
    title: title || "Tautan Nobar Berdua",
    url: url,
    setBy: typeof player !== "undefined" ? player.name : "Irfan",
    updatedAt: Date.now()
  };
  renderTvMediaModal();
  await saveHouseCloudData("📺 TV Rumah diperbarui!");
}

// --- Logika Kapsul Harian Berdua ---
function openDailyCapsuleModal() {
  injectHouseUIModals();
  renderDailyCapsuleModal();
  document.getElementById("virsagi-capsule-modal").style.display = "flex";
  loadHouseCloudData();
}
function closeDailyCapsuleModal() {
  const m = document.getElementById("virsagi-capsule-modal");
  if (m) m.style.display = "none";
}

function renderDailyCapsuleModal() {
  const body = document.getElementById("capsule-modal-body");
  if (!body) return;
  const today = getTodayDateStr();
  if (!houseCloudData.dailyCapsule || houseCloudData.dailyCapsule.date !== today) {
    houseCloudData.dailyCapsule = {
      date: today,
      question: getTodayCapsuleQuestion(),
      irfan: "",
      desy: ""
    };
  }
  const cap = houseCloudData.dailyCapsule;
  const role = typeof myRole !== "undefined" ? myRole : "irfan";
  const myAns = role === "irfan" ? cap.irfan : cap.desy;
  const partnerAns = role === "irfan" ? cap.desy : cap.irfan;
  const partnerLabel = role === "irfan" ? "Desy" : "Irfan";
  const bothAnswered = Boolean(cap.irfan && cap.desy);

  body.innerHTML = `
    <div style="background:#0f172a;border:1px solid #38bdf8;border-radius:12px;padding:10px;margin-bottom:10px;">
      <div style="font-size:10px;color:#7dd3fc;">Pertanyaan Hari Ini (${today}):</div>
      <div style="font-size:12.5px;font-weight:bold;color:#fff;margin-top:3px;">"${cap.question}"</div>
    </div>

    <div style="font-size:11.5px;margin-bottom:6px;">
      <strong>Jawabanmu:</strong>
      <div style="color:#e2e8f0;background:#0f172a;padding:7px 9px;border-radius:8px;margin-top:3px;">
        ${myAns || "<span style='color:#64748b;'>Belum kamu isi</span>"}
      </div>
    </div>

    <div style="font-size:11.5px;margin-bottom:10px;">
      <strong>Jawaban ${partnerLabel}:</strong>
      <div style="color:#f472b6;background:#0f172a;padding:7px 9px;border-radius:8px;margin-top:3px;">
        ${bothAnswered ? partnerAns : (partnerAns ? "🔒 Sudah diisi! Isi jawabanmu dulu untuk membuka." : "<span style='color:#64748b;'>Menunggu diisi pasangan...</span>")}
      </div>
    </div>

    <div class="house-input-row">
      <input id="capsule-answer-input" type="text" maxlength="140" placeholder="Tulis jawabanmu hari ini..." value="${myAns || ""}" />
      <button class="house-btn" style="background:#0284c7;" onclick="saveDailyCapsuleAnswer()">Simpan</button>
    </div>
  `;
}

async function saveDailyCapsuleAnswer() {
  const input = document.getElementById("capsule-answer-input");
  const ans = input ? input.value.trim() : "";
  if (!ans) return;

  const today = getTodayDateStr();
  if (!houseCloudData.dailyCapsule || houseCloudData.dailyCapsule.date !== today) {
    houseCloudData.dailyCapsule = {
      date: today,
      question: getTodayCapsuleQuestion(),
      irfan: "",
      desy: ""
    };
  }
  const role = typeof myRole !== "undefined" ? myRole : "irfan";
  if (role === "irfan") {
    houseCloudData.dailyCapsule.irfan = ans;
  } else {
    houseCloudData.dailyCapsule.desy = ans;
  }

  renderDailyCapsuleModal();
  await saveHouseCloudData("📖 Jawaban Kapsul Harian tersimpan!");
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
// 7. HOOK INTEGRASI DENGAN ENGINE.JS
// ==========================================
function updateHouseFeatures() {
  updateVirtualPet();
  const inHouse = (typeof currentMapId !== "undefined" && currentMapId === "rumah");

  const petBtn = document.getElementById("btn-pet-cat");
  if (petBtn && typeof player !== "undefined") {
    const distToCat = Math.hypot(player.x - virtualPet.x, player.y - virtualPet.y);
    petBtn.style.display = (inHouse && distToCat < 58) ? "block" : "none";
  }

  const gnBtn = document.getElementById("btn-goodnight-mode");
  if (gnBtn) {
    gnBtn.style.display = inHouse ? "block" : "none";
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
  if (zone.actionType === "house_plant") {
    openPlantModal();
    return true;
  }
  if (zone.actionType === "house_table") {
    openDiningTableModal();
    return true;
  }
 if (zone.actionType === "house_tv") {
    if (typeof WatchListenHub !== "undefined") {
      WatchListenHub.open('watching');
    } else {
      openTvMediaModal();
    }
    return true;
  }
  if (zone.actionType === "house_capsule") {
    openDailyCapsuleModal();
    return true;
  }
  if (zone.actionType === "house_chatroom") {
    if (typeof RuangNgobrol !== "undefined") {
      RuangNgobrol.open();
    }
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
  if (data.type === "goodnight_toggle") {
    if (isGoodnightMode !== Boolean(data.active)) {
      toggleGoodnightMode(false);
    }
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
