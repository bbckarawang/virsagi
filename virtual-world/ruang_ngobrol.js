// ==========================================
// RUANG NGOBROL VIRSAGI — TAHAP 3
// Panggung Split Vertikal, Jendela Auto-Sync (Virgo & Sagittarius),
// Beanbag + Avatar Asli, Meja Minuman & Lilin Interaktif, Audio Ambient,
// Interaksi Avatar Ekspresif, Meteran Geli, Indikator Ngetik & Kata Kunci,
// + Chat (retensi 5 pesan) & Pertanyaan 1 Arah (Quiz / Non-Quiz / Essay)
// ==========================================

(function () {
  "use strict";

  const MAX_MESSAGES = 5;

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

  const KEYWORD_REACTIONS = [
    { words: ["kangen", "rindu", "miss"], effect: "blush", emoji: "🥺" },
    { words: ["hehe", "wkwk", "haha", "hihi", "lucu", "ngakak"], effect: "laugh", emoji: "😆" },
    { words: ["gemes", "imut", "cantik", "ganteng", "sayang", "love"], effect: "blush", emoji: "💖" },
    { words: ["geli", "kilik", "ampun"], effect: "tickle", emoji: "🤭" }
  ];

  function createAvatarMood() {
    return {
      blushTimer: 0,
      patTimer: 0,
      laughTimer: 0,
      tickleTimer: 0,
      tickleMeter: 0,
      rollTimer: 0,
      blanketOn: false,
      typing: false,
      typingTimer: 0,
      highFiveTimer: 0,
      lastActionAt: 0
    };
  }

  // State lokal Ruang Ngobrol (tanpa database / npoint)
  const state = {
    isOpen: false,
    viewMode: "auto",
    drinkIndex: 0,
    tableDish: null,
    dishIndex: -1,
    candleLit: true,
    ambientOn: false,
    actionsExpanded: false,
    rafId: null,
    tick: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    rainDrops: [],
    smokePuffs: [],
    particles: [],
    pillows: [],
    messages: [],         // Maksimal MAX_MESSAGES (5) pesan terbaru
    activeQuestion: null, // 1 kartu pertanyaan aktif sampai dijawab
    qDraft: {
      kind: "choice",     // "choice" | "essay"
      mode: "quiz"        // "quiz" | "non_quiz"
    },
    avatars: {
      irfan: createAvatarMood(),
      desy: createAvatarMood()
    }
  };

  const HITBOX = {
    candle: { x: 194, y: 186, r: 22 },
    drink: { x: 151, y: 186, r: 18 },
    dish: { x: 173, y: 193, r: 15 }
  };

  const SEAT_POS = {
    irfan: { x: 88, y: 184 },
    desy: { x: 272, y: 184 }
  };

  const audio = {
    ctx: null,
    noiseNode: null,
    filterNode: null,
    gainNode: null
  };

  let typingStopTimeout = null;
  let rnToastTimer = null;

  function getRole() {
    return typeof myRole !== "undefined" ? myRole : "irfan";
  }

  function getPartnerRole() {
    return getRole() === "irfan" ? "desy" : "irfan";
  }

  function getPartnerName() {
    if (typeof partner !== "undefined" && partner.name) return partner.name;
    return getRole() === "irfan" ? "Desy" : "Irfan";
  }

  function getName(who) {
    return who === "irfan" ? "Irfan" : "Desy";
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function notify(msg) {
    if (typeof showToast === "function") showToast(msg);
  }

  function sfx(freq = 640) {
    if (typeof playPopSound === "function") playPopSound(freq);
  }

  function ensureAudioCtx() {
    if (audio.ctx) {
      if (audio.ctx.state === "suspended") audio.ctx.resume().catch(() => {});
      return audio.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audio.ctx = new AudioCtx();
    return audio.ctx;
  }

  function playGiggleSfx() {
    const ctx = ensureAudioCtx();
    if (!ctx) {
      sfx(780);
      return;
    }
    const now = ctx.currentTime;
    [660, 820, 740, 920].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.055, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.085);
    });
  }

  function playThumpSfx() {
    const ctx = ensureAudioCtx();
    if (!ctx) {
      sfx(240);
      return;
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  function sendRoomPacket(payload) {
    if (typeof sendPacket === "function") {
      sendPacket({
        module: "ruang_ngobrol",
        ...payload
      });
    }
  }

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
    const ctx = ensureAudioCtx();
    if (!ctx) return false;
    if (audio.noiseNode) return true;

    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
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
    state.ambientOn = !state.ambientOn;
    updateAmbientProfile();
    syncHeaderControls();
    sfx(state.ambientOn ? 720 : 420);
    notify(state.ambientOn ? "🎧 Suara ambient aktif" : "🔇 Suara ambient dimatikan");
  }

  // ==========================================
  // 2. UI OVERLAY SPLIT VERTIKAL + CHAT & PERTANYAAN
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
      #rn-overlay.open { display: flex; }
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
      .rn-top-actions { display: flex; align-items: center; gap: 5px; }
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
        height: 41dvh;
        min-height: 220px;
        max-height: 320px;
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
      .rn-action-fab-wrap {
        position: absolute;
        right: 8px;
        bottom: 8px;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 5px;
        z-index: 5;
      }
      .rn-action-tray {
        display: none;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 4px;
        max-width: 245px;
        background: rgba(15, 23, 42, 0.9);
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 14px;
        padding: 6px;
        backdrop-filter: blur(6px);
      }
      .rn-action-tray.open { display: flex; }
      .rn-act-btn {
        background: #1e293b;
        color: #f8fafc;
        border: 1px solid #334155;
        border-radius: 999px;
        padding: 5px 9px;
        font-size: 10.5px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      .rn-act-btn:active { transform: scale(0.94); }
      .rn-act-btn.pink { background: rgba(236, 72, 153, 0.25); border-color: #f472b6; color: #fce7f3; }
      .rn-act-btn.amber { background: rgba(245, 158, 11, 0.22); border-color: #fbbf24; color: #fef3c7; }
      .rn-fab-toggle {
        background: linear-gradient(135deg, #ec4899, #6366f1);
        color: #fff;
        border: none;
        border-radius: 999px;
        padding: 6px 11px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
      }
      .rn-tickle-meter-box {
        position: absolute;
        left: 8px;
        bottom: 8px;
        background: rgba(15, 23, 42, 0.78);
        border: 1px solid rgba(244, 114, 182, 0.35);
        border-radius: 10px;
        padding: 4px 7px;
        width: 112px;
        z-index: 4;
        backdrop-filter: blur(4px);
      }
      .rn-tickle-label {
        font-size: 9.5px;
        color: #fbcfe8;
        display: flex;
        justify-content: space-between;
        margin-bottom: 3px;
        font-weight: 600;
      }
      .rn-tickle-track {
        height: 5px;
        background: #1e293b;
        border-radius: 999px;
        overflow: hidden;
      }
      .rn-tickle-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #f472b6, #fb7185, #f59e0b);
        transition: width 0.15s ease;
      }
      .rn-bottom-panel {
        flex: 1;
        display: flex;
        flex-direction: column;
        background: #0d1220;
        overflow: hidden;
        padding: 8px 10px 10px;
        gap: 7px;
      }
      .rn-table-controls { display: flex; gap: 6px; flex-shrink: 0; }
      .rn-pill-btn {
        flex: 1;
        background: #1e293b;
        color: #f8fafc;
        border: 1px solid #334155;
        border-radius: 10px;
        padding: 6px 8px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .rn-pill-btn.lit {
        background: rgba(245, 158, 11, 0.2);
        border-color: #f59e0b;
        color: #fde68a;
      }
      /* Slot Kartu Pertanyaan Aktif */
      #rn-active-q-slot {
        flex-shrink: 0;
        display: none;
      }
      #rn-active-q-slot.show { display: block; }
      .rn-q-card {
        background: linear-gradient(135deg, rgba(49, 46, 129, 0.7), rgba(131, 24, 67, 0.55));
        border: 1px solid rgba(165, 180, 252, 0.45);
        border-radius: 13px;
        padding: 9px 10px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .rn-q-meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 10px;
        color: #fbcfe8;
        font-weight: 700;
      }
      .rn-q-badge {
        background: rgba(15, 23, 42, 0.6);
        border-radius: 999px;
        padding: 2px 7px;
        font-size: 9.5px;
        color: #e0e7ff;
      }
      .rn-q-text {
        font-size: 12.5px;
        font-weight: 600;
        color: #fff;
        line-height: 1.35;
      }
      .rn-q-opts {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .rn-q-opt-btn {
        background: rgba(15, 23, 42, 0.72);
        color: #f8fafc;
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 9px;
        padding: 6px 9px;
        text-align: left;
        font-size: 11.5px;
        cursor: pointer;
      }
      .rn-q-opt-btn:active { background: #ec4899; border-color: #fbcfe8; }
      .rn-q-essay-row { display: flex; gap: 5px; }
      .rn-q-essay-row input {
        flex: 1;
        min-width: 0;
        background: rgba(15, 23, 42, 0.85);
        border: 1px solid #475569;
        border-radius: 9px;
        color: #fff;
        padding: 6px 9px;
        font-size: 11.5px;
        user-select: text;
        outline: none;
      }
      .rn-q-wait {
        font-size: 10.5px;
        color: #e2e8f0;
        opacity: 0.9;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .rn-q-cancel {
        background: rgba(239, 68, 68, 0.2);
        color: #fecaca;
        border: 1px solid rgba(239, 68, 68, 0.4);
        border-radius: 8px;
        padding: 2px 7px;
        font-size: 10px;
        cursor: pointer;
      }
      /* Area Pesan (Retensi 5 Terakhir) */
      #rn-chat-list {
        flex: 1;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        gap: 6px;
        padding: 4px 2px;
      }
      .rn-chat-empty {
        text-align: center;
        color: #64748b;
        font-size: 11.5px;
        margin: auto 0;
        line-height: 1.45;
      }
      .rn-msg {
        max-width: 84%;
        padding: 7px 10px;
        border-radius: 13px;
        font-size: 12px;
        line-height: 1.38;
        word-break: break-word;
        user-select: text;
      }
      .rn-msg.me {
        align-self: flex-end;
        background: #3730a3;
        color: #f8fafc;
        border-bottom-right-radius: 4px;
      }
      .rn-msg.partner {
        align-self: flex-start;
        background: #1e293b;
        color: #f8fafc;
        border: 1px solid #334155;
        border-bottom-left-radius: 4px;
      }
      .rn-msg.qa {
        align-self: center;
        max-width: 96%;
        background: rgba(15, 23, 42, 0.9);
        border: 1px solid rgba(244, 114, 182, 0.4);
        border-radius: 12px;
        font-size: 11px;
        color: #e2e8f0;
      }
      .rn-msg-sender {
        font-size: 9.5px;
        font-weight: 700;
        color: #c7d2fe;
        margin-bottom: 2px;
      }
      .rn-msg.partner .rn-msg-sender { color: #f9a8d4; }
      .rn-qa-tag {
        display: inline-block;
        font-size: 9.5px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 999px;
        margin-bottom: 3px;
      }
      .rn-qa-tag.ok { background: rgba(16, 185, 129, 0.22); color: #6ee7b7; }
      .rn-qa-tag.no { background: rgba(244, 63, 94, 0.22); color: #fda4af; }
      .rn-qa-tag.free { background: rgba(99, 102, 241, 0.28); color: #c7d2fe; }
      /* Form Input Chat */
      .rn-composer {
        display: flex;
        gap: 5px;
        align-items: center;
        flex-shrink: 0;
      }
      #rn-btn-ask {
        background: #7c3aed;
        color: #fff;
        border: none;
        border-radius: 14px;
        padding: 8px 10px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
      }
      #rn-chat-input {
        flex: 1;
        min-width: 0;
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 14px;
        padding: 8px 11px;
        color: #f8fafc;
        font-size: 12px;
        outline: none;
        user-select: text;
      }
      #rn-chat-input:focus { border-color: #ec4899; }
      #rn-chat-send {
        background: #ec4899;
        color: #fff;
        border: none;
        border-radius: 14px;
        padding: 8px 12px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        flex-shrink: 0;
      }
      /* Modal Buat Pertanyaan 1 Arah */
      #rn-q-modal {
        position: fixed;
        inset: 0;
        background: rgba(5, 8, 17, 0.8);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 14px;
        z-index: 9600;
        backdrop-filter: blur(4px);
      }
      #rn-q-modal.open { display: flex; }
      .rn-q-modal-card {
        width: 100%;
        max-width: 340px;
        background: #131826;
        border: 1px solid #334155;
        border-radius: 16px;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 9px;
        max-height: 86dvh;
        overflow-y: auto;
      }
      .rn-q-seg-row { display: flex; gap: 6px; }
      .rn-q-seg {
        flex: 1;
        background: #1e293b;
        color: #cbd5e1;
        border: 1px solid #334155;
        border-radius: 10px;
        padding: 6px 8px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .rn-q-seg.active {
        background: #4f46e5;
        border-color: #818cf8;
        color: #fff;
      }
      .rn-q-field {
        width: 100%;
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 10px;
        color: #f8fafc;
        padding: 7px 10px;
        font-size: 12px;
        outline: none;
        user-select: text;
      }
      .rn-q-opt-edit {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .rn-q-opt-edit input[type="radio"] {
        accent-color: #10b981;
        width: 16px;
        height: 16px;
        flex-shrink: 0;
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
      .rn-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement("div");
    overlay.id = "rn-overlay";
    overlay.innerHTML = `
      <div class="rn-topbar">
        <div class="rn-title"><span>🛋️ Ruang Ngobrol</span></div>
        <div class="rn-top-actions">
          <button type="button" class="rn-icon-btn" id="rn-btn-ambient">🔇 Ambient</button>
          <button type="button" class="rn-icon-btn" id="rn-btn-close">✕ Tutup</button>
        </div>
      </div>

      <div class="rn-stage-wrap">
        <div class="rn-view-strip" id="rn-view-strip"></div>
        <div class="rn-toast" id="rn-toast"></div>
        <canvas id="rn-canvas" width="360" height="260"></canvas>

        <div class="rn-tickle-meter-box" title="Ketahanan geli pasangan">
          <div class="rn-tickle-label">
            <span>Geli</span>
            <span id="rn-tickle-pct">0%</span>
          </div>
          <div class="rn-tickle-track">
            <div class="rn-tickle-fill" id="rn-tickle-fill"></div>
          </div>
        </div>

        <div class="rn-action-fab-wrap">
          <div class="rn-action-tray" id="rn-action-tray">
            <button type="button" class="rn-act-btn pink" data-rn-act="tickle">🤭 Gelitik</button>
            <button type="button" class="rn-act-btn pink" data-rn-act="blush">😊 Blush</button>
            <button type="button" class="rn-act-btn" data-rn-act="pat">🤚 Head Pat</button>
            <button type="button" class="rn-act-btn amber" data-rn-act="pillow">🛋️ Lempar Bantal</button>
            <button type="button" class="rn-act-btn" data-rn-act="highfive">🙌 Tos</button>
            <button type="button" class="rn-act-btn" data-rn-act="blanket">🧣 Tarik Selimut</button>
          </div>
          <button type="button" class="rn-fab-toggle" id="rn-fab-toggle">✨ Aksi</button>
        </div>
      </div>

      <div class="rn-bottom-panel" id="rn-bottom-panel">
        <div class="rn-table-controls">
          <button type="button" class="rn-pill-btn" id="rn-btn-drink">🍵 Matcha</button>
          <button type="button" class="rn-pill-btn" id="rn-btn-dish">🍽️ Sajian</button>
          <button type="button" class="rn-pill-btn lit" id="rn-btn-candle">🕯️ Tiup Lilin</button>
        </div>

        <div id="rn-active-q-slot"></div>

        <div id="rn-chat-list">
          <div class="rn-chat-empty">Obrolan santai tersimpan sementara (maks. ${MAX_MESSAGES} pesan terakhir).<br/>Mulai sapa atau kirim pertanyaan lewat tombol <b>❓ Tanya</b>!</div>
        </div>

        <form class="rn-composer" id="rn-chat-form" autocomplete="off">
          <button type="button" id="rn-btn-ask">❓ Tanya</button>
          <input type="text" id="rn-chat-input" maxlength="140" placeholder="Tulis pesan..." />
          <button type="submit" id="rn-chat-send">Kirim</button>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);

    // Modal Buat Pertanyaan 1 Arah
    const qModal = document.createElement("div");
    qModal.id = "rn-q-modal";
    qModal.innerHTML = `
      <div class="rn-q-modal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:14px;">❓ Buat Pertanyaan 1 Arah</strong>
          <button type="button" class="rn-icon-btn" id="rn-q-close">✕</button>
        </div>

        <div class="rn-q-seg-row">
          <button type="button" class="rn-q-seg active" data-rn-qkind="choice">🔘 Pilihan Ganda</button>
          <button type="button" class="rn-q-seg" data-rn-qkind="essay">✍️ Essay</button>
        </div>

        <div class="rn-q-seg-row" id="rn-q-mode-row">
          <button type="button" class="rn-q-seg active" data-rn-qmode="quiz">🎯 Mode Quiz</button>
          <button type="button" class="rn-q-seg" data-rn-qmode="non_quiz">💬 Non-Quiz</button>
        </div>

        <textarea class="rn-q-field" id="rn-q-text" rows="2" maxlength="160" placeholder="Tulis pertanyaanmu untuk pasangan..."></textarea>

        <div id="rn-q-options-wrap" style="display:flex;flex-direction:column;gap:6px;">
          <small id="rn-q-opt-hint" style="color:#94a3b8;font-size:10.5px;">Pilih lingkaran di kiri untuk menandai jawaban benar:</small>
          <div class="rn-q-opt-edit">
            <input type="radio" name="rn-correct" value="0" checked />
            <input type="text" class="rn-q-field rn-opt-input" maxlength="60" placeholder="Pilihan A (wajib)" />
          </div>
          <div class="rn-q-opt-edit">
            <input type="radio" name="rn-correct" value="1" />
            <input type="text" class="rn-q-field rn-opt-input" maxlength="60" placeholder="Pilihan B (wajib)" />
          </div>
          <div class="rn-q-opt-edit">
            <input type="radio" name="rn-correct" value="2" />
            <input type="text" class="rn-q-field rn-opt-input" maxlength="60" placeholder="Pilihan C (opsional)" />
          </div>
          <div class="rn-q-opt-edit">
            <input type="radio" name="rn-correct" value="3" />
            <input type="text" class="rn-q-field rn-opt-input" maxlength="60" placeholder="Pilihan D (opsional)" />
          </div>
        </div>

        <button type="button" id="rn-q-submit" style="background:linear-gradient(135deg,#7c3aed,#ec4899);color:#fff;border:none;border-radius:12px;padding:9px;font-weight:700;font-size:12px;cursor:pointer;">
          📨 Kirim Pertanyaan
        </button>
      </div>
    `;
    document.body.appendChild(qModal);

    // Strip view jendela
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

    // Event listeners utama
    document.getElementById("rn-btn-close").onclick = close;
    document.getElementById("rn-btn-ambient").onclick = toggleAmbient;
    document.getElementById("rn-btn-drink").onclick = () => cycleDrink(true);
    document.getElementById("rn-btn-dish").onclick = () => cycleTableDish(true);
    document.getElementById("rn-btn-candle").onclick = () => toggleCandle(true);
    document.getElementById("rn-fab-toggle").onclick = toggleActionTray;
    document.getElementById("rn-btn-ask").onclick = openQuestionModal;
    document.getElementById("rn-q-close").onclick = closeQuestionModal;
    document.getElementById("rn-q-submit").onclick = submitNewQuestion;

    overlay.querySelectorAll("[data-rn-act]").forEach((btn) => {
      btn.onclick = () => performAction(btn.dataset.rnAct, true);
    });

    qModal.querySelectorAll("[data-rn-qkind]").forEach((btn) => {
      btn.onclick = () => {
        state.qDraft.kind = btn.dataset.rnQkind;
        syncQuestionModalUI();
      };
    });

    qModal.querySelectorAll("[data-rn-qmode]").forEach((btn) => {
      btn.onclick = () => {
        state.qDraft.mode = btn.dataset.rnQmode;
        syncQuestionModalUI();
      };
    });

    // Input chat & indikator ngetik
    const chatInput = document.getElementById("rn-chat-input");
    chatInput.addEventListener("input", () => {
      const hasText = chatInput.value.trim().length > 0;
      setTyping(getRole(), hasText, true);
      if (typingStopTimeout) clearTimeout(typingStopTimeout);
      if (hasText) {
        typingStopTimeout = setTimeout(() => {
          setTyping(getRole(), false, true);
        }, 2500);
      }
    });

    document.getElementById("rn-chat-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;
      chatInput.value = "";
      if (typingStopTimeout) clearTimeout(typingStopTimeout);
      setTyping(getRole(), false, true);
      sendChatMessage(text, true);
    });

    document.getElementById("rn-canvas").addEventListener("pointerdown", handleCanvasTap);

    state.rainDrops = Array.from({ length: 46 }, () => ({
      x: 56 + Math.random() * 248,
      y: 26 + Math.random() * 116,
      len: 7 + Math.random() * 8,
      spd: 2.8 + Math.random() * 2.2
    }));

    syncHeaderControls();
    syncQuestionModalUI();
    renderChatMessages();
    renderActiveQuestion();
  }

  function toggleActionTray(forceState) {
    state.actionsExpanded = typeof forceState === "boolean" ? forceState : !state.actionsExpanded;
    const tray = document.getElementById("rn-action-tray");
    const fab = document.getElementById("rn-fab-toggle");
    if (tray) tray.classList.toggle("open", state.actionsExpanded);
    if (fab) fab.textContent = state.actionsExpanded ? "✕ Tutup" : "✨ Aksi";
  }

  function showLocalToast(msg) {
    const el = document.getElementById("rn-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    if (rnToastTimer) clearTimeout(rnToastTimer);
    rnToastTimer = setTimeout(() => el.classList.remove("show"), 2300);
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
    if (drinkBtn) drinkBtn.textContent = `🍵 ${drink.label}`;

    const dishBtn = document.getElementById("rn-btn-dish");
    if (dishBtn) {
      dishBtn.textContent = state.tableDish
        ? `${state.tableDish.icon} ${state.tableDish.name.split(" ")[0]}`
        : "🍽️ Sajian";
    }

    const candleBtn = document.getElementById("rn-btn-candle");
    if (candleBtn) {
      candleBtn.textContent = state.candleLit ? "🕯️ Tiup Lilin" : "🔥 Nyalakan Lilin";
      candleBtn.classList.toggle("lit", state.candleLit);
    }

    const blanketBtn = document.querySelector('[data-rn-act="blanket"]');
    if (blanketBtn) {
      const me = state.avatars[getRole()];
      blanketBtn.textContent = me.blanketOn ? "🧣 Lepas Selimut" : "🧣 Tarik Selimut";
    }
  }

  function syncTickleMeterUI() {
    const target = state.avatars[getPartnerRole()];
    const pct = Math.round(target.tickleMeter);
    const pctEl = document.getElementById("rn-tickle-pct");
    const fillEl = document.getElementById("rn-tickle-fill");
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (fillEl) fillEl.style.width = `${pct}%`;
  }

  // ==========================================
  // 3. CHAT (RETENSI 5 PESAN) & PERTANYAAN 1 ARAH
  // ==========================================
  function pushMessage(msg) {
    state.messages.push(msg);
    while (state.messages.length > MAX_MESSAGES) {
      state.messages.shift();
    }
    renderChatMessages();
  }

  function sendChatMessage(text, broadcast = true) {
    const sender = getRole();
    pushMessage({ kind: "text", from: sender, text });
    checkKeywordReaction(sender, text, false);
    sfx(640);

    if (broadcast) {
      sendRoomPacket({ type: "rn_chat", from: sender, text });
    }
  }

  function renderChatMessages() {
    const list = document.getElementById("rn-chat-list");
    if (!list) return;

    if (!state.messages.length) {
      list.innerHTML = `<div class="rn-chat-empty">Obrolan santai tersimpan sementara (maks. ${MAX_MESSAGES} pesan terakhir).<br/>Mulai sapa atau kirim pertanyaan lewat tombol <b>❓ Tanya</b>!</div>`;
      return;
    }

    const meRole = getRole();
    list.innerHTML = state.messages
      .map((m) => {
        if (m.kind === "qa") {
          const badgeClass = m.status === "correct" ? "ok" : m.status === "wrong" ? "no" : "free";
          const badgeText =
            m.status === "correct"
              ? "✅ Jawaban Benar!"
              : m.status === "wrong"
              ? `❌ Belum tepat (Benar: ${escapeHtml(m.correctText)})`
              : m.mode === "essay"
              ? "✍️ Jawaban Essay"
              : "💬 Non-Quiz";
          return `
            <div class="rn-msg qa">
              <div class="rn-qa-tag ${badgeClass}">${badgeText}</div>
              <div><strong>${escapeHtml(getName(m.from))}:</strong> ${escapeHtml(m.question)}</div>
              <div style="margin-top:2px;color:#fbcfe8;"><strong>${escapeHtml(getName(m.answeredBy))}:</strong> ${escapeHtml(m.answer)}</div>
            </div>
          `;
        }
        const cls = m.from === meRole ? "me" : "partner";
        return `
          <div class="rn-msg ${cls}">
            <div class="rn-msg-sender">${escapeHtml(getName(m.from))}</div>
            <div>${escapeHtml(m.text)}</div>
          </div>
        `;
      })
      .join("");
    list.scrollTop = list.scrollHeight;
  }

  function openQuestionModal() {
    if (state.activeQuestion) {
      showLocalToast("Masih ada 1 pertanyaan aktif yang belum dijawab");
      return;
    }
    const modal = document.getElementById("rn-q-modal");
    if (modal) modal.classList.add("open");
    syncQuestionModalUI();
  }

  function closeQuestionModal() {
    const modal = document.getElementById("rn-q-modal");
    if (modal) modal.classList.remove("open");
  }

  function syncQuestionModalUI() {
    const modal = document.getElementById("rn-q-modal");
    if (!modal) return;
    const isChoice = state.qDraft.kind === "choice";
    const isQuiz = isChoice && state.qDraft.mode === "quiz";

    modal.querySelectorAll("[data-rn-qkind]").forEach((b) => {
      b.classList.toggle("active", b.dataset.rnQkind === state.qDraft.kind);
    });
    modal.querySelectorAll("[data-rn-qmode]").forEach((b) => {
      b.classList.toggle("active", b.dataset.rnQmode === state.qDraft.mode);
    });

    const modeRow = document.getElementById("rn-q-mode-row");
    const optsWrap = document.getElementById("rn-q-options-wrap");
    const hint = document.getElementById("rn-q-opt-hint");
    if (modeRow) modeRow.style.display = isChoice ? "flex" : "none";
    if (optsWrap) optsWrap.style.display = isChoice ? "flex" : "none";
    if (hint) {
      hint.textContent = isQuiz
        ? "Pilih lingkaran di kiri untuk menandai jawaban benar:"
        : "Mode Non-Quiz: pasangan bebas memilih jawaban mana saja.";
    }

    modal.querySelectorAll('input[name="rn-correct"]').forEach((r) => {
      r.style.display = isQuiz ? "inline-block" : "none";
    });
  }

  function submitNewQuestion() {
    const textEl = document.getElementById("rn-q-text");
    const questionText = textEl ? textEl.value.trim() : "";
    if (!questionText) {
      showLocalToast("Tulis pertanyaannya dulu ya");
      return;
    }

    const kind = state.qDraft.kind;
    const mode = kind === "essay" ? "non_quiz" : state.qDraft.mode;
    let options = [];
    let correctIndex = -1;

    if (kind === "choice") {
      const inputs = Array.from(document.querySelectorAll(".rn-opt-input"));
      const rawOpts = inputs.map((i) => i.value.trim());
      const checkedRadio = document.querySelector('input[name="rn-correct"]:checked');
      const rawCorrectIdx = checkedRadio ? Number(checkedRadio.value) : 0;

      const filled = [];
      let mappedCorrect = -1;
      rawOpts.forEach((val, idx) => {
        if (!val) return;
        if (idx === rawCorrectIdx) mappedCorrect = filled.length;
        filled.push(val);
      });

      if (filled.length < 2) {
        showLocalToast("Isi minimal 2 pilihan jawaban");
        return;
      }
      if (mode === "quiz" && mappedCorrect < 0) {
        showLocalToast("Tandai pilihan yang benar untuk mode Quiz");
        return;
      }
      options = filled;
      correctIndex = mode === "quiz" ? mappedCorrect : -1;
    }

    const q = {
      id: "q_" + Date.now(),
      from: getRole(),
      to: getPartnerRole(),
      kind,
      mode,
      text: questionText,
      options,
      correctIndex
    };

    // Bersihkan form
    if (textEl) textEl.value = "";
    document.querySelectorAll(".rn-opt-input").forEach((i) => (i.value = ""));
    closeQuestionModal();

    state.activeQuestion = q;
    renderActiveQuestion();
    sfx(760);
    showLocalToast(`📨 Pertanyaan terkirim ke ${getName(q.to)}!`);
    sendRoomPacket({ type: "rn_question", question: q });
  }

  function renderActiveQuestion() {
    const slot = document.getElementById("rn-active-q-slot");
    if (!slot) return;

    const q = state.activeQuestion;
    if (!q) {
      slot.classList.remove("show");
      slot.innerHTML = "";
      return;
    }

    slot.classList.add("show");
    const isSender = q.from === getRole();
    const badge = q.kind === "essay" ? "✍️ Essay" : q.mode === "quiz" ? "🎯 Quiz" : "💬 Non-Quiz";

    if (isSender) {
      slot.innerHTML = `
        <div class="rn-q-card">
          <div class="rn-q-meta">
            <span>Pertanyaanmu untuk ${escapeHtml(getName(q.to))}</span>
            <span class="rn-q-badge">${badge}</span>
          </div>
          <div class="rn-q-text">${escapeHtml(q.text)}</div>
          <div class="rn-q-wait">
            <span>Menunggu jawaban ${escapeHtml(getName(q.to))}...</span>
            <button type="button" class="rn-q-cancel" id="rn-q-cancel-btn">Batal</button>
          </div>
        </div>
      `;
      const cancelBtn = document.getElementById("rn-q-cancel-btn");
      if (cancelBtn) {
        cancelBtn.onclick = () => {
          state.activeQuestion = null;
          renderActiveQuestion();
          sendRoomPacket({ type: "rn_question_cancel" });
        };
      }
      return;
    }

    // Penerima: bisa menjawab
    if (q.kind === "essay") {
      slot.innerHTML = `
        <div class="rn-q-card">
          <div class="rn-q-meta">
            <span>Dari ${escapeHtml(getName(q.from))}</span>
            <span class="rn-q-badge">${badge}</span>
          </div>
          <div class="rn-q-text">${escapeHtml(q.text)}</div>
          <div class="rn-q-essay-row">
            <input type="text" id="rn-q-essay-input" maxlength="160" placeholder="Tulis jawabanmu..." />
            <button type="button" id="rn-q-essay-send" style="background:#ec4899;color:#fff;border:none;border-radius:9px;padding:6px 10px;font-size:11px;font-weight:700;cursor:pointer;">Kirim</button>
          </div>
        </div>
      `;
      const essayInput = document.getElementById("rn-q-essay-input");
      const essaySend = document.getElementById("rn-q-essay-send");
      const submitEssay = () => {
        const ans = essayInput ? essayInput.value.trim() : "";
        if (!ans) {
          showLocalToast("Tulis jawabanmu dulu ya");
          return;
        }
        resolveActiveQuestion(ans, -1, true);
      };
      if (essaySend) essaySend.onclick = submitEssay;
      if (essayInput) {
        essayInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submitEssay();
          }
        });
      }
    } else {
      const optBtns = q.options
        .map((opt, idx) => `<button type="button" class="rn-q-opt-btn" data-rn-ans-idx="${idx}">${escapeHtml(opt)}</button>`)
        .join("");
      slot.innerHTML = `
        <div class="rn-q-card">
          <div class="rn-q-meta">
            <span>Dari ${escapeHtml(getName(q.from))}</span>
            <span class="rn-q-badge">${badge}</span>
          </div>
          <div class="rn-q-text">${escapeHtml(q.text)}</div>
          <div class="rn-q-opts">${optBtns}</div>
        </div>
      `;
      slot.querySelectorAll("[data-rn-ans-idx]").forEach((btn) => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.rnAnsIdx);
          resolveActiveQuestion(q.options[idx], idx, true);
        };
      });
    }
  }

  function resolveActiveQuestion(answerText, chosenIndex, broadcast = true) {
    const q = state.activeQuestion;
    if (!q) return;

    let status = "free";
    let correctText = "";
    if (q.kind === "choice" && q.mode === "quiz" && q.correctIndex >= 0) {
      correctText = q.options[q.correctIndex] || "";
      status = chosenIndex === q.correctIndex ? "correct" : "wrong";
      if (status === "correct") {
        const pos = SEAT_POS[q.to];
        spawnEmojiBurst(pos.x, pos.y - 30, ["🎉", "💖", "✨"], 7);
        sfx(860);
      } else {
        sfx(320);
      }
    } else {
      sfx(700);
    }

    pushMessage({
      kind: "qa",
      from: q.from,
      answeredBy: q.to,
      question: q.text,
      answer: answerText,
      mode: q.kind === "essay" ? "essay" : q.mode,
      status,
      correctText
    });

    state.activeQuestion = null;
    renderActiveQuestion();

    if (broadcast) {
      sendRoomPacket({
        type: "rn_question_answer",
        answerText,
        chosenIndex
      });
    } else if (state.isOpen) {
      showLocalToast(`💬 ${getName(q.to)} sudah menjawab pertanyaan!`);
    }
  }

  // ==========================================
  // 4. PARTIKEL & INTERAKSI AVATAR
  // ==========================================
  function spawnEmojiBurst(x, y, emojis, count = 5) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x: x + (Math.random() * 28 - 14),
        y: y - Math.random() * 10,
        vx: (Math.random() - 0.5) * 1.1,
        vy: -0.9 - Math.random() * 0.9,
        text: emojis[Math.floor(Math.random() * emojis.length)],
        alpha: 1,
        life: 68 + Math.floor(Math.random() * 24)
      });
    }
  }

  function triggerShake(intensity = 3.5, frames = 14) {
    state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
    state.shakeTimer = Math.max(state.shakeTimer, frames);
  }

  function applyActionEffect(action, actorWho, broadcast = true) {
    const targetWho = actorWho === "irfan" ? "desy" : "irfan";
    const actor = state.avatars[actorWho];
    const target = state.avatars[targetWho];
    const actorPos = SEAT_POS[actorWho];
    const targetPos = SEAT_POS[targetWho];

    if (action === "tickle") {
      target.tickleTimer = 90;
      target.laughTimer = 90;
      target.tickleMeter = Math.min(100, target.tickleMeter + 26);
      triggerShake(3.8, 16);
      playGiggleSfx();
      spawnEmojiBurst(targetPos.x, targetPos.y - 26, ["🤭", "😂", "✨"], 6);

      if (target.tickleMeter >= 100) {
        target.rollTimer = 110;
        target.tickleMeter = 0;
        triggerShake(5.2, 24);
        showLocalToast(`🤣 ${getName(targetWho)} kegelian sampai guling-guling!`);
        spawnEmojiBurst(targetPos.x, targetPos.y - 28, ["🤣", "💫", "😂"], 9);
      } else {
        showLocalToast(`🤭 ${getName(actorWho)} menggelitik ${getName(targetWho)}!`);
      }
      syncTickleMeterUI();
    } else if (action === "blush") {
      actor.blushTimer = 160;
      sfx(760);
      spawnEmojiBurst(actorPos.x, actorPos.y - 26, ["😳", "💕", "✨"], 5);
      showLocalToast(`😊 ${getName(actorWho)} lagi blush nih`);
    } else if (action === "pat") {
      target.patTimer = 115;
      target.blushTimer = Math.max(target.blushTimer, 110);
      sfx(680);
      spawnEmojiBurst(targetPos.x, targetPos.y - 34, ["💖", "✨", "🥰"], 5);
      showLocalToast(`🤚 ${getName(actorWho)} mengelus kepala ${getName(targetWho)}`);
    } else if (action === "pillow") {
      state.pillows.push({
        fromX: actorPos.x,
        fromY: actorPos.y - 10,
        toX: targetPos.x,
        toY: targetPos.y - 10,
        progress: 0,
        targetWho,
        actorWho
      });
      sfx(500);
      showLocalToast(`🛋️ ${getName(actorWho)} melempar bantal!`);
    } else if (action === "highfive") {
      actor.highFiveTimer = 70;
      target.highFiveTimer = 70;
      sfx(880);
      spawnEmojiBurst(180, 148, ["🙌", "⭐", "✨"], 7);
      showLocalToast("🙌 Tos bareng!");
    } else if (action === "blanket") {
      actor.blanketOn = !actor.blanketOn;
      sfx(460);
      syncHeaderControls();
      showLocalToast(
        actor.blanketOn
          ? `🧣 ${getName(actorWho)} menarik selimut`
          : `🧣 ${getName(actorWho)} melepas selimut`
      );
    }

    if (broadcast) {
      sendRoomPacket({ type: "rn_action", action, actor: actorWho });
    }
  }

  function performAction(action, broadcast = true) {
    const meRole = getRole();
    const me = state.avatars[meRole];
    const now = Date.now();
    const cooldown = action === "tickle" ? 320 : 280;
    if (now - me.lastActionAt < cooldown) return;
    me.lastActionAt = now;
    applyActionEffect(action, meRole, broadcast);
  }

  function setTyping(who, isTyping, broadcast = true) {
    const av = state.avatars[who];
    if (!av) return;
    av.typing = Boolean(isTyping);
    av.typingTimer = isTyping ? 210 : 0;
    if (broadcast) {
      sendRoomPacket({ type: "rn_typing", who, typing: Boolean(isTyping) });
    }
  }

  function checkKeywordReaction(who, text, broadcast = false) {
    if (!text) return;
    const lower = text.toLowerCase();
    const av = state.avatars[who];
    const pos = SEAT_POS[who];
    if (!av || !pos) return;

    for (const rule of KEYWORD_REACTIONS) {
      if (rule.words.some((w) => lower.includes(w))) {
        if (rule.effect === "blush") av.blushTimer = Math.max(av.blushTimer, 130);
        if (rule.effect === "laugh") av.laughTimer = Math.max(av.laughTimer, 100);
        if (rule.effect === "tickle") {
          av.tickleTimer = Math.max(av.tickleTimer, 80);
          av.laughTimer = Math.max(av.laughTimer, 90);
        }
        spawnEmojiBurst(pos.x, pos.y - 28, [rule.emoji, "✨"], 4);
        break;
      }
    }

    if (broadcast) {
      sendRoomPacket({ type: "rn_keyword", who, text });
    }
  }

  // ==========================================
  // 5. INTERAKSI JENDELA, LILIN & MINUMAN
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

  function getCookedDishList() {
    const catalog = window.COOKED_ITEMS;
    if (!catalog || typeof catalog !== "object") return [];
    const list = Array.isArray(catalog) ? catalog : Object.values(catalog);
    return list.filter((item) => item && item.canPlaceOnTable !== false);
  }

  function cycleTableDish(broadcast = true) {
    const list = getCookedDishList();
    if (!list.length) {
      showLocalToast("Belum ada hasil masakan. Masak dulu di dapur ya!");
      return;
    }
    state.dishIndex++;
    if (state.dishIndex >= list.length) {
      state.dishIndex = -1;
      state.tableDish = null;
      syncHeaderControls();
      sfx(460);
      showLocalToast("🍽️ Meja dirapikan");
    } else {
      const picked = list[state.dishIndex];
      state.tableDish = { icon: picked.icon || "🍲", name: picked.name || "Sajian" };
      syncHeaderControls();
      sfx(720);
      showLocalToast(`${state.tableDish.icon} Menyajikan ${state.tableDish.name}`);
      spawnEmojiBurst(HITBOX.dish.x, HITBOX.dish.y - 12, [state.tableDish.icon, "✨"], 4);
    }
    if (broadcast) {
      sendRoomPacket({ type: "rn_dish", dish: state.tableDish, index: state.dishIndex });
    }
  }

  function eatTableDish(actorWho, broadcast = true) {
    if (!state.tableDish) return;
    const dish = state.tableDish;
    const av = state.avatars[actorWho];
    const pos = SEAT_POS[actorWho];
    if (av) {
      av.blushTimer = Math.max(av.blushTimer, 110);
      av.laughTimer = Math.max(av.laughTimer, 70);
    }
    if (pos) spawnEmojiBurst(pos.x, pos.y - 28, [dish.icon, "😋", "💕"], 5);
    sfx(780);
    showLocalToast(`😋 ${getName(actorWho)} mencicipi ${dish.name}`);
    if (broadcast) {
      sendRoomPacket({ type: "rn_eat_dish", actor: actorWho });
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
    if (Math.hypot(lx - HITBOX.dish.x, ly - HITBOX.dish.y) <= HITBOX.dish.r && state.tableDish) {
      eatTableDish(getRole(), true);
      return;
    }
    if (Math.hypot(lx - HITBOX.drink.x, ly - HITBOX.drink.y) <= HITBOX.drink.r) {
      cycleDrink(true);
    }
  }

  // ==========================================
  // 6. RENDER PANGGUNG RUANG NGOBROL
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
      ctx.beginPath();
      ctx.arc(px, py, i % 2 === 0 ? 1.7 : 1.2, 0, Math.PI * 2);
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
      grad.addColorStop(0, "#050816");
      grad.addColorStop(0.65, "#111936");
      grad.addColorStop(1, "#1e1b4b");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(wx, wy, ww, wh);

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
      for (let i = 0; i < 24; i++) {
        const sx = wx + 10 + ((i * 53) % (ww - 20));
        const sy = wy + 8 + ((i * 29) % 72);
        const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
        ctx.fillStyle = `rgba(255,255,255,${0.35 + tw * 0.55})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 0.8 + tw * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.arc(wx + 210, wy + 32, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0b1127";
      ctx.beginPath();
      ctx.arc(wx + 215, wy + 29, 10, 0, Math.PI * 2);
      ctx.fill();

      drawConstellation(
        ctx,
        [[86, 56], [102, 46], [116, 54], [108, 70], [126, 78], [136, 62]],
        [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [2, 5]],
        "#a5b4fc",
        t * 1.4
      );
      drawConstellation(
        ctx,
        [[186, 62], [202, 54], [216, 60], [208, 76], [192, 74], [224, 70]],
        [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [2, 5], [5, 3]],
        "#f9a8d4",
        t * 1.6 + 1
      );
    }

    ctx.fillStyle = view === "morning" ? "#15803d" : view === "sunset" ? "#3b0764" : view === "rain" ? "#1e293b" : "#090f24";
    ctx.beginPath();
    ctx.moveTo(wx, wy + wh);
    ctx.quadraticCurveTo(wx + 60, wy + 80, wx + 130, wy + 102);
    ctx.quadraticCurveTo(wx + 195, wy + 78, wx + ww, wy + 104);
    ctx.lineTo(wx + ww, wy + wh);
    ctx.closePath();
    ctx.fill();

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

    ctx.strokeStyle = "#4a2c18";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, 12);
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.stroke();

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
    ctx.save();

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(180, 225, 42, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5c341d";
    ctx.fillRect(156, 200, 6, 24);
    ctx.fillRect(198, 200, 6, 24);
    ctx.fillStyle = "#8c5530";
    ctx.beginPath();
    ctx.ellipse(180, 198, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b07144";
    ctx.beginPath();
    ctx.ellipse(180, 195, 38, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Minuman
    const dx = HITBOX.drink.x;
    const dy = 186;
    ctx.fillStyle = drink.color;
    ctx.beginPath();
    ctx.roundRect(dx - 7, dy - 10, 14, 17, 3);
    ctx.fill();
    ctx.fillStyle = drink.foam;
    ctx.fillRect(dx - 6, dy - 9, 12, 3);
    if (!drink.hot) {
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx + 2, dy - 9);
      ctx.lineTo(dx + 6, dy - 17);
      ctx.stroke();
    } else {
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

    // Sajian di piring (dari window.COOKED_ITEMS)
    if (state.tableDish && state.tableDish.icon) {
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.beginPath();
      ctx.ellipse(HITBOX.dish.x, HITBOX.dish.y + 3, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.tableDish.icon, HITBOX.dish.x, HITBOX.dish.y + 4);
    }

    // Lilin
    const cx = HITBOX.candle.x;
    const cy = HITBOX.candle.y;
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.roundRect(cx - 5, cy - 8, 10, 15, 2);
    ctx.fill();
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

  function buildAvatarPreview(who, x, y, mood) {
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
      emote: mood.laughTimer > 0 || mood.tickleTimer > 0 ? "laugh" : "none",
      emoteTimer: mood.laughTimer > 0 || mood.tickleTimer > 0 ? 10 : 0,
      heldItem: null,
      heldTimer: 0,
      appearance: (source && source.appearance) ? source.appearance : fallbackAppearance
    };
  }

  function drawAvatarWithEffects(ctx, who, t) {
    const mood = state.avatars[who];
    const base = SEAT_POS[who];

    let x = base.x;
    let y = base.y + Math.sin(t * 2.1 + (who === "desy" ? 1.4 : 0)) * 1.1;
    let rot = 0;

    if (mood.highFiveTimer > 0) {
      const pull = Math.sin((mood.highFiveTimer / 70) * Math.PI) * 32;
      x += who === "irfan" ? pull : -pull;
      y -= Math.sin((mood.highFiveTimer / 70) * Math.PI) * 8;
    }
    if (mood.tickleTimer > 0) {
      x += Math.sin(t * 42) * 3;
      rot = Math.sin(t * 36) * 0.08;
    }
    if (mood.rollTimer > 0) {
      rot = Math.sin(t * 16) * 0.55;
      y += Math.abs(Math.sin(t * 14)) * 5;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    if (typeof drawCharacterSprite === "function") {
      drawCharacterSprite(ctx, buildAvatarPreview(who, 0, 0, mood), 1);
    }

    if (mood.blanketOn) {
      ctx.fillStyle = who === "irfan" ? "rgba(79, 70, 229, 0.9)" : "rgba(190, 24, 93, 0.9)";
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-20, -1, 40, 22, 8);
      ctx.fill();
      ctx.stroke();
    }

    if (mood.blushTimer > 0) {
      ctx.fillStyle = "rgba(244, 63, 94, 0.58)";
      ctx.beginPath();
      ctx.ellipse(-6, -15, 3.8, 2.2, 0, 0, Math.PI * 2);
      ctx.ellipse(6, -15, 3.8, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (mood.patTimer > 0) {
      const patX = Math.sin(t * 14) * 5;
      ctx.font = "16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🤚", patX, -38);
    }

    ctx.restore();

    if (mood.typing) {
      const bx = base.x;
      const by = base.y - 58;
      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.beginPath();
      ctx.roundRect(bx - 19, by - 10, 38, 19, 9);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const bounce = Math.sin(t * 9 - i * 1.1) * 2.2;
        ctx.fillStyle = "#475569";
        ctx.beginPath();
        ctx.arc(bx - 8 + i * 8, by + bounce, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function updateTimersAndEffects() {
    ["irfan", "desy"].forEach((who) => {
      const m = state.avatars[who];
      if (m.blushTimer > 0) m.blushTimer--;
      if (m.patTimer > 0) m.patTimer--;
      if (m.laughTimer > 0) m.laughTimer--;
      if (m.tickleTimer > 0) m.tickleTimer--;
      if (m.rollTimer > 0) m.rollTimer--;
      if (m.highFiveTimer > 0) m.highFiveTimer--;
      if (m.typingTimer > 0) {
        m.typingTimer--;
        if (m.typingTimer === 0) m.typing = false;
      }
      if (m.tickleMeter > 0 && m.tickleTimer === 0 && state.tick % 20 === 0) {
        m.tickleMeter = Math.max(0, m.tickleMeter - 1.5);
        if (who === getPartnerRole()) syncTickleMeterUI();
      }
    });

    if (state.shakeTimer > 0) {
      state.shakeTimer--;
      if (state.shakeTimer === 0) state.shakeIntensity = 0;
    }

    for (let i = state.pillows.length - 1; i >= 0; i--) {
      const p = state.pillows[i];
      p.progress += 0.055;
      if (p.progress >= 1) {
        const tPos = SEAT_POS[p.targetWho];
        state.avatars[p.targetWho].laughTimer = 70;
        triggerShake(4.2, 12);
        playThumpSfx();
        spawnEmojiBurst(tPos.x, tPos.y - 24, ["💥", "😆", "✨"], 5);
        state.pillows.splice(i, 1);
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life--;
      pt.alpha = Math.max(0, pt.life / 85);
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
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
    updateTimersAndEffects();

    ctx.save();
    if (state.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * 2 * state.shakeIntensity;
      const sy = (Math.random() - 0.5) * 2 * state.shakeIntensity;
      ctx.translate(sx, sy);
    }

    ctx.fillStyle = view === "morning" ? "#33293f" : view === "sunset" ? "#2f2036" : "#1f1930";
    ctx.fillRect(0, 0, W, 174);
    ctx.fillStyle = "#3b2418";
    ctx.fillRect(0, 174, W, H - 174);

    ctx.fillStyle = "rgba(131, 24, 67, 0.35)";
    ctx.beginPath();
    ctx.ellipse(180, 224, 132, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    drawWindowScene(ctx, view, t);
    drawBeanbag(ctx, 88, 198, "#3730a3", "#1e1b4b");
    drawBeanbag(ctx, 272, 198, "#9d174d", "#500724");

    drawAvatarWithEffects(ctx, "irfan", t);
    drawAvatarWithEffects(ctx, "desy", t);
    drawSmallTableAndProps(ctx, t);

    state.pillows.forEach((p) => {
      const x = p.fromX + (p.toX - p.fromX) * p.progress;
      const arc = Math.sin(p.progress * Math.PI) * 56;
      const y = p.fromY + (p.toY - p.fromY) * p.progress - arc;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.progress * Math.PI * 3);
      ctx.fillStyle = "#f472b6";
      ctx.strokeStyle = "#fdf2f8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-11, -8, 22, 16, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    state.particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = pt.alpha;
      ctx.font = "15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pt.text, pt.x, pt.y);
      ctx.restore();
    });

    if (view === "night" && !state.candleLit) {
      ctx.fillStyle = "rgba(5, 8, 22, 0.36)";
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
    state.rafId = requestAnimationFrame(renderFrame);
  }

  // ==========================================
  // 7. PUBLIC API & HOOK SYNC ENGINE.JS
  // ==========================================
  function open() {
    injectUI();
    state.isOpen = true;
    document.getElementById("rn-overlay").classList.add("open");
    syncHeaderControls();
    syncTickleMeterUI();
    renderActiveQuestion();
    renderChatMessages();
    updateAmbientProfile();
    if (state.rafId) cancelAnimationFrame(state.rafId);
    renderFrame();
  }

  function close() {
    state.isOpen = false;
    closeQuestionModal();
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
    } else if (data.type === "rn_dish") {
      state.tableDish = data.dish || null;
      state.dishIndex = typeof data.index === "number" ? data.index : -1;
      syncHeaderControls();
      if (state.isOpen) {
        showLocalToast(state.tableDish
          ? `${state.tableDish.icon} ${getPartnerName()} menyajikan ${state.tableDish.name}`
          : `🍽️ ${getPartnerName()} merapikan meja`);
      }
    } else if (data.type === "rn_eat_dish" && data.actor) {
      eatTableDish(data.actor, false);
    } else if (data.type === "rn_action" && data.action && data.actor) {
      applyActionEffect(data.action, data.actor, false);
    } else if (data.type === "rn_typing" && data.who) {
      setTyping(data.who, data.typing, false);
    } else if (data.type === "rn_keyword" && data.who && data.text) {
      checkKeywordReaction(data.who, data.text, false);
    } else if (data.type === "rn_chat" && data.from && data.text) {
      setTyping(data.from, false, false);
      pushMessage({ kind: "text", from: data.from, text: data.text });
      checkKeywordReaction(data.from, data.text, false);
      sfx(700);
      if (!state.isOpen) {
        notify(`💬 ${getName(data.from)} (Ruang Ngobrol): ${data.text.slice(0, 32)}`);
      }
    } else if (data.type === "rn_question" && data.question) {
      state.activeQuestion = data.question;
      renderActiveQuestion();
      sfx(800);
      if (state.isOpen) {
        showLocalToast(`❓ Pertanyaan baru dari ${getName(data.question.from)}!`);
      } else {
        notify(`❓ ${getName(data.question.from)} mengirim pertanyaan di Ruang Ngobrol`);
      }
    } else if (data.type === "rn_question_cancel") {
      state.activeQuestion = null;
      renderActiveQuestion();
      if (state.isOpen) showLocalToast(`Pertanyaan dibatalkan oleh ${getPartnerName()}`);
    } else if (data.type === "rn_question_answer") {
      resolveActiveQuestion(data.answerText || "", data.chosenIndex ?? -1, false);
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
    performAction,
    setTyping,
    checkKeywordReaction,
    sendChatMessage,
    getState: () => state,
    sendRoomPacket
  };
})();
