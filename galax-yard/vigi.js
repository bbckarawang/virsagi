/**
 * VirSagi - Vigi Virtual Pet Interactive Engine (Modular)
 * Fitur:
 * - Gerak bebas alami (roaming AI, langkah kaki, ekor menyatu di belakang tubuh)
 * - Makan (jalan ke mangkuk -> menunduk mengunyah -> makanan berkurang bertahap)
 * - Pasir (pasir menumpuk & kotoran jelas + asap bau -> animasi sekop bersih-bersih)
 * - Elus (di mana saja, dengan zona favorit kepala & leher: miring manja, pipi merona)
 * - Main (bola benang interaktif bisa dilempar -> Vigi lari mengejar, berguling & menggigit)
 * - Web Audio API & Haptic Feedback + Sinkronisasi Google Apps Script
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
    } else if (type === "purr") {
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(28, now);
        lfo.frequency.setValueAtTime(24, now);
        lfoGain.gain.setValueAtTime(0.035, now);
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.43);
        lfo.stop(now + 0.43);
    } else if (type === "munch") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(210 + Math.random() * 80, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.07);
        gain.gain.setValueAtTime(0.045, now);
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

    // Pastikan posisi benda selalu pas
    bowl.x = 46;
    litter.x = SW - 50;
    vigi.x = Math.min(Math.max(vigi.x, 78), SW - 84);
}

// Objek Mangkuk Makan
const bowl = {
    x: 46,
    fill: 0.75, // 0..1
    isBeingEaten: false
};

// Objek Kotak Pasir
const litter = {
    x: 270,
    level: 0, // 0..100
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
    heldByCat: false,
    holdTimer: 0
};

// State Machine Kucing Vigi
const vigi = {
    x: 160,
    y: 0,
    facing: 1, // 1 = kanan, -1 = kiri
    state: "idle", // idle | walk | go_eat | eating | groom | sleep | petted | chase | roll | bite
    targetX: 160,
    stateTimer: 2.5,
    animTime: 0,
    walkPhase: 0,
    headTilt: 0,
    headDrop: 0,
    rollAngle: 0,
    blush: 0.35,
    blinkTimer: 3.2,
    isBlinking: false,
    happyEyesTimer: 0,
    favoritePetting: false,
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
    if (newState !== "roll") vigi.rollAngle = 0;
    if (newState !== "eating") vigi.headDrop = 0;
}

function chooseNextIdleBehavior() {
    if (lastStats.isSleeping) {
        setVigiState("sleep", 6);
        return;
    }
    if (playMode && ball.active) {
        setVigiState("chase", 6);
        return;
    }

    const r = Math.random();
    if (r < 0.45) {
        // Jalan santai ke posisi acak di ruangan
        const margin = 84;
        vigi.targetX = margin + Math.random() * Math.max(40, SW - margin * 2);
        setVigiState("walk", 5);
    } else if (r < 0.72) {
        setVigiState("idle", 2.2 + Math.random() * 2.5);
    } else if (r < 0.88) {
        setVigiState("groom", 2.6 + Math.random() * 1.4);
    } else {
        // Kadang menoleh ke arah berlawanan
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

// Gambar Mangkuk Makan
function drawFoodBowl(ctx) {
    const bx = bowl.x;
    const by = FLOOR_Y - 12;

    ctx.save();
    // Bayangan
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(bx, by + 16, 26, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Makanan (kibble / ikan mini bertumpuk sesuai bowl.fill)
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
    ctx.beginPath();
    ctx.moveTo(bx - 21, by + 2);
    ctx.lineTo(bx - 16, by + 16);
    ctx.quadraticCurveTo(bx, by + 21, bx + 16, by + 16);
    ctx.lineTo(bx + 21, by + 2);
    ctx.closePath();
    ctx.fill();

    // Bibir mangkuk
    ctx.strokeStyle = "#fbcfe8";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(bx, by + 2, 21, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Ikon tulang ikan kecil di depan mangkuk
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.beginPath();
    ctx.ellipse(bx, by + 10, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

// Gambar Kotak Pasir (dengan tumpukan & kotoran jelas + efek bau + sekop saat dibersihkan)
function drawLitterBox(ctx, t) {
    const lx = litter.x;
    const ly = FLOOR_Y - 12;
    const dirtyRatio = Math.max(0, Math.min(1, litter.level / 100));

    ctx.save();
    // Bayangan
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(lx, ly + 17, 34, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Isi pasir bagian dalam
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

    // Kotoran yang jelas terlihat bila kotor/penuh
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

        // Efek asap bau hijau bergelombang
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

    // Dinding depan kotak pasir
    ctx.fillStyle = "#6366f1";
    drawRoundedRect(ctx, lx - 29, ly + 1, 58, 17, 5);
    ctx.fill();

    // Bibit/pinggiran kotak pasir
    ctx.fillStyle = "#a5b4fc";
    drawRoundedRect(ctx, lx - 31, ly - 2, 62, 6, 3);
    ctx.fill();

    // Animasi sekop saat membersihkan
    if (litter.cleaning) {
        const swing = Math.sin(litter.scoopPhase * 8) * 14;
        ctx.save();
        ctx.translate(lx + swing, ly - 18);
        ctx.rotate(Math.sin(litter.scoopPhase * 8) * 0.35);
        // Gagang sekop
        ctx.strokeStyle = "#f9a8d4";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(0, 6);
        ctx.stroke();
        // Kepala sekop
        ctx.fillStyle = "#f472b6";
        drawRoundedRect(ctx, -9, 5, 18, 11, 3);
        ctx.fill();
        ctx.restore();
    }

    ctx.restore();
}

// Gambar Bola Benang Mainan
function drawBall(ctx) {
    if (!ball.active) return;
    ctx.save();
    // Bayangan
    const groundDist = Math.max(0, FLOOR_Y - ball.y);
    const shadowScale = Math.max(0.35, 1 - groundDist / 160);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(ball.x, FLOOR_Y + 4, ball.r * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.rot);

    // Lingkaran bola benang
    const grad = ctx.createRadialGradient(-3, -3, 2, 0, 0, ball.r);
    grad.addColorStop(0, "#f9a8d4");
    grad.addColorStop(1, "#db2777");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
    ctx.fill();

    // Guratan benang
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, ball.r * 0.72, -0.4, 2.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, ball.r * 0.48, 1.5, 4.4);
    ctx.stroke();

    // Ekor tali kecil
    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ball.r - 2, 2);
    ctx.quadraticCurveTo(ball.r + 8, 8, ball.r + 12, 2);
    ctx.stroke();

    ctx.restore();
}

// Gambar Kucing Vigi (Ekor terpasang di belakang badan, kaki melangkah, kepala bisa menunduk/miring)
function drawVigi(ctx, t) {
    const cx = vigi.x;
    const cy = FLOOR_Y + vigi.y;

    ctx.save();
    // Bayangan di lantai
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(cx, FLOOR_Y + 4, 34, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, cy);

    // Animasi berguling saat main
    if (vigi.state === "roll") {
        ctx.translate(0, -28);
        ctx.rotate(vigi.rollAngle);
        ctx.translate(0, 28);
    }

    // Balik horizontal sesuai arah hadap
    ctx.scale(vigi.facing, 1);

    const breathe = Math.sin(t * 3.1) * 1.6;
    const walkSin = vigi.state === "walk" || vigi.state === "go_eat" || vigi.state === "chase"
        ? Math.sin(vigi.walkPhase)
        : 0;
    const isMoving = vigi.state === "walk" || vigi.state === "go_eat" || vigi.state === "chase";

    // =====================================
    // 1. EKOR (Layer paling belakang, pangkal MENYATU di punggung/pantat x:-18, y:-18)
    // =====================================
    ctx.save();
    const tailWag = Math.sin(t * (vigi.state === "chase" || vigi.state === "petted" ? 7 : 3)) * 12;
    ctx.translate(-19, -19); // Anchor tepat di dalam pinggul
    ctx.rotate((-12 + tailWag) * Math.PI / 180);

    // Outline ekor putih
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 11.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-18, -6, -24, -26, -12, -40);
    ctx.stroke();

    // Corak belang ungu lembut
    ctx.strokeStyle = "#a78bfa";
    ctx.lineWidth = 11.5;
    ctx.setLineDash([8, 12]);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-18, -6, -24, -26, -12, -40);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // =====================================
    // 2. KAKI BELAKANG (di belakang tubuh)
    // =====================================
    ctx.fillStyle = "#e2e8f0";
    // Belakang kiri
    ctx.save();
    ctx.translate(-14, -13);
    ctx.rotate(walkSin * 0.45);
    drawRoundedRect(ctx, -6, 0, 12, 16, 6);
    ctx.fill();
    ctx.restore();

    // Depan kiri
    ctx.save();
    ctx.translate(14, -13);
    ctx.rotate(-walkSin * 0.45);
    drawRoundedRect(ctx, -6, 0, 12, 16, 6);
    ctx.fill();
    ctx.restore();

    // =====================================
    // 3. BADAN UTAMA
    // =====================================
    ctx.save();
    ctx.translate(0, -24 + breathe * 0.6);

    // Bentuk badan gemuk lucu
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.ellipse(0, 0, 29, 21 + (isMoving ? 0 : 1.5), 0, 0, Math.PI * 2);
    ctx.fill();

    // Bercak ungu lembut di punggung
    ctx.fillStyle = "rgba(196, 181, 253, 0.58)";
    ctx.beginPath();
    ctx.ellipse(-9, -6, 14, 11, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Perut lembut
    ctx.fillStyle = "rgba(252, 231, 243, 0.65)";
    ctx.beginPath();
    ctx.ellipse(6, 7, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // =====================================
    // 4. KAKI DEPAN (terlihat melangkah / menjilat saat groom)
    // =====================================
    ctx.fillStyle = "#f8fafc";
    // Belakang kanan
    ctx.save();
    ctx.translate(-10, -13);
    ctx.rotate(-walkSin * 0.45);
    drawRoundedRect(ctx, -6, 0, 12, 16, 6);
    ctx.fill();
    ctx.restore();

    // Depan kanan
    ctx.save();
    if (vigi.state === "groom") {
        ctx.translate(18, -22);
        ctx.rotate(-0.9 + Math.sin(t * 7) * 0.2);
    } else {
        ctx.translate(18, -13);
        ctx.rotate(walkSin * 0.45);
    }
    drawRoundedRect(ctx, -6, 0, 12, 16, 6);
    ctx.fill();
    ctx.restore();

    // =====================================
    // 5. KALUNG & LONCENG VIRSAGI
    // =====================================
    const headBaseX = 18;
    const headBaseY = -43 + breathe * 0.8 + vigi.headDrop * 22;

    ctx.strokeStyle = "#ec4899";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(headBaseX - 15, headBaseY + 18);
    ctx.quadraticCurveTo(headBaseX - 2, headBaseY + 25, headBaseX + 12, headBaseY + 18);
    ctx.stroke();

    ctx.fillStyle = "#fcd34d";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(headBaseX + 6, headBaseY + 22, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // =====================================
    // 6. KEPALA (bisa menunduk saat makan, miring manja saat dielus)
    // =====================================
    ctx.save();
    ctx.translate(headBaseX, headBaseY);
    const eatBob = vigi.state === "eating" ? Math.sin(t * 14) * 0.08 + 0.42 : 0;
    const biteShake = vigi.state === "bite" ? Math.sin(t * 28) * 0.14 : 0;
    ctx.rotate(vigi.headTilt + eatBob + biteShake);

    // Telinga Belakang
    ctx.fillStyle = "#c4b5fd";
    ctx.beginPath();
    ctx.moveTo(2, -16);
    ctx.lineTo(13, -38);
    ctx.lineTo(20, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f9a8d4";
    ctx.beginPath();
    ctx.moveTo(6, -18);
    ctx.lineTo(12, -32);
    ctx.lineTo(17, -17);
    ctx.closePath();
    ctx.fill();

    // Telinga Depan
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(-18, -14);
    ctx.lineTo(-14, -38);
    ctx.lineTo(2, -18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f9a8d4";
    ctx.beginPath();
    ctx.moveTo(-14, -17);
    ctx.lineTo(-12, -31);
    ctx.lineTo(-2, -19);
    ctx.closePath();
    ctx.fill();

    // Bentuk Kepala
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bercak ungu lembut di dahi
    ctx.fillStyle = "rgba(196, 181, 253, 0.55)";
    ctx.beginPath();
    ctx.ellipse(10, -11, 13, 10, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Mata
    const showHappy = vigi.state === "petted" || vigi.state === "eating" || vigi.happyEyesTimer > 0;
    const showSleep = vigi.state === "sleep";

    if (showHappy) {
        ctx.strokeStyle = "#1e1b4b";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(-6, 0, 4.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(13, 0, 4.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
    } else if (showSleep || vigi.isBlinking) {
        ctx.strokeStyle = "#1e1b4b";
        ctx.lineWidth = 2.3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-10, 1);
        ctx.lineTo(-2, 1);
        ctx.moveTo(9, 1);
        ctx.lineTo(17, 1);
        ctx.stroke();
    } else {
        // Mata Normal Berkilau
        ctx.fillStyle = "#1e1b4b";
        ctx.beginPath();
        ctx.ellipse(-6, -1, 4.2, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(13, -1, 4.2, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-7.2, -3, 1.6, 0, Math.PI * 2);
        ctx.arc(11.8, -3, 1.6, 0, Math.PI * 2);
        ctx.fill();
    }

    // Pipi merona (lebih merona saat dielus di kepala/leher!)
    ctx.fillStyle = `rgba(244, 114, 182, ${vigi.blush})`;
    ctx.beginPath();
    ctx.ellipse(-13, 6, 4.8, 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(19, 6, 4.8, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hidung
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.moveTo(2, 4);
    ctx.lineTo(7, 4);
    ctx.lineTo(4.5, 7);
    ctx.closePath();
    ctx.fill();

    // Mulut
    const isSad = lastStats.hunger <= 30 || lastStats.mood <= 40 || lastStats.litterLevel >= 80;
    ctx.strokeStyle = "#312e81";
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (isSad && !showHappy) {
        ctx.moveTo(-1, 11);
        ctx.quadraticCurveTo(4.5, 7, 10, 11);
    } else if (vigi.state === "eating") {
        const chew = Math.abs(Math.sin(t * 14)) * 3.5;
        ctx.ellipse(4.5, 9.5, 3, 1.5 + chew, 0, 0, Math.PI * 2);
    } else {
        ctx.moveTo(-1, 9);
        ctx.quadraticCurveTo(2, 12, 4.5, 7.5);
        ctx.quadraticCurveTo(7, 12, 10, 9);
    }
    ctx.stroke();

    // Kumis
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-14, 4);
    ctx.lineTo(-24, 3);
    ctx.moveTo(-14, 8);
    ctx.lineTo(-24, 9);
    ctx.moveTo(20, 4);
    ctx.lineTo(30, 3);
    ctx.moveTo(20, 8);
    ctx.lineTo(30, 9);
    ctx.stroke();

    // Bola digigit di mulut saat state "bite"
    if (vigi.state === "bite" && ball.active && ball.heldByCat) {
        ctx.fillStyle = "#db2777";
        ctx.beginPath();
        ctx.arc(10, 11, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(10, 11, 6, 0, 2.2);
        ctx.stroke();
    }

    ctx.restore(); // selesai kepala

    // Efek Zzz saat tidur malam
    if (showSleep) {
        ctx.save();
        ctx.scale(vigi.facing, 1); // supaya huruf Z tidak terbalik
        const zOff = (t * 18) % 30;
        ctx.fillStyle = `rgba(196, 181, 253, ${1 - zOff / 30})`;
        ctx.font = "700 13px Quicksand";
        ctx.fillText("Z", (vigi.facing === 1 ? 30 : -40), -58 - zOff);
        ctx.fillStyle = `rgba(249, 168, 212, ${1 - ((zOff + 14) % 30) / 30})`;
        ctx.font = "700 10px Quicksand";
        ctx.fillText("z", (vigi.facing === 1 ? 42 : -52), -50 - ((zOff + 14) % 30));
        ctx.restore();
    }

    ctx.restore();
}

// ==========================================
// UPDATE LOGIKA & ANIMASI TIAP FRAME
// ==========================================
function update(dt, t) {
    vigi.animTime += dt;
    vigi.happyEyesTimer = Math.max(0, vigi.happyEyesTimer - dt);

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

    // Pemulihan pipi merona & miring kepala
    const targetBlush = (vigi.state === "petted" && vigi.favoritePetting) ? 0.78 : (vigi.state === "petted" ? 0.58 : 0.32);
    vigi.blush += (targetBlush - vigi.blush) * Math.min(1, dt * 6);
    const targetTilt = vigi.state === "petted"
        ? (vigi.favoritePetting ? -0.18 + Math.sin(t * 7) * 0.06 : Math.sin(t * 5) * 0.06)
        : 0;
    vigi.headTilt += (targetTilt - vigi.headTilt) * Math.min(1, dt * 7);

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
        ball.vy += 460 * dt; // gravitasi
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.rot += ball.vx * 0.04 * dt;

        // Pantulan lantai
        if (ball.y + ball.r > FLOOR_Y + 2) {
            ball.y = FLOOR_Y + 2 - ball.r;
            ball.vy = -ball.vy * 0.62;
            ball.vx *= 0.9;
            if (Math.abs(ball.vy) > 45) playSound("bounce");
        }
        // Pantulan dinding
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
            setVigiState("idle", 1.8 + Math.random() * 2.2);
        } else {
            vigi.facing = dx > 0 ? 1 : -1;
            vigi.x += Math.sign(dx) * 44 * dt;
            vigi.walkPhase += dt * 7.5;
        }
    } else if (vigi.state === "go_eat") {
        const eatSpotX = bowl.x + 38;
        const dx = eatSpotX - vigi.x;
        if (Math.abs(dx) < 6) {
            vigi.x = eatSpotX;
            vigi.facing = -1; // menghadap mangkuk kiri
            bowl.isBeingEaten = true;
            setVigiState("eating", 4.0);
        } else {
            vigi.facing = dx > 0 ? 1 : -1;
            vigi.x += Math.sign(dx) * 76 * dt;
            vigi.walkPhase += dt * 10;
        }
    } else if (vigi.state === "eating") {
        vigi.headDrop += (1 - vigi.headDrop) * Math.min(1, dt * 8);
        bowl.fill = Math.max(0.08, bowl.fill - dt * 0.19);
        vigi.munchSoundTimer -= dt;
        if (vigi.munchSoundTimer <= 0) {
            playSound("munch");
            spawnParticle(bowl.x + (Math.random() - 0.5) * 14, FLOOR_Y - 18, "🐟");
            vigi.munchSoundTimer = 0.42;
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
        if (Math.abs(dx) < 34 && ball.y > FLOOR_Y - 68) {
            vigi.facing = dx >= 0 ? 1 : -1;
            if (Math.random() < 0.45) {
                // Berguling lucu dulu!
                setVigiState("roll", 0.9);
                playSound("meow");
            } else {
                // Langsung gigit & guncang bola
                ball.heldByCat = true;
                setVigiState("bite", 1.6);
                playSound("bite");
                if (navigator.vibrate) navigator.vibrate([25, 30, 25]);
                spawnParticle(vigi.x + vigi.facing * 22, FLOOR_Y - 48, "✨");
            }
        } else {
            vigi.facing = dx > 0 ? 1 : -1;
            vigi.x += Math.sign(dx) * 125 * dt;
            vigi.x = Math.max(40, Math.min(SW - 40, vigi.x));
            vigi.walkPhase += dt * 15;
        }
    } else if (vigi.state === "roll") {
        vigi.rollAngle += dt * Math.PI * 2.2 * vigi.facing;
        if (vigi.stateTimer <= 0) {
            vigi.rollAngle = 0;
            ball.heldByCat = true;
            setVigiState("bite", 1.4);
            playSound("bite");
        }
    } else if (vigi.state === "bite") {
        if (vigi.stateTimer <= 0) {
            // Lepas & lempar bola sedikit biar seru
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
            vigi.favoritePetting = false;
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
    const rugGrad = sctx.createRadialGradient(SW / 2, FLOOR_Y + 4, 15, SW / 2, FLOOR_Y + 4, SW * 0.45);
    rugGrad.addColorStop(0, "rgba(168, 85, 247, 0.22)");
    rugGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
    sctx.fillStyle = rugGrad;
    sctx.beginPath();
    sctx.ellipse(SW / 2, FLOOR_Y + 4, SW * 0.44, 22, 0, 0, Math.PI * 2);
    sctx.fill();

    // Gambar benda & Vigi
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

    // Sinkronkan visual mangkuk & pasir (kecuali sedang animasi aktif)
    if (!bowl.isBeingEaten && vigi.state !== "go_eat") {
        bowl.fill = s.hunger < 25 ? 0 : Math.min(0.65, s.hunger / 150);
    }
    if (!litter.cleaning) {
        litter.level = s.litterLevel || 0;
    }

    const isDirty = s.needsLitterClean || s.litterLevel >= 50;
    document.getElementById("litterDot").classList.toggle("hidden", !isDirty);

    // Status Badge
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
            vigi.favoritePetting = true;
            vigi.happyEyesTimer = 2.4;
            setVigiState("petted", 2.4);
            playSound("purr");
            if (navigator.vibrate) navigator.vibrate([25, 35, 25]);
            spawnParticle(vigi.x + vigi.facing * 14, FLOOR_Y - 62, "💗");
            spawnParticle(vigi.x, FLOOR_Y - 56, "🤍");
            showToast("Prrr... Vigi suka banget dielus!", "🤍");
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
// INTERAKSI LANGSUNG DI PANGGUNG (ELUS & LEMPAR BOLA)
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
    const headY = FLOOR_Y - 43;
    const bodyX = vigi.x;
    const bodyY = FLOOR_Y - 24;

    const distHead = Math.hypot(x - headX, y - headY);
    const distBody = Math.hypot(x - bodyX, y - bodyY);

    if (distHead < 34) {
        // ZONA FAVORIT: KEPALA & LEHER
        vigi.favoritePetting = true;
        vigi.happyEyesTimer = 1.6;
        setVigiState("petted", 1.8);
        playSound("purr");
        if (navigator.vibrate) navigator.vibrate(22);
        spawnParticle(x, y - 6, Math.random() < 0.5 ? "💗" : "💖");
        vigi.rubAccum += isDrag ? 2 : 1.5;
    } else if (distBody < 44) {
        // Badan Vigi
        vigi.favoritePetting = false;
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
        // Lempar bola benang ke lokasi sentuhan!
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
