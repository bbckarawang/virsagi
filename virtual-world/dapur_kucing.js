// dapur_kucing.js — Mini-game memasak camilan ikan & memberi makan kucing virtual
(function () {
  window.CookingGames = window.CookingGames || {};

  const CAT_MOODS = [
    { min: 0,  face: "😿", text: "Lapar banget..." },
    { min: 30, face: "🐱", text: "Menunggu camilan" },
    { min: 65, face: "😸", text: "Senang & kenyang!" },
    { min: 90, face: "😻", text: "Manja banget sama kamu!" }
  ];

  function getCatMood(affinity) {
    let pick = CAT_MOODS[0];
    for (const m of CAT_MOODS) {
      if (affinity >= m.min) pick = m;
    }
    return pick;
  }

  window.CookingGames.dapur_kucing = {
    start(ui, core) {
      // Baca & simpan affinity kucing secara lokal (juga aman jika house.js punya variabel sendiri)
      const st = core.getState();
      st.stats = st.stats || {};
      if (typeof st.stats.catAffinity !== "number") st.stats.catAffinity = 40;

      // Langkah: 0 = pilih bahan, 1 = potong ikan, 2 = panggang, 3 = sajikan ke kucing
      let step = 0;
      let fishType = null;
      let chopCount = 0;
      let cookProgress = 0;
      let servedResult = null;

      const FISH_CHOICES = [
        { id: "koi",    name: "Ikan Koi Mini",  icon: "🐠", bonus: 4 },
        { id: "nila",   name: "Ikan Danau",     icon: "🐟", bonus: 2 },
        { id: "salmon", name: "Fillet Salmon",  icon: "🍣", bonus: 6 }
      ];

      function resetSession() {
        step = 0;
        fishType = null;
        chopCount = 0;
        cookProgress = 0;
        servedResult = null;
        render();
      }

      function renderCatHeader() {
        const aff = Math.min(100, Math.max(0, st.stats.catAffinity || 0));
        const mood = getCatMood(aff);
        return `
          <div style="
            background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12);
            border-radius:16px; padding:12px; display:flex; align-items:center; gap:12px; margin-bottom:12px;
          ">
            <div style="font-size:42px;line-height:1;">${mood.face}</div>
            <div style="flex:1;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:700;font-size:13px;">Kucing VirSagi</span>
                <span style="font-size:11px;color:#f9a8d4;">Sayang: <b>${aff}%</b></span>
              </div>
              <div style="font-size:11px;opacity:0.8;margin-top:2px;">${mood.text}</div>
              <div style="margin-top:6px;height:7px;border-radius:999px;background:rgba(255,255,255,0.12);overflow:hidden;">
                <div style="width:${aff}%;height:100%;background:linear-gradient(90deg,#f472b6,#fbbf24);transition:width .3s ease;"></div>
              </div>
            </div>
          </div>
        `;
      }

      function render() {
        let bodyHtml = "";

        if (step === 0) {
          const snackStock = core.getState().inventory?.snack_kucing || 0;
          const cards = FISH_CHOICES.map(
            (f) => `
              <button data-fish="${f.id}" style="
                padding:12px 8px; border-radius:14px; cursor:pointer; color:#fff;
                background:rgba(255,255,255,0.07); border:1px solid rgba(255,255,255,0.14);
                display:flex; flex-direction:column; align-items:center; gap:4px;
              ">
                <span style="font-size:30px;">${f.icon}</span>
                <span style="font-size:12px;font-weight:700;">${f.name}</span>
                <span style="font-size:10px;color:#fde68a;">Bonus +${f.bonus} Koin</span>
              </button>
            `
          ).join("");

          bodyHtml = `
            <div style="text-align:center;margin-bottom:10px;">
              <div style="font-weight:700;font-size:14px;">Pilih Ikan Segar</div>
              <div style="font-size:11px;opacity:0.75;margin-top:2px;">
                Stok Camilan Ikan di tas: <b>${snackStock}</b>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
              ${cards}
            </div>
            ${
              snackStock > 0
                ? `<button id="dk-feed-stock" style="
                     margin-top:12px; width:100%; padding:11px; border-radius:12px;
                     border:1px solid rgba(244,114,182,0.45); background:rgba(244,114,182,0.16);
                     color:#fbcfe8; font-weight:700; font-size:13px; cursor:pointer;
                   ">🐟 Langsung Beri Stok Camilan (${snackStock})</button>`
                : ""
            }
          `;
        } else if (step === 1) {
          bodyHtml = `
            <div style="
              background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1);
              border-radius:16px; padding:16px; text-align:center;
            ">
              <div style="font-size:12px;opacity:0.8;">Langkah 1/3 — Potong ${fishType.name}</div>
              <div style="font-size:58px;margin:14px 0;transform:scale(${1 - chopCount * 0.05});transition:transform .1s ease;">
                ${fishType.icon}
              </div>
              <div style="height:8px;border-radius:99px;background:rgba(255,255,255,0.1);overflow:hidden;margin-bottom:12px;">
                <div style="width:${(chopCount / 4) * 100}%;height:100%;background:#38bdf8;transition:width .15s ease;"></div>
              </div>
              <button id="dk-chop" style="
                width:100%; padding:14px; border-radius:14px; border:0;
                background:linear-gradient(135deg,#38bdf8,#6366f1); color:#fff; font-weight:800; font-size:14px;
              ">🔪 Tap untuk Potong (${chopCount}/4)</button>
            </div>
          `;
        } else if (step === 2) {
          bodyHtml = `
            <div style="
              background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1);
              border-radius:16px; padding:16px; text-align:center;
            ">
              <div style="font-size:12px;opacity:0.8;">Langkah 2/3 — Balut Tepung & Panggang</div>
              <div style="font-size:54px;margin:14px 0;">🍳${cookProgress >= 2 ? "✨" : ""}</div>
              <div style="height:8px;border-radius:99px;background:rgba(255,255,255,0.1);overflow:hidden;margin-bottom:12px;">
                <div style="width:${(cookProgress / 3) * 100}%;height:100%;background:#f59e0b;transition:width .18s ease;"></div>
              </div>
              <button id="dk-cook" style="
                width:100%; padding:14px; border-radius:14px; border:0;
                background:linear-gradient(135deg,#f59e0b,#ef4444); color:#fff; font-weight:800; font-size:14px;
              ">🔥 Tap Masak Sampai Harum (${cookProgress}/3)</button>
            </div>
          `;
        } else if (step === 3) {
          bodyHtml = servedResult
            ? `
              <div style="
                background:rgba(16,185,129,0.16); border:1px solid rgba(16,185,129,0.45);
                border-radius:16px; padding:16px; text-align:center;
              ">
                <div style="font-size:46px;">😻✨</div>
                <div style="font-weight:800;font-size:15px;margin-top:4px;">Nyamm! Kucing Suka Banget!</div>
                <div style="font-size:12px;opacity:0.88;margin-top:4px;">
                  Sayang +${servedResult.affGain}% • +${servedResult.coins} Koin
                  ${servedResult.isNew ? "• Resep Baru!" : ""}
                </div>
                <div style="display:flex;gap:8px;margin-top:14px;">
                  <button id="dk-save" style="
                    flex:1; padding:10px; border-radius:12px; border:1px solid rgba(255,255,255,0.22);
                    background:rgba(255,255,255,0.1); color:#fff; font-weight:600; font-size:12px;
                  ">🎒 Simpan ke Tas</button>
                  <button id="dk-again" style="
                    flex:1; padding:10px; border-radius:12px; border:0;
                    background:linear-gradient(135deg,#f472b6,#ec4899); color:#fff; font-weight:700; font-size:12px;
                  ">Masak Lagi</button>
                </div>
              </div>
            `
            : `
              <div style="
                background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1);
                border-radius:16px; padding:16px; text-align:center;
              ">
                <div style="font-size:12px;opacity:0.8;">Langkah 3/3 — Camilan Ikan Siap!</div>
                <div style="font-size:56px;margin:12px 0;">🐟✨</div>
                <div style="display:flex;gap:8px;">
                  <button id="dk-keep" style="
                    flex:1; padding:12px; border-radius:12px; border:1px solid rgba(255,255,255,0.2);
                    background:rgba(255,255,255,0.08); color:#fff; font-weight:600; font-size:13px;
                  ">Simpan Saja</button>
                  <button id="dk-serve" style="
                    flex:2; padding:12px; border-radius:12px; border:0;
                    background:linear-gradient(135deg,#ec4899,#f59e0b); color:#fff; font-weight:800; font-size:13px;
                  ">🐾 Beri ke Kucing!</button>
                </div>
              </div>
            `;
        }

        ui.body.innerHTML = renderCatHeader() + bodyHtml;

        // Bindings step 0
        ui.body.querySelectorAll("[data-fish]").forEach((btn) => {
          btn.onclick = () => {
            fishType = FISH_CHOICES.find((f) => f.id === btn.dataset.fish);
            if (!fishType) return;
            window.AudioSFX?.playPop?.();
            step = 1;
            chopCount = 0;
            render();
          };
        });

        const feedStockBtn = ui.body.querySelector("#dk-feed-stock");
        if (feedStockBtn) {
          feedStockBtn.onclick = () => {
            if ((st.inventory.snack_kucing || 0) <= 0) return;
            st.inventory.snack_kucing -= 1;
            st.stats.catAffinity = Math.min(100, (st.stats.catAffinity || 0) + 12);
            core.saveToCloud(true);
            window.AudioSFX?.playDing?.();
            core.toast("Kucing makan camilan dari tas! Sayang +12%");
            render();
          };
        }

        // Bindings step 1
        const chopBtn = ui.body.querySelector("#dk-chop");
        if (chopBtn) {
          chopBtn.onclick = () => {
            chopCount += 1;
            window.AudioSFX?.playChop?.();
            if (chopCount >= 4) {
              step = 2;
              cookProgress = 0;
            }
            render();
          };
        }

        // Bindings step 2
        const cookBtn = ui.body.querySelector("#dk-cook");
        if (cookBtn) {
          cookBtn.onclick = () => {
            cookProgress += 1;
            window.AudioSFX?.playSizzle?.();
            if (cookProgress >= 3) {
              step = 3;
            }
            render();
          };
        }

        // Bindings step 3
        const keepBtn = ui.body.querySelector("#dk-keep");
        if (keepBtn) {
          keepBtn.onclick = () => {
            const isNew = core.unlockRecipe("snack_kucing");
            core.addToInventory("snack_kucing", 1);
            const coins = 10 + (fishType?.bonus || 0) + (isNew ? 8 : 0);
            core.addCoins(coins, "Camilan Ikan");
            ui.refreshCoins();
            resetSession();
          };
        }

        const serveBtn = ui.body.querySelector("#dk-serve");
        if (serveBtn) {
          serveBtn.onclick = () => {
            const isNew = core.unlockRecipe("snack_kucing");
            const affGain = 14 + (fishType?.bonus || 0);
            const coins = 12 + (fishType?.bonus || 0) + (isNew ? 8 : 0);
            st.stats.catAffinity = Math.min(100, (st.stats.catAffinity || 0) + affGain);
            core.addCoins(coins, "Kucing senang!");
            core.saveToCloud(true);
            ui.refreshCoins();

            // Jika house.js punya fungsi global untuk reaksi kucing virtual
            if (typeof window.feedHouseCat === "function") {
              window.feedHouseCat(affGain);
            }

            servedResult = { affGain, coins, isNew };
            render();
          };
        }

        const saveBtn = ui.body.querySelector("#dk-save");
        if (saveBtn) {
          saveBtn.onclick = () => {
            core.addToInventory("snack_kucing", 1);
            core.toast("Bonus 1 Camilan Ikan disimpan ke tas!");
            resetSession();
          };
        }

        const againBtn = ui.body.querySelector("#dk-again");
        if (againBtn) againBtn.onclick = resetSession;
      }

      ui.hintBtn.onclick = () => {
        if (step === 0) core.toast("Pilih salah satu ikan segar (Fillet Salmon kasih bonus koin terbesar).");
        else if (step === 1) core.toast("Tap tombol Potong sampai 4/4.");
        else if (step === 2) core.toast("Tap tombol Masak sampai 3/3 biar camilannya harum.");
        else core.toast("Beri langsung ke kucing biar level Sayang naik, atau simpan ke tas.");
      };

      render();
    }
  };
})();
