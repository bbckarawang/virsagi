const canvas = document.getElementById("worldCanvas");
const ctx = canvas.getContext("2d");

let currentMapId = "stasiun";
let activeZone = null;
let isTraveling = false;
let travelTimer = 0;
let travelTotal = 0;
let targetMapId = "";

// Data Avatar Utama (Virgo) & Avatar Pasangan (Sagittarius - AI Companion Demo)
const player = {
  name: "Irfan", color: "#60a5fa", x: 160, y: 260, speed: 3,
  bubble: "", bubbleTimer: 0, state: "idle"
};

const partner = {
  name: "Desy", color: "#f472b6", x: 205, y: 260,
  bubble: "Halo! Kita mau jalan ke mana nih? ✨", bubbleTimer: 240, state: "idle"
};

const keys = { up: false, down: false, left: false, right: false };
let floatingHearts = [];

// Resize Canvas sesuai layar HP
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

// Notifikasi Toast Kustom
function showToast(text) {
  const toast = document.getElementById("toast");
  toast.textContent = text;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

// Memuat Peta dari Modul
function loadMap(mapId) {
  const map = WORLD_MAPS[mapId];
  if (!map) return;
  currentMapId = mapId;
  player.x = map.spawn.x;
  player.y = map.spawn.y;
  partner.x = map.spawn.x + 42;
  partner.y = map.spawn.y;
  player.state = "idle";
  partner.state = "idle";
  document.getElementById("location-name").textContent = "📍 " + map.name;
  showToast("Tiba di " + map.name);
}

// Memulai Simulasi Perjalanan Kereta
function startTravel(destId, seconds) {
  closeTravelModal();
  if (destId === currentMapId) {
    showToast("Kamu sudah berada di lokasi ini!");
    return;
  }
  isTraveling = true;
  targetMapId = destId;
  travelTotal = seconds * 60; // 60 FPS
  travelTimer = travelTotal;
  player.bubble = "Berangkat! 🚆";
  player.bubbleTimer = 150;
  playPopSound(660);
}

// UI Jadwal Kereta
function openTravelModal() {
  const list = document.getElementById("destination-list");
  list.innerHTML = "";
  MAP_REGISTRY.forEach(dest => {
    const btn = document.createElement("button");
    btn.className = "dest-btn";
    btn.innerHTML = `<span>${dest.label}</span><small>${dest.travelSeconds} dtk</small>`;
    btn.onclick = () => startTravel(dest.id, dest.travelSeconds);
    list.appendChild(btn);
  });
  document.getElementById("travel-modal").classList.add("active");
}
function closeTravelModal() {
  document.getElementById("travel-modal").classList.remove("active");
}

// Kontrol D-Pad Layar Sentuh & Keyboard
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

// Sistem Chat -> Speech Bubble
document.getElementById("chat-form").addEventListener("submit", e => {
  e.preventDefault();
  const input = document.getElementById("chat-input");
  const msg = input.value.trim();
  if (!msg) return;
  player.bubble = msg;
  player.bubbleTimer = 240; // Tampil 4 detik
  input.value = "";
  playPopSound(580);

  // Simulasi balasan otomatis singkat
  setTimeout(() => {
    partner.bubble = "Setuju banget! ❤️";
    partner.bubbleTimer = 180;
    playPopSound(720);
  }, 1400);
});

// Tombol Peluk Pasangan
document.getElementById("btn-hug").addEventListener("click", () => {
  partner.x = player.x + 24;
  partner.y = player.y;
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
    player.x = activeZone.x + activeZone.width / 2 - 18;
    player.y = activeZone.y + activeZone.height / 2;
    partner.x = player.x + 36;
    partner.y = player.y;
    player.state = activeZone.actionType;
    partner.state = activeZone.actionType;
    spawnHearts(player.x + 18, player.y - 25);
    showToast(activeZone.message || "Beraktivitas bersama!");
    playPopSound(680);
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

// Update Logika Setiap Frame
function update() {
  if (isTraveling) {
    travelTimer--;
    if (travelTimer <= 0) {
      isTraveling = false;
      loadMap(targetMapId);
    }
    return;
  }

  // Gerak Pemain
  if (keys.up) player.y -= player.speed;
  if (keys.down) player.y += player.speed;
  if (keys.left) player.x -= player.speed;
  if (keys.right) player.x += player.speed;

  // Batas Layar
  player.x = Math.max(25, Math.min(canvas.width - 25, player.x));
  player.y = Math.max(40, Math.min(canvas.height - 25, player.y));

  // Pasangan mengikuti perlahan dari belakang
  const dx = (player.x + 38) - partner.x;
  const dy = player.y - partner.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 45 && player.state === "idle") {
    partner.x += dx * 0.04;
    partner.y += dy * 0.04;
  }

  // Cek apakah berdiri di atas Zona Interaksi Peta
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

// Menggambar Avatar + Speech Bubble
function drawAvatar(av) {
  // Bayangan
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(av.x, av.y + 16, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Badan
  ctx.fillStyle = av.color;
  ctx.beginPath();
  ctx.roundRect(av.x - 11, av.y - 8, 22, 22, 8);
  ctx.fill();

  // Kepala
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(av.x, av.y - 16, 12, 0, Math.PI * 2);
  ctx.fill();

  // Nama di bawah kaki
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(av.name, av.x, av.y + 30);

  // Speech Bubble dari mulut avatar
  if (av.bubbleTimer > 0 && av.bubble) {
    ctx.font = "12px sans-serif";
    const textWidth = ctx.measureText(av.bubble).width;
    const boxW = Math.max(50, textWidth + 20);
    const boxH = 28;
    const bx = Math.max(8, Math.min(canvas.width - boxW - 8, av.x - boxW / 2));
    const by = av.y - 64;

    // Kotak Bubble
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 12);
    ctx.fill();

    // Segitiga ekor bubble menunjuk ke kepala avatar
    ctx.beginPath();
    ctx.moveTo(av.x - 5, by + boxH);
    ctx.lineTo(av.x + 5, by + boxH);
    ctx.lineTo(av.x, by + boxH + 7);
    ctx.fill();

    // Teks pesan
    ctx.fillStyle = "#0f172a";
    ctx.fillText(av.bubble, bx + boxW / 2, by + 18);
  }
}

// Render Frame
function draw() {
  const time = Date.now() * 0.002;

  // Tampilan Layar Perjalanan di Dalam Kereta
  if (isTraveling) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Pemandangan Jendela Kereta Bergerak (Parallax)
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(20, 80, canvas.width - 40, 160);
    const treeX = (canvas.width - ((Date.now() * 0.3) % (canvas.width + 100)));
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.arc(treeX, 190, 35, 0, Math.PI * 2);
    ctx.fill();

    // Kedua Avatar duduk berdampingan di dalam kereta
    player.x = canvas.width / 2 - 22;
    player.y = 260 + Math.sin(time * 8) * 1.5; // Getaran halus kereta
    partner.x = canvas.width / 2 + 22;
    partner.y = 260 + Math.sin(time * 8) * 1.5;
    drawAvatar(player);
    drawAvatar(partner);

    // Progress Bar Waktu Tempuh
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

  // Render Peta Aktif
  const map = WORLD_MAPS[currentMapId];
  ctx.fillStyle = map.bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (map.onRender) map.onRender(ctx, canvas.width, canvas.height, time);

  // Gambar Zona Interaksi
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

  // Efek Hati Melayang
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

loadMap("stasiun");
loop();
