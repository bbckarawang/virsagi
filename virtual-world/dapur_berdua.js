// dapur_berdua.js — Mini-game co-op Dapur Berdua (PeerJS + Mode Solo Ganti Peran)
(function () {
  window.CookingGames = window.CookingGames || {};

  const ROUND_SECONDS = 75;
  const RECIPES = [
    { id: "nasi_goreng",  name: "Nasi Goreng",      icon: "🍳", ing: ["nasi", "telur", "kecap"],     reward: 25 },
    { id: "martabak_cok", name: "Martabak Cokelat", icon: "🥞", ing: ["tepung", "telur", "cokelat"], reward: 30 },
    { id: "matcha_latte", name: "Matcha Latte",     icon: "🍵", ing: ["matcha", "susu", "es"],       reward: 28 },
    { id: "es_teh",       name: "Es Teh Manis",     icon: "🧋", ing: ["teh", "es", "gula"],          reward: 20 }
  ];

  // Cari koneksi PeerJS aktif yang mungkin dipakai engine.js / VirSagiLand
  function getActivePeerConn() {
    if (window.conn && window.conn.open) return window.conn;
    if (window.peerConn && window.peerConn.open) return window.peerConn;
    if (window.activeConn && window.activeConn.open) return window.activeConn;
    return null;
  }

  window.CookingGames.dapur_berdua = {
    start(ui, core) {
      const ingredients = window.COOKING_INGREDIENTS || {};

      let mode = "menu"; // menu | playing | end
      let isSoloSwap = false;
      let myRole = "prep"; // prep | cook

      let timeLeft = ROUND_SECONDS;
      let timer = null;
      let servedCount = 0;
      let earnedCoins = 0;

      // State bersama antar pemain
      let order = RECIPES[0];
      let prepTray = [];       // bahan yang sudah disiapkan Chef Prep
      let passTable = [];      // meja oper tengah (bahan siap dimasak)
      let panItems = [];       // bahan di dalam wajan Chef Masak
      let cookProgress = 0;    // 0..3 tap masak

      function stopLoop() {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      }

      function sendSync(payload) {
        if (isSoloSwap) return;
        const c = getActivePeerConn();
        if (c && typeof c.send === "function") {
          try {
            c.send({ type: "dapur_berdua", ...payload });
          } catch (_) {}
        }
      }

      // Hook penerima pesan dari engine.js: window.onDapurBerduaPacket(data)
      window.onDapurBerduaPacket = (data) => {
        if (!data || data.type !== "dapur_berdua" || mode !== "playing") return;
        if (data.action === "pass" && Array.isArray(data.items)) {
          passTable.push(...data.items);
          window.AudioSFX?.playPop?.();
          core.toast("Pasanganmu mengoper bahan ke meja tengah!");
          render();
        } else if (data.action === "served") {
          servedCount = data.servedCount ?? servedCount + 1;
          earnedCoins = data.earnedCoins ?? earnedCoins + (order.reward || 20);
          order = RECIPES.find((r) => r.id === data.nextOrderId) || RECIPES[0];
          prepTray = [];
          passTable = [];
          panItems = [];
          cookProgress = 0;
          window.AudioSFX?.playDing?.();
          core.toast("Pesanan tersaji! Lanjut pesanan baru!");
          render();
        } else if (data.action === "start") {
          order = RECIPES.find((r) => r.id === data.orderId) || RECIPES[0];
          startRound(false, myRole, false);
        }
      };

      function pickNextOrder() {
        return RECIPES[Math.floor(Math.random() * RECIPES.length)];
      }

      function finishRound() {
        stopLoop();
        mode = "end";
        const st = core.getState();
        const prevBest = st.stats?.bestBerdua || 0;
        const isBest = earnedCoins > prevBest;
        if (isBest) {
          st.stats.bestBerdua = earnedCoins;
          core.saveToCloud(true);
        }
        window.AudioSFX?.playDing?.();
        render(isBest, prevBest);
      }

      function startRound(solo = false, role = "prep", broadcast = true) {
        stopLoop();
        isSoloSwap = solo;
        myRole = role;
        mode = "playing";
        timeLeft = ROUND_SECONDS;
        servedCount = 0;
        earnedCoins = 0;
        order = pickNextOrder();
        prepTray = [];
        passTable = [];
        panItems = [];
        cookProgress = 0;

        if (!solo && broadcast) {
          sendSync({ action: "start", orderId: order.id });
        }

        timer = setInterval(() => {
          if (!document.getElementById("virsagi-cook-overlay")) {
            stopLoop();
            return;
          }
          timeLeft = Math.max(0, timeLeft - 1);
          if (timeLeft <= 0) {
            finishRound();
            return;
          }
          render();
        }, 1000);

        render();
      }

      function renderMenu() {
        const conn = getActivePeerConn();
        const best = core.getState().stats?.bestBerdua || 0;

        ui.body.innerHTML = `
          <div style="text-align:center;padding:12px 6px;">
            <div style="font-size:48px;">👩‍❤️‍👨🍳</div>
            <div style="font-size:18px;font-weight:800;margin-top:4px;">Dapur Berdua</div>
            <div style="font-size:12px;opacity:0.82;margin-top:6px;line-height:1.5;">
              Kerja sama <b>${ROUND_SECONDS} detik</b>: satu orang menyiapkan &amp; mengoper bahan, satu orang memasak &amp; menyajikan!
            </div>

            <div style="
              margin:14px 0; padding:10px 12px; border-radius:12px; font-size:12px;
              background:${conn ? "rgba(16,185,129,0.16)" : "rgba(251,191,36,0.12)"};
              border:1px solid ${conn ? "rgba(16,185,129,0.4)" : "rgba(251,191,36,0.35)"};
              color:${conn ? "#a7f3d0" : "#fde68a"};
            ">
              ${
                conn
                  ? "🟢 PeerJS terhubung! Siap main bareng real-time."
                  : "🟡 PeerJS belum terhubung. Kamu tetap bisa main di Mode Solo (ganti peran)."
              }
            </div>

            <div style="font-size:12px;color:#fbbf24;margin-bottom:12px;">
              🏆 Rekor Terbaik: <b>${best} Koin</b>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
              <button id="db-role-prep" style="
                padding:12px 8px; border-radius:12px; border:0; color:#fff; font-weight:700; font-size:13px;
                background:linear-gradient(135deg,#38bdf8,#6366f1); cursor:pointer;
              ">🔪 Jadi Chef Prep<div style="font-size:10px;font-weight:500;opacity:0.85;margin-top:2px;">Siapkan &amp; oper bahan</div></button>
              <button id="db-role-cook" style="
                padding:12px 8px; border-radius:12px; border:0; color:#fff; font-weight:700; font-size:13px;
                background:linear-gradient(135deg,#f97316,#ec4899); cursor:pointer;
              ">🍳 Jadi Chef Masak<div style="font-size:10px;font-weight:500;opacity:0.85;margin-top:2px;">Masak &amp; sajikan</div></button>
            </div>

            <button id="db-solo" style="
              width:100%; padding:12px; border-radius:12px; border:1px solid rgba(255,255,255,0.2);
              background:rgba(255,255,255,0.08); color:#fff; font-weight:700; font-size:13px; cursor:pointer;
            ">🔄 Mode Solo / Latihan (Ganti Peran di 1 Layar)</button>
          </div>
        `;

        ui.body.querySelector("#db-role-prep").onclick = () => {
          window.AudioSFX?.playPop?.();
          startRound(!conn, "prep", true);
        };
        ui.body.querySelector("#db-role-cook").onclick = () => {
          window.AudioSFX?.playPop?.();
          startRound(!conn, "cook", true);
        };
        ui.body.querySelector("#db-solo").onclick = () => {
          window.AudioSFX?.playPop?.();
          startRound(true, "prep", false);
        };
      }

      function renderEnd(isBest, prevBest) {
        ui.body.innerHTML = `
          <div style="text-align:center;padding:18px 8px;">
            <div style="font-size:48px;">${isBest ? "🏆" : "🎉"}</div>
            <div style="font-size:18px;font-weight:800;margin-top:4px;">Shift Dapur Berdua Selesai!</div>
            <div style="font-size:12px;opacity:0.8;margin-top:2px;">
              ${isBest ? "Rekor baru terpecahkan!" : `Rekor terbaik: ${prevBest} Koin`}
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0;">
              <div style="background:rgba(255,255,255,0.06);border-radius:14px;padding:12px;">
                <div style="font-size:11px;opacity:0.7;">Pesanan Tersaji</div>
                <div style="font-size:24px;font-weight:800;margin-top:2px;">${servedCount}</div>
              </div>
              <div style="background:rgba(251,191,36,0.14);border-radius:14px;padding:12px;">
                <div style="font-size:11px;color:#fde68a;">Koin Didapat</div>
                <div style="font-size:24px;font-weight:800;color:#fbbf24;margin-top:2px;">+${earnedCoins}</div>
              </div>
            </div>

            <button id="db-replay" style="
              width:100%; padding:13px; border-radius:14px; border:0;
              background:linear-gradient(135deg,#10b981,#06b6d4); color:#fff; font-weight:700; font-size:14px;
            ">🔄 Main Lagi</button>
          </div>
        `;
        ui.body.querySelector("#db-replay").onclick = () => {
          mode = "menu";
          render();
        };
      }

      function renderGame() {
        const orderChips = order.ing
          .map((id) => {
            const ing = ingredients[id];
            const inPass = passTable.includes(id);
            const inPan = panItems.includes(id);
            const inPrep = prepTray.includes(id);
            const done = inPan || inPass || inPrep;
            return `
              <span style="
                font-size:11px; padding:3px 7px; border-radius:999px;
                background:${inPan ? "rgba(16,185,129,0.28)" : inPass ? "rgba(251,191,36,0.22)" : done ? "rgba(56,189,248,0.22)" : "rgba(255,255,255,0.08)"};
                border:1px solid ${inPan ? "#34d399" : inPass ? "#fbbf24" : done ? "#38bdf8" : "rgba(255,255,255,0.14)"};
              ">${ing ? ing.icon + " " + ing.name : id}</span>
            `;
          })
          .join("");

        const swapBtn = isSoloSwap
          ? `<button id="db-swap" style="
               background:rgba(255,255,255,0.12); border:1px solid rgba(255,255,255,0.2);
               color:#fde68a; border-radius:10px; padding:5px 10px; font-size:11px; font-weight:700; cursor:pointer;
             ">⇄ Pindah ke ${myRole === "prep" ? "Chef Masak" : "Chef Prep"}</button>`
          : `<span style="font-size:11px;opacity:0.75;">Peran: <b>${myRole === "prep" ? "Prep" : "Masak"}</b></span>`;

        const passTableHtml =
          passTable.length > 0
            ? passTable
                .map((id) => {
                  const ing = ingredients[id];
                  return `<span style="font-size:20px;padding:4px 7px;border-radius:10px;background:rgba(255,255,255,0.1);">${ing ? ing.icon : id}</span>`;
                })
                .join("")
            : `<span style="font-size:11px;opacity:0.55;">Meja oper kosong</span>`;

        let zoneHtml = "";

        if (myRole === "prep") {
          const btns = order.ing
            .map((id) => {
              const ing = ingredients[id];
              const picked = prepTray.includes(id) || passTable.includes(id) || panItems.includes(id);
              return `
                <button data-prep="${id}" ${picked ? "disabled" : ""} style="
                  padding:12px 6px; border-radius:12px; cursor:${picked ? "default" : "pointer"}; color:#fff;
                  background:${picked ? "rgba(56,189,248,0.2)" : "rgba(255,255,255,0.08)"};
                  border:1px solid ${picked ? "#38bdf8" : "rgba(255,255,255,0.14)"};
                  display:flex; flex-direction:column; align-items:center; gap:3px; font-size:11px; opacity:${picked ? "0.6" : "1"};
                ">
                  <span style="font-size:26px;">${ing ? ing.icon : "🥗"}</span>
                  <span>${ing ? ing.name : id}</span>
                </button>
              `;
            })
            .join("");

          zoneHtml = `
            <div style="background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.28);border-radius:14px;padding:12px;">
              <div style="font-size:12px;font-weight:700;margin-bottom:8px;">🔪 Zona Chef Prep — Potong &amp; Siapkan</div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">${btns}</div>
              <button id="db-pass" style="
                margin-top:10px; width:100%; padding:12px; border-radius:12px; border:0;
                background:${prepTray.length > 0 ? "linear-gradient(135deg,#38bdf8,#6366f1)" : "rgba(255,255,255,0.12)"};
                color:#fff; font-weight:800; font-size:13px;
              ">📤 Oper ke Meja Tengah (${prepTray.length})</button>
            </div>
          `;
        } else {
          const allInPan = order.ing.every((id) => panItems.includes(id));
          const readyServe = allInPan && cookProgress >= 3;

          zoneHtml = `
            <div style="background:rgba(249,115,22,0.08);border:1px solid rgba(249,115,22,0.28);border-radius:14px;padding:12px;">
              <div style="font-size:12px;font-weight:700;margin-bottom:8px;">🍳 Zona Chef Masak — Wajan &amp; Saji</div>
              <button id="db-take" style="
                width:100%; padding:10px; border-radius:12px; border:1px solid rgba(251,191,36,0.4);
                background:rgba(251,191,36,0.16); color:#fde68a; font-weight:700; font-size:12px; margin-bottom:8px;
              ">📥 Ambil dari Meja Tengah (${passTable.length})</button>

              <div style="background:rgba(0,0,0,0.2);border-radius:12px;padding:10px;text-align:center;margin-bottom:8px;">
                <div style="font-size:11px;opacity:0.75;margin-bottom:4px;">Isi Wajan (${panItems.length}/${order.ing.length})</div>
                <div style="display:flex;gap:6px;justify-content:center;min-height:28px;">
                  ${panItems.length > 0 ? panItems.map((id) => `<span style="font-size:22px;">${ingredients[id]?.icon || id}</span>`).join("") : `<span style="font-size:11px;opacity:0.5;">Belum ada bahan</span>`}
                </div>
                <div style="height:7px;border-radius:99px;background:rgba(255,255,255,0.1);overflow:hidden;margin-top:8px;">
                  <div style="width:${(cookProgress / 3) * 100}%;height:100%;background:#f59e0b;transition:width .15s ease;"></div>
                </div>
              </div>

              <div style="display:flex;gap:8px;">
                <button id="db-stir" style="
                  flex:1; padding:12px; border-radius:12px; border:0;
                  background:${allInPan && cookProgress < 3 ? "linear-gradient(135deg,#f59e0b,#ef4444)" : "rgba(255,255,255,0.12)"};
                  color:#fff; font-weight:700; font-size:13px;
                ">🔥 Masak (${cookProgress}/3)</button>
                <button id="db-serve" style="
                  flex:1; padding:12px; border-radius:12px; border:0;
                  background:${readyServe ? "linear-gradient(135deg,#10b981,#06b6d4)" : "rgba(255,255,255,0.12)"};
                  color:#fff; font-weight:800; font-size:13px;
                ">🍽️ Sajikan!</button>
              </div>
            </div>
          `;
        }

        ui.body.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span style="font-size:12px;background:rgba(255,255,255,0.08);padding:5px 10px;border-radius:999px;">⏱️ <b>${timeLeft}d</b></span>
            ${swapBtn}
            <span style="font-size:12px;background:rgba(16,185,129,0.16);color:#6ee7b7;padding:5px 10px;border-radius:999px;">🍽️ <b>${servedCount}</b></span>
          </div>

          <div style="background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:14px;padding:10px;margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div style="font-size:15px;font-weight:800;">${order.icon} ${order.name}</div>
              <div style="font-size:12px;color:#fbbf24;font-weight:700;">+${order.reward}</div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">${orderChips}</div>
          </div>

          <div style="background:rgba(255,255,255,0.04);border:1px dashed rgba(255,255,255,0.22);border-radius:12px;padding:8px;margin-bottom:10px;text-align:center;">
            <div style="font-size:10px;opacity:0.7;margin-bottom:4px;">🪵 Meja Oper Tengah</div>
            <div style="display:flex;gap:6px;justify-content:center;align-items:center;min-height:28px;">${passTableHtml}</div>
          </div>

          ${zoneHtml}
        `;

        const swap = ui.body.querySelector("#db-swap");
        if (swap) {
          swap.onclick = () => {
            myRole = myRole === "prep" ? "cook" : "prep";
            window.AudioSFX?.playPop?.();
            render();
          };
        }

        // Prep handlers
        ui.body.querySelectorAll("[data-prep]").forEach((btn) => {
          btn.onclick = () => {
            const id = btn.dataset.prep;
            if (!prepTray.includes(id)) {
              prepTray.push(id);
              window.AudioSFX?.playChop?.();
              render();
            }
          };
        });

        const passBtn = ui.body.querySelector("#db-pass");
        if (passBtn) {
          passBtn.onclick = () => {
            if (prepTray.length === 0) {
              core.toast("Tap bahan dulu untuk dipotong sebelum dioper!");
              return;
            }
            const sent = [...prepTray];
            passTable.push(...sent);
            prepTray = [];
            sendSync({ action: "pass", items: sent });
            window.AudioSFX?.playPop?.();
            core.toast("Bahan berhasil dioper ke meja tengah!");
            render();
          };
        }

        // Cook handlers
        const takeBtn = ui.body.querySelector("#db-take");
        if (takeBtn) {
          takeBtn.onclick = () => {
            if (passTable.length === 0) {
              core.toast("Meja tengah masih kosong, tunggu operan dari Chef Prep!");
              return;
            }
            passTable.forEach((id) => {
              if (!panItems.includes(id)) panItems.push(id);
            });
            passTable = [];
            window.AudioSFX?.playPop?.();
            render();
          };
        }

        const stirBtn = ui.body.querySelector("#db-stir");
        if (stirBtn) {
          stirBtn.onclick = () => {
            const allInPan = order.ing.every((id) => panItems.includes(id));
            if (!allInPan) {
              core.toast("Lengkapi semua bahan di wajan dulu ya!");
              return;
            }
            if (cookProgress < 3) {
              cookProgress += 1;
              window.AudioSFX?.playSizzle?.();
              render();
            }
          };
        }

        const serveBtn = ui.body.querySelector("#db-serve");
        if (serveBtn) {
          serveBtn.onclick = () => {
            const allInPan = order.ing.every((id) => panItems.includes(id));
            if (!allInPan || cookProgress < 3) {
              core.toast("Masak semua bahan sampai 3/3 dulu baru sajikan!");
              return;
            }
            servedCount += 1;
            earnedCoins += order.reward;
            core.addCoins(order.reward, order.name);
            core.addToInventory(order.id, 1);
            ui.refreshCoins();

            const next = pickNextOrder();
            sendSync({
              action: "served",
              servedCount,
              earnedCoins,
              nextOrderId: next.id
            });

            order = next;
            prepTray = [];
            passTable = [];
            panItems = [];
            cookProgress = 0;
            render();
          };
        }
      }

      function render(isBest = false, prevBest = 0) {
        if (mode === "menu") renderMenu();
        else if (mode === "playing") renderGame();
        else renderEnd(isBest, prevBest);
      }

      ui.hintBtn.onclick = () => {
        if (mode !== "playing") {
          core.toast("Pilih peran Chef Prep / Masak atau Mode Solo untuk mulai.");
          return;
        }
        if (myRole === "prep") {
          const next = order.ing.find((id) => !prepTray.includes(id) && !passTable.includes(id) && !panItems.includes(id));
          if (next) core.toast(`Potong ${ingredients[next]?.name || next} lalu tekan Oper ke Meja Tengah.`);
          else if (prepTray.length > 0) core.toast("Tekan 'Oper ke Meja Tengah' sekarang!");
          else core.toast("Semua bahan sudah dioper! Ganti ke Chef Masak atau tunggu pasangan.");
        } else {
          if (passTable.length > 0) core.toast("Tekan 'Ambil dari Meja Tengah' untuk masukin bahan ke wajan.");
          else if (!order.ing.every((id) => panItems.includes(id))) core.toast("Masih ada bahan yang belum dioper Chef Prep.");
          else if (cookProgress < 3) core.toast("Tap tombol 'Masak' sampai 3/3.");
          else core.toast("Sudah matang! Tekan tombol 'Sajikan!'.");
        }
      };

      render();
    }
  };
})();
