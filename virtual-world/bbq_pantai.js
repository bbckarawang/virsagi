// bbq_pantai.js — Mini-game timing memanggang sate, jagung, sosis & ikan di pantai/gunung
(function () {
  window.CookingGames = window.CookingGames || {};

  const ROUND_SECONDS = 50;
  const ITEMS = [
    { id: "sate",   name: "Sate",   icon: "🍢", speed: 10, reward: 12 },
    { id: "jagung", name: "Jagung", icon: "🌽", speed: 8,  reward: 10 },
    { id: "sosis",  name: "Sosis",  icon: "🌭", speed: 12, reward: 14 },
    { id: "ikan",   name: "Ikan",   icon: "🐟", speed: 9,  reward: 15 }
  ];

  // Status tiap slot: empty | grilling_side1 | grilling_side2 | burnt
  function emptySlot() {
    return { status: "empty", item: null, heat: 0, side1Done: false };
  }

  window.CookingGames.bbq_pantai = {
    start(ui, core) {
      let slots = [emptySlot(), emptySlot(), emptySlot(), emptySlot()];
      let selectedItem = ITEMS[0];
      let timer = null;
      let playing = false;
      let timeLeft = ROUND_SECONDS;
      let cookedCount = 0;
      let burntCount = 0;
      let earnedCoins = 0;

      function stopLoop() {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      }

      function finishRound() {
        stopLoop();
        playing = false;

        const st = core.getState();
        const prevBest = st.stats?.bestBbq || 0;
        const isBest = earnedCoins > prevBest;
        if (isBest) {
          st.stats.bestBbq = earnedCoins;
          core.saveToCloud(true);
        }

        if (cookedCount > 0) {
          core.unlockRecipe("sate_bbq");
        }
        window.AudioSFX?.playDing?.();
        renderEnd(isBest, prevBest);
      }

      function startRound() {
        stopLoop();
        slots = [emptySlot(), emptySlot(), emptySlot(), emptySlot()];
        playing = true;
        timeLeft = ROUND_SECONDS;
        cookedCount = 0;
        burntCount = 0;
        earnedCoins = 0;
        renderGame();

        timer = setInterval(() => {
          if (!document.getElementById("virsagi-cook-overlay")) {
            stopLoop();
            return;
          }

          timeLeft = Math.max(0, timeLeft - 1);

          slots.forEach((s) => {
            if (s.status === "grilling_side1" || s.status === "grilling_side2") {
              s.heat = Math.min(100, s.heat + s.item.speed);
              if (s.heat >= 100) {
                s.status = "burnt";
                burntCount += 1;
                window.AudioSFX?.playFail?.();
                core.toast(`${s.item.name} gosong! Tap untuk membuang.`);
              }
            }
          });

          if (timeLeft <= 0) {
            finishRound();
            return;
          }
          renderGame();
        }, 500);
      }

      function handleSlotTap(idx) {
        const s = slots[idx];
        if (!s || !playing) return;

        if (s.status === "empty") {
          s.status = "grilling_side1";
          s.item = selectedItem;
          s.heat = 0;
          s.side1Done = false;
          window.AudioSFX?.playSizzle?.();
          renderGame();
          return;
        }

        if (s.status === "burnt") {
          slots[idx] = emptySlot();
          window.AudioSFX?.playPop?.();
          renderGame();
          return;
        }

        if (s.status === "grilling_side1") {
          if (s.heat < 45) {
            core.toast(`${s.item.name} belum matang sisi bawahnya`);
            return;
          }
          s.status = "grilling_side2";
          s.heat = 0;
          s.side1Done = true;
          window.AudioSFX?.playSizzle?.();
          core.toast(`${s.item.name} dibalik!`);
          renderGame();
          return;
        }

        if (s.status === "grilling_side2") {
          if (s.heat < 45) {
            core.toast(`Tunggu sebentar biar sisi atas ${s.item.name} matang!`);
            return;
          }
          const isPerfect = s.heat >= 55 && s.heat <= 82;
          const reward = s.item.reward + (isPerfect ? 5 : 0);
          cookedCount += 1;
          earnedCoins += reward;
          core.addCoins(reward, isPerfect ? `Pas banget! ${s.item.name}` : s.item.name);
          core.addToInventory("sate_bbq", 1);
          ui.refreshCoins();
          slots[idx] = emptySlot();
          renderGame();
        }
      }

      function renderIntro() {
        const best = core.getState().stats?.bestBbq || 0;
        ui.body.innerHTML = `
          <div style="text-align:center;padding:14px 6px;">
            <div style="font-size:50px;">🍢🔥</div>
            <div style="font-size:18px;font-weight:800;margin-top:4px;">Bakar-Bakar / BBQ Pantai</div>
            <div style="font-size:12px;opacity:0.82;margin-top:6px;line-height:1.5;">
              Panggang selama <b>${ROUND_SECONDS} detik</b>. Balik saat bar masuk area <b>hijau/kuning</b>, lalu angkat sebelum gosong!
            </div>

            <div style="
              margin:14px 0; padding:12px; border-radius:14px;
              background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1);
              display:grid; grid-template-columns:repeat(4,1fr); gap:8px;
            ">
              ${ITEMS.map(
                (it) => `
                  <div style="font-size:11px;display:flex;flex-direction:column;align-items:center;gap:2px;">
                    <span style="font-size:24px;">${it.icon}</span>
                    <span>${it.name}</span>
                  </div>
                `
              ).join("")}
            </div>

            <div style="font-size:12px;color:#fbbf24;margin-bottom:14px;">
              🏆 Rekor Terbaik: <b>${best} Koin</b>
            </div>

            <button id="bbq-start" style="
              width:100%; padding:14px; border-radius:14px; border:0;
              background:linear-gradient(135deg,#f97316,#ef4444); color:#fff; font-weight:800; font-size:15px;
            ">🔥 Nyalakan Panggangan</button>
          </div>
        `;
        ui.body.querySelector("#bbq-start").onclick = () => {
          window.AudioSFX?.playSizzle?.();
          startRound();
        };
      }

      function renderEnd(isBest, prevBest) {
        ui.body.innerHTML = `
          <div style="text-align:center;padding:18px 8px;">
            <div style="font-size:48px;">${isBest ? "🏆" : "🍢"}</div>
            <div style="font-size:18px;font-weight:800;margin-top:4px;">Sesi BBQ Selesai!</div>
            <div style="font-size:12px;opacity:0.8;margin-top:2px;">
              ${isBest ? "Rekor baru terpecahkan!" : `Rekor terbaik: ${prevBest} Koin`}
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:16px 0;">
              <div style="background:rgba(16,185,129,0.14);border-radius:12px;padding:10px;">
                <div style="font-size:10px;opacity:0.8;">Matang</div>
                <div style="font-size:20px;font-weight:800;color:#6ee7b7;">${cookedCount}</div>
              </div>
              <div style="background:rgba(239,68,68,0.14);border-radius:12px;padding:10px;">
                <div style="font-size:10px;opacity:0.8;">Gosong</div>
                <div style="font-size:20px;font-weight:800;color:#fca5a5;">${burntCount}</div>
              </div>
              <div style="background:rgba(251,191,36,0.14);border-radius:12px;padding:10px;">
                <div style="font-size:10px;color:#fde68a;">Koin</div>
                <div style="font-size:20px;font-weight:800;color:#fbbf24;">+${earnedCoins}</div>
              </div>
            </div>

            <button id="bbq-replay" style="
              width:100%; padding:13px; border-radius:14px; border:0;
              background:linear-gradient(135deg,#f97316,#ec4899); color:#fff; font-weight:700; font-size:14px;
            ">🔄 Bakar Lagi</button>
          </div>
        `;
        ui.body.querySelector("#bbq-replay").onclick = startRound;
      }

      function renderGame() {
        const displaySec = Math.ceil(timeLeft);

        const pickerHtml = ITEMS.map((it) => {
          const active = selectedItem.id === it.id;
          return `
            <button data-item="${it.id}" style="
              padding:8px 4px; border-radius:12px; cursor:pointer; color:#fff;
              background:${active ? "rgba(249,115,22,0.28)" : "rgba(255,255,255,0.06)"};
              border:1px solid ${active ? "#fb923c" : "rgba(255,255,255,0.14)"};
              display:flex; flex-direction:column; align-items:center; gap:2px; font-size:11px;
            ">
              <span style="font-size:22px;">${it.icon}</span>
              <span>${it.name}</span>
            </button>
          `;
        }).join("");

        const grillHtml = slots
          .map((s, idx) => {
            if (s.status === "empty") {
              return `
                <button data-slot="${idx}" style="
                  height:118px; border-radius:14px; cursor:pointer;
                  background:repeating-linear-gradient(0deg,#272026,#272026 8px,#332a32 8px,#332a32 10px);
                  border:2px dashed rgba(255,255,255,0.2); color:rgba(255,255,255,0.55);
                  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px;
                ">
                  <span style="font-size:22px;">＋</span>
                  <span style="font-size:11px;">Taruh ${selectedItem.name}</span>
                </button>
              `;
            }

            if (s.status === "burnt") {
              return `
                <button data-slot="${idx}" style="
                  height:118px; border-radius:14px; cursor:pointer;
                  background:rgba(127,29,29,0.45); border:2px solid #ef4444; color:#fecaca;
                  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px;
                ">
                  <span style="font-size:32px;filter:grayscale(1) brightness(0.45);">💨</span>
                  <span style="font-size:11px;font-weight:700;">Gosong! Tap buang</span>
                </button>
              `;
            }

            const barColor =
              s.heat < 45 ? "#38bdf8" : s.heat <= 82 ? "#22c55e" : "#ef4444";
            const label =
              s.status === "grilling_side1"
                ? s.heat >= 45
                  ? "🔄 Tap Balik!"
                  : "Sisi 1 memanas..."
                : s.heat >= 45
                ? "✅ Tap Angkat!"
                : "Sisi 2 memanas...";

            return `
              <button data-slot="${idx}" style="
                height:118px; border-radius:14px; cursor:pointer; padding:10px;
                background:radial-gradient(circle at center, rgba(249,115,22,0.24), #261d24);
                border:2px solid ${barColor}; color:#fff;
                display:flex; flex-direction:column; align-items:center; justify-content:space-between;
              ">
                <div style="font-size:10px;opacity:0.8;">${s.side1Done ? "Sisi 2/2" : "Sisi 1/2"}</div>
                <div style="font-size:34px;line-height:1;">${s.item.icon}</div>
                <div style="width:100%;">
                  <div style="height:6px;border-radius:99px;background:rgba(255,255,255,0.12);overflow:hidden;">
                    <div style="width:${s.heat}%;height:100%;background:${barColor};transition:width .25s linear;"></div>
                  </div>
                  <div style="font-size:10px;font-weight:700;margin-top:4px;color:${barColor};">${label}</div>
                </div>
              </button>
            `;
          })
          .join("");

        ui.body.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-size:12px;background:rgba(255,255,255,0.08);padding:5px 10px;border-radius:999px;">
              ⏱️ <b>${displaySec}d</b>
            </span>
            <span style="font-size:12px;background:rgba(16,185,129,0.16);color:#6ee7b7;padding:5px 10px;border-radius:999px;">
              🍢 Matang: <b>${cookedCount}</b>
            </span>
            <span style="font-size:12px;background:rgba(251,191,36,0.16);color:#fbbf24;padding:5px 10px;border-radius:999px;">
              🪙 <b>+${earnedCoins}</b>
            </span>
          </div>

          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">
            ${grillHtml}
          </div>

          <div style="margin-top:14px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:10px;">
            <div style="font-size:11px;font-weight:700;opacity:0.8;margin-bottom:6px;">Pilih bahan yang mau ditaruh:</div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
              ${pickerHtml}
            </div>
          </div>
        `;

        ui.body.querySelectorAll("[data-item]").forEach((btn) => {
          btn.onclick = () => {
            selectedItem = ITEMS.find((i) => i.id === btn.dataset.item) || ITEMS[0];
            window.AudioSFX?.playPop?.();
            renderGame();
          };
        });

        ui.body.querySelectorAll("[data-slot]").forEach((btn) => {
          btn.onclick = () => handleSlotTap(Number(btn.dataset.slot));
        });
      }

      ui.hintBtn.onclick = () => {
        if (!playing) {
          core.toast("Tekan 'Nyalakan Panggangan' untuk mulai sesi BBQ.");
          return;
        }
        const burntIdx = slots.findIndex((s) => s.status === "burnt");
        if (burntIdx !== -1) {
          core.toast(`Slot ${burntIdx + 1} gosong, tap untuk membuang!`);
          return;
        }
        const readyIdx = slots.findIndex(
          (s) => (s.status === "grilling_side1" || s.status === "grilling_side2") && s.heat >= 45
        );
        if (readyIdx !== -1) {
          const s = slots[readyIdx];
          core.toast(
            `Slot ${readyIdx + 1} (${s.item.name}) siap ${s.status === "grilling_side1" ? "dibalik" : "diangkat"}!`
          );
          return;
        }
        core.toast("Tunggu bar jadi hijau (45–82%) lalu balik atau angkat biar dapat bonus!");
      };

      renderIntro();
    }
  };
})();
