/**
 * VirSagi - Vigi Virtual Pet Interactive Engine (Updated)
 * Fitur baru:
 * - Outline ilustrasi hangat bergaya gambar tangan agar Vigi makin menonjol
 * - Properti ruangan lucu: tiang garukan (scratching post) & alas tidur bulat
 * - Animasi berguling alami (rebah telentang/miring, kaki tertekuk, goyang kanan-kiri)
 * - Animasi makan luwes (badan condong ke mangkuk, ekor pelan, kepala naik-turun halus)
 * - Elus dibedakan jelas antara KEPALA (tangan di atas kepala, badan merendah)
 *   dan LEHER/DAGU (tangan di bawah dagu, kepala mendongak manja, pipi makin merona)
 * - Bola benang interaktif, Web Audio API, Haptic & sinkronisasi Google Apps Script
 */

const VIGI_GAS_URL = "https://script.google.com/macros/s/AKfycbwsr-31-t7TkzomcKVIVKhrG-61GfJjROzdtw9puqyg675ncIEgyQCfU-ULGVsug--VwQ/exec";

let currentActor = localStorage.getItem("vigi_actor") || "Irfan";
let soundEnabled = true;
let isSyncing = false;
let audioCtx = null;
let lastStats = {
    isSleeping: false,
    hunger: 95,
    mood: 95,
    energy: 95,
    cleanliness: 100,
    litterLevel: 0,
    needsLitterClean: false,
    lastActor: "Irfan",
    speech: "Meong! Hai Papa & Mama 🐾"
};

// Warna outline hangat agar Vigi bergaya ilustrasi tangan di atas tema galaksi
const OUTLINE_COLOR = "#3b2f4a";

// ==========================================
// TOAST KUSTOM
// ==========================================
let toastTimer;
function showToast(msg, icon = "🐾") {
    const toast = document.getElementById("toast");
    document.getElementById("toastIcon").textContent = icon;
    document.getElementById("toastMessage").textContent = msg;
    toast.classList.remove("opacity-0", "pointer-events-none", "translate-y-4");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.add("opacity-0", "pointer-events-none", "translate-y-4");
    }, 2800);
}

// ==========================================
// WEB AUDIO API
// ==========================================
function getAudioCtx() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume();
    }
    return audioCtx;
}

function playSound(type) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === "meow") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(510, now);
        osc.frequency.exponentialRampToValueAtTime(790, now + 0.13);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.34);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.13, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.38);
    } else if (type === "purr" || type === "purr_deep") {
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(type === "purr_deep" ? 24 : 28, now);
        lfo.frequency.setValueAtTime(type === "purr_deep" ? 20 : 24, now);
        lfoGain.gain.setValueAtTime(type === "purr_deep" ? 0.048 : 0.032, now);
        gain.gain.setValueAtTime(type === "purr_deep" ? 0.06 : 0.042, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (type === "purr_deep" ? 0.55 : 0.42));
        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.56);
        lfo.stop(now + 0.56);
    } else if (type === "munch") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(210 + Math.random() * 80, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.07);
        gain.gain.setValueAtTime(0.042, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.09);
    } else if (type === "sweep") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
    } else if (type === "clean") {
        [523, 659, 784, 1046].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now + idx * 0.07);
            gain.gain.setValueAtTime(0.08, now + idx * 0.07);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.25);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.07);
            osc.stop(now + idx * 0.07 + 0.26);
        });
    } else if (type === "bounce") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.07);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === "bite") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(480, now);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.08);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    }
}

// ==========================================
// PARTIKEL DOM
// ==========================================
const particleLayer = document.getElementById("particleLayer");
function spawnParticle(stageX, stageY, emoji = "💗") {
    const el = document.createElement("span");
    el.className = "floating-particle";
    el.textContent = emoji;
    el.style.left = `${stageX}px`;
    el.style.top = `${stageY}px`;
    el.style.setProperty("--drift", `${(Math.random() - 0.5) * 34}px`);
    el.style.setProperty("--spin", `${(Math.random() - 0.5) * 36}deg`);
    particleLayer.appendChild(el);
    setTimeout(() => el.remove(), 1150);
}

// ==========================================
// PILIH AKTOR & SUARA
// ==========================================
function updateActorUI() {
    document.querySelectorAll(".actor-btn").forEach(btn => {
        btn.classList.toggle("actor-active", btn.dataset.actor === currentActor);
    });
}
document.querySelectorAll(".actor-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        currentActor = btn.dataset.actor;
        localStorage.setItem("vigi_actor", currentActor);
        updateActorUI();
        showToast(`Halo ${currentActor === "Desy" ? "Mama Desy" : "Papa Irfan"}!`, "✨");
        fetchVigiState();
    });
});
updateActorUI();

const soundToggleBtn = document.getElementById("soundToggleBtn");
soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggleBtn.textContent = soundEnabled ? "🔊" : "🔇";
    showToast(soundEnabled ? "Suara Vigi aktif" : "Suara Vigi senyap", soundEnabled ? "🔊" : "🔇");
});

// ==========================================
// CANVAS PANGGUNG INTERAKTIF VIGI
// ==========================================
const stageCanvas = document.getElementById("vigiStageCanvas");
const sctx = stageCanvas.getContext("2d");
const petStage = document.getElementById("petStage");

let SW = 320;
let SH = 240;
let FLOOR_Y = 200;

function resizeStage() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = petStage.getBoundingClientRect();
    SW = Math.max(260, rect.width);
    SH = Math.max(200, rect.height);
    FLOOR_Y = SH - 36;
    stageCanvas.width = Math.round(SW * dpr);
    stageCanvas.height = Math.round(SH * dpr);
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Posisi properti ruangan selalu proporsional
    bowl.x = 50;
    litter.x = SW - 50;
    scratchPost.x = Math.round(SW * 0.23);
    petBed.x = Math.round(SW * 0.72);
    vigi.x = Math.min(Math.max(vigi.x, 76), SW - 76);
}

// Objek Properti Ruangan
const scratchPost = { x: 76 };
const petBed = { x: 230 };

// Objek Mangkuk Makan
const bowl = {
    x: 50,
    fill: 0.75,
    isBeingEaten: false
};

// Objek Kotak Pasir
const litter = {
    x: 270,
    level: 0,
    cleaning: false,
    cleanTimer: 0,
    scoopPhase: 0
};

// Objek Bola Benang Mainan
const ball = {
    active: false,
    x: 160,
    y: 120,
    vx: 0,
    vy: 0,
    r: 12,
    rot: 0,
    heldByCat: false
};

// State Machine Kucing Vigi
const vigi = {
    x: 160,
    y: 0,
    facing: 1, // 1 = kanan, -1 = kiri
    state: "idle", // idle | walk | go_eat | eating | groom | sleep | petted | chase | roll | bite
    petZone: "none", // "head" | "neck" | "body" | "none"
    targetX: 160,
    stateTimer: 2.5,
    animTime: 0,
    walkPhase: 0,
    headTilt: 0,
    headDrop: 0,
    bodyLean: 0,
    bodySquish: 0,
    rollSway: 0,
    blush: 0.32,
    blinkTimer: 3.2,
    isBlinking: false,
    happyEyesTimer: 0,
    petHandTimer: 0,
    munchSoundTimer: 0,
    sweepSoundTimer: 0,
    playActionSent: false,
    rubAccum: 0
};

let playMode = false;
let lastFrameTime = performance.now();

function setVigiState(newState, duration = 2.5) {
    vigi.state = newState;
    vigi.stateTimer = duration;
    if (newState !== "eating") {
        vigi.headDrop = 0;
        vigi.bodyLean = 0;
    }
    if (newState !== "petted") {
        vigi.petZone = "none";
    }
}

function chooseNextIdleBehavior() {
    if (lastStats.isSleeping) {
        // Tidur di dekat alas tidur bulat kalau memungkinkan
        if (Math.abs(vigi.x - petBed.x) > 36) {
            vigi.targetX = petBed.x;
            setVigiState("walk", 4.5);
        } else {
            setVigiState("sleep", 6);
        }
        return;
    }
    if (playMode && ball.active) {
        setVigiState("chase", 6);
        return;
    }

    const r = Math.random();
    if (r < 0.42) {
        const margin = 82;
        vigi.targetX = margin + Math.random() * Math.max(40, SW - margin * 2);
        setVigiState("walk", 5);
    } else if (r < 0.68) {
        setVigiState("idle", 2.2 + Math.random() * 2.5);
    } else if (r < 0.85) {
        setVigiState("groom", 2.6 + Math.random() * 1.4);
    } else {
        vigi.facing *= -1;
        setVigiState("idle", 2.0 + Math.random() * 1.5);
    }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

// ==========================================
// PROPERTI RUANGAN: TIANG GARUKAN (SCRATCHING POST)
// ==========================================
function drawScratchingPost(ctx, t) {
    const sx = scratchPost.x;
    const baseY = FLOOR_Y - 18;

    ctx.save();
    // Bayangan lembut
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 6, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Alas bulat
    ctx.fillStyle = "#5b4f78";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 2, 24, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiang tali rami
    ctx.fillStyle = "#d6c3a5";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, sx - 6, baseY - 56, 12, 58, 4);
    ctx.fill();
    ctx.stroke();

    // Garis lilitan tali
    ctx.strokeStyle = "rgba(120, 92, 62, 0.5)";
    ctx.lineWidth = 1.4;
    for (let y = baseY - 48; y < baseY - 2; y += 7) {
        ctx.beginPath();
        ctx.moveTo(sx - 5.5, y);
        ctx.lineTo(sx + 5.5, y + 2);
        ctx.stroke();
    }

    // Papan atas + mainan gantung
    ctx.fillStyle = "#6d5d91";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, baseY - 56, 17, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mainan bola gantung berayun pelan
    const swing = Math.sin(t * 2.1) * 5;
    ctx.strokeStyle = "#f9a8d4";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx + 13, baseY - 54);
    ctx.quadraticCurveTo(sx + 14 + swing * 0.5, baseY - 42, sx + 13 + swing, baseY - 31);
    ctx.stroke();

    ctx.fillStyle = "#f472b6";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx + 13 + swing, baseY - 28, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
}

// ==========================================
// PROPERTI RUANGAN: ALAS TIDUR BULAT
// ==========================================
function drawPetBed(ctx) {
    const bx = petBed.x;
    const by = FLOOR_Y - 12;

    ctx.save();
    // Bayangan lembut
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath();
    ctx.ellipse(bx, by + 11, 39, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lingkaran luar empuk (warna hangat pastel di atas latar gelap)
    ctx.fillStyle = "#c4b5fd";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(bx, by + 3, 37, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bantal dalam krem hangat
    ctx.fillStyle = "#fef3c7";
    ctx.strokeStyle = "rgba(180, 140, 100, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(bx, by + 3, 28, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bintang mini hiasan di tepi alas tidur
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(bx - 28, by + 8, 2.2, 0, Math.PI * 2);
    ctx.arc(bx + 26, by + 9, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// ==========================================
// GAMBAR MANGKUK MAKAN
// ==========================================
function drawFoodBowl(ctx) {
    const bx = bowl.x;
    const by = FLOOR_Y - 10;

    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(bx, by + 16, 26, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Isi makanan
    if (bowl.fill > 0.04) {
        const moundH = 4 + bowl.fill * 11;
        ctx.fillStyle = "#b45309";
        ctx.beginPath();
        ctx.ellipse(bx, by + 2, 18, moundH * 0.55, 0, Math.PI, Math.PI * 2);
        ctx.fill();

        const kibbleCount = Math.max(3, Math.round(bowl.fill * 11));
        for (let i = 0; i < kibbleCount; i++) {
            const angle = (i / kibbleCount) * Math.PI;
            const kx = bx + Math.cos(angle) * (12 * ((i % 2 === 0) ? 0.95 : 0.45));
            const ky = by - Math.sin(angle) * (moundH * 0.48) + 1;
            ctx.fillStyle = i % 3 === 0 ? "#f59e0b" : (i % 2 === 0 ? "#d97706" : "#92400e");
            ctx.beginPath();
            ctx.arc(kx, ky, 3.1, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Badan mangkuk
    ctx.fillStyle = "#ec4899";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - 21, by + 2);
    ctx.lineTo(bx - 16, by + 16);
    ctx.quadraticCurveTo(bx, by + 21, bx + 16, by + 16);
    ctx.lineTo(bx + 21, by + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bibir mangkuk
    ctx.strokeStyle = "#fbcfe8";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(bx, by + 2, 21, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Ikon tulang ikan kecil
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.ellipse(bx, by + 10, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

// ==========================================
// GAMBAR KOTAK PASIR
// ==========================================
function drawLitterBox(ctx, t) {
    const lx = litter.x;
    const ly = FLOOR_Y - 10;
    const dirtyRatio = Math.max(0, Math.min(1, litter.level / 100));

    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(lx, ly + 17, 34, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pasir dalam
    ctx.fillStyle = dirtyRatio >= 0.5 ? "#d6d3d1" : "#e2e8f0";
    ctx.beginPath();
    ctx.ellipse(lx, ly + 1, 27, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gundukan pasir menumpuk jika kotor
    if (dirtyRatio >= 0.3) {
        const mound = 4 + dirtyRatio * 10;
        ctx.fillStyle = "#c8bfa8";
        ctx.beginPath();
        ctx.moveTo(lx - 24, ly + 2);
        ctx.quadraticCurveTo(lx - 8, ly - mound, lx + 4, ly - mound * 0.55);
        ctx.quadraticCurveTo(lx + 15, ly - mound * 1.05, lx + 24, ly + 2);
        ctx.closePath();
        ctx.fill();
    }

    // Kotoran & efek bau hijau
    if (dirtyRatio >= 0.5 || lastStats.needsLitterClean) {
        ctx.fillStyle = "#78350f";
        ctx.beginPath();
        ctx.ellipse(lx - 7, ly - 3, 6.5, 3.8, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#92400e";
        ctx.beginPath();
        ctx.ellipse(lx - 5, ly - 6.5, 4.5, 3, 0.1, 0, Math.PI * 2);
        ctx.fill();

        if (dirtyRatio >= 0.75) {
            ctx.fillStyle = "#78350f";
            ctx.beginPath();
            ctx.ellipse(lx + 9, ly - 4, 6, 3.6, 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#92400e";
            ctx.beginPath();
            ctx.ellipse(lx + 11, ly - 7.5, 4, 2.7, -0.1, 0, Math.PI * 2);
            ctx.fill();
        }

        for (let i = 0; i < 3; i++) {
            const sx = lx - 11 + i * 11;
            const sy = ly - 12;
            const drift = Math.sin(t * 3 + i * 1.8) * 3;
            const rise = ((t * 16 + i * 10) % 24);
            ctx.strokeStyle = `rgba(163, 230, 53, ${0.85 - rise / 28})`;
            ctx.lineWidth = 2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(sx, sy - rise);
            ctx.quadraticCurveTo(sx + drift, sy - rise - 5, sx - drift * 0.6, sy - rise - 10);
            ctx.stroke();
        }
    }

    // Dinding kotak pasir
    ctx.fillStyle = "#6366f1";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, lx - 29, ly + 1, 58, 17, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#a5b4fc";
    drawRoundedRect(ctx, lx - 31, ly - 2, 62, 6, 3);
    ctx.fill();
    ctx.stroke();

    // Sekop saat membersihkan
    if (litter.cleaning) {
        const swing = Math.sin(litter.scoopPhase * 8) * 14;
        ctx.save();
        ctx.translate(lx + swing, ly - 18);
        ctx.rotate(Math.sin(litter.scoopPhase * 8) * 0.35);
        ctx.strokeStyle = "#f9a8d4";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(0, 6);
        ctx.stroke();
        ctx.fillStyle = "#f472b6";
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.lineWidth = 1.6;
        drawRoundedRect(ctx, -9, 5, 18, 11, 3);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    ctx.restore();
}

// ==========================================
// GAMBAR BOLA BENANG
// ==========================================
function drawBall(ctx) {
    if (!ball.active) return;
    ctx.save();
    const groundDist = Math.max(0, FLOOR_Y - ball.y);
    const shadowScale = Math.max(0.35, 1 - groundDist / 160);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(ball.x, FLOOR_Y + 4, ball.r * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.rot);

    const grad = ctx.createRadialGradient(-3, -3, 2, 0, 0, ball.r);
    grad.addColorStop(0, "#f9a8d4");
    grad.addColorStop(1, "#db2777");
    ctx.fillStyle = grad;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, ball.r * 0.72, -0.4, 2.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, ball.r * 0.48, 1.5, 4.4);
    ctx.stroke();

    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ball.r - 2, 2);
    ctx.quadraticCurveTo(ball.r + 8, 8, ball.r + 12, 2);
    ctx.stroke();

    ctx.restore();
}

// ==========================================
// VIGI 3D (Three.js). Jika gagal dimuat, otomatis kembali ke gambar 2D
// ==========================================
let cat3d = null;

function furTexture(T, base, stripe) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = stripe; g.lineWidth = 9; g.lineCap = "round";
    for (let x = 16; x < 256; x += 34) {
        g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 14, 70, x - 12, 150, x + 6, 256); g.stroke();
    }
    g.lineWidth = 1;
    for (let i = 0; i < 2600; i++) { // serat bulu
        const x = (i * 97) % 256, y = (i * 57 + (i >> 3)) % 256;
        g.strokeStyle = i % 2 ? "rgba(255,255,255,0.22)" : "rgba(40,28,22,0.2)";
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y + 6); g.stroke();
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
}

function buildCat(T) {
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const el = renderer.domElement;
    el.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;";
    if (getComputedStyle(petStage).position === "static") petStage.style.position = "relative";
    stageCanvas.after(el);

    const scene = new T.Scene();
    const cam = new T.OrthographicCamera(0, 1, 1, 0, 1, 1000);
    cam.position.z = 500;
    scene.add(new T.HemisphereLight(0xfff4ea, 0x54406e, 2.2));
    const sun = new T.DirectionalLight(0xffffff, 1.6);
    sun.position.set(-0.4, 0.8, 1);
    scene.add(sun);

    const mat = o => new T.MeshStandardMaterial({ roughness: 0.95, ...o });
    const fur = mat({ map: furTexture(T, "#9b8b80", "#584a43") });
    const white = mat({ map: furTexture(T, "#f4eee6", "#f4eee6") });
    const pink = mat({ color: 0xd99a98 }), dark = mat({ color: 0x17110f, roughness: 0.2 });
    const iris = mat({ color: 0xb7b64a, roughness: 0.25 });
    const ball3 = new T.SphereGeometry(1, 20, 16);
    const tube = new T.CylinderGeometry(1, 1, 1, 14, 1, true);
    const add = (parent, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => {
        const o = new T.Mesh(geo, m);
        o.position.set(x, y, z); o.scale.set(sx, sy, sz);
        parent.add(o);
        return o;
    };
    // ruas tubuh bulat di antara dua titik
    const limb = (parent, m) => ({ c: add(parent, tube, m), a: add(parent, ball3, m), b: add(parent, ball3, m) });
    const up = new T.Vector3(0, 1, 0), va = new T.Vector3(), vb = new T.Vector3();
    const place = (l, x1, y1, z1, x2, y2, z2, r1, r2 = r1) => {
        va.set(x1, y1, z1); vb.set(x2, y2, z2);
        l.a.position.copy(va); l.a.scale.setScalar(r1);
        l.b.position.copy(vb); l.b.scale.setScalar(r2);
        l.c.position.copy(va).add(vb).multiplyScalar(0.5);
        vb.sub(va);
        l.c.scale.set((r1 + r2) / 2, vb.length(), (r1 + r2) / 2);
        l.c.quaternion.setFromUnitVectors(up, vb.normalize());
    };

    const root = new T.Group(), body = new T.Group(), head = new T.Group();
    scene.add(root); root.add(body, head);
    const torso = limb(body, fur), belly = limb(body, white), neck = limb(root, fur);
    const legs = [0, 1, 2, 3].map(() => ({ top: limb(body, fur), low: limb(body, white), paw: add(body, ball3, white, 0, 0, 0, 5.5, 3.5, 4.5) }));
    const tail = Array.from({ length: 12 }, (_, i) => limb(root, i > 8 ? white : fur));

    add(head, ball3, fur, 0, 0, 0, 15, 14, 14.5);
    add(head, ball3, white, 8, -5, 0, 9, 7, 10);
    add(head, ball3, pink, 17, -3, 0, 1.8, 1.4, 2.4);
    const cone = new T.ConeGeometry(1, 1, 16);
    const eyes = [-1, 1].map(s => {
        const ear = add(head, cone, fur, -2, 15, s * 9, 6, 13, 6);
        ear.rotation.x = s * 0.35;
        add(ear, cone, pink, 0.35, -0.08, 0, 0.7, 0.75, 0.7);
        const eye = new T.Group();
        eye.position.set(12.4, 2, s * 6); eye.rotation.y = -s * 0.4;
        head.add(eye);
        add(eye, ball3, iris, 0, 0, 0, 2, 3, 3.3);
        add(eye, ball3, dark, 1.6, 0, 0, 0.8, 2.6, 1.1);
        add(eye, ball3, white, 2.3, 1.2, s * 0.7, 0.6);
        const pts = [];
        [-3, 0, 3].forEach(k => pts.push(new T.Vector3(14, -5, s * 4), new T.Vector3(13, -5 + k * 1.8, s * 24)));
        head.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0xffffff })));
        return eye;
    });
    const collar = add(root, new T.TorusGeometry(1, 0.17, 8, 28), mat({ color: 0xec4899 }));
    const bell = add(root, ball3, mat({ color: 0xfcd34d, metalness: 0.5, roughness: 0.3 }), 0, 0, 0, 3.3);
    const yarn = add(head, ball3, mat({ color: 0xdb2777 }), 17, -12, 0, 7);
    return { T, renderer, scene, cam, root, body, head, torso, belly, neck, legs, tail, eyes, collar, bell, yarn, place, w: 0, h: 0, yaw: 0 };
}

function render3D(p, t, dt, breathe) {
    const c = cat3d, place = c.place;
    if (c.w !== SW || c.h !== SH) {
        c.w = SW; c.h = SH;
        c.renderer.setSize(SW, SH);
        c.cam.right = SW; c.cam.top = SH;
        c.cam.updateProjectionMatrix();
    }
    // berbalik badan secara 3D, sedikit serong ke arah penonton
    const goalYaw = vigi.facing > 0 ? -0.45 : -Math.PI + 0.45;
    c.yaw += (goalYaw - c.yaw) * Math.min(1, dt * 7);
    c.root.position.set(vigi.x, SH - FLOOR_Y - vigi.y, 0);
    c.root.rotation.y = c.yaw;

    // berguling: hanya badan & kaki yang berputar, kepala tetap tegak
    const roll = -p.r * 2.3 * vigi.facing;
    const axis = -(p.hy + p.sy) / 2;
    c.body.position.set(0, axis, 0);
    c.body.rotation.x = roll;
    const Y = y => -y - axis;

    place(c.torso, p.hx, Y(p.hy), 0, p.sx, Y(p.sy), 0, 15 + breathe * 0.4, 14 + breathe * 0.5);
    place(c.belly, p.hx + 3, Y(p.hy) - 5, 0, p.sx + 1, Y(p.sy) - 4, 0, 11.5);

    const anchors = [[p.hx, p.hy, 9, p.f0x, p.f0y, -1], [p.hx, p.hy, -9, p.f1x, p.f1y, -1], [p.sx, p.sy, 8, p.f2x, p.f2y, 1], [p.sx, p.sy, -8, p.f3x, p.f3y, 1]];
    anchors.forEach(([ax, ay, z, fx, fy, bend], i) => {
        const L = 16, x0 = ax, y0 = Y(ay), dx = fx - x0, dy = Y(fy - 3) - y0;
        const len = Math.hypot(dx, dy) || 1, d = Math.max(4, Math.min(2 * L - 0.5, len));
        // lutut belakang menekuk ke depan, siku depan ke belakang
        const a = Math.atan2(dy, dx) - bend * Math.acos(d / (2 * L));
        const jx = x0 + Math.cos(a) * L, jy = y0 + Math.sin(a) * L;
        const ex = x0 + dx / len * d, ey = y0 + dy / len * d;
        const leg = c.legs[i];
        place(leg.top, x0, y0, z * 0.9, jx, jy, z, i < 2 ? 7.5 : 6, 4.2);
        place(leg.low, jx, jy, z, ex, ey, z, 4.2, 3.4);
        leg.paw.position.set(ex + 2, ey, z);
    });

    const hx = p.kx, hy = -p.ky;
    c.head.position.set(hx, hy, 0);
    const look = vigi.state === "petted" || vigi.state === "roll" ? -0.7 : -0.15; // menoleh ke penonton
    c.head.rotation.set(vigi.state === "petted" ? Math.sin(t * 3) * 0.14 : 0, look * vigi.facing, -p.kr, "YXZ");
    place(c.neck, p.sx + 3, -p.sy + 2, 0, hx - 4, hy - 4, 0, 10, 9);

    const nx = p.sx + (hx - p.sx) * 0.55, ny = -p.sy + (hy + p.sy) * 0.55;
    c.collar.position.set(nx, ny, 0);
    c.collar.scale.setScalar(11);
    c.collar.lookAt(c.root.localToWorld(new c.T.Vector3(hx, hy, 0)));
    c.bell.position.set(nx + 8, ny - 8, 0);

    const closed = vigi.state === "sleep" || vigi.state === "petted" || vigi.happyEyesTimer > 0 || vigi.isBlinking;
    c.eyes.forEach(e => { e.scale.y = closed ? 0.12 : 1; });
    c.yarn.visible = vigi.state === "bite" && ball.active && ball.heldByCat;

    let x = p.hx - 12, y = -p.hy + 3, a = Math.PI - 0.35;
    c.tail.forEach((seg, i) => {
        const fast = vigi.state === "chase" || vigi.state === "bite";
        a += (p.tail > 0.5 ? (i < 6 ? 0.2 : 0.03) : -0.15 + i * 0.004) + Math.sin(t * (fast ? 7 : 1.8) - i * 0.45) * 0.02 * (1 + i * 0.35);
        const x2 = x + Math.cos(a) * 4.2, y2 = Math.max(4, y + Math.sin(a) * 4.2);
        const z = p.tail * i * i * 0.13; // ekor melingkar ke samping
        place(seg, x, y, z, x2, y2, z, 5 - i * 0.17);
        x = x2; y = y2;
    });
    c.renderer.render(c.scene, c.cam);
}

import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js")
    .then(T => { cat3d = buildCat(T); })
    .catch(err => console.warn("3D tidak aktif, memakai 2D:", err));

// ==========================================
// KUCING VIGI REALISTIS (rangka + pose halus)
// ==========================================
const FUR = { base: "#efe9e1", shade: "#cfc4b8", patch: "#8d7f76", stripe: "#5f534d", belly: "#fffaf3", line: "rgba(62,48,42,0.55)", skin: "#d99a98", iris: "#b7b64a" };
const rig = { pose: null, t: 0, x: null, phase: 0, walk: 0, face: 1, idle: 0 };
const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

// Pose dasar: h = pinggul, s = bahu, k = kepala, f0/f1 = kaki belakang, f2/f3 = kaki depan
const STAND = { hx: -17, hy: -29, sx: 14, sy: -30, kx: 30, ky: -47, kr: 0, r: 0, f0x: -16, f0y: 0, f1x: -23, f1y: 0, f2x: 18, f2y: 0, f3x: 11, f3y: 0, tail: 0 };
const POSES = {
    stand: STAND,
    sit:   { ...STAND, hx: -13, hy: -15, sx: 9, sy: -33, kx: 18, ky: -55, f0x: 1, f1x: -5, f2x: 17, f3x: 11, tail: 1 },
    eat:   { ...STAND, hy: -30, sx: 16, sy: -21, kx: 34, ky: -23, kr: 0.55, f2x: 27, f3x: 20, tail: 0.2 },
    sleep: { ...STAND, hx: -13, hy: -14, sx: 10, sy: -15, kx: 22, ky: -15, kr: 0.3, f0x: 0, f1x: -4, f2x: 26, f3x: 22, tail: 1 },
    pounce:{ ...STAND, hy: -30, sx: 17, sy: -18, kx: 34, ky: -25, kr: 0.15, f2x: 34, f3x: 28, tail: 0.1 },
    belly: { ...STAND, hx: -16, hy: -15, sx: 13, sy: -16, kx: 32, ky: -20, kr: -0.45, r: 1, f0x: -28, f0y: -36, f1x: -10, f1y: -39, f2x: 10, f2y: -37, f3x: 27, f3y: -34, tail: 0.3 }
};

function targetPose(t, moving) {
    const s = vigi.state;
    if (moving) return { ...STAND };
    if (s === "eating") {
        const c = t % 2.6;
        const p = { ...POSES.eat };
        if (c > 1.8) { p.ky -= 9; p.kr = 0.15; } // angkat kepala sambil mengunyah
        else { p.ky += Math.sin(t * 9) * 1.6; p.kx += Math.sin(t * 4.5); }
        return p;
    }
    if (s === "sleep") return { ...POSES.sleep };
    if (s === "bite") return { ...POSES.pounce, kr: 0.15 + Math.sin(t * 24) * 0.16 };
    if (s === "chase") return { ...POSES.pounce };
    if (s === "roll") {
        // rebah dulu, berguling telentang, menggeliat, lalu bangun
        const p = 1 - Math.max(0, vigi.stateTimer) / 2;
        if (p < 0.18 || p > 0.86) return { ...POSES.sleep, kr: 0 };
        const q = { ...POSES.belly };
        const w = Math.sin(t * 5.5);
        q.kr += w * 0.18; q.hx -= w * 2; q.sx += w * 2;
        ["f0", "f1", "f2", "f3"].forEach((f, i) => {
            q[f + "x"] += Math.sin(t * 6 + i * 1.7) * 3;
            q[f + "y"] += Math.cos(t * 7 + i * 2.1) * 4;
        });
        return q;
    }
    if (s === "groom") {
        const lick = Math.sin(t * 8);
        return { ...POSES.sit, kx: 19, ky: -46 + lick * 2.5, kr: 0.45 + lick * 0.08, f2x: 26 + lick, f2y: -33 + lick * 3 };
    }
    if (s === "petted") {
        const p = { ...POSES.sit };
        p.kr = vigi.headTilt;
        p.ky += vigi.bodySquish * 5;
        p.kx += Math.sin(t * 4) * 1.5; // mendorong kepala ke tangan
        return p;
    }
    return { ...(rig.idle > 1.1 ? POSES.sit : STAND) };
}

// Kaki dua ruas (inverse kinematics)
function drawLeg(ctx, ax, ay, fx, fy, bend, color, hind) {
    const L1 = hind ? 17 : 16, L2 = L1;
    let dx = fx - ax, dy = (fy - 3) - ay;
    const d = Math.max(4, Math.min(L1 + L2 - 0.5, Math.hypot(dx, dy)));
    const a = Math.atan2(dy, dx) + bend * Math.acos(d / (2 * L1));
    const jx = ax + Math.cos(a) * L1, jy = Math.min(-3, ay + Math.sin(a) * L1);
    const ex = ax + dx / Math.hypot(dx, dy || 0.01) * d, ey = ay + dy / Math.hypot(dx, dy || 0.01) * d;
    ctx.lineCap = "round";
    const seg = (x1, y1, x2, y2, w) => {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
        ctx.strokeStyle = FUR.line; ctx.lineWidth = w + 1.6; ctx.stroke();
        ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
    };
    seg(ax, ay, jx, jy, hind ? 12 : 9.5);
    seg(jx, jy, ex, ey, 6.5);
    ctx.fillStyle = color; ctx.strokeStyle = FUR.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(ex + 2, ey + 0.5, 5.6, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex + 3, ey + 1); ctx.lineTo(ex + 3, ey + 3.5); ctx.moveTo(ex + 5.5, ey + 0.5); ctx.lineTo(ex + 5.5, ey + 2.8); ctx.stroke();
}

function drawTail(ctx, p, t) {
    let x = p.hx - 11, y = p.hy - 3, a = Math.PI + 0.35;
    const fast = vigi.state === "chase" || vigi.state === "bite";
    const pts = [[x, y]];
    for (let i = 0; i < 14; i++) {
        const up = 0.15 - i * 0.004;                    // ekor tegak saat berdiri
        const wrap = i < 3 ? -0.32 : (i < 7 ? -0.12 : -0.02); // ekor melingkar saat duduk/tidur
        const wave = Math.sin(t * (fast ? 7 : 1.8) - i * 0.45) * 0.02 * (1 + i * 0.35);
        a += mix(up, wrap, p.tail) + wave;
        x += Math.cos(a) * 3.6;
        y = Math.min(-3.5, y + Math.sin(a) * 3.6);
        pts.push([x, y]);
    }
    ctx.lineCap = "round";
    [[1.8, () => FUR.line], [0, i => (i > 4 && i % 3 === 0 ? FUR.stripe : FUR.patch)]].forEach(([extra, col]) => {
        for (let i = 1; i < pts.length; i++) {
            ctx.strokeStyle = col(i);
            ctx.lineWidth = 9 - i * 0.28 + extra;
            ctx.beginPath(); ctx.moveTo(...pts[i - 1]); ctx.lineTo(...pts[i]); ctx.stroke();
        }
    });
}

function drawTorso(ctx, p, breathe) {
    const { hx, hy, sx, sy, r } = p;
    const path = new Path2D();
    path.moveTo(hx - 3, hy - 13);
    path.bezierCurveTo(hx + 9, hy - 16 - breathe, sx - 12, sy - 11 - breathe, sx + 2, sy - 13);
    path.bezierCurveTo(sx + 17, sy - 11, sx + 17, sy + 9, sx + 3, sy + 12);
    path.bezierCurveTo(sx - 10, sy + 14 + breathe, hx + 14, hy + 10 + breathe, hx + 3, hy + 13);
    path.bezierCurveTo(hx - 17, hy + 16, hx - 20, hy - 10, hx - 3, hy - 13);
    ctx.fillStyle = FUR.base; ctx.fill(path);
    ctx.save(); ctx.clip(path);
    const mx = (hx + sx) / 2, my = (hy + sy) / 2, flip = 1 - 2 * r;
    const ang = Math.atan2(sy - hy, sx - hx);
    ctx.translate(mx, my); ctx.rotate(ang);
    ctx.fillStyle = FUR.belly;
    ctx.beginPath(); ctx.ellipse(6, 11 * flip, 24, 8 + r * 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = FUR.patch;
    ctx.beginPath(); ctx.ellipse(-12, -11 * flip, 19, 10, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = FUR.stripe; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(-24 + i * 8, -15 * flip); ctx.quadraticCurveTo(-20 + i * 8, -10 * flip, -23 + i * 8, -4 * flip); ctx.stroke();
    }
    ctx.lineWidth = 0.8; ctx.strokeStyle = "rgba(110,92,80,0.28)"; // tekstur bulu
    for (let i = 0; i < 90; i++) {
        const x = ((i * 37) % 64) - 32, y = ((i * 23) % 30) - 15;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 1.5); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = FUR.line; ctx.lineWidth = 1.2; ctx.stroke(path);
}

function drawHead(ctx, p, t) {
    ctx.save();
    ctx.translate(p.kx, p.ky);
    ctx.rotate(p.kr);
    const twitch = (t % 5.3) < 0.2 ? Math.sin(t * 45) * 2 : 0;
    const flat = vigi.state === "bite" ? 5 : 0;
    const ear = (x, tipX, tipY, col) => {
        ctx.fillStyle = col; ctx.strokeStyle = FUR.line; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x - 7, -8);
        ctx.quadraticCurveTo(tipX - 4, tipY + 6, tipX, tipY);
        ctx.quadraticCurveTo(tipX + 5, tipY + 7, x + 7, -9);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = FUR.skin;
        ctx.beginPath(); ctx.moveTo(x - 3, -10); ctx.lineTo(tipX, tipY + 5); ctx.lineTo(x + 4, -11); ctx.fill();
    };
    ear(8, 13 - flat, -27 + flat, FUR.patch);
    ear(-8, -13 - flat + twitch, -27 + flat, FUR.patch);

    // Bentuk kepala dengan jambul bulu di pipi
    const head = new Path2D();
    head.moveTo(0, -15);
    head.bezierCurveTo(12, -15, 17, -6, 16, 2);
    head.lineTo(19, 7); head.lineTo(13, 8);
    head.bezierCurveTo(9, 15, -7, 16, -12, 9);
    head.lineTo(-19, 8); head.lineTo(-15, 2);
    head.bezierCurveTo(-17, -8, -11, -15, 0, -15);
    ctx.fillStyle = FUR.base; ctx.fill(head);
    ctx.save(); ctx.clip(head);
    ctx.fillStyle = FUR.patch;
    ctx.beginPath(); ctx.moveTo(-20, -18); ctx.lineTo(20, -18); ctx.lineTo(20, 0);
    ctx.quadraticCurveTo(8, -6, 3, -10); ctx.quadraticCurveTo(-4, -2, -20, 0); ctx.fill();
    ctx.strokeStyle = FUR.stripe; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-3, -15); ctx.lineTo(-2, -9); ctx.moveTo(3, -15); ctx.lineTo(3, -10); ctx.moveTo(9, -14); ctx.lineTo(8, -9); ctx.stroke();
    ctx.fillStyle = FUR.belly;
    ctx.beginPath(); ctx.ellipse(4, 8, 10, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = FUR.line; ctx.lineWidth = 1.2; ctx.stroke(head);

    // Mata almond dengan pupil vertikal
    const closed = vigi.state === "sleep" || vigi.state === "petted" || vigi.happyEyesTimer > 0 || vigi.isBlinking;
    const hunting = vigi.state === "chase" || vigi.state === "bite" || vigi.state === "roll";
    [-5.5, 10].forEach(x => {
        ctx.strokeStyle = "#3a2c27"; ctx.lineWidth = 1.3;
        ctx.beginPath();
        if (closed) { ctx.moveTo(x - 4, -1); ctx.quadraticCurveTo(x, 2, x + 4, -1); ctx.stroke(); return; }
        ctx.moveTo(x - 4.5, -0.5); ctx.quadraticCurveTo(x, -5.5, x + 4.5, -1.5); ctx.quadraticCurveTo(x, 3.5, x - 4.5, -0.5);
        ctx.fillStyle = FUR.iris; ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#17110f";
        ctx.beginPath(); ctx.ellipse(x, -1, hunting ? 2.6 : 1.1, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillRect(x - 1.8, -3, 1.4, 1.4);
    });

    // Hidung, mulut, lidah
    ctx.fillStyle = FUR.skin;
    ctx.beginPath(); ctx.moveTo(1.5, 4); ctx.quadraticCurveTo(4, 2.8, 6.5, 4); ctx.lineTo(4, 6.8); ctx.fill();
    const chewing = vigi.state === "eating" ? Math.abs(Math.sin(t * 9)) * 2 : 0;
    ctx.strokeStyle = FUR.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(4, 6.5); ctx.lineTo(4, 8.5);
    ctx.quadraticCurveTo(2, 11 + chewing, -0.5, 9); ctx.moveTo(4, 8.5); ctx.quadraticCurveTo(6, 11 + chewing, 8.5, 9); ctx.stroke();
    if ((vigi.state === "groom" && Math.sin(t * 8) > 0) || (vigi.state === "eating" && (t % 2.6) > 2.25)) {
        ctx.fillStyle = "#e78b95";
        ctx.beginPath(); ctx.ellipse(4, 11.5, 2.2, 3.2, 0, 0, Math.PI * 2); ctx.fill();
    }

    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = -1; i <= 1; i++) {
        ctx.moveTo(-1, 7 + i); ctx.quadraticCurveTo(-13, 5 + i * 4, -24, 7 + i * 7);
        ctx.moveTo(9, 7 + i); ctx.quadraticCurveTo(21, 5 + i * 4, 31, 7 + i * 7);
    }
    ctx.stroke();

    if (vigi.state === "bite" && ball.active && ball.heldByCat) {
        ctx.fillStyle = "#db2777"; ctx.strokeStyle = OUTLINE_COLOR; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(7, 15, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
}

function drawVigi(ctx, t) {
    const dt = rig.t ? Math.max(0, Math.min(0.05, t - rig.t)) : 0.016;
    rig.t = t;
    const moving = vigi.state === "walk" || vigi.state === "go_eat" || (vigi.state === "chase" && Math.abs(ball.x - vigi.x) > 36);
    const moved = rig.x === null ? 0 : Math.min(8, Math.abs(vigi.x - rig.x));
    rig.x = vigi.x;
    rig.idle = (vigi.state === "idle" || vigi.state === "petted") ? rig.idle + dt : 0;
    rig.walk = mix(rig.walk, moving ? 1 : 0, Math.min(1, dt * 9));
    rig.face = mix(rig.face, vigi.facing, Math.min(1, dt * 10));

    const goal = targetPose(t, moving);
    if (!rig.pose) rig.pose = { ...goal };
    const k = 1 - Math.exp(-dt * (vigi.state === "bite" ? 18 : 8));
    for (const key in goal) rig.pose[key] = mix(rig.pose[key], goal[key], k);
    const p = { ...rig.pose };

    // Langkah: kaki menapak tidak meluncur, fase mengikuti jarak tempuh
    const run = vigi.state === "chase";
    const stride = run ? 30 : 18, duty = run ? 0.42 : 0.65;
    rig.phase = (rig.phase + moved / (stride / duty)) % 1;
    const offsets = run ? [0, 0.12, 0.5, 0.62] : [0, 0.5, 0.25, 0.75];
    const home = [-17, -17, 16, 16];
    offsets.forEach((off, i) => {
        const c = (rig.phase + off) % 1;
        let x, y = 0;
        if (c < duty) x = stride * (0.5 - c / duty);
        else {
            const u = (c - duty) / (1 - duty);
            x = stride * (smooth(u) - 0.5);
            y = -Math.sin(u * Math.PI) * (run ? 11 : 6);
        }
        p["f" + i + "x"] = mix(p["f" + i + "x"], home[i] + x, rig.walk);
        p["f" + i + "y"] = mix(p["f" + i + "y"], y, rig.walk);
    });
    const bob = Math.sin(rig.phase * Math.PI * 4) * (run ? 2.5 : 1) * rig.walk;
    p.sy += bob; p.ky += bob * 0.6; p.hy -= bob * 0.7;

    const breathe = Math.sin(t * (vigi.state === "sleep" ? 1.7 : 2.8)) * 0.9;
    const sx = (rig.face < 0 ? -1 : 1) * Math.max(0.3, Math.abs(rig.face));

    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath(); ctx.ellipse(vigi.x, FLOOR_Y + 3, 36, 6, 0, 0, Math.PI * 2); ctx.fill();
    if (cat3d) {
        try {
            render3D(p, t, dt, breathe);
            ctx.restore();
            drawSleepZ(ctx, t);
            return;
        } catch (err) {
            console.warn("3D gagal, memakai 2D:", err);
            cat3d.renderer.domElement.remove();
            cat3d = null;
        }
    }
    ctx.translate(vigi.x, FLOOR_Y + vigi.y);
    ctx.scale(sx, 1);

    const bendH = 1 - 2 * p.r; // arah lutut berbalik saat telentang
    drawLeg(ctx, p.hx + 4, p.hy, p.f1x, p.f1y, -bendH, FUR.shade, true);
    drawLeg(ctx, p.sx + 1, p.sy, p.f3x, p.f3y, bendH, FUR.shade, false);
    drawTail(ctx, p, t);
    drawTorso(ctx, p, breathe);
    drawLeg(ctx, p.hx, p.hy + 2, p.f0x, p.f0y, -bendH, FUR.base, true);
    drawLeg(ctx, p.sx + 5, p.sy + 2, p.f2x, p.f2y, bendH, FUR.base, false);

    // Kalung & lonceng
    const nx = mix(p.sx, p.kx, 0.55), ny = mix(p.sy, p.ky, 0.55);
    ctx.lineCap = "round";
    ctx.strokeStyle = FUR.base; ctx.lineWidth = 17;
    ctx.beginPath(); ctx.moveTo(p.sx + 3, p.sy - 2); ctx.lineTo(p.kx - 3, p.ky + 3); ctx.stroke();
    ctx.strokeStyle = "#ec4899"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(nx - 7, ny + 2); ctx.quadraticCurveTo(nx + 1, ny + 10, nx + 9, ny + 6); ctx.stroke();
    ctx.fillStyle = "#fcd34d"; ctx.beginPath(); ctx.arc(nx + 4, ny + 10, 3.2, 0, Math.PI * 2); ctx.fill();

    drawHead(ctx, p, t);

    ctx.restore();

    drawSleepZ(ctx, t);
}

function drawSleepZ(ctx, t) {
    if (vigi.state === "sleep") {
        const z = (t * 14) % 30;
        ctx.fillStyle = `rgba(196,181,253,${1 - z / 30})`;
        ctx.font = "700 13px Quicksand";
        ctx.fillText("z", vigi.x + vigi.facing * 30, FLOOR_Y - 38 - z);
    }
}

// ==========================================
// UPDATE LOGIKA & ANIMASI TIAP FRAME
// ==========================================
function easeStep(dx, max, dt) {
    const want = Math.min(max, 14 + Math.abs(dx) * 2.2);
    vigi.speed = (vigi.speed || 0) + (want - (vigi.speed || 0)) * Math.min(1, dt * 4);
    return Math.sign(dx) * vigi.speed * dt;
}

function update(dt, t) {
    if (!["walk", "go_eat", "chase"].includes(vigi.state)) vigi.speed = 0;
    vigi.animTime += dt;
    vigi.happyEyesTimer = Math.max(0, vigi.happyEyesTimer - dt);
    vigi.petHandTimer = Math.max(0, vigi.petHandTimer - dt);

    // Kedip mata alami
    vigi.blinkTimer -= dt;
    if (vigi.blinkTimer <= 0) {
        if (!vigi.isBlinking) {
            vigi.isBlinking = true;
            vigi.blinkTimer = 0.14;
        } else {
            vigi.isBlinking = false;
            vigi.blinkTimer = 2.8 + Math.random() * 2.8;
        }
    }

    // Transisi halus pipi merona, miring kepala & squish badan (perbedaan jelas kepala vs leher!)
    let targetBlush = 0.30;
    let targetTilt = 0;
    let targetSquish = 0;

    if (vigi.state === "petted") {
        if (vigi.petZone === "neck") {
            targetBlush = 0.85;
            targetTilt = -0.34 + Math.sin(t * 7) * 0.05; // mendongak manja!
            targetSquish = -0.35; // badan sedikit membusung nyaman
        } else if (vigi.petZone === "head") {
            targetBlush = 0.72;
            targetTilt = 0.06 + Math.sin(t * 8) * 0.07; // agak merunduk nyaman
            targetSquish = 0.8; // badan sedikit merendah saat ditepuk kepala
        } else {
            targetBlush = 0.56;
            targetTilt = Math.sin(t * 5) * 0.05;
            targetSquish = 0.25;
        }
    }

    vigi.blush += (targetBlush - vigi.blush) * Math.min(1, dt * 6);
    vigi.headTilt += (targetTilt - vigi.headTilt) * Math.min(1, dt * 7);
    vigi.bodySquish += (targetSquish - vigi.bodySquish) * Math.min(1, dt * 7);

    // Transisi halus condong badan saat makan
    const targetLean = vigi.state === "eating" ? 1 : 0;
    vigi.bodyLean += (targetLean - vigi.bodyLean) * Math.min(1, dt * 6.5);

    // Animasi pembersihan kotak pasir
    if (litter.cleaning) {
        litter.cleanTimer -= dt;
        litter.scoopPhase += dt;
        vigi.sweepSoundTimer -= dt;
        if (vigi.sweepSoundTimer <= 0) {
            playSound("sweep");
            spawnParticle(litter.x + (Math.random() - 0.5) * 34, FLOOR_Y - 26, "✨");
            vigi.sweepSoundTimer = 0.48;
        }
        litter.level = Math.max(0, litter.level - dt * 45);
        if (litter.cleanTimer <= 0) {
            litter.cleaning = false;
            litter.level = 0;
            playSound("clean");
            spawnParticle(litter.x, FLOOR_Y - 34, "🌟");
            showToast("Kotak pasir sudah bersih & wangi!", "✨");
        }
    }

    // Fisika Bola Benang
    if (ball.active && !ball.heldByCat) {
        ball.vy += 460 * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.rot += ball.vx * 0.04 * dt;

        if (ball.y + ball.r > FLOOR_Y + 2) {
            ball.y = FLOOR_Y + 2 - ball.r;
            ball.vy = -ball.vy * 0.62;
            ball.vx *= 0.9;
            if (Math.abs(ball.vy) > 45) playSound("bounce");
        }
        if (ball.x - ball.r < 14) {
            ball.x = 14 + ball.r;
            ball.vx = Math.abs(ball.vx) * 0.78;
            playSound("bounce");
        } else if (ball.x + ball.r > SW - 14) {
            ball.x = SW - 14 - ball.r;
            ball.vx = -Math.abs(ball.vx) * 0.78;
            playSound("bounce");
        }
    }

    // State Machine Vigi
    vigi.stateTimer -= dt;

    if (vigi.state === "walk") {
        const dx = vigi.targetX - vigi.x;
        if (Math.abs(dx) < 5) {
            vigi.x = vigi.targetX;
            if (lastStats.isSleeping && Math.abs(vigi.x - petBed.x) < 20) {
                setVigiState("sleep", 6);
            } else {
                setVigiState("idle", 1.8 + Math.random() * 2.2);
            }
        } else {
            vigi.facing = dx > 0 ? 1 : -1;
            vigi.x += easeStep(dx, 44, dt);
            vigi.walkPhase += dt * 7.5;
        }
    } else if (vigi.state === "go_eat") {
        const eatSpotX = bowl.x + 42;
        const dx = eatSpotX - vigi.x;
        if (Math.abs(dx) < 6) {
            vigi.x = eatSpotX;
            vigi.facing = -1;
            bowl.isBeingEaten = true;
            setVigiState("eating", 4.2);
        } else {
            vigi.facing = dx > 0 ? 1 : -1;
            vigi.x += easeStep(dx, 76, dt);
            vigi.walkPhase += dt * 10;
        }
    } else if (vigi.state === "eating") {
        vigi.headDrop += (1 - vigi.headDrop) * Math.min(1, dt * 6);
        bowl.fill = Math.max(0.08, bowl.fill - dt * 0.18);
        vigi.munchSoundTimer -= dt;
        if (vigi.munchSoundTimer <= 0) {
            playSound("munch");
            spawnParticle(bowl.x + (Math.random() - 0.5) * 14, FLOOR_Y - 18, "🐟");
            vigi.munchSoundTimer = 0.45;
        }
        if (vigi.stateTimer <= 0) {
            bowl.isBeingEaten = false;
            vigi.headDrop = 0;
            vigi.happyEyesTimer = 2.0;
            playSound("meow");
            spawnParticle(vigi.x, FLOOR_Y - 58, "😋");
            setVigiState("idle", 2.0);
        }
    } else if (vigi.state === "chase") {
        if (!ball.active) {
            chooseNextIdleBehavior();
            return;
        }
        const dx = ball.x - vigi.x;
        if (Math.abs(dx) < 36 && ball.y > FLOOR_Y - 68) {
            vigi.facing = dx >= 0 ? 1 : -1;
            if (Math.random() < 0.5) {
                // Berguling rebah perut ke atas!
                setVigiState("roll", 2.0);
                playSound("meow");
                spawnParticle(vigi.x, FLOOR_Y - 48, "💕");
            } else {
                ball.heldByCat = true;
                setVigiState("bite", 1.5);
                playSound("bite");
                if (navigator.vibrate) navigator.vibrate([25, 30, 25]);
                spawnParticle(vigi.x + vigi.facing * 22, FLOOR_Y - 48, "✨");
            }
        } else {
            vigi.facing = dx > 0 ? 1 : -1;
            vigi.x += easeStep(dx, 125, dt);
            vigi.x = Math.max(40, Math.min(SW - 40, vigi.x));
            vigi.walkPhase += dt * 15;
        }
    } else if (vigi.state === "roll") {
        if (vigi.stateTimer <= 0) {
            ball.heldByCat = true;
            setVigiState("bite", 1.2);
            playSound("bite");
        }
    } else if (vigi.state === "bite") {
        if (vigi.stateTimer <= 0) {
            ball.heldByCat = false;
            ball.x = vigi.x + vigi.facing * 28;
            ball.y = FLOOR_Y - 34;
            ball.vx = vigi.facing * (95 + Math.random() * 80);
            ball.vy = -170 - Math.random() * 70;
            playSound("bounce");
            if (playMode) {
                setVigiState("chase", 6);
            } else {
                chooseNextIdleBehavior();
            }
        }
    } else if (vigi.state === "petted") {
        if (vigi.stateTimer <= 0) {
            chooseNextIdleBehavior();
        }
    } else if (vigi.state === "idle" || vigi.state === "groom" || vigi.state === "sleep") {
        if (vigi.stateTimer <= 0) {
            chooseNextIdleBehavior();
        }
    }
}

function render(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    const t = now / 1000;

    update(dt, t);

    sctx.clearRect(0, 0, SW, SH);

    // Karpet lembut di lantai
    const rugGrad = sctx.createRadialGradient(SW / 2, FLOOR_Y + 4, 15, SW / 2, FLOOR_Y + 4, SW * 0.48);
    rugGrad.addColorStop(0, "rgba(168, 85, 247, 0.22)");
    rugGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
    sctx.fillStyle = rugGrad;
    sctx.beginPath();
    sctx.ellipse(SW / 2, FLOOR_Y + 4, SW * 0.46, 24, 0, 0, Math.PI * 2);
    sctx.fill();

    // Properti belakang (tiang garukan & alas tidur bulat)
    drawScratchingPost(sctx, t);
    drawPetBed(sctx);

    // Mangkuk & kotak pasir
    drawFoodBowl(sctx);
    drawLitterBox(sctx, t);

    if (!ball.heldByCat) drawBall(sctx);
    drawVigi(sctx, t);

    requestAnimationFrame(render);
}

// ==========================================
// SINKRONISASI STATUS KE GOOGLE APPS SCRIPT
// ==========================================
function renderStats(s) {
    lastStats = s;
    document.getElementById("hungerVal").textContent = `${s.hunger}%`;
    document.getElementById("hungerBar").style.width = `${s.hunger}%`;

    document.getElementById("moodVal").textContent = `${s.mood}%`;
    document.getElementById("moodBar").style.width = `${s.mood}%`;

    document.getElementById("energyVal").textContent = `${s.energy}%`;
    document.getElementById("energyBar").style.width = `${s.energy}%`;

    document.getElementById("cleanVal").textContent = `${s.cleanliness}%`;
    document.getElementById("cleanBar").style.width = `${s.cleanliness}%`;

    document.getElementById("speechText").textContent = s.speech || "Meong! Hai Papa & Mama 🐾";
    document.getElementById("lastActorLabel").textContent = `Terakhir dirawat: ${s.lastActor}`;

    if (!bowl.isBeingEaten && vigi.state !== "go_eat") {
        bowl.fill = s.hunger < 25 ? 0 : Math.min(0.65, s.hunger / 150);
    }
    if (!litter.cleaning) {
        litter.level = s.litterLevel || 0;
    }

    const isDirty = s.needsLitterClean || s.litterLevel >= 50;
    document.getElementById("litterDot").classList.toggle("hidden", !isDirty);

    const badge = document.getElementById("statusBadge");
    if (s.isSleeping) {
        badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-indigo-400"></span><span>Tidur Malam (23-06)</span>`;
        if (vigi.state === "idle") setVigiState("sleep", 6);
    } else if (s.litterLevel >= 80) {
        badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-lime-400 animate-ping"></span><span>Pasir Penuh!</span>`;
    } else if (s.hunger <= 25) {
        badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span><span>Lapar Banget</span>`;
    } else {
        badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span><span>Aktif & Sehat</span>`;
    }
}

async function fetchVigiState() {
    try {
        const res = await fetch(`${VIGI_GAS_URL}?action=get&viewer=${encodeURIComponent(currentActor)}`);
        const json = await res.json();
        if (json && json.ok && json.data) {
            renderStats(json.data);
        }
    } catch (err) {
        console.warn("Gagal memuat status Vigi:", err);
        showToast("Gagal menyambung ke rumah Vigi.", "⚠️");
    }
}

async function postAction(action) {
    if (isSyncing) return;
    isSyncing = true;
    try {
        const res = await fetch(VIGI_GAS_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: action, actor: currentActor })
        });
        const json = await res.json();
        if (json && json.ok && json.data) {
            renderStats(json.data);
        } else {
            await fetchVigiState();
        }
    } catch (err) {
        console.warn("Action error:", err);
        showToast("Koneksi terganggu, coba lagi ya.", "⚠️");
    } finally {
        isSyncing = false;
    }
}

// ==========================================
// HANDLER TOMBOL AKSI (Makan, Pasir, Elus, Main)
// ==========================================
const modeBanner = document.getElementById("modeBanner");
const petHint = document.getElementById("petHint");
const playBtn = document.querySelector('[data-action="play"]');

function setPlayMode(enabled) {
    playMode = enabled;
    modeBanner.classList.toggle("hidden", !enabled);
    petHint.classList.toggle("hidden", enabled);
    playBtn.classList.toggle("active-mode", enabled);

    if (enabled) {
        ball.active = true;
        ball.heldByCat = false;
        ball.x = SW / 2;
        ball.y = 70;
        ball.vx = (Math.random() < 0.5 ? -1 : 1) * 110;
        ball.vy = -80;
        setVigiState("chase", 6);
        vigi.playActionSent = false;
        showToast("Ketuk di mana saja untuk lempar bola!", "🧶");
    } else {
        ball.active = false;
        ball.heldByCat = false;
        chooseNextIdleBehavior();
    }
}

document.getElementById("stopPlayBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    setPlayMode(false);
});

document.querySelectorAll(".action-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const action = btn.dataset.action;

        if (action === "feed") {
            setPlayMode(false);
            bowl.fill = 1.0;
            setVigiState("go_eat", 6);
            playSound("meow");
            spawnParticle(bowl.x, FLOOR_Y - 26, "🐟");
            showToast("Vigi berjalan ke mangkuk makan...", "🐟");
            postAction("feed");
        } else if (action === "clean_litter") {
            litter.cleaning = true;
            litter.cleanTimer = 2.4;
            litter.scoopPhase = 0;
            litter.level = Math.max(litter.level, 55);
            vigi.sweepSoundTimer = 0;
            showToast("Membersihkan kotak pasir Vigi...", "🧹");
            postAction("clean_litter");
        } else if (action === "pet") {
            setPlayMode(false);
            vigi.petZone = Math.random() < 0.5 ? "head" : "neck";
            vigi.petHandTimer = 2.4;
            vigi.happyEyesTimer = 2.4;
            setVigiState("petted", 2.4);
            playSound(vigi.petZone === "neck" ? "purr_deep" : "purr");
            if (navigator.vibrate) navigator.vibrate(vigi.petZone === "neck" ? [35, 30, 45] : [20, 25, 20]);
            spawnParticle(vigi.x + vigi.facing * 14, FLOOR_Y - 62, vigi.petZone === "neck" ? "💖" : "💗");
            spawnParticle(vigi.x, FLOOR_Y - 56, "🤍");
            showToast(vigi.petZone === "neck" ? "Vigi mendongak manja dielus dagu!" : "Prrr... nyaman dielus kepala!", "🤍");
            postAction("pet");
        } else if (action === "play") {
            setPlayMode(!playMode);
            if (playMode) {
                postAction("play");
            }
        }
    });
});

// ==========================================
// INTERAKSI LANGSUNG DI PANGGUNG (ELUS KEPALA / LEHER / BADAN & LEMPAR BOLA)
// ==========================================
let lastRubTime = 0;

function getStageCoords(e) {
    const rect = petStage.getBoundingClientRect();
    return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
}

function handlePetTouch(x, y, isDrag = false) {
    const headX = vigi.x + vigi.facing * 18;
    const headTopY = FLOOR_Y - 56;
    const neckY = FLOOR_Y - 26;
    const bodyX = vigi.x;
    const bodyY = FLOOR_Y - 22;

    const distHead = Math.hypot(x - headX, y - headTopY);
    const distNeck = Math.hypot(x - (headX + vigi.facing * 2), y - neckY);
    const distBody = Math.hypot(x - bodyX, y - bodyY);

    if (distHead < 30) {
        // ZONA KEPALA ATAS
        vigi.petZone = "head";
        vigi.petHandTimer = 1.6;
        vigi.happyEyesTimer = 1.7;
        setVigiState("petted", 1.7);
        playSound("purr");
        if (navigator.vibrate) navigator.vibrate(18);
        spawnParticle(x, y - 6, "💗");
        vigi.rubAccum += isDrag ? 2 : 1.5;
    } else if (distNeck < 28) {
        // ZONA LEHER / DAGU (paling manja!)
        vigi.petZone = "neck";
        vigi.petHandTimer = 1.8;
        vigi.happyEyesTimer = 2.0;
        setVigiState("petted", 1.9);
        playSound("purr_deep");
        if (navigator.vibrate) navigator.vibrate([24, 24, 34]);
        spawnParticle(x, y - 4, "💖");
        vigi.rubAccum += isDrag ? 2.2 : 1.8;
    } else if (distBody < 44) {
        // Badan Vigi
        vigi.petZone = "body";
        vigi.petHandTimer = 0;
        vigi.happyEyesTimer = 1.2;
        setVigiState("petted", 1.4);
        playSound(isDrag ? "purr" : "meow");
        if (navigator.vibrate) navigator.vibrate(14);
        spawnParticle(x, y - 4, "🤍");
        vigi.rubAccum += 1;
    } else {
        return false;
    }

    if (vigi.rubAccum >= 6) {
        vigi.rubAccum = 0;
        postAction("pet");
    }
    return true;
}

petStage.addEventListener("pointerdown", (e) => {
    const pos = getStageCoords(e);
    if (playMode) {
        ball.active = true;
        ball.heldByCat = false;
        ball.x = pos.x;
        ball.y = Math.min(pos.y, FLOOR_Y - 18);
        ball.vx = (Math.random() < 0.5 ? -1 : 1) * (100 + Math.random() * 90);
        ball.vy = -190 - Math.random() * 80;
        setVigiState("chase", 6);
        playSound("bounce");
        spawnParticle(pos.x, pos.y, "🧶");
        if (!vigi.playActionSent) {
            vigi.playActionSent = true;
            postAction("play");
        }
        return;
    }
    handlePetTouch(pos.x, pos.y, false);
});

petStage.addEventListener("pointermove", (e) => {
    if (e.buttons !== 1 || playMode) return;
    const now = Date.now();
    if (now - lastRubTime < 210) return;
    const pos = getStageCoords(e);
    if (handlePetTouch(pos.x, pos.y, true)) {
        lastRubTime = now;
    }
});

// Refresh tombol
document.getElementById("refreshBtn").addEventListener("click", () => {
    showToast("Mengecek kabar Vigi...", "🔄");
    fetchVigiState();
});

// ==========================================
// AKTIFKAN ONESIGNAL DI HP INI
// ==========================================
const enablePushBtn = document.getElementById("enablePushBtn");
enablePushBtn.addEventListener("click", async () => {
    const userId = currentActor.toLowerCase();
    try {
        window.OneSignalDeferred = window.OneSignalDeferred || [];
        window.OneSignalDeferred.push(async function(OneSignal) {
            await OneSignal.Notifications.requestPermission();
            await OneSignal.login(userId);
        });
        showToast(`Notif Vigi aktif untuk ${currentActor}!`, "🔔");
        enablePushBtn.innerHTML = `<span>✅</span><span>Notif aktif (${currentActor})</span>`;
    } catch (err) {
        showToast("Gagal mengaktifkan notifikasi.", "⚠️");
    }
});

// ==========================================
// BACKGROUND GALAKSI
// ==========================================
const gCanvas = document.getElementById("galaxyCanvas");
const gctx = gCanvas.getContext("2d");
let gw, gh, stars = [];
function resizeGalaxy() {
    gw = gCanvas.width = window.innerWidth;
    gh = gCanvas.height = window.innerHeight;
    stars = Array.from({ length: Math.floor((gw * gh) / 5500) }, () => ({
        x: Math.random() * gw,
        y: Math.random() * gh,
        r: Math.random() * 1.4 + 0.3,
        a: Math.random(),
        s: (Math.random() * 0.012 + 0.003) * (Math.random() < 0.5 ? 1 : -1)
    }));
}
function drawStars() {
    gctx.clearRect(0, 0, gw, gh);
    for (const s of stars) {
        s.a += s.s;
        if (s.a <= 0.15 || s.a >= 1) s.s = -s.s;
        gctx.beginPath();
        gctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        gctx.fillStyle = "#e0e7ff";
        gctx.globalAlpha = Math.max(0.15, Math.min(1, s.a));
        gctx.fill();
    }
    gctx.globalAlpha = 1;
    requestAnimationFrame(drawStars);
}

window.addEventListener("resize", () => {
    resizeGalaxy();
    resizeStage();
});

resizeGalaxy();
resizeStage();
drawStars();
requestAnimationFrame(render);
fetchVigiState();
