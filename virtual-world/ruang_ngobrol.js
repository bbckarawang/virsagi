// ==========================================
// RUANG NGOBROL VIRSAGI — TAHAP 1
// Panggung Split Vertikal, Jendela Auto-Sync (Virgo & Sagittarius),
// Beanbag + Avatar Asli, Meja Minuman & Lilin Interaktif, Audio Ambient
// ==========================================

(function () {
  "use strict";

  const VIEW_MODES = [
    { id: "auto", label: "🕒 Auto", title: "Otomatis ikut jam" },
    { id: "morning", label: "☀️ Pagi", title: "Pagi cerah" },
    { id: "sunset", label: "🌅 Senja", title: "Golden hour" },
    { id: "rain", label: "🌧️ Hujan", title: "Hujan sore" },
    { id: "night", label: "🌌 Malam", title: "Malam Virgo & Sagittarius" }
  ];

  const DRINK_MENU = [
    { id: "matcha", label: "Matcha", color: "#65a30d", foam: "#ecfccb", hot: true },
    { id: "es_teh", label: "Es Teh", color: "#b45309", foam: "#fef3c7", hot: false },
    { id: "cokelat", label: "Cokelat Hangat", color: "#5c2d16", foam: "#fde68a", hot: true }
  ];

  // State lokal Ruang Ngobrol (tanpa database / npoint)
  const state = {
    isOpen: false,
    viewMode: "auto",
    drinkIndex: 0,
    candleLit: true,
    ambientOn: false,
    rafId: null,
    tick: 0,
    rainDrops: [],
    smokePuffs: []
  };

  // Hitbox interaktif di atas kanvas logis (360 x 260)
  const HITBOX = {
    candle: { x: 180, y: 182, r: 22 },
    drink: { x: 151, y: 188, r: 18 }
  };

  // Web Audio API untuk ambient ringan
  const audio = {
    ctx: null,
    noiseNode: null,
    filterNode: null,
    gainNode: null
  };

  function getRole() {
    return typeof myRole !== "undefined" ? myRole : "irfan";
  }

  function getPartnerName() {
    if (typeof partner !== "undefined" && partner.name) return partner.name;
    return getRole() === "irfan" ? "Desy" : "Irfan";
  }

  function notify(msg) {
    if (typeof showToast === "function") showToast(msg);
  }

  function sfx(freq = 640) {
    if (typeof playPopSound === "function") playPopSound(freq);
  }

  function sendRoomPacket(payload) {
    if (typeof sendPacket === "function") {
      sendPacket({
        module: "ruang_ngobrol",
        ...payload
      });
    }
  }

  // Menentukan pemandangan aktif berdasarkan mode atau jam asli
  function resolveActiveView() {
    if (state.viewMode !== "auto") return state.viewMode;
    const h = new Date().getHours() + new Date().getMinutes() / 60;
    if (h >= 5.5 && h < 16) return "morning";
    if (h >= 16 && h < 18.5) return "sunset";
    return "night";
  }

  // ==========================================
  // 1. AUDIO AMBIENT (WEB AUDIO API)
  // ==========================================
  function ensureAmbientAudio() {
    if (audio.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Brownish noise yang lembut (tidak menusuk telinga)
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;

    const gain = ctx.createGain();
    gain.gain.value = 0.0;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    audio.ctx = ctx;
    audio.noiseNode = noise;
    audio.filterNode = filter;
    audio.gainNode = gain;
    return true;
  }

  function updateAmbientProfile() {
    if (!audio.ctx || !audio.gainNode || !audio.filterNode) return;
    const now = audio.ctx.currentTime;
    if (!state.ambientOn || !state.isOpen) {
      audio.gainNode.gain.setTargetAtTime(0.0, now, 0.25);
      return;
    }

    const view = resolveActiveView();
    if (view === "rain") {
      audio.filterNode.frequency.setTargetAtTime(1250, now, 0.4);
      audio.gainNode.gain.setTargetAtTime(0.11, now, 0.35);
    } else if (view === "night") {
      audio.filterNode.frequency.setTargetAtTime(340, now, 0.4);
      audio.gainNode.gain.setTargetAtTime(0.06, now, 0.35);
    } else if (view === "sunset") {
      audio.filterNode.frequency.setTargetAtTime(480, now, 0.4);
      audio.gainNode.gain.setTargetAtTime(0.045, now, 0.35);
    } else {
      audio.filterNode.frequency.setTargetAtTime(620, now, 0.4);
      audio.gainNode.gain.setTargetAtTime(0.035, now, 0.35);
    }
  }

  function toggleAmbient() {
    if (!ensureAmbientAudio()) {
      notify("Audio ambient belum didukung browser ini");
      return;
    }
    if (audio.ctx.state === "suspended") {
      audio.ctx.resume().catch(() => {});
    }
    state.ambientOn = !state.ambientOn;
    updateAmbientProfile();
    syncHeaderControls();
    sfx(state.ambientOn ? 720 : 420);
    notify(state.ambientOn ? "🎧 Suara ambient aktif" : "🔇 Suara ambient dimatikan");
  }

  // ==========================================
  // 2. UI OVERLAY SPLIT VERTIKAL
  // ==========================================
  function injectUI() {
    if (document.getElementById("rn-overlay")) return;

    const style = document.createElement("style");
    style.id = "rn-style";
    style.textContent = `
      #rn-overlay {
        position: fixed;
        inset: 0;
        background: #0b0f19;
        color: #f8fafc;
        z-index: 9500;
        display: none;
        flex-direction: column;
        height: 100dvh;
        overflow: hidden;
        font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      }
      #rn-overlay.open {
        display: flex;
      }
      .rn-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 10px;
        background: #131826;
        border-bottom: 1px solid #1e293b;
        gap: 6px;
        flex-shrink: 0;
      }
      .rn-title {
        font-size: 13px;
        font-weight: 700;
        color: #f8fafc;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .rn-top-actions {
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .rn-icon-btn {
        background: #1e293b;
        color: #e2e8f0;
        border: 1px solid #334155;
        border-radius: 10px;
        padding: 5px 9px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .rn-icon-btn.active {
        background: #4f46e5;
        border-color: #818cf8;
        color: #fff;
      }
      .rn-stage-wrap {
        position: relative;
        height: 44dvh;
        min-height: 230px;
        max-height: 360px;
        background: #0f172a;
        display: flex;
        align-items: center;
        justify-content: center;
        border-bottom: 1px solid #1e293b;
        flex-shrink: 0;
        overflow: hidden;
      }
      #rn-canvas {
        width: 100%;
        height: 100%;
        max-width: 440px;
        object-fit: contain;
        display: block;
        cursor: pointer;
        touch-action: manipulation;
      }
      .rn-view-strip {
        position: absolute;
        top: 8px;
        left: 8px;
        right: 8px;
        display: flex;
        gap: 4px;
        overflow-x: auto;
        scrollbar-width: none;
        z-index: 4;
      }
      .rn-view-strip::-webkit-scrollbar { display: none; }
      .rn-view-chip {
        background: rgba(15, 23, 42, 0.78);
        color: #cbd5e1;
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 999px;
        padding: 4px 9px;
        font-size: 10.5px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
        backdrop-filter: blur(4px);
      }
      .rn-view-chip.active {
        background: rgba(236, 72, 153, 0.88);
        border-color: #fbcfe8;
        color: #fff;
      }
      .rn-stage-hint {
        position: absolute;
        bottom: 6px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(15, 23, 42, 0.72);
        color: #e2e8f0;
        font-size: 10px;
        padding: 3px 10px;
        border-radius: 999px;
        white-space: nowrap;
        pointer-events: none;
      }
      .rn-bottom-panel {
        flex: 1;
        display: flex;
        flex-direction: column;
        background: #0d1220;
        overflow: hidden;
        padding: 10px;
        gap: 8px;
      }
      .rn-table-controls {
        display: flex;
        gap: 6px;
        flex-shrink: 0;
      }
      .rn-pill-btn {
        flex: 1;
        background: #1e293b;
        color: #f8fafc;
        border: 1px solid #334155;
        border-radius: 12px;
        padding: 8px 10px;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .rn-pill-btn.lit {
        background: rgba(245, 158, 11, 0.2);
        border-color: #f59e0b;
        color: #fde68a;
      }
      .rn-placeholder-body {
        flex: 1;
        border: 1px dashed #334155;
        border-radius: 14px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 16px;
        color: #94a3b8;
        font-size: 12px;
        line-height: 1.5;
      }
      .rn-placeholder-body strong {
        color: #e2e8f0;
        margin-bottom: 4px;
        font-size: 13px;
      }
      .rn-toast {
        position: absolute;
        top: 40px;
        left: 50%;
        transform: translateX(-50%) translateY(-8px);
        background: rgba(15, 23, 42, 0.92);
        border: 1px solid #ec4899;
        color: #fce7f3;
        font-size: 11px;
        padding: 5px 12px;
        border-radius: 999px;
        opacity: 0;
        pointer-events: none;
        transition: all 0.2s ease;
        z-index: 6;
        white-space: nowrap;
      }
      .rn-toast.show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement("div");
    overlay.id = "rn-overlay";
    overlay.innerHTML = `
      <div class="rn-topbar">
        <div class="rn-title">
          <span>🛋️ Ruang Ngobrol</span>
        </div>
        <div class="rn-top-actions">
          <button type="button" class="rn-icon-btn" id="rn-btn-ambient">🔇 Ambient</button>
          <button type="button" class="rn-icon-btn" id="rn-btn-close">✕ Tutup</button>
        </div>
      </div>

      <div class="rn-stage-wrap">
        <div class="rn-view-strip" id="rn-view-strip"></div>
        <div class="rn-toast" id="rn-toast"></div>
        <canvas id="rn-canvas" width="360" height="260"></canvas>
        <div class="rn-stage-hint">Ketuk lilin atau minuman di meja kecil</div>
      </div>

      <div class="rn-bottom-panel" id="rn-bottom-panel">
        <div class="rn-table-controls">
          <button type="button" class="rn-pill-btn" id="rn-btn-drink">🍵 Minuman: Matcha</button>
          <button type="button" class="rn-pill-btn lit" id="rn-btn-candle">🕯️ Tiup Lilin</button>
        </div>

        <div class="rn-placeholder-body" id="rn-stage-placeholder">
          <strong>Panggung Tahap 1 Siap ✨</strong>
          Area ini disiapkan untuk menu aksi ekspresif (Tahap 2) serta chat & kartu pertanyaan 1 arah mode Quiz / Non-Quiz (Tahap 3).
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    // Render tombol pilihan pemandangan jendela
    const strip = document.getElementById("rn-view-strip");
    VIEW_MODES.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rn-view-chip" + (state.viewMode === m.id ? " active" : "");
      btn.dataset.view = m.id;
      btn.title = m.title;
      btn.textContent = m.label;
      btn.onclick = () => setViewMode(m.id, true);
      strip.appendChild(btn);
    });

    document.getElementById("rn-btn-close").onclick = close;
    document.getElementById("rn-btn-ambient").onclick = toggleAmbient;
    document.getElementById("rn-btn-drink").onclick = () => cycleDrink(true);
    document.getElementById("rn-btn-candle").onclick = () => toggleCandle(true);

    const canvas = document.getElementById("rn-canvas");
    canvas.addEventListener("pointerdown", handleCanvasTap);

    // Inisialisasi partikel hujan
    state.rainDrops = Array.from({ length: 46 }, () => ({
      x: 56 + Math.random() * 248,
      y: 26 + Math.random() * 116,
      len: 7 + Math.random() * 8,
      spd: 2.8 + Math.random() * 2.2
    }));

    syncHeaderControls();
  }

  let rnToastTimer = null;
  function showLocalToast(msg) {
    const el = document.getElementById("rn-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    if (rnToastTimer) clearTimeout(rnToastTimer);
    rnToastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function syncHeaderControls() {
    const ambBtn = document.getElementById("rn-btn-ambient");
    if (ambBtn) {
      ambBtn.textContent = state.ambientOn ? "🎧 Ambient" : "🔇 Ambient";
      ambBtn.classList.toggle("active", state.ambientOn);
    }

    document.querySelectorAll(".rn-view-chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.view === state.viewMode);
    });

    const drink = DRINK_MENU[state.drinkIndex];
    const drinkBtn = document.getElementById("rn-btn-drink");
    if (drinkBtn) {
      drinkBtn.textContent = `🍵 Minuman: ${drink.label}`;
    }

    const candleBtn = document.getElementById("rn-btn-candle");
    if (candleBtn) {
      candleBtn.textContent = state.candleLit ? "🕯️ Tiup Lilin" : "🔥 Nyalakan Lilin";
      candleBtn.classList.toggle("lit", state.candleLit);
    }
  }

  // ==========================================
  // 3. INTERAKSI JENDELA, LILIN & MINUMAN
  // ==========================================
  function setViewMode(modeId, broadcast = true) {
    if (!VIEW_MODES.some((v) => v.id === modeId)) return;
    state.viewMode = modeId;
    syncHeaderControls();
    updateAmbientProfile();
    sfx(680);

    const picked = VIEW_MODES.find((v) => v.id === modeId);
    showLocalToast(`Jendela: ${picked.label}`);

    if (broadcast) {
      sendRoomPacket({ type: "rn_view", mode: modeId });
    }
  }

  function toggleCandle(broadcast = true) {
    state.candleLit = !state.candleLit;
    if (!state.candleLit) {
      // Asap lembut saat lilin ditiup
      for (let i = 0; i < 8; i++) {
        state.smokePuffs.push({
          x: HITBOX.candle.x + (Math.random() * 6 - 3),
          y: HITBOX.candle.y - 12,
          vx: (Math.random() - 0.5) * 0.45,
          vy: -0.6 - Math.random() * 0.45,
          r: 2.5 + Math.random() * 2,
          a: 0.85
        });
      }
      sfx(340);
      showLocalToast("💨 Lilin ditiup...");
    } else {
      sfx(820);
      showLocalToast("🕯️ Lilin dinyalakan");
    }
    syncHeaderControls();

    if (broadcast) {
      sendRoomPacket({ type: "rn_candle", lit: state.candleLit });
    }
  }

  function cycleDrink(broadcast = true) {
    state.drinkIndex = (state.drinkIndex + 1) % DRINK_MENU.length;
    const d = DRINK_MENU[state.drinkIndex];
    syncHeaderControls();
    sfx(600);
    showLocalToast(`☕ Ganti minuman: ${d.label}`);

    if (broadcast) {
      sendRoomPacket({ type: "rn_drink", index: state.drinkIndex });
    }
  }

  function handleCanvasTap(e) {
    const canvas = document.getElementById("rn-canvas");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / canvas.width, rect.height / canvas.height);
    const ox = (rect.width - canvas.width * scale) / 2;
    const oy = (rect.height - canvas.height * scale) / 2;
    const lx = (e.clientX - rect.left - ox) / scale;
    const ly = (e.clientY - rect.top - oy) / scale;

    if (Math.hypot(lx - HITBOX.candle.x, ly - HITBOX.candle.y) <= HITBOX.candle.r) {
      toggleCandle(true);
      return;
    }
    if (Math.hypot(lx - HITBOX.drink.x, ly - HITBOX.drink.y) <= HITBOX.drink.r) {
      cycleDrink(true);
    }
  }

  // ==========================================
  // 4. RENDER PANGGUNG RUANG NGOBROL
  // ==========================================
  function drawConstellation(ctx, points, lines, color, pulse) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.52 + Math.sin(pulse) * 0.14;
    ctx.lineWidth = 1;
    lines.forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo(points[a][0], points[a][1]);
      ctx.lineTo(points[b][0], points[b][1]);
      ctx.stroke();
    });

    ctx.fillStyle = "#f8fafc";
    ctx.globalAlpha = 0.9;
    points.forEach(([px, py], i) => {
      const r = i % 2 === 0 ? 1.7 : 1.2;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawWindowScene(ctx, view, t) {
    const wx = 56, wy = 24, ww = 248, wh = 120;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, 12);
    ctx.clip();

    const grad = ctx.createLinearGradient(0, wy, 0, wy + wh);
    if (view === "morning") {
      grad.addColorStop(0, "#38bdf8");
      grad.addColorStop(0.65, "#bae6fd");
      grad.addColorStop(1, "#fef3c7");
    } else if (view === "sunset") {
      grad.addColorStop(0, "#312e81");
      grad.addColorStop(0.45, "#be185d");
      grad.addColorStop(0.78, "#f97316");
      grad.addColorStop(1, "#fde68a");
    } else if (view === "rain") {
      grad.addColorStop(0, "#1e293b");
      grad.addColorStop(0.65, "#334155");
      grad.addColorStop(1, "#475569");
    } else {
      // Malam berbintang Virgo & Sagittarius
      grad.addColorStop(0, "#050816");
      grad.addColorStop(0.65, "#111936");
      grad.addColorStop(1, "#1e1b4b");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(wx, wy, ww, wh);

    // Elemen langit per mode
    if (view === "morning") {
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(wx + 205, wy + 32, 16, 0, Math.PI * 2);
      ctx.fill();

      const cloudX = ((t * 8) % 290) - 35;
      ctx.fillStyle = "rgba(255,255,255,0.82)";
      ctx.beginPath();
      ctx.arc(wx + cloudX, wy + 40, 11, 0, Math.PI * 2);
      ctx.arc(wx + cloudX + 12, wy + 36, 13, 0, Math.PI * 2);
      ctx.arc(wx + cloudX + 26, wy + 41, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (view === "sunset") {
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(wx + 124, wy + 86, 20, 0, Math.PI * 2);
      ctx.fill();
    } else if (view === "night") {
      // Bintang tabur halus
      for (let i = 0; i < 24; i++) {
        const sx = wx + 10 + ((i * 53) % (ww - 20));
        const sy = wy + 8 + ((i * 29) % 72);
        const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
        ctx.fillStyle = `rgba(255,255,255,${0.35 + tw * 0.55})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 0.8 + tw * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Bulan sabit
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.arc(wx + 210, wy + 32, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0b1127";
      ctx.beginPath();
      ctx.arc(wx + 215, wy + 29, 10, 0, Math.PI * 2);
      ctx.fill();

      // Rasi bintang Virgo (kiri)
      drawConstellation(
        ctx,
        [[86, 56], [102, 46], [116, 54], [108, 70], [126, 78], [136, 62]],
        [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [2, 5]],
        "#a5b4fc",
        t * 1.4
      );
      // Rasi bintang Sagittarius (kanan bawah)
      drawConstellation(
        ctx,
        [[186, 62], [202, 54], [216, 60], [208, 76], [192, 74], [224, 70]],
        [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [2, 5], [5, 3]],
        "#f9a8d4",
        t * 1.6 + 1
      );
    }

    // Siluet perbukitan jauh
    ctx.fillStyle = view === "morning" ? "#15803d" : view === "sunset" ? "#3b0764" : view === "rain" ? "#1e293b" : "#090f24";
    ctx.beginPath();
    ctx.moveTo(wx, wy + wh);
    ctx.quadraticCurveTo(wx + 60, wy + 80, wx + 130, wy + 102);
    ctx.quadraticCurveTo(wx + 195, wy + 78, wx + ww, wy + 104);
    ctx.lineTo(wx + ww, wy + wh);
    ctx.closePath();
    ctx.fill();

    // Tetes hujan untuk mode rain
    if (view === "rain") {
      ctx.strokeStyle = "rgba(186, 230, 253, 0.58)";
      ctx.lineWidth = 1.2;
      state.rainDrops.forEach((d) => {
        d.y += d.spd;
        d.x -= 0.45;
        if (d.y > wy + wh) {
          d.y = wy - 4;
          d.x = wx + Math.random() * ww;
        }
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 2, d.y + d.len);
        ctx.stroke();
      });
    }

    ctx.restore();

    // Bingkai jendela kayu
    ctx.strokeStyle = "#4a2c18";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, 12);
    ctx.stroke();

    // Palang tengah jendela
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.stroke();

    // Tirai samping kiri & kanan
    ctx.fillStyle = "rgba(131, 24, 67, 0.65)";
    ctx.beginPath();
    ctx.roundRect(wx - 6, wy - 2, 18, wh + 6, 6);
    ctx.roundRect(wx + ww - 12, wy - 2, 18, wh + 6, 6);
    ctx.fill();
  }

  function drawBeanbag(ctx, cx, cy, mainColor, shadeColor) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 20, 40, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = shadeColor;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 38, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.ellipse(cx - 8, cy - 8, 12, 5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSmallTableAndProps(ctx, t) {
    const drink = DRINK_MENU[state.drinkIndex];

    // Bayangan & meja kayu kecil
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(180, 225, 42, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Kaki meja
    ctx.fillStyle = "#5c341d";
    ctx.fillRect(156, 200, 6, 24);
    ctx.fillRect(198, 200, 6, 24);

    // Daun meja
    ctx.fillStyle = "#8c5530";
    ctx.beginPath();
    ctx.ellipse(180, 198, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b07144";
    ctx.beginPath();
    ctx.ellipse(180, 195, 38, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gelas minuman virtual (kiri)
    const dx = HITBOX.drink.x;
    const dy = 186;
    ctx.fillStyle = drink.color;
    ctx.beginPath();
    ctx.roundRect(dx - 7, dy - 10, 14, 17, 3);
    ctx.fill();
    ctx.fillStyle = drink.foam;
    ctx.fillRect(dx - 6, dy - 9, 12, 3);
    // Sedotan kecil untuk es teh
    if (!drink.hot) {
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx + 2, dy - 9);
      ctx.lineTo(dx + 6, dy - 17);
      ctx.stroke();
    } else {
      // Uap hangat
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 1.2;
      const sway = Math.sin(t * 2.5) * 2;
      ctx.beginPath();
      ctx.moveTo(dx - 2, dy - 13);
      ctx.quadraticCurveTo(dx - 2 + sway, dy - 19, dx - 1, dy - 24);
      ctx.moveTo(dx + 3, dy - 13);
      ctx.quadraticCurveTo(dx + 3 - sway, dy - 18, dx + 2, dy - 23);
      ctx.stroke();
    }

    // Lilin interaktif (kanan)
    const cx = HITBOX.candle.x + 14;
    const cy = 186;
    // Update hitbox agar akurat sesuai gambar
    HITBOX.candle.x = cx;
    HITBOX.candle.y = cy;

    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.roundRect(cx - 5, cy - 8, 10, 15, 2);
    ctx.fill();
    // Sumbu
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx, cy - 12);
    ctx.stroke();

    if (state.candleLit) {
      const flicker = Math.sin(t * 9) * 1.1;
      const glow = ctx.createRadialGradient(cx, cy - 15, 2, cx, cy - 15, 42 + flicker * 3);
      glow.addColorStop(0, "rgba(253, 224, 71, 0.55)");
      glow.addColorStop(0.45, "rgba(249, 115, 22, 0.2)");
      glow.addColorStop(1, "rgba(249, 115, 22, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy - 15, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fb923c";
      ctx.beginPath();
      ctx.ellipse(cx + flicker * 0.4, cy - 15, 4, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.ellipse(cx, cy - 14, 2, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Asap saat lilin baru ditiup
    for (let i = state.smokePuffs.length - 1; i >= 0; i--) {
      const p = state.smokePuffs[i];
      p.x += p.vx;
      p.y += p.vy;
      p.r += 0.08;
      p.a -= 0.015;
      if (p.a <= 0) {
        state.smokePuffs.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(226, 232, 240, ${p.a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function buildAvatarPreview(who, x, y) {
    const isMe = (who === getRole());
    const source = isMe
      ? (typeof player !== "undefined" ? player : null)
      : (typeof partner !== "undefined" ? partner : null);

    const fallbackAppearance = who === "irfan"
      ? { skin: "#f5cba7", hairStyle: "blue_cap", hairColor: "#1e293b", outfitStyle: "casual", shirtColor: "#1e3a8a", pantsColor: "#111827", accessory: "glasses" }
      : { skin: "#fde68a", hairStyle: "hijab", hairColor: "#111827", outfitStyle: "casual", shirtColor: "#7f1d1d", pantsColor: "#111827", accessory: "star_pin" };

    return {
      name: who === "irfan" ? "Irfan" : "Desy",
      x,
      y,
      dir: who === "irfan" ? "right" : "left",
      walkFrame: 0,
      isMoving: false,
      bubble: "",
      bubbleTimer: 0,
      state: "sit",
      hugTimer: 0,
      sadTimer: 0,
      pingTimer: 0,
      emote: "none",
      emoteTimer: 0,
      heldItem: null,
      heldTimer: 0,
      appearance: (source && source.appearance) ? source.appearance : fallbackAppearance
    };
  }

  function renderFrame() {
    if (!state.isOpen) return;
    const canvas = document.getElementById("rn-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const t = Date.now() * 0.001;
    const view = resolveActiveView();

    state.tick++;

    // Dinding & lantai hangat
    ctx.fillStyle = view === "morning" ? "#33293f" : view === "sunset" ? "#2f2036" : "#1f1930";
    ctx.fillRect(0, 0, W, 174);
    ctx.fillStyle = "#3b2418";
    ctx.fillRect(0, 174, W, H - 174);

    // Karpet bundar lembut
    ctx.fillStyle = "rgba(131, 24, 67, 0.35)";
    ctx.beginPath();
    ctx.ellipse(180, 224, 132, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    drawWindowScene(ctx, view, t);

    // Beanbag Irfan (kiri) & Desy (kanan)
    drawBeanbag(ctx, 88, 198, "#3730a3", "#1e1b4b");
    drawBeanbag(ctx, 272, 198, "#9d174d", "#500724");

    // Gambar avatar asli Irfan & Desy memakai renderer engine.js
    const bobA = Math.sin(t * 2.1) * 1.1;
    const bobB = Math.sin(t * 2.1 + 1.4) * 1.1;
    if (typeof drawCharacterSprite === "function") {
      drawCharacterSprite(ctx, buildAvatarPreview("irfan", 88, 184 + bobA), 1);
      drawCharacterSprite(ctx, buildAvatarPreview("desy", 272, 184 + bobB), 1);
    }

    drawSmallTableAndProps(ctx, t);

    // Lapisan redup lembut kalau malam & lilin mati
    if (view === "night" && !state.candleLit) {
      ctx.fillStyle = "rgba(5, 8, 22, 0.36)";
      ctx.fillRect(0, 0, W, H);
    }

    state.rafId = requestAnimationFrame(renderFrame);
  }

  // ==========================================
  // 5. PUBLIC API & HOOK SYNC ENGINE.JS
  // ==========================================
  function open() {
    injectUI();
    state.isOpen = true;
    document.getElementById("rn-overlay").classList.add("open");
    syncHeaderControls();
    updateAmbientProfile();
    if (state.rafId) cancelAnimationFrame(state.rafId);
    renderFrame();
  }

  function close() {
    state.isOpen = false;
    const overlay = document.getElementById("rn-overlay");
    if (overlay) overlay.classList.remove("open");
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    updateAmbientProfile();
  }

  function onPeerData(data) {
    if (!data || !data.type) return;
    if (data.type === "rn_view" && data.mode) {
      setViewMode(data.mode, false);
      if (state.isOpen) showLocalToast(`✨ ${getPartnerName()} ganti view jendela`);
    } else if (data.type === "rn_candle" && typeof data.lit === "boolean") {
      if (state.candleLit !== data.lit) {
        toggleCandle(false);
        if (state.isOpen) {
          showLocalToast(data.lit ? `🕯️ ${getPartnerName()} menyalakan lilin` : `💨 ${getPartnerName()} meniup lilin`);
        }
      }
    } else if (data.type === "rn_drink" && typeof data.index === "number") {
      if (data.index >= 0 && data.index < DRINK_MENU.length) {
        state.drinkIndex = data.index;
        syncHeaderControls();
        if (state.isOpen) showLocalToast(`🍵 ${getPartnerName()} ganti minuman ke ${DRINK_MENU[data.index].label}`);
      }
    }
  }

  window.RuangNgobrol = {
    open,
    close,
    onPeerData,
    setViewMode,
    toggleCandle,
    cycleDrink,
    toggleAmbient,
    getState: () => state,
    sendRoomPacket
  };
})();
