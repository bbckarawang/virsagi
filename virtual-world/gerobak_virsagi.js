// gerobak_virsagi.js — Mini-game time-management jualan street food (tarik menu dari Buku Resep)
(function () {
  window.CookingGames = window.CookingGames || {};

  const SHIFT_SECONDS = 60;
  const CUSTOMERS = [
    { name: "Irfan", icon: "🧢" },
    { name: "Desy",  icon: "🧕" },
    { name: "Kaka",  icon: "🧑‍💼" },
    { name: "Mila",  icon: "👧" },
    { name: "Raka",  icon: "🧑" }
  ];

  window.CookingGames.gerobak_virsagi = {
    start(ui, core) {
      const ingredients = window.COOKING_INGREDIENTS || {};
      const cookedItems = window.COOKED_ITEMS || {};

      // Ambil resep terbuka yang punya kombinasi bahan
      function getSellableMenu() {
        const unlocked = core.getState().unlockedRecipes || [];
        const list = unlocked
          .map((id) => cookedItems[id])
          .filter((item) => item && Array.isArray(item.combo) && item.combo.length > 0);
        if (list.length > 0) return list;
        return [cookedItems.es_teh, cookedItems.nasi_goreng].filter(Boolean);
      }

      const menu = getSellableMenu();
      const neededIngIds = Array.from(
        new Set(menu.flatMap((m) => m.combo))
      ).filter((id) => ingredients[id]);

      let timer = null;
      let playing = false;
      let timeLeft = SHIFT_SECONDS;
      let servedCount = 0;
      let earnedCoins = 0;
      let streak = 0;

      let customer = null;
      let order = null;
      let patience = 100; // 0..100
      let tray = [];

      function stopLoop() {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      }

      function nextCustomer() {
        customer = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
        order = menu[Math.floor(Math.random() * menu.length)];
        patience = 100;
        tray = [];
      }

      function finishShift() {
        stopLoop();
        playing = false;
        const st = core.getState();
        const prevBest = st.stats?.bestGerobak || 0;
        const isBest = earnedCoins > prevBest;
        if (isBest) {
          st.stats.bestGerobak = earnedCoins;
          core.saveToCloud(true);
        }
        window.AudioSFX?.playDing?.();
        renderEnd(isBest, prevBest);
      }

      function startShift() {
        stopLoop();
        playing = true;
        timeLeft = SHIFT_SECONDS;
        servedCount = 0;
        earnedCoins = 0;
        streak = 0;
        nextCustomer();
        renderGame();

        timer = setInterval(() => {
          // Hentikan otomatis kalau overlay ditutup
          if (!document.getElementById("virsagi-cook-overlay")) {
            stopLoop();
            return;
          }
          timeLeft = Math.max(0, timeLeft - 1);
          patience = Math.max(0, patience - 7);

          if (patience <= 0) {
            streak = 0;
            window.AudioSFX?.playFail?.();
            core.toast(`${customer.name} keburu pergi, pesanan berikutnya!`);
            nextCustomer();
          }

          if (timeLeft <= 0) {
            finishShift();
            return;
          }
          renderGame();
        }, 1000);
      }

      function renderIntro() {
        const best = core.getState().stats?.bestGerobak || 0;
        const menuChips = menu
          .map(
            (m) => `
              <span style="
                font-size:11px; padding:4px 8px; border-radius:999px;
                background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.14);
              ">${m.icon} ${m.name}</span>
            `
          )
          .join("");

        ui.body.innerHTML = `
          <div style="text-align:center;padding:12px 6px;">
            <div style="font-size:48px;">🛒</div>
            <div style="font-size:18px;font-weight:800;margin-top:4px;">Gerobak VirSagi</div>
            <div style="font-size:12px;opacity:0.8;margin-top:4px;">
              Layani pelanggan selama <b>${SHIFT_SECONDS} detik</b>. Kumpulkan koin sebanyak mungkin!
            </div>

            <div style="
              margin:14px 0; padding:12px; border-radius:14px;
              background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1);
            ">
              <div style="font-size:11px;font-weight:700;opacity:0.75;margin-bottom:8px;">Menu Aktif (dari Buku Resep)</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;">${menuChips}</div>
              <div style="font-size:11px;opacity:0.65;margin-top:8px;">Buka lebih banyak resep di <b>Merge & Match</b>!</div>
            </div>

            <div style="font-size:12px;color:#fbbf24;margin-bottom:14px;">
              🏆 Rekor Terbaik: <b>${best} Koin</b>
            </div>

            <button id="gv-start" style="
              width:100%; padding:14px; border-radius:14px; border:0;
              background:linear-gradient(135deg,#f59e0b,#ec4899); color:#fff; font-weight:800; font-size:15px;
            ">🚀 Buka Gerobak</button>
          </div>
        `;
        ui.body.querySelector("#gv-start").onclick = () => {
          window.AudioSFX?.playPop?.();
          startShift();
        };
      }

      function renderEnd(isBest, prevBest) {
        ui.body.innerHTML = `
          <div style="text-align:center;padding:18px 8px;">
            <div style="font-size:46px;">${isBest ? "🏆" : "🎉"}</div>
            <div style="font-size:18px;font-weight:800;margin-top:4px;">Gerobak Tutup!</div>
            <div style="font-size:12px;opacity:0.8;margin-top:2px;">
              ${isBest ? "Rekor baru terpecahkan!" : `Rekor terbaik: ${prevBest} Koin`}
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0;">
              <div style="background:rgba(255,255,255,0.06);border-radius:14px;padding:12px;">
                <div style="font-size:11px;opacity:0.7;">Pesanan Selesai</div>
                <div style="font-size:24px;font-weight:800;margin-top:2px;">${servedCount}</div>
              </div>
              <div style="background:rgba(251,191,36,0.14);border-radius:14px;padding:12px;">
                <div style="font-size:11px;color:#fde68a;">Koin Didapat</div>
                <div style="font-size:24px;font-weight:800;color:#fbbf24;margin-top:2px;">+${earnedCoins}</div>
              </div>
            </div>

            <button id="gv-replay" style="
              width:100%; padding:13px; border-radius:14px; border:0;
              background:linear-gradient(135deg,#10b981,#06b6d4); color:#fff; font-weight:700; font-size:14px;
            ">🔄 Buka Shift Lagi</button>
          </div>
        `;
        ui.body.querySelector("#gv-replay").onclick = startShift;
      }

      function renderGame() {
        const patienceColor =
          patience > 55 ? "#22c55e" : patience > 25 ? "#f59e0b" : "#ef4444";

        const recipeTags = order.combo
          .map((id) => {
            const ing = ingredients[id];
            const done = tray.includes(id);
            return `
              <span style="
                font-size:11px; padding:3px 7px; border-radius:999px;
                background:${done ? "rgba(16,185,129,0.28)" : "rgba(255,255,255,0.08)"};
                border:1px solid ${done ? "#34d399" : "rgba(255,255,255,0.16)"};
              ">${done ? "✓ " : ""}${ing ? ing.icon + " " + ing.name : id}</span>
            `;
          })
          .join("");

        const trayReady =
          tray.length === order.combo.length &&
          order.combo.every((id) => tray.includes(id));

        const ingButtons = neededIngIds
          .map((id) => {
            const ing = ingredients[id];
            const picked = tray.includes(id);
            return `
              <button data-ing="${id}" style="
                padding:10px 6px; border-radius:12px; cursor:pointer; color:#fff;
                background:${picked ? "rgba(16,185,129,0.24)" : "rgba(255,255,255,0.08)"};
                border:1px solid ${picked ? "#34d399" : "rgba(255,255,255,0.14)"};
                display:flex; flex-direction:column; align-items:center; gap:3px; font-size:11px;
              ">
                <span style="font-size:24px;">${ing.icon}</span>
                <span>${ing.name}</span>
              </button>
            `;
          })
          .join("");

        ui.body.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-size:12px;background:rgba(255,255,255,0.08);padding:5px 10px;border-radius:999px;">
              ⏱️ <b>${timeLeft}d</b>
            </span>
            <span style="font-size:12px;background:rgba(251,191,36,0.16);color:#fbbf24;padding:5px 10px;border-radius:999px;">
              🔥 Streak: <b>${streak}</b>
            </span>
            <span style="font-size:12px;background:rgba(16,185,129,0.16);color:#6ee7b7;padding:5px 10px;border-radius:999px;">
              🍽️ <b>${servedCount}</b>
            </span>
          </div>

          <div style="
            background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12);
            border-radius:16px; padding:12px;
          ">
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="font-size:38px;line-height:1;">${customer.icon}</div>
              <div style="flex:1;">
                <div style="font-size:12px;opacity:0.75;">${customer.name} memesan:</div>
                <div style="font-size:16px;font-weight:800;">${order.icon} ${order.name}</div>
              </div>
              <div style="font-size:12px;color:#fbbf24;font-weight:700;">+${order.price || 15}</div>
            </div>

            <div style="margin-top:10px;height:7px;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden;">
              <div style="width:${patience}%;height:100%;background:${patienceColor};transition:width .4s linear;"></div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">
              ${recipeTags}
            </div>
          </div>

          <div style="margin-top:12px;">
            <div style="font-size:11px;font-weight:700;opacity:0.8;margin-bottom:6px;">Tap bahan untuk pesanan ini:</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
              ${ingButtons}
            </div>
          </div>

          <div style="display:flex;gap:8px;margin-top:12px;">
            <button id="gv-clear" style="
              flex:1; padding:12px; border-radius:12px; border:1px solid rgba(255,255,255,0.18);
              background:rgba(255,255,255,0.08); color:#fff; font-weight:600; font-size:13px;
            ">Ulangi</button>
            <button id="gv-serve" style="
              flex:2; padding:12px; border-radius:12px; border:0;
              background:${trayReady ? "linear-gradient(135deg,#10b981,#06b6d4)" : "rgba(255,255,255,0.12)"};
              color:#fff; font-weight:800; font-size:14px; opacity:${trayReady ? "1" : "0.65"};
            ">🍽️ Sajikan!</button>
          </div>
        `;

        ui.body.querySelectorAll("[data-ing]").forEach((btn) => {
          btn.onclick = () => {
            const id = btn.dataset.ing;
            if (!order.combo.includes(id)) {
              streak = 0;
              patience = Math.max(5, patience - 10);
              window.AudioSFX?.playFail?.();
              core.toast("Bukan bahan pesanan itu!");
              renderGame();
              return;
            }
            if (tray.includes(id)) return;
            tray.push(id);
            window.AudioSFX?.playSizzle?.();
            renderGame();
          };
        });

        ui.body.querySelector("#gv-clear").onclick = () => {
          tray = [];
          window.AudioSFX?.playPop?.();
          renderGame();
        };

        ui.body.querySelector("#gv-serve").onclick = () => {
          if (!trayReady) {
            core.toast("Lengkapi semua bahan pesanan dulu ya!");
            return;
          }
          streak += 1;
          servedCount += 1;
          const bonus = streak >= 3 ? 5 : 0;
          const reward = (order.price || 15) + bonus;
          earnedCoins += reward;
          core.addCoins(reward, streak >= 3 ? `Streak x${streak}!` : order.name);
          core.addToInventory(order.id, 1);
          ui.refreshCoins();
          nextCustomer();
          renderGame();
        };
      }

      ui.hintBtn.onclick = () => {
        if (!playing || !order) {
          core.toast("Tekan 'Buka Gerobak' untuk mulai shift 60 detik.");
          return;
        }
        const missing = order.combo.find((id) => !tray.includes(id));
        if (!missing) {
          core.toast("Semua bahan sudah lengkap! Tekan tombol 'Sajikan!'.");
        } else {
          const ing = ingredients[missing];
          core.toast(`Tambahkan ${ing ? ing.icon + " " + ing.name : missing} untuk ${order.name}.`);
        }
      };

      renderIntro();
    }
  };
})();
