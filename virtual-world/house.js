// ==========================================
// TAHAP 1: RUMAH VIRSAGI + NPOINT.IO + KUCING VIRTUAL + KOTAK SURAT
// ==========================================

const NPOINT_API_URL = "https://api.npoint.io/06278a986aee142dc219";

let houseCloudData = {
  wallNotes: [
    { author: "Irfan", text: "Selamat datang di Rumah Virsagi!", date: "2026-12-13" }
  ],
  mailbox: [],
  furniture: [],
  canvasDrawing: "",
  petName: "Mochi",
  plushies: []
};

let isSyncingCloud = false;

// State Kucing Virtual (Mochi) yang berkeliaran di dalam Rumah Virsagi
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

// ==========================================
// 1. KONEKSI CLOUD PERMANEN (NPOINT.IO)
// ==========================================
async function loadHouseCloudData() {
  try {
    const res = await fetch(NPOINT_API_URL, { cache: "no-store" });
    if (!res.ok) throw new Error("Gagal memuat data cloud");
    const data = await res.json();
    if (data && typeof data === "object") {
      houseCloudData = {
        wallNotes: Array.isArray(data.wallNotes) ? data.wallNotes : [],
        mailbox: Array.isArray(data.mailbox) ? data.mailbox : [],
        furniture: Array.isArray(data.furniture) ? data.furniture : [],
        canvasDrawing: data.canvasDrawing || "",
        petName: data.petName || "Mochi",
        plushies: Array.isArray(data.plushies) ? data.plushies : []
      };
      localStorage.setItem("virsagi_house_backup", JSON.stringify(houseCloudData));
      refreshHouseModalsIfOpen();
    }
  } catch (e) {
    try {
      const cached = localStorage.getItem("virsagi_house_backup");
      if (cached) houseCloudData = { ...houseCloudData, ...JSON.parse(cached) };
    } catch (err) {}
  }
}

async function saveHouseCloudData(toastMsg = "") {
  if (isSyncingCloud) return;
  isSyncingCloud = true;
  localStorage.setItem("virsagi_house_backup", JSON.stringify(houseCloudData));

  try {
    const res = await fetch(NPOINT_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(houseCloudData)
    });
    if (res.ok) {
      if (toastMsg && typeof showToast === "function") showToast(toastMsg);
      if (typeof sendPacket === "function") {
        sendPacket({ type: "house_sync" });
      }
    }
  } catch (e) {
    if (typeof showToast === "function") showToast("⚠️ Tersimpan lokal (cek koneksi internet)");
  } finally {
    isSyncingCloud = false;
  }
}

function refreshHouseModalsIfOpen() {
  const notesModal = document.getElementById("virsagi-notes-modal");
  if (notesModal && notesModal.style.display === "flex") renderWallNotesList();
  const mailModal = document.getElementById("virsagi-mailbox-modal");
  if (mailModal && mailModal.style.display === "flex") renderMailboxList();
}

// ==========================================
// 2. PENDAFTARAN PETA RUMAH VIRSAGI & ZONA INTERAKSI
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

// Cadangan gambar jika images/rumah.jpg belum selesai dimuat
function renderHouseFallbackCanvas(ctx, W, H) {
  ctx.fillStyle = "#2d243f";
  ctx.fillRect(0, 0, W, 110);
  ctx.fillStyle = "#9a6b43";
  ctx.fillRect(0, 110, W, 240);
  ctx.fillStyle = "#15803d";
  ctx.fillRect(0, 350, W, H - 350);
}

// ==========================================
// 3. LOGIKA & RENDER KUCING VIRTUAL (MOCHI) + INDIKATOR SURAT BARU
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

  // Indikator notif melayang di atas kotak surat jika ada surat belum dibaca
  const hasUnreadMail = houseCloudData.mailbox && houseCloudData.mailbox.some(m => !m.readBy || !m.readBy.includes(myRole));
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

  // Bayangan kucing
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 10, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ekor bergoyang
  ctx.strokeStyle = "#f97316";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(6, 4 - bounce);
  ctx.quadraticCurveTo(14, -4 + tailWag, 12, -10 + tailWag);
  ctx.stroke();

  // Badan kucing
  ctx.fillStyle = "#fb923c";
  ctx.beginPath();
  ctx.ellipse(0, 2 - bounce, 9, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Kepala kucing
  ctx.fillStyle = "#fdba74";
  ctx.beginPath();
  ctx.arc(0, -7 - bounce, 8, 0, Math.PI * 2);
  ctx.fill();

  // Telinga segitiga
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(-7, -11 - bounce); ctx.lineTo(-5, -18 - bounce); ctx.lineTo(-1, -13 - bounce);
  ctx.moveTo(7, -11 - bounce); ctx.lineTo(5, -18 - bounce); ctx.lineTo(1, -13 - bounce);
  ctx.fill();

  // Mata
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

  // Hidung pink
  ctx.fillStyle = "#f43f5e";
  ctx.beginPath();
  ctx.arc(0, -5 - bounce, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Label Nama Kucing
  ctx.fillStyle = "rgba(15,23,42,0.75)";
  ctx.beginPath();
  ctx.roundRect(-18, 12, 36, 12, 6);
  ctx.fill();
  ctx.fillStyle = "#fef08a";
  ctx.font = "bold 9px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(houseCloudData.petName || "Mochi", 0, 21);

  // Balon Meong saat dielus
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
// 4. MODAL PAPAN CATATAN DINDING & KOTAK SURAT
// ==========================================
function injectHouseUIModals() {
  if (document.getElementById("virsagi-notes-modal")) return;

  const style = document.createElement("style");
  style.textContent = `
    .house-modal-backdrop {
      position: fixed; inset: 0; background: rgba(9, 13, 22, 0.78);
      display: none; align-items: center; justify-content: center;
      z-index: 9999; padding: 16px; backdrop-filter: blur(4px);
    }
    .house-modal-card {
      background: #1e293b; border: 1.5px solid #475569; border-radius: 18px;
      width: 100%; max-width: 340px; max-height: 82vh; display: flex;
      flex-direction: column; padding: 16px; color: #f8fafc;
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
      padding: 9px 14px; font-weight: bold; font-size: 12px; cursor: pointer;
    }
    .house-btn.secondary { background: #334155; }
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
      <small style="color:#94a3b8;margin-top:2px;">Tersimpan permanen di Rumah Virsagi</small>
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
      <small style="color:#94a3b8;margin-top:2px;">Tinggalkan surat untuk pasangan saat dia masuk rumah</small>
      <div id="mailbox-list" class="house-list-scroll"></div>
      <textarea id="new-mail-input" class="house-textarea" rows="2" maxlength="250" placeholder="Tulis surat manis untuk pasanganmu..."></textarea>
      <div style="display:flex;justify-content:flex-end;margin-top:8px;">
        <button class="house-btn" onclick="sendMailboxLetter()">💌 Masukkan Surat</button>
      </div>
    </div>
  `;
  document.body.appendChild(mailModal);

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
  list.innerHTML = houseCloudData.wallNotes.map((n, idx) => `
    <div class="sticky-note-card">
      <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#78350f;margin-bottom:3px;">
        <strong>✍️ ${n.author}</strong>
        <span>${n.date || ""} <button onclick="deleteWallNote(${idx})" style="background:none;border:none;color:#b91c1c;cursor:pointer;font-weight:bold;">✕</button></span>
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
    author: typeof player !== "undefined" ? player.name : "Irfan",
    text: text,
    date: today
  });
  input.value = "";
  renderWallNotesList();
  await saveHouseCloudData("📌 Catatan ditempel ke dinding!");
}

async function deleteWallNote(index) {
  houseCloudData.wallNotes.splice(index, 1);
  renderWallNotesList();
  await saveHouseCloudData("🗑️ Catatan dihapus");
}

function openMailboxModal() {
  injectHouseUIModals();
  let changed = false;
  houseCloudData.mailbox.forEach(m => {
    if (!m.readBy) m.readBy = [];
    if (!m.readBy.includes(myRole)) {
      m.readBy.push(myRole);
      changed = true;
    }
  });
  renderMailboxList();
  document.getElementById("virsagi-mailbox-modal").style.display = "flex";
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
      <div style="display:flex;justify-content:space-between;font-size:11px;color:#f472b6;margin-bottom:4px;">
        <strong>💌 Dari ${m.from}</strong>
        <span style="color:#64748b;">${m.date || ""}</span>
      </div>
      <div style="color:#e2e8f0;line-height:1.4;">${m.text}</div>
    </div>
  `).join("");
}

async function sendMailboxLetter() {
  const input = document.getElementById("new-mail-input");
  const text = input.value.trim();
  if (!text) return;
  const today = new Date().toISOString().slice(0, 10);
  houseCloudData.mailbox.unshift({
    from: typeof player !== "undefined" ? player.name : "Irfan",
    text: text,
    date: today,
    readBy: [myRole]
  });
  input.value = "";
  renderMailboxList();
  await saveHouseCloudData("💌 Surat dimasukkan ke kotak surat!");
}

// ==========================================
// 5. HOOK INTEGRASI DENGAN ENGINE.JS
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
  return false;
}

function handleHousePacket(data) {
  if (data.type === "house_sync") {
    loadHouseCloudData();
    if (typeof showToast === "function") showToast("🏡 Pembaruan baru di Rumah Virsagi!");
    return true;
  }
  if (data.type === "pet_cat") {
    petTheCat(false);
    return true;
  }
  return false;
}

registerHouseWorld();
injectHouseUIModals();
loadHouseCloudData();
