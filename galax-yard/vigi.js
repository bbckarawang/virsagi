/**
 * VirSagi - Vigi Virtual Pet Interactive Engine
 * Pembaruan Bahasa Tubuh Kucing Natural:
 * - Tanpa ikon tangan: mengandalkan ekspresi murni Vigi & efek gelombang dengkuran (purr waves)
 * - Transisi berguling bertahap: rebah samping -> telentang manja (kepala tidak terbalik!) -> bangun
 * - Langkah kaki dihitung dari jarak tempuh aktual (tidak meluncur)
 * - Bahasa kucing: Friendly (ekor tegak melengkung), Sit (duduk manis), Focus/Hunting (mengendap + goyang pantat),
 *   Let's Play (satu kaki depan terangkat), Worried/Loaf (badan terlipat saat lapar), Irritated (ekor kibas cepat saat pasir kotor)
 * - Telinga berkedut acak, makan sambil mengunyah, menjilat kaki (grooming), dan tidur melingkar di atas alas bulat
 * - Pembersihan otomatis tanda bintang (*) pada balon dialog Gemini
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

    bowl.x = 50;
    litter.x = SW - 50;
    scratchPost.x = Math.round(SW * 0.23);
    petBed.x = Math.round(SW * 0.72);
    vigi.x = Math.min(Math.max(vigi.x, 76), SW - 76);
}

// Objek Properti Ruangan
const scratchPost = { x: 76 };
const petBed = { x: 230 };

const bowl = {
    x: 50,
    fill: 0.75,
    isBeingEaten: false
};

const litter = {
    x: 270,
    level: 0,
    cleaning: false,
    cleanTimer: 0,
    scoopPhase: 0
};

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
// state: idle | sit | loaf | walk | go_eat | eating | groom | sleep | petted | focus | hunt | playful | roll | bite
const vigi = {
    x: 160,
    y: 0,
    facing: 1,
    state: "sit",
    petZone: "none", // "head" | "neck" | "body" | "none"
    targetX: 160,
    stateTimer: 2.8,
    stateDuration: 2.8,
    animTime: 0,
    walkPhase: 0,
    headTilt: 0,
    headDrop: 0,
    bodyLean: 0,
    bodySquish: 0,
    earFlatten: 0,
    earTwitchTimer: 2.2,
    earTwitchAmt: 0,
    earTwitchSide: 1,
    blush: 0.30,
    blinkTimer: 3.0,
    isBlinking: false,
    slowBlinkTimer: 0,
    happyEyesTimer: 0,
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
    vigi.stateDuration = duration;
    if (newState !== "eating") {
        vigi.headDrop = 0;
        vigi.bodyLean = 0;
    }
    if (newState !== "petted") {
        vigi.petZone = "none";
    }
}

function getCatMood() {
    if (lastStats.isSleeping) return "sleepy";
    if (lastStats.litterLevel >= 70 || lastStats.needsLitterClean) return "irritated";
    if (lastStats.hunger <= 30) return "worried";
    if (lastStats.mood >= 75) return "friendly";
    return "neutral";
}

function chooseNextIdleBehavior() {
    if (lastStats.isSleeping) {
        if (Math.abs(vigi.x - petBed.x) > 18) {
            vigi.targetX = petBed.x;
            setVigiState("walk", 5.0);
        } else {
            vigi.x = petBed.x;
            setVigiState("sleep", 8.0);
        }
        return;
    }
    if (playMode && ball.active) {
        setVigiState("focus", 0.75);
        return;
    }

    const moodType = getCatMood();
    const r = Math.random();

    if (moodType === "worried") {
        // Lapar: cenderung melipat badan (loaf) di dekat mangkuk
        if (r < 0.4 && Math.abs(vigi.x - (bowl.x + 48)) > 20) {
            vigi.targetX = bowl.x + 48;
            setVigiState("walk", 5);
        } else {
            setVigiState("loaf", 3.5 + Math.random() * 2);
        }
        return;
    }

    if (moodType === "irritated") {
        // Pasir kotor: gelisah, lebih sering duduk/jalan sambil ekor mengibas cepat
        if (r < 0.5) {
            const margin = 82;
            vigi.targetX = margin + Math.random() * Math.max(40, SW - margin * 2);
            setVigiState("walk", 4.5);
        } else {
            setVigiState("sit", 2.2 + Math.random() * 1.5);
        }
        return;
    }

    if (r < 0.28) {
        const margin = 82;
        vigi.targetX = margin + Math.random() * Math.max(40, SW - margin * 2);
        setVigiState("walk", 5);
    } else if (r < 0.48) {
        setVigiState("sit", 2.8 + Math.random() * 2.2);
    } else if (r < 0.64) {
        setVigiState("groom", 2.6 + Math.random() * 1.4);
    } else if (r < 0.78 && moodType === "friendly") {
        setVigiState("playful", 2.2 + Math.random() * 1.0);
    } else if (r < 0.89 && moodType === "friendly") {
        setVigiState("roll", 3.4);
    } else {
        setVigiState("idle", 2.2 + Math.random() * 1.8);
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
// PROPERTI RUANGAN: TIANG GARUKAN
// ==========================================
function drawScratchingPost(ctx, t) {
    const sx = scratchPost.x;
    const baseY = FLOOR_Y - 18;

    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 6, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#5b4f78";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 2, 24, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#d6c3a5";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, sx - 6, baseY - 56, 12, 58, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(120, 92, 62, 0.5)";
    ctx.lineWidth = 1.4;
    for (let y = baseY - 48; y < baseY - 2; y += 7) {
        ctx.beginPath();
        ctx.moveTo(sx - 5.5, y);
        ctx.lineTo(sx + 5.5, y + 2);
        ctx.stroke();
    }

    ctx.fillStyle = "#6d5d91";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, baseY - 56, 17, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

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
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath();
    ctx.ellipse(bx, by + 11, 39, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#c4b5fd";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(bx, by + 3, 37, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fef3c7";
    ctx.strokeStyle = "rgba(180, 140, 100, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(bx, by + 3, 28, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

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

    ctx.strokeStyle = "#fbcfe8";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(bx, by + 2, 21, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();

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

    ctx.fillStyle = dirtyRatio >= 0.5 ? "#d6d3d1" : "#e2e8f0";
    ctx.beginPath();
    ctx.ellipse(lx, ly + 1, 27, 6, 0, 0, Math.PI * 2);
    ctx.fill();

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
// HELPER: GAMBAR KEPALA VIGI (REUSABLE AGAR KONSISTEN & TIDAK TERBALIK)
// ==========================================
function drawVigiHead(ctx, t, opts = {}) {
    const {
        tilt = 0,
        earFlat = 0,
        showHappy = false,
        showSleep = false,
        showChew = false,
        isSad = false,
        holdBall = false
    } = opts;

    ctx.save();
    ctx.rotate(tilt);

    const twitchLeft = vigi.earTwitchSide < 0 ? vigi.earTwitchAmt : 0;
    const twitchRight = vigi.earTwitchSide > 0 ? vigi.earTwitchAmt : 0;

    // Telinga Belakang
    ctx.save();
    ctx.translate(10, -16);
    ctx.rotate(earFlat * 0.35 + twitchRight * 0.28);
    ctx.fillStyle = "#c4b5fd";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.1;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(3, -22);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f9a8d4";
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(2, -15);
    ctx.lineTo(7, 1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Telinga Depan
    ctx.save();
    ctx.translate(-9, -16);
    ctx.rotate(-earFlat * 0.35 + twitchLeft * 0.28);
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.1;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-9, 3);
    ctx.lineTo(-5, -22);
    ctx.lineTo(10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f9a8d4";
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(-3, -14);
    ctx.lineTo(6, -1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Bentuk Kepala
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bercak ungu lembut di dahi
    ctx.fillStyle = "rgba(196, 181, 253, 0.55)";
    ctx.beginPath();
    ctx.ellipse(10, -11, 13, 10, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Mata
    const slowBlinkClosed = vigi.slowBlinkTimer > 0;
    if (showHappy) {
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.lineWidth = 2.7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(-6, 0, 4.6, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(13, 0, 4.6, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
    } else if (showSleep || vigi.isBlinking || slowBlinkClosed) {
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.lineWidth = 2.3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-10, 1);
        ctx.quadraticCurveTo(-6, 3.2, -2, 1);
        ctx.moveTo(9, 1);
        ctx.quadraticCurveTo(13, 3.2, 17, 1);
        ctx.stroke();
    } else {
        ctx.fillStyle = OUTLINE_COLOR;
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

    // Pipi merona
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
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (isSad && !showHappy) {
        ctx.moveTo(-1, 11);
        ctx.quadraticCurveTo(4.5, 7, 10, 11);
    } else if (showChew) {
        const chew = Math.abs(Math.sin(t * 11)) * 3.2;
        ctx.ellipse(4.5, 9.5, 3, 1.4 + chew, 0, 0, Math.PI * 2);
    } else {
        ctx.moveTo(-1, 9);
        ctx.quadraticCurveTo(2, 12, 4.5, 7.5);
        ctx.quadraticCurveTo(7, 12, 10, 9);
    }
    ctx.stroke();

    // Kumis
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.3;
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

    // Bola digigit di mulut
    if (holdBall) {
        ctx.fillStyle = "#db2777";
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(10, 11, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(10, 11, 6, 0, 2.2);
        ctx.stroke();
    }

    ctx.restore();
}

// ==========================================
// POSE KHUSUS 1: TIDUR MELINGKAR DI ALAS BULAT
// ==========================================
function drawVigiCurledSleep(ctx, t) {
    const cx = vigi.x;
    const cy = FLOOR_Y - 11;
    const breathe = Math.sin(t * 2.1) * 1.4;

    ctx.save();
    ctx.translate(cx, cy);

    // Badan melingkar nyaman
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30 + breathe * 0.5, 16 + breathe * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bercak ungu lembut di punggung
    ctx.fillStyle = "rgba(196, 181, 253, 0.58)";
    ctx.beginPath();
    ctx.ellipse(-6, -4, 15, 9, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Ekor melingkar memeluk tubuh
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-24, 4);
    ctx.quadraticCurveTo(-8, 18, 18, 10);
    ctx.stroke();
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = "#a78bfa";
    ctx.setLineDash([7, 10]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Kepala bersandar manis di atas kaki depan (posisi normal, tidak terbalik)
    ctx.save();
    ctx.translate(15, -5 + breathe * 0.35);
    ctx.scale(0.86, 0.86);
    drawVigiHead(ctx, t, {
        tilt: 0.14,
        earFlat: 0.35,
        showSleep: true
    });
    ctx.restore();

    // Zzz lembut mengapung
    const zOff = (t * 16) % 28;
    ctx.fillStyle = `rgba(196, 181, 253, ${1 - zOff / 28})`;
    ctx.font = "700 13px Quicksand";
    ctx.fillText("Z", 26, -24 - zOff);
    ctx.fillStyle = `rgba(249, 168, 212, ${1 - ((zOff + 13) % 28) / 28})`;
    ctx.font = "700 10px Quicksand";
    ctx.fillText("z", 38, -16 - ((zOff + 13) % 28));

    ctx.restore();
}

// ==========================================
// POSE KHUSUS 2: TRANSISI REBAH -> BERGULING (TRUSTING) -> BANGUN
// Kepala selalu menghadap nyaman ke depan/samping, tidak pernah terbalik!
// ==========================================
function drawVigiRollSequence(ctx, t) {
    const progress = 1 - Math.max(0, vigi.stateTimer / Math.max(0.01, vigi.stateDuration));
    // Fase 0.00–0.22: rebah ke samping
    // Fase 0.22–0.78: perut menghadap atas/miring (trusting) sambil goyang kaki lucu
    // Fase 0.78–1.00: kembali miring & bangun
    let bellyFactor = 0;
    if (progress < 0.22) {
        bellyFactor = progress / 0.22;
    } else if (progress < 0.78) {
        bellyFactor = 1;
    } else {
        bellyFactor = Math.max(0, (1 - progress) / 0.22);
    }

    const sway = Math.sin(t * 7.2) * bellyFactor;
    const cx = vigi.x;
    const cy = FLOOR_Y;

    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, 36 + bellyFactor * 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, cy - 15 + (1 - bellyFactor) * -5);
    ctx.scale(vigi.facing, 1);

    // Ekor bergibas santai
    ctx.save();
    ctx.translate(-26, 2);
    ctx.rotate((-12 + Math.sin(t * 8) * 14) * Math.PI / 180);
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-18, -6, -24, -18);
    ctx.stroke();
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = "#a78bfa";
    ctx.setLineDash([7, 11]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Badan rebah miring dengan sedikit goyangan kanan-kiri
    ctx.save();
    ctx.rotate(sway * 0.14);
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Perut lembut terlihat di bagian atas-samping
    ctx.fillStyle = "#fce7f3";
    ctx.beginPath();
    ctx.ellipse(-2, -3 * bellyFactor, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bercak ungu lembut di pinggul
    ctx.fillStyle = "rgba(196, 181, 253, 0.55)";
    ctx.beginPath();
    ctx.ellipse(-18, 5, 11, 6.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // 4 kaki mungil tertekuk lembut saat trusting
    const drawPaw = (px, py, rotBase) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rotBase + Math.sin(t * 9.5 + px) * 0.2 * bellyFactor);
        ctx.fillStyle = "#f8fafc";
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, -5, -13 * bellyFactor - 2, 10, 14, 5);
        ctx.fill();
        ctx.stroke();
        if (bellyFactor > 0.4) {
            ctx.fillStyle = "#f9a8d4";
            ctx.beginPath();
            ctx.arc(0, -9 * bellyFactor - 2, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    };
    drawPaw(-15, -7 * bellyFactor + 4, -0.35 * bellyFactor);
    drawPaw(-4, -8 * bellyFactor + 4, -0.15 * bellyFactor);
    drawPaw(12, -8 * bellyFactor + 4, 0.2 * bellyFactor);
    drawPaw(21, -5 * bellyFactor + 4, 0.35 * bellyFactor);
    ctx.restore();

    // Kepala selalu tegak sedikit miring manja (tidak pernah terbalik!)
    ctx.save();
    ctx.translate(22, -20 + (1 - bellyFactor) * -4);
    ctx.scale(0.95, 0.95);
    drawVigiHead(ctx, t, {
        tilt: -0.18 + sway * 0.12,
        earFlat: 0.15,
        showHappy: true
    });
    ctx.restore();

    ctx.restore();
}

// ==========================================
// GAMBAR KUCING VIGI UTAMA (Berdiri, Duduk, Loaf, Mengendap, Makan, Elus, Groom)
// ==========================================
function drawVigi(ctx, t) {
    if (vigi.state === "sleep") {
        drawVigiCurledSleep(ctx, t);
        return;
    }
    if (vigi.state === "roll") {
        drawVigiRollSequence(ctx, t);
        return;
    }

    const cx = vigi.x;
    const cy = FLOOR_Y + vigi.y;
    const moodType = getCatMood();

    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(cx, FLOOR_Y + 4, 34, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, cy);
    ctx.scale(vigi.facing, 1);

    const breathe = Math.sin(t * 3.1) * 1.4;
    const isMoving = vigi.state === "walk" || vigi.state === "go_eat" || vigi.state === "hunt";
    const walkSin = isMoving ? Math.sin(vigi.walkPhase) : 0;

    const isSit = vigi.state === "sit" || vigi.state === "groom";
    const isLoaf = vigi.state === "loaf";
    const isFocus = vigi.state === "focus";
    const isHunt = vigi.state === "hunt";
    const isPlayful = vigi.state === "playful";

    const crouchY = (isFocus || isHunt) ? 8 : (isLoaf ? 10 : (isSit ? 4 : 0));
    const buttWiggle = isFocus ? Math.sin(t * 22) * 3 : 0;
    const eatCrouch = vigi.bodyLean;
    const petSquishY = vigi.bodySquish;

    // 1. EKOR (Logika bahasa kucing sesuai mood & state)
    ctx.save();
    let tailSpeed = 3.0;
    let tailAmp = 10;
    let tailBaseDeg = -10; // normal

    if (moodType === "friendly" && !isLoaf && !isFocus) {
        tailBaseDeg = 12; // ekor tegak percaya diri (Friendly / Interested)
        tailSpeed = 2.8;
        tailAmp = 9;
    } else if (moodType === "irritated") {
        tailBaseDeg = -22; // ekor rendah & mengibas cepat (Irritated)
        tailSpeed = 9.5;
        tailAmp = 18;
    } else if (isFocus || isHunt) {
        tailBaseDeg = -32; // ekor lurus rendah saat mengendap
        tailSpeed = 6.5;
        tailAmp = 12;
    } else if (vigi.state === "eating") {
        tailSpeed = 2.2;
        tailAmp = 6;
    } else if (vigi.state === "petted") {
        tailBaseDeg = 16;
        tailSpeed = 5.2;
        tailAmp = 12;
    }

    const tailWag = Math.sin(t * tailSpeed) * tailAmp;
    ctx.translate(-19, -18 + crouchY + eatCrouch * 5 + (isLoaf ? 6 : 0));
    ctx.rotate((tailBaseDeg + tailWag) * Math.PI / 180);

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 15;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (isLoaf) {
        // Ekor memeluk samping tubuh saat loaf
        ctx.moveTo(0, 2);
        ctx.quadraticCurveTo(10, 12, 24, 10);
    } else if (moodType === "friendly" && !isFocus && !isHunt) {
        // Ekor tegak dengan ujung melengkung tanda tanya
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-10, -14, -14, -34, -2, -44);
    } else {
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-18, -6, -24, -24, -14, -36);
    }
    ctx.stroke();

    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 10.5;
    ctx.stroke();

    ctx.strokeStyle = "#a78bfa";
    ctx.lineWidth = 10.5;
    ctx.setLineDash([8, 12]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. KAKI BELAKANG (disembunyikan sebagian saat loaf/duduk)
    if (!isLoaf) {
        ctx.fillStyle = "#e2e8f0";
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.lineWidth = 2;

        if (isSit) {
            ctx.beginPath();
            ctx.ellipse(-10, -10, 14, 11, 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        } else {
            ctx.save();
            ctx.translate(-14, -13 + crouchY * 0.5);
            ctx.rotate(walkSin * 0.44);
            drawRoundedRect(ctx, -6, 0, 12, 16 - crouchY * 0.3, 6);
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            ctx.save();
            ctx.translate(14, -13 + eatCrouch * 3 + crouchY * 0.5);
            ctx.rotate(-walkSin * 0.44 + eatCrouch * 0.25);
            drawRoundedRect(ctx, -6, 0, 12, 16 - crouchY * 0.3, 6);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
    }

    // 3. BADAN UTAMA
    ctx.save();
    ctx.translate(eatCrouch * 6, -24 + buttWiggle * 0.4 + breathe * 0.6 + crouchY + eatCrouch * 5 + petSquishY * 4);
    ctx.rotate(eatCrouch * 0.26 + (isSit ? -0.22 : 0) + (isFocus ? 0.08 : 0));

    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, isLoaf ? 32 : 29, isLoaf ? 18 : (21 - petSquishY * 2), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(196, 181, 253, 0.58)";
    ctx.beginPath();
    ctx.ellipse(-9, -6, 14, 11, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(252, 231, 243, 0.7)";
    ctx.beginPath();
    ctx.ellipse(6, 7, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. KAKI DEPAN
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;

    if (isLoaf) {
        // Kaki depan terlipat manis di depan dada
        ctx.beginPath();
        ctx.ellipse(14, -4, 10, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    } else {
        ctx.save();
        ctx.translate(isSit ? 6 : -10, -13 + crouchY * 0.5);
        ctx.rotate(isSit ? 0 : -walkSin * 0.44);
        drawRoundedRect(ctx, -6, 0, 12, 16 - crouchY * 0.3, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.save();
        if (vigi.state === "groom") {
            ctx.translate(18, -24 + Math.sin(t * 7.5) * 3);
            ctx.rotate(-1.05 + Math.sin(t * 7.5) * 0.2);
        } else if (isPlayful) {
            // Satu kaki depan terangkat gemas (Let's Play!)
            ctx.translate(18, -19 + Math.sin(t * 6) * 2.5);
            ctx.rotate(-0.65 + Math.sin(t * 6) * 0.16);
        } else {
            ctx.translate(18 + eatCrouch * 4, -13 + eatCrouch * 2 + crouchY * 0.5);
            ctx.rotate(walkSin * 0.44 + eatCrouch * 0.18);
        }
        drawRoundedRect(ctx, -6, 0, 12, 16 - crouchY * 0.3, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    // 5. KALUNG & LONCENG VIRSAGI
    const headBaseX = (isSit ? 14 : 18) + eatCrouch * 10;
    const headBaseY = -43 + breathe * 0.7 + crouchY + vigi.headDrop * 24 + petSquishY * 7;

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(headBaseX - 15, headBaseY + 18);
    ctx.quadraticCurveTo(headBaseX - 2, headBaseY + 25, headBaseX + 12, headBaseY + 18);
    ctx.stroke();

    ctx.strokeStyle = "#ec4899";
    ctx.lineWidth = 4.2;
    ctx.stroke();

    ctx.fillStyle = "#fcd34d";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(headBaseX + 6, headBaseY + 22, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 6. KEPALA
    ctx.save();
    ctx.translate(headBaseX, headBaseY);
    const eatBob = vigi.state === "eating" ? Math.sin(t * 10.5) * 0.08 + 0.36 : 0;
    const biteShake = vigi.state === "bite" ? Math.sin(t * 28) * 0.14 : 0;
    const groomBob = vigi.state === "groom" ? Math.sin(t * 7.5) * 0.08 + 0.12 : 0;
    const showHappy = vigi.state === "petted" || vigi.state === "eating" || vigi.happyEyesTimer > 0;
    const isSad = moodType === "worried" || moodType === "irritated";

    drawVigiHead(ctx, t, {
        tilt: vigi.headTilt + eatBob + biteShake + groomBob,
        earFlat: vigi.earFlatten,
        showHappy: showHappy,
        showSleep: false,
        showChew: vigi.state === "eating",
        isSad: isSad,
        holdBall: vigi.state === "bite" && ball.active && ball.heldByCat
    });
    ctx.restore();

    // 7. EFEK GELOMBANG DENGKURAN HALUS SAAT DIELUS (menggantikan ikon tangan)
    if (vigi.state === "petted") {
        const waveAlpha = 0.55 + Math.sin(t * 10) * 0.3;
        ctx.strokeStyle = vigi.petZone === "neck"
            ? `rgba(244, 114, 182, ${waveAlpha})`
            : `rgba(196, 181, 253, ${waveAlpha})`;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        const waveY = vigi.petZone === "neck" ? headBaseY + 26 : headBaseY - 26;
        const waveOffset = Math.sin(t * 8) * 3;
        ctx.beginPath();
        ctx.arc(headBaseX + (vigi.petZone === "neck" ? 18 : 0), waveY + waveOffset, 9, -0.7, 0.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(headBaseX + (vigi.petZone === "neck" ? 24 : 0), waveY + waveOffset, 13, -0.6, 0.6);
        ctx.stroke();
    }

    ctx.restore();
}

// ==========================================
// UPDATE LOGIKA & ANIMASI TIAP FRAME
// ==========================================
function update(dt, t) {
    vigi.animTime += dt;
    vigi.happyEyesTimer = Math.max(0, vigi.happyEyesTimer - dt);
    vigi.slowBlinkTimer = Math.max(0, vigi.slowBlinkTimer - dt);

    // Kedip mata alami (+ sesekali slow blink saat mood friendly)
    vigi.blinkTimer -= dt;
    if (vigi.blinkTimer <= 0) {
        if (!vigi.isBlinking) {
            if (getCatMood() === "friendly" && Math.random() < 0.28) {
                vigi.slowBlinkTimer = 0.55;
                vigi.blinkTimer = 3.8 + Math.random() * 2.5;
            } else {
                vigi.isBlinking = true;
                vigi.blinkTimer = 0.14;
            }
        } else {
            vigi.isBlinking = false;
            vigi.blinkTimer = 2.8 + Math.random() * 2.8;
        }
    }

    // Telinga berkedut acak
    vigi.earTwitchTimer -= dt;
    if (vigi.earTwitchTimer <= 0) {
        vigi.earTwitchSide = Math.random() < 0.5 ? -1 : 1;
        vigi.earTwitchAmt = 1;
        vigi.earTwitchTimer = 2.5 + Math.random() * 4.0;
    }
    vigi.earTwitchAmt = Math.max(0, vigi.earTwitchAmt - dt * 5.5);

    // Transisi ekspresi halus
    let targetBlush = 0.30;
    let targetTilt = 0;
    let targetSquish = 0;
    let targetEarFlat = 0;

    if (vigi.state === "petted") {
        if (vigi.petZone === "neck") {
            targetBlush = 0.85;
            targetTilt = -0.32 + Math.sin(t * 7) * 0.04;
            targetSquish = -0.32;
            targetEarFlat = 0.12;
        } else if (vigi.petZone === "head") {
            targetBlush = 0.72;
            targetTilt = 0.06 + Math.sin(t * 8) * 0.06;
            targetSquish = 0.75;
            targetEarFlat = 0.52; // telinga agak merendah nyaman saat dielus kepala
        } else {
            targetBlush = 0.56;
            targetTilt = Math.sin(t * 5) * 0.05;
            targetSquish = 0.25;
        }
    } else if (getCatMood() === "irritated") {
        targetEarFlat = 0.35;
    } else if (vigi.state === "focus" || vigi.state === "hunt") {
        targetTilt = 0.12;
    }

    vigi.blush += (targetBlush - vigi.blush) * Math.min(1, dt * 6);
    vigi.headTilt += (targetTilt - vigi.headTilt) * Math.min(1, dt * 7);
    vigi.bodySquish += (targetSquish - vigi.bodySquish) * Math.min(1, dt * 7);
    vigi.earFlatten += (targetEarFlat - vigi.earFlatten) * Math.min(1, dt * 7);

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
        if (Math.abs(dx) < 4) {
            vigi.x = vigi.targetX;
            if (lastStats.isSleeping && Math.abs(vigi.x - petBed.x) < 16) {
                setVigiState("sleep", 8);
            } else {
                setVigiState("sit", 2.2 + Math.random() * 2.0);
            }
        } else {
            vigi.facing = dx > 0 ? 1 : -1;
            const step = Math.sign(dx) * Math.min(Math.abs(dx), 48 * dt);
            vigi.x += step;
            vigi.walkPhase += Math.abs(step) * 0.16; // sinkron dengan jarak tempuh!
        }
    } else if (vigi.state === "go_eat") {
        const eatSpotX = bowl.x + 42;
        const dx = eatSpotX - vigi.x;
        if (Math.abs(dx) < 5) {
            vigi.x = eatSpotX;
            vigi.facing = -1;
            bowl.isBeingEaten = true;
            setVigiState("eating", 4.2);
        } else {
            vigi.facing = dx > 0 ? 1 : -1;
            const step = Math.sign(dx) * Math.min(Math.abs(dx), 78 * dt);
            vigi.x += step;
            vigi.walkPhase += Math.abs(step) * 0.18;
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
            setVigiState("sit", 2.4);
        }
    } else if (vigi.state === "focus") {
        if (ball.active) vigi.facing = ball.x >= vigi.x ? 1 : -1;
        if (vigi.stateTimer <= 0) {
            setVigiState("hunt", 5.5);
        }
    } else if (vigi.state === "hunt") {
        if (!ball.active) {
            chooseNextIdleBehavior();
            return;
        }
        const dx = ball.x - vigi.x;
        if (Math.abs(dx) < 36 && ball.y > FLOOR_Y - 68) {
            vigi.facing = dx >= 0 ? 1 : -1;
            if (Math.random() < 0.45) {
                setVigiState("roll", 3.2);
                playSound("meow");
                spawnParticle(vigi.x, FLOOR_Y - 48, "💕");
            } else {
                ball.heldByCat = true;
                setVigiState("bite", 1.4);
                playSound("bite");
                if (navigator.vibrate) navigator.vibrate([25, 30, 25]);
                spawnParticle(vigi.x + vigi.facing * 22, FLOOR_Y - 48, "✨");
            }
        } else {
            vigi.facing = dx > 0 ? 1 : -1;
            const step = Math.sign(dx) * Math.min(Math.abs(dx), 125 * dt);
            vigi.x = Math.max(40, Math.min(SW - 40, vigi.x + step));
            vigi.walkPhase += Math.abs(step) * 0.22;
        }
    } else if (vigi.state === "roll") {
        if (vigi.stateTimer <= 0) {
            if (playMode && ball.active) {
                ball.heldByCat = true;
                setVigiState("bite", 1.2);
                playSound("bite");
            } else {
                chooseNextIdleBehavior();
            }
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
                setVigiState("focus", 0.55);
            } else {
                chooseNextIdleBehavior();
            }
        }
    } else if (vigi.state === "petted") {
        if (vigi.stateTimer <= 0) {
            chooseNextIdleBehavior();
        }
    } else if (
        vigi.state === "idle" ||
        vigi.state === "sit" ||
        vigi.state === "loaf" ||
        vigi.state === "groom" ||
        vigi.state === "playful" ||
        vigi.state === "sleep"
    ) {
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

    const rugGrad = sctx.createRadialGradient(SW / 2, FLOOR_Y + 4, 15, SW / 2, FLOOR_Y + 4, SW * 0.48);
    rugGrad.addColorStop(0, "rgba(168, 85, 247, 0.22)");
    rugGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
    sctx.fillStyle = rugGrad;
    sctx.beginPath();
    sctx.ellipse(SW / 2, FLOOR_Y + 4, SW * 0.46, 24, 0, 0, Math.PI * 2);
    sctx.fill();

    drawScratchingPost(sctx, t);
    drawPetBed(sctx);
    drawFoodBowl(sctx);
    drawLitterBox(sctx, t);

    if (!ball.heldByCat) drawBall(sctx);
    drawVigi(sctx, t);

    requestAnimationFrame(render);
}

// ==========================================
// SINKRONISASI STATUS KE GOOGLE APPS SCRIPT
// ==========================================
function cleanSpeechText(text) {
    return String(text || "Meong! Hai Papa & Mama 🐾").replace(/\*/g, "").trim();
}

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

    document.getElementById("speechText").textContent = cleanSpeechText(s.speech);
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
        if (vigi.state === "idle" || vigi.state === "sit") {
            vigi.targetX = petBed.x;
            setVigiState("walk", 5);
        }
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
        setVigiState("focus", 0.7);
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
// INTERAKSI LANGSUNG DI PANGGUNG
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
        vigi.petZone = "head";
        vigi.happyEyesTimer = 1.7;
        setVigiState("petted", 1.7);
        playSound("purr");
        if (navigator.vibrate) navigator.vibrate(18);
        spawnParticle(x, y - 6, "💗");
        vigi.rubAccum += isDrag ? 2 : 1.5;
    } else if (distNeck < 28) {
        vigi.petZone = "neck";
        vigi.happyEyesTimer = 2.0;
        setVigiState("petted", 1.9);
        playSound("purr_deep");
        if (navigator.vibrate) navigator.vibrate([24, 24, 34]);
        spawnParticle(x, y - 4, "💖");
        vigi.rubAccum += isDrag ? 2.2 : 1.8;
    } else if (distBody < 44) {
        vigi.petZone = "body";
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
        setVigiState("focus", 0.55);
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
