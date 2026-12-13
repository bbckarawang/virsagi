// ==========================================
// MINI-GAME SANTAI BERDUA (MANCING & BINTANG)
// ==========================================
const activeMiniGame = {
  type: null, // "fishing" | "stars" | null
  myScore: 0,
  partnerScore: 0,
  // State Mancing
  fishPhase: "idle", // "waiting" | "bite" | "caught"
  fishTimer: 0,
  lastCatch: null,
  // State Tangkap Bintang
  starTimer: 0,
  stars: []
};

const FISH_LOOT = [
  { name: "Ikan Badut Lucu", icon: "🐠", pts: 10 },
  { name: "Ikan Buntal Gemoy", icon: "🐡", pts: 15 },
  { name: "Gurita Pink", icon: "🐙", pts: 20 },
  { name: "Kuda Laut Emas", icon: " seahorse", emoji: "🦄", pts: 25 },
  { name: "Pari Biru Mini", icon: "🐟", pts: 15 },
  { name: "Kerang Mutiara", icon: "🦪", pts: 35 },
  { name: "Harta Karun VirSagi", icon: "💎", pts: 50 }
];

function openMiniGameModal() {
  const modal = document.getElementById("minigame-modal");
  if (modal) modal.classList.add("active");
}

function closeMiniGameModal() {
  const modal = document.getElementById("minigame-modal");
  if (modal) modal.classList.remove("active");
}

function startMiniGame(gameType, broadcast = true) {
  closeMiniGameModal();
  activeMiniGame.type = gameType;
  activeMiniGame.myScore = 0;
  activeMiniGame.partnerScore = 0;

  if (typeof player !== "undefined") {
    player.state = "idle";
    player.emote = "none";
  }

  if (gameType === "fishing") {
    activeMiniGame.fishPhase = "waiting";
    activeMiniGame.fishTimer = 90 + Math.floor(Math.random() * 140);
    activeMiniGame.lastCatch = null;
    if (typeof showToast === "function") showToast("🎣 Kail dilempar! Tunggu pelampung bergetar...");
  } else if (gameType === "stars") {
    activeMiniGame.starTimer = 30 * 60; // 30 detik
    activeMiniGame.stars = [];
    if (typeof showToast === "function") showToast("🌠 Tangkap bintang jatuh selama 30 detik!");
  }

  updateMiniGameHUD();

  if (broadcast && typeof sendPacket === "function") {
    sendPacket({ type: "mg_start", gameType: gameType });
  }
}

function stopMiniGame(broadcast = true) {
  if (!activeMiniGame.type) return;
  const finishedType = activeMiniGame.type;
  activeMiniGame.type = null;
  activeMiniGame.stars = [];
  updateMiniGameHUD();

  if (typeof showToast === "function") {
    const label = finishedType === "fishing" ? "Mancing" : "Tangkap Bintang";
    showToast(`🏁 ${label} selesai! Skor: ${activeMiniGame.myScore}`);
  }

  if (broadcast && typeof sendPacket === "function") {
    sendPacket({ type: "mg_stop" });
  }
}

function pullFishingRod() {
  if (activeMiniGame.type !== "fishing") return;

  if (activeMiniGame.fishPhase === "bite") {
    const catchItem = FISH_LOOT[Math.floor(Math.random() * FISH_LOOT.length)];
    const icon = catchItem.emoji || catchItem.icon;
    activeMiniGame.myScore += catchItem.pts;
    activeMiniGame.lastCatch = catchItem;
    activeMiniGame.fishPhase = "waiting";
    activeMiniGame.fishTimer = 90 + Math.floor(Math.random() * 140);

    if (typeof player !== "undefined") {
      player.bubble = `Dapat ${icon} ${catchItem.name}! (+${catchItem.pts})`;
      player.bubbleTimer = 260;
      if (typeof spawnHearts === "function") spawnHearts(player.x, player.y - 30);
      if (typeof appendChatLog === "function") {
        appendChatLog(player.name, `Menangkap ${icon} ${catchItem.name} (+${catchItem.pts} poin)`, false);
      }
    }
    if (typeof playPopSound === "function") playPopSound(860);
    if (typeof sendPacket === "function") {
      sendPacket({ type: "mg_score", score: activeMiniGame.myScore, catchText: `${icon} ${catchItem.name}` });
    }
  } else {
    if (typeof showToast === "function") showToast("Belum ada ikan yang nyangkut, tunggu tanda ❗");
    if (typeof playPopSound === "function") playPopSound(340);
  }

  updateMiniGameHUD();
}

function handleMiniGamePacket(data) {
  if (data.type === "mg_start") {
    startMiniGame(data.gameType, false);
    if (typeof showToast === "function" && typeof partner !== "undefined") {
      showToast(`🎮 ${partner.name} mengajak main bareng!`);
    }
  } else if (data.type === "mg_stop") {
    stopMiniGame(false);
  } else if (data.type === "mg_score") {
    activeMiniGame.partnerScore = data.score;
    if (data.catchText && typeof partner !== "undefined") {
      partner.bubble = `Dapat ${data.catchText}!`;
      partner.bubbleTimer = 240;
      if (typeof appendChatLog === "function") {
        appendChatLog(partner.name, `Menangkap ${data.catchText}!`, true);
      }
    }
    updateMiniGameHUD();
  }
}

function updateMiniGameHUD() {
  const hud = document.getElementById("mg-hud");
  const actionBtn = document.getElementById("btn-mg-action");
  if (!hud) return;

  if (!activeMiniGame.type) {
    hud.style.display = "none";
    if (actionBtn) actionBtn.style.display = "none";
    return;
  }

  hud.style.display = "flex";
  const pName = typeof player !== "undefined" ? player.name : "Kamu";
  const ptName = typeof partner !== "undefined" ? partner.name : "Pasangan";
  const timeInfo = activeMiniGame.type === "stars" ? ` • ⏱️ ${Math.ceil(activeMiniGame.starTimer / 60)}d` : "";

  document.getElementById("mg-score-text").textContent =
    `${pName}: ${activeMiniGame.myScore} | ${ptName}: ${activeMiniGame.partnerScore}${timeInfo}`;

  if (actionBtn) {
    if (activeMiniGame.type === "fishing") {
      actionBtn.style.display = "inline-flex";
      actionBtn.textContent = activeMiniGame.fishPhase === "bite" ? "❗ TARIK KAIL!" : "🎣 Tunggu Ikan...";
      actionBtn.style.background = activeMiniGame.fishPhase === "bite" ? "#ef4444" : "#0284c7";
    } else {
      actionBtn.style.display = "none";
    }
  }
}

function updateMiniGameLogic() {
  if (!activeMiniGame.type) return;

  if (activeMiniGame.type === "fishing") {
    activeMiniGame.fishTimer--;
    if (activeMiniGame.fishPhase === "waiting" && activeMiniGame.fishTimer <= 0) {
      activeMiniGame.fishPhase = "bite";
      activeMiniGame.fishTimer = 95; // Waktu reaksi ~1.6 detik
      if (typeof playPopSound === "function") playPopSound(920);
      updateMiniGameHUD();
    } else if (activeMiniGame.fishPhase === "bite" && activeMiniGame.fishTimer <= 0) {
      // Ikan lepas jika telat ditarik
      activeMiniGame.fishPhase = "waiting";
      activeMiniGame.fishTimer = 100 + Math.floor(Math.random() * 120);
      if (typeof showToast === "function") showToast("Yah, ikannya lepas! Coba lagi 🎣");
      updateMiniGameHUD();
    }
  } else if (activeMiniGame.type === "stars") {
    activeMiniGame.starTimer--;
    if (activeMiniGame.starTimer % 12 === 0) updateMiniGameHUD();

    // Munculkan bintang jatuh baru
    if (Math.random() < 0.08) {
      const isSpecial = Math.random() < 0.22;
      activeMiniGame.stars.push({
        x: 28 + Math.random() * 304,
        y: 30,
        vy: 1.7 + Math.random() * 1.4,
        pts: isSpecial ? 25 : 10,
        icon: isSpecial ? "🌟" : "⭐"
      });
    }

    // Update posisi & cek tangkapan avatar
    for (let i = activeMiniGame.stars.length - 1; i >= 0; i--) {
      const st = activeMiniGame.stars[i];
      st.y += st.vy;

      let caught = false;
      if (typeof player !== "undefined" && Math.hypot(st.x - player.x, st.y - (player.y - 10)) < 28) {
        activeMiniGame.myScore += st.pts;
        caught = true;
        if (typeof playPopSound === "function") playPopSound(st.pts > 10 ? 880 : 680);
        if (typeof sendPacket === "function") {
          sendPacket({ type: "mg_score", score: activeMiniGame.myScore });
        }
        updateMiniGameHUD();
      } else if (typeof partner !== "undefined" && Math.hypot(st.x - partner.x, st.y - (partner.y - 10)) < 28) {
        caught = true;
      }

      if (caught || st.y > 495) {
        activeMiniGame.stars.splice(i, 1);
      }
    }

    if (activeMiniGame.starTimer <= 0) {
      stopMiniGame(true);
    }
  }
}

function drawMiniGameOverlay(targetCtx) {
  if (!activeMiniGame.type) return;

  if (activeMiniGame.type === "fishing" && typeof player !== "undefined") {
    // Gambar tali pancing & pelampung di depan avatar
    const dirX = player.dir === "left" ? -38 : player.dir === "right" ? 38 : 0;
    const dirY = player.dir === "up" ? -42 : 42;
    const bobberX = Math.max(20, Math.min(340, player.x + dirX));
    const bobberY = Math.max(55, Math.min(485, player.y + dirY));
    const shake = activeMiniGame.fishPhase === "bite" ? Math.sin(Date.now() * 0.05) * 4 : Math.sin(Date.now() * 0.005) * 1.5;

    // Joran & Tali
    targetCtx.strokeStyle = "#cbd5e1";
    targetCtx.lineWidth = 1.4;
    targetCtx.beginPath();
    targetCtx.moveTo(player.x + 8, player.y - 6);
    targetCtx.quadraticCurveTo((player.x + bobberX) / 2, player.y - 25, bobberX, bobberY + shake);
    targetCtx.stroke();

    // Riak air pelampung
    targetCtx.strokeStyle = "rgba(125, 211, 252, 0.65)";
    targetCtx.beginPath();
    targetCtx.ellipse(bobberX, bobberY + 3, 10 + Math.abs(shake), 4, 0, 0, Math.PI * 2);
    targetCtx.stroke();

    // Pelampung merah-putih
    targetCtx.fillStyle = "#ef4444";
    targetCtx.beginPath();
    targetCtx.arc(bobberX, bobberY + shake, 4.5, 0, Math.PI * 2);
    targetCtx.fill();

    if (activeMiniGame.fishPhase === "bite") {
      targetCtx.fillStyle = "#facc15";
      targetCtx.font = "bold 16px sans-serif";
      targetCtx.textAlign = "center";
      targetCtx.fillText("❗", bobberX, bobberY - 12);
    }
  } else if (activeMiniGame.type === "stars") {
    activeMiniGame.stars.forEach(st => {
      targetCtx.font = st.pts > 10 ? "20px sans-serif" : "16px sans-serif";
      targetCtx.textAlign = "center";
      targetCtx.fillText(st.icon, st.x, st.y);
    });
  }
}
