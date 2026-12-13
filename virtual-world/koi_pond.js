// ==========================================
// TAHAP 3: DANAU IKAN KOI INTERAKTIF (POV ATAS)
// ==========================================

const KOI_POND_BOUNDS = {
  x: 34,
  y: 92,
  w: 292,
  h: 345
};

const KOI_BRIDGE_AREA = {
  x: 24,
  y: 222,
  w: 112,
  h: 72
};

// Daftar variasi warna ikan koi khas Jepang
const KOI_VARIETIES = [
  { body: "#ffffff", spot1: "#ef4444", spot2: "#111827", fin: "#f8fafc" }, // Showa
  { body: "#ffffff", spot1: "#f97316", spot2: null,      fin: "#fff7ed" }, // Kohaku
  { body: "#facc15", spot1: "#eab308", spot2: null,      fin: "#fef08a" }, // Yamabuki Ogon (Emas)
  { body: "#ffffff", spot1: "#dc2626", spot2: "#1e293b", fin: "#f1f5f9" }, // Taisho Sanke
  { body: "#fb923c", spot1: "#ffffff", spot2: "#111827", fin: "#fed7aa" }  // Hi Utsuri
];

const koiSchool = [];
const waterRipples = [];
const koiPellets = [];
const lilyPads = [
  { x: 82,  y: 138, r: 17, hasFlower: true,  flowerColor: "#f472b6", angle: 0.4 },
  { x: 274, y: 146, r: 19, hasFlower: true,  flowerColor: "#fda4af", angle: 2.1 },
  { x: 256, y: 378, r: 18, hasFlower: false, flowerColor: null,      angle: 1.2 },
  { x: 96,  y: 382, r: 15, hasFlower: true,  flowerColor: "#ffffff", angle: 4.5 },
  { x: 288, y: 268, r: 14, hasFlower: false, flowerColor: null,      angle: 3.1 }
];

let lastRippleFrame = 0;

// Inisialisasi 14 ikan koi dengan AI mandiri
function initKoiSchool() {
  if (koiSchool.length > 0) return;
  for (let i = 0; i < 14; i++) {
    const v = KOI_VARIETIES[i % KOI_VARIETIES.length];
    koiSchool.push({
      x: KOI_POND_BOUNDS.x + 40 + Math.random() * (KOI_POND_BOUNDS.w - 80),
      y: KOI_POND_BOUNDS.y + 40 + Math.random() * (KOI_POND_BOUNDS.h - 80),
      vx: (Math.random() - 0.5) * 1.2,
      vy: (Math.random() - 0.5) * 1.2,
      angle: Math.random() * Math.PI * 2,
      speed: 0.65 + Math.random() * 0.45,
      size: 0.85 + Math.random() * 0.35,
      tailPhase: Math.random() * Math.PI * 2,
      panicTimer: 0,
      variety: v
    });
  }
}
initKoiSchool();

// Cek apakah koordinat berada di dalam air kolam (di luar jembatan kayu)
function isPointInKoiWater(px, py) {
  const inPond =
    px > KOI_POND_BOUNDS.x + 12 &&
    px < KOI_POND_BOUNDS.x + KOI_POND_BOUNDS.w - 12 &&
    py > KOI_POND_BOUNDS.y + 12 &&
    py < KOI_POND_BOUNDS.y + KOI_POND_BOUNDS.h - 12;

  if (!inPond) return false;

  const onBridge =
    px >= KOI_BRIDGE_AREA.x &&
    px <= KOI_BRIDGE_AREA.x + KOI_BRIDGE_AREA.w &&
    py >= KOI_BRIDGE_AREA.y &&
    py <= KOI_BRIDGE_AREA.y + KOI_BRIDGE_AREA.h;

  return !onBridge;
}

function addWaterRipple(x, y, maxR = 26, color = "rgba(255, 255, 255, 0.55)") {
  waterRipples.push({
    x,
    y,
    r: 3,
    maxR,
    alpha: 0.85,
    color
  });
}

// Aksi menabur pelet ikan koi (bisa dipicu lokal atau dari pasangan via MQTT)
function scatterKoiPellets(originX, originY, broadcast = true) {
  const dropX = Math.max(KOI_POND_BOUNDS.x + 28, Math.min(KOI_POND_BOUNDS.x + KOI_POND_BOUNDS.w - 28, originX));
  const dropY = Math.max(KOI_POND_BOUNDS.y + 28, Math.min(KOI_POND_BOUNDS.y + KOI_POND_BOUNDS.h - 28, originY));

  for (let i = 0; i < 12; i++) {
    const spreadAngle = Math.random() * Math.PI * 2;
    const spreadDist = 6 + Math.random() * 28;
    const px = Math.max(KOI_POND_BOUNDS.x + 18, Math.min(KOI_POND_BOUNDS.x + KOI_POND_BOUNDS.w - 18, dropX + Math.cos(spreadAngle) * spreadDist));
    const py = Math.max(KOI_POND_BOUNDS.y + 18, Math.min(KOI_POND_BOUNDS.y + KOI_POND_BOUNDS.h - 18, dropY + Math.sin(spreadAngle) * spreadDist));

    koiPellets.push({
      x: px,
      y: py,
      life: 480 + Math.floor(Math.random() * 140),
      bobOffset: Math.random() * Math.PI * 2
    });
  }

  addWaterRipple(dropX, dropY, 38, "rgba(253, 224, 71, 0.65)");
  if (typeof playPopSound === "function") playPopSound(760);

  if (broadcast) {
    showToast("🍚 Menabur pelet! Ikan koi langsung berkumpul~");
    if (typeof sendPacket === "function") {
      sendPacket({ type: "koi_feed", x: Math.round(dropX), y: Math.round(dropY) });
    }
  }
}

// Tangani paket jaringan khusus Danau Koi
function handleKoiPondPacket(data) {
  if (!data || !data.type) return false;
  if (data.type === "koi_feed") {
    scatterKoiPellets(data.x, data.y, false);
    showToast(`🍚 ${partner.name} menabur pelet untuk ikan koi!`);
    return true;
  }
  return false;
}

// Tangani klik tombol interaksi saat berada di zona Danau Koi
function handleKoiZoneAction(zone) {
  if (!zone || currentMapId !== "danau_koi") return false;

  if (zone.actionType === "feed_koi") {
    // Tabur pelet ke arah air di depan avatar
    const targetX = player.x + 55;
    const targetY = player.y + (Math.random() * 30 - 15);
    scatterKoiPellets(targetX, targetY, true);
    return true;
  }
  return false;
}

// Update AI ikan koi, riak air, pelet & deteksi nyemplung tiap frame
function updateKoiPond() {
  if (currentMapId !== "danau_koi") return;

  // 1. Cek apakah pemain atau pasangan nyemplung ke air
  const playerInWater = isPointInKoiWater(player.x, player.y + 10);
  const partnerInWater = isPartnerConnected && isPointInKoiWater(partner.x, partner.y + 10);

  if (playerInWater) {
    if (player.state !== "swim") {
      player.state = "swim";
      addWaterRipple(player.x, player.y + 12, 34, "rgba(186, 230, 253, 0.8)");
      if (typeof playPopSound === "function") playPopSound(420);
      showToast("💦 Nyemplung ke air kolam koi!");
    } else if (player.isMoving && frameCount - lastRippleFrame > 14) {
      lastRippleFrame = frameCount;
      addWaterRipple(player.x, player.y + 12, 22);
    }
  } else if (player.state === "swim") {
    player.state = "idle";
  }

  if (partnerInWater) {
    if (partner.state !== "swim") {
      partner.state = "swim";
      addWaterRipple(partner.x, partner.y + 12, 34, "rgba(186, 230, 253, 0.8)");
    } else if (partner.isMoving && frameCount % 16 === 0) {
      addWaterRipple(partner.x, partner.y + 12, 22);
    }
  } else if (partner.state === "swim") {
    partner.state = "idle";
  }

  // 2. Update umur butiran pelet
  for (let i = koiPellets.length - 1; i >= 0; i--) {
    koiPellets[i].life--;
    if (koiPellets[i].life <= 0) {
      koiPellets.splice(i, 1);
    }
  }

  // 3. Update gelombang riak air
  for (let i = waterRipples.length - 1; i >= 0; i--) {
    const rp = waterRipples[i];
    rp.r += 0.65;
    rp.alpha -= 0.018;
    if (rp.alpha <= 0 || rp.r >= rp.maxR) {
      waterRipples.splice(i, 1);
    }
  }

  // 4. Update AI setiap ikan koi
  const swimmers = [];
  if (playerInWater) swimmers.push({ x: player.x, y: player.y + 10, moving: player.isMoving });
  if (partnerInWater) swimmers.push({ x: partner.x, y: partner.y + 10, moving: partner.isMoving });

  koiSchool.forEach(koi => {
    let targetSpeed = koi.speed;
    let desiredAngle = koi.angle + (Math.random() - 0.5) * 0.14;

    // A. Prioritas 1: Kabur jika ada avatar nyemplung di dekatnya (< 72px)
    let scared = false;
    for (const sw of swimmers) {
      const dx = koi.x - sw.x;
      const dy = koi.y - sw.y;
      const dist = Math.hypot(dx, dy);
      const fearRadius = sw.moving ? 82 : 58;

      if (dist < fearRadius) {
        scared = true;
        koi.panicTimer = 45;
        desiredAngle = Math.atan2(dy, dx);
        targetSpeed = 2.9;
        if (Math.random() < 0.08) {
          addWaterRipple(koi.x, koi.y, 16, "rgba(255,255,255,0.45)");
        }
        break;
      }
    }

    if (!scared && koi.panicTimer > 0) {
      koi.panicTimer--;
      targetSpeed = 2.1;
    }

    // B. Prioritas 2: Berenang berkumpul mengejar pelet jika tidak sedang ketakutan
    if (!scared && koi.panicTimer === 0 && koiPellets.length > 0) {
      let nearestPellet = null;
      let nearestDist = Infinity;
      let nearestIdx = -1;

      koiPellets.forEach((p, idx) => {
        const d = Math.hypot(p.x - koi.x, p.y - koi.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearestPellet = p;
          nearestIdx = idx;
        }
      });

      if (nearestPellet) {
        desiredAngle = Math.atan2(nearestPellet.y - koi.y, nearestPellet.x - koi.x);
        targetSpeed = nearestDist > 25 ? 1.85 : 1.1;

        // Makan pelet jika sudah sangat dekat (< 9px)
        if (nearestDist < 9 && nearestIdx !== -1) {
          addWaterRipple(nearestPellet.x, nearestPellet.y, 15, "rgba(253, 224, 71, 0.7)");
          koiPellets.splice(nearestIdx, 1);
        }
      }
    }

    // C. Hindari dinding kolam agar berbelok mulus
    const margin = 24;
    const minX = KOI_POND_BOUNDS.x + margin;
    const maxX = KOI_POND_BOUNDS.x + KOI_POND_BOUNDS.w - margin;
    const minY = KOI_POND_BOUNDS.y + margin;
    const maxY = KOI_POND_BOUNDS.y + KOI_POND_BOUNDS.h - margin;

    if (koi.x < minX) desiredAngle = 0;
    else if (koi.x > maxX) desiredAngle = Math.PI;
    if (koi.y < minY) desiredAngle = Math.PI / 2;
    else if (koi.y > maxY) desiredAngle = -Math.PI / 2;

    // Interpolasi sudut putaran kepala koi agar organik
    let angleDiff = desiredAngle - koi.angle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    koi.angle += angleDiff * (scared ? 0.25 : 0.1);

    koi.vx = Math.cos(koi.angle) * targetSpeed;
    koi.vy = Math.sin(koi.angle) * targetSpeed;
    koi.x = Math.max(minX - 6, Math.min(maxX + 6, koi.x + koi.vx));
    koi.y = Math.max(minY - 6, Math.min(maxY + 6, koi.y + koi.vy));
    koi.tailPhase += 0.18 + targetSpeed * 0.16;
  });
}

// Render keseluruhan Danau Koi (POV Atas)
function renderKoiPondMap(ctx, w, h, time) {
  // 1. Latar rumput taman Jepang di sekeliling kolam
  ctx.fillStyle = "#14532d";
  ctx.fillRect(0, 0, w, h);

  // Tekstur lumut & bunga sakura gugur di rumput
  ctx.fillStyle = "#166534";
  for (let gx = 12; gx < w; gx += 36) {
    for (let gy = 14; gy < h; gy += 36) {
      ctx.beginPath();
      ctx.arc(gx, gy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Jalan setapak batu menuju dermaga/jembatan kiri
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.roundRect(0, 232, 42, 52, 8);
  ctx.fill();

  // 2. Bingkai batu alam tepi danau
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.roundRect(KOI_POND_BOUNDS.x - 10, KOI_POND_BOUNDS.y - 10, KOI_POND_BOUNDS.w + 20, KOI_POND_BOUNDS.h + 20, 34);
  ctx.fill();

  // 3. Air Danau Koi (Gradasi biru-toska jernih)
  const waterGrad = ctx.createRadialGradient(
    w / 2, h / 2, 20,
    w / 2, h / 2, 210
  );
  waterGrad.addColorStop(0, "#0284c7");
  waterGrad.addColorStop(0.65, "#0369a1");
  waterGrad.addColorStop(1, "#0c4a6e");

  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.roundRect(KOI_POND_BOUNDS.x, KOI_POND_BOUNDS.y, KOI_POND_BOUNDS.w, KOI_POND_BOUNDS.h, 26);
  ctx.fill();

  // Kilau cahaya permukaan air bergerak halus
  ctx.fillStyle = "rgba(186, 230, 253, 0.08)";
  for (let i = 0; i < 6; i++) {
    const wx = KOI_POND_BOUNDS.x + 45 + ((i * 48 + Math.sin(time + i) * 14) % (KOI_POND_BOUNDS.w - 90));
    const wy = KOI_POND_BOUNDS.y + 40 + ((i * 55 + Math.cos(time * 0.8 + i) * 10) % (KOI_POND_BOUNDS.h - 80));
    ctx.beginPath();
    ctx.ellipse(wx, wy, 26, 10, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Gambar gelombang riak air (water ripples)
  waterRipples.forEach(rp => {
    ctx.save();
    ctx.strokeStyle = rp.color;
    ctx.globalAlpha = Math.max(0, rp.alpha);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // 5. Gambar Ikan Koi (POV Atas dengan sirip & ekor melambai)
  koiSchool.forEach(koi => {
    ctx.save();
    ctx.translate(koi.x, koi.y);
    ctx.rotate(koi.angle);
    ctx.scale(koi.size, koi.size);

    const tailWag = Math.sin(koi.tailPhase) * 0.42;

    // Bayangan koi di dasar kolam
    ctx.fillStyle = "rgba(2, 6, 23, 0.28)";
    ctx.beginPath();
    ctx.ellipse(-2, 5, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sirip samping (pectoral fins)
    ctx.fillStyle = koi.variety.fin;
    ctx.beginPath();
    ctx.ellipse(2, -6.5, 4, 2.2, -0.5 + tailWag * 0.2, 0, Math.PI * 2);
    ctx.ellipse(2, 6.5, 4, 2.2, 0.5 - tailWag * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Ekor koi melambai
    ctx.save();
    ctx.translate(-11, 0);
    ctx.rotate(tailWag);
    ctx.fillStyle = koi.variety.fin;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-9, -6, -13, -3);
    ctx.quadraticCurveTo(-9, 0, -13, 3);
    ctx.quadraticCurveTo(-9, 6, 0, 0);
    ctx.fill();
    ctx.restore();

    // Badan utama ikan koi (streamlined top-down)
    ctx.fillStyle = koi.variety.body;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.quadraticCurveTo(6, -6.2, -4, -4.5);
    ctx.quadraticCurveTo(-11, -2.5, -12, 0);
    ctx.quadraticCurveTo(-11, 2.5, -4, 4.5);
    ctx.quadraticCurveTo(6, 6.2, 13, 0);
    ctx.fill();

    // Corak bercak warna khas Koi (Kohaku / Sanke / Showa)
    if (koi.variety.spot1) {
      ctx.fillStyle = koi.variety.spot1;
      ctx.beginPath();
      ctx.ellipse(4, -1, 4.5, 3, 0.2, 0, Math.PI * 2);
      ctx.ellipse(-4, 1.2, 3.8, 2.4, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (koi.variety.spot2) {
      ctx.fillStyle = koi.variety.spot2;
      ctx.beginPath();
      ctx.ellipse(0, 1.8, 2.8, 1.9, 0.4, 0, Math.PI * 2);
      ctx.ellipse(-6.5, -1.2, 2.2, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sepasang mata kecil di ujung kepala
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(9.5, -2.6, 1.1, 0, Math.PI * 2);
    ctx.arc(9.5, 2.6, 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });

  // 6. Gambar Butiran Pelet Terapung
  koiPellets.forEach(p => {
    const bob = Math.sin(time * 5 + p.bobOffset) * 1.1;
    ctx.fillStyle = "#92400e";
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(p.x - 0.6, p.y - 0.6 + bob, 1.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // 7. Daun Teratai & Bunga Teratai Mekar
  lilyPads.forEach(pad => {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.angle + Math.sin(time * 0.7 + pad.x) * 0.05);

    ctx.fillStyle = "#15803d";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, pad.r, 0.25, Math.PI * 2 - 0.25);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 1;
    ctx.stroke();

    if (pad.hasFlower) {
      ctx.fillStyle = pad.flowerColor;
      for (let pet = 0; pet < 6; pet++) {
        ctx.save();
        ctx.rotate((pet * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, -4.5, 2.6, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // 8. Dermaga / Jembatan Kayu di sisi kiri kolam
  ctx.fillStyle = "#78350f";
  ctx.beginPath();
  ctx.roundRect(KOI_BRIDGE_AREA.x, KOI_BRIDGE_AREA.y, KOI_BRIDGE_AREA.w, KOI_BRIDGE_AREA.h, 8);
  ctx.fill();

  // Papan-papan kayu jembatan
  ctx.strokeStyle = "#451a03";
  ctx.lineWidth = 2;
  for (let bx = KOI_BRIDGE_AREA.x + 12; bx < KOI_BRIDGE_AREA.x + KOI_BRIDGE_AREA.w; bx += 14) {
    ctx.beginPath();
    ctx.moveTo(bx, KOI_BRIDGE_AREA.y + 3);
    ctx.lineTo(bx, KOI_BRIDGE_AREA.y + KOI_BRIDGE_AREA.h - 3);
    ctx.stroke();
  }

  // Pagar pegangan jembatan atas & bawah
  ctx.fillStyle = "#b45309";
  ctx.fillRect(KOI_BRIDGE_AREA.x, KOI_BRIDGE_AREA.y - 3, KOI_BRIDGE_AREA.w, 6);
  ctx.fillRect(KOI_BRIDGE_AREA.x, KOI_BRIDGE_AREA.y + KOI_BRIDGE_AREA.h - 3, KOI_BRIDGE_AREA.w, 6);

  // 9. Batu-batu taman & lentera batu Jepang di sudut kolam
  const rocks = [
    { x: 42, y: 94, r: 14 }, { x: 60, y: 88, r: 10 },
    { x: 316, y: 96, r: 15 }, { x: 318, y: 430, r: 16 },
    { x: 44, y: 432, r: 14 }
  ];
  rocks.forEach(rk => {
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.arc(rk.x, rk.y, rk.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.arc(rk.x - 3, rk.y - 3, rk.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  });

  // Lentera Batu Jepang (Toro) di sudut kanan atas
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(298, 62, 16, 18);
  ctx.fillStyle = "#fef08a";
  ctx.fillRect(302, 66, 8, 8);
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.moveTo(293, 62);
  ctx.lineTo(306, 52);
  ctx.lineTo(319, 62);
  ctx.fill();
}
