// cake_decor.js — Mini-game dekorasi cupcake / kue ultah + interaksi tiup lilin
(function () {
  window.CookingGames = window.CookingGames || {};

  const BASES = [
    { id: "vanilla",   name: "Vanila",     color: "#f5deb3", shade: "#d4a373" },
    { id: "cokelat",   name: "Cokelat",    color: "#6f4e37", shade: "#4a3222" },
    { id: "matcha",    name: "Matcha",     color: "#6b9e63", shade: "#4d7847" },
    { id: "redvelvet", name: "Red Velvet", color: "#9e2a2b", shade: "#6e1c1d" }
  ];

  const FROSTINGS = [
    { id: "cream",  name: "Krim Putih", color: "#fff8f0" },
    { id: "pink",   name: "Stroberi",   color: "#f9a8d4" },
    { id: "matcha", name: "Matcha",     color: "#86efac" },
    { id: "choco",  name: "Cokelat",    color: "#7c2d12" },
    { id: "lilac",  name: "Lavender",   color: "#c4b5fd" }
  ];

  const TOPPINGS = [
    { id: "strawberry", name: "Stroberi",   icon: "🍓" },
    { id: "oreo",       name: "Oreo",       icon: "🍪" },
    { id: "sprinkles",  name: "Sprinkles",  icon: "✨" },
    { id: "cherry",     name: "Ceri",       icon: "🍒" },
    { id: "star",       name: "Bintang",    icon: "⭐" },
    { id: "heart",      name: "Hati",       icon: "💖" }
  ];

  window.CookingGames.cake_decor = {
    start(ui, core) {
      let base = BASES[0];
      let frosting = FROSTINGS[1];
      let frostProgress = 0; // 0..3 tap untuk oles krim rata
      let placedToppings = [];
      let hasCandle = false;
      let candleLit = true;
      let wishText = "";
      let finished = null;

      function resetCake() {
        frostProgress = 0;
        placedToppings = [];
        hasCandle = false;
        candleLit = true;
        wishText = "";
        finished = null;
        render();
      }

      function renderCupcakeVisual() {
        const toppingIcons = placedToppings
          .map(
            (t, idx) => `
              <span style="
                font-size:20px; position:absolute;
                top:${idx % 2 === 0 ? "-14px" : "-6px"};
                left:${22 + idx * 24}%;
                transform:translateX(-50%);
                filter:drop-shadow(0 2px 2px rgba(0,0,0,0.35));
              ">${t.icon}</span>
            `
          )
          .join("");

        const candleHtml = hasCandle
          ? `
            <div style="position:absolute;top:-54px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;">
              <div style="
                font-size:22px; line-height:1; margin-bottom:-2px;
                opacity:${candleLit ? "1" : "0.35"};
                transition:opacity .25s ease;
              ">${candleLit ? "🔥" : "💨"}</div>
              <div style="
                width:10px; height:30px; border-radius:4px;
                background:repeating-linear-gradient(45deg,#fde68a,#fde68a 5px,#f472b6 5px,#f472b6 10px);
                border:1px solid rgba(255,255,255,0.5);
              "></div>
            </div>
          `
          : "";

        const frostHeight = frostProgress === 0 ? 0 : 18 + frostProgress * 12;
        const frostHtml =
          frostProgress > 0
            ? `
              <div style="
                position:relative; width:136px; height:${frostHeight}px;
                background:${frosting.color}; border-radius:999px 999px 22px 22px;
                margin-bottom:-14px; z-index:2;
                box-shadow:inset 0 -6px 10px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.22);
                transition:height .18s ease, background .2s ease;
              ">
                ${candleHtml}
                ${toppingIcons}
              </div>
            `
            : `<div style="height:26px;font-size:11px;opacity:0.65;display:flex;align-items:center;">Tap "Oles Krim" di bawah</div>`;

        return `
          <div style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:185px;padding-bottom:10px;">
            ${frostHtml}
            <div style="
              width:118px; height:64px; position:relative; z-index:1;
              background:linear-gradient(180deg, ${base.color}, ${base.shade});
              clip-path:polygon(0 0, 100% 0, 84% 100%, 16% 100%);
              border-radius:6px 6px 12px 12px;
              box-shadow:inset -10px 0 18px rgba(0,0,0,0.18);
            "></div>
            <div style="width:152px;height:10px;border-radius:999px;background:rgba(255,255,255,0.16);margin-top:-2px;"></div>
          </div>
        `;
      }

      function render() {
        const baseBtns = BASES.map(
          (b) => `
            <button data-base="${b.id}" style="
              padding:7px 6px; border-radius:10px; cursor:pointer; font-size:11px; color:#fff;
              background:${base.id === b.id ? "rgba(251,191,36,0.22)" : "rgba(255,255,255,0.06)"};
              border:1px solid ${base.id === b.id ? "#fbbf24" : "rgba(255,255,255,0.14)"};
              display:flex; align-items:center; justify-content:center; gap:5px;
            ">
              <span style="width:12px;height:12px;border-radius:99px;background:${b.color};border:1px solid #fff6;"></span>
              <span>${b.name}</span>
            </button>
          `
        ).join("");

        const frostBtns = FROSTINGS.map(
          (f) => `
            <button data-frost="${f.id}" style="
              width:30px; height:30px; border-radius:99px; background:${f.color}; cursor:pointer;
              border:2px solid ${frosting.id === f.id ? "#fbbf24" : "rgba(255,255,255,0.3)"};
            " title="${f.name}"></button>
          `
        ).join("");

        const toppingBtns = TOPPINGS.map(
          (t) => `
            <button data-top="${t.id}" style="
              padding:8px 4px; border-radius:10px; cursor:pointer; font-size:11px; color:#fff;
              background:rgba(255,255,255,0.07); border:1px solid rgba(255,255,255,0.14);
              display:flex; flex-direction:column; align-items:center; gap:2px;
            ">
              <span style="font-size:20px;">${t.icon}</span>
              <span>${t.name}</span>
            </button>
          `
        ).join("");

        const candleActionBtn = !hasCandle
          ? `<button id="ck-add-candle" style="
               flex:1; padding:10px; border-radius:12px; border:1px solid rgba(253,230,138,0.4);
               background:rgba(253,230,138,0.14); color:#fde68a; font-weight:700; font-size:12px;
             ">🕯️ Pasang Lilin</button>`
          : candleLit
          ? `<button id="ck-blow" style="
               flex:1; padding:10px; border-radius:12px; border:0;
               background:linear-gradient(135deg,#f97316,#ec4899); color:#fff; font-weight:700; font-size:12px;
             ">💨 Tiup Lilin!</button>`
          : `<button id="ck-relight" style="
               flex:1; padding:10px; border-radius:12px; border:1px solid rgba(255,255,255,0.2);
               background:rgba(255,255,255,0.1); color:#fff; font-weight:600; font-size:12px;
             ">🔥 Nyalakan Lagi</button>`;

        const doneHtml = finished
          ? `
            <div style="
              margin-top:12px; padding:12px; border-radius:14px; text-align:center;
              background:rgba(16,185,129,0.16); border:1px solid rgba(16,185,129,0.45);
            ">
              <div style="font-size:28px;">🧁✨</div>
              <div style="font-weight:700;font-size:14px;">Cupcake Spesial Siap!</div>
              <div style="font-size:12px;opacity:0.88;margin-top:2px;">
                +${finished.coins} Koin • Masuk inventaris ${finished.isNew ? "• Resep Baru!" : ""}
              </div>
              ${wishText ? `<div style="font-size:11px;font-style:italic;opacity:0.85;margin-top:5px;">Harapan: "${wishText}"</div>` : ""}
              <div style="display:flex;gap:8px;margin-top:10px;">
                <button id="ck-table" style="
                  flex:1; padding:9px; border-radius:10px; border:1px solid rgba(255,255,255,0.25);
                  background:rgba(255,255,255,0.1); color:#fff; font-weight:600; font-size:12px;
                ">🎁 Taruh di Meja Ngobrol</button>
                <button id="ck-new" style="
                  flex:1; padding:9px; border-radius:10px; border:0;
                  background:linear-gradient(135deg,#10b981,#06b6d4); color:#fff; font-weight:700; font-size:12px;
                ">Hias Lagi</button>
              </div>
            </div>
          `
          : "";

        ui.body.innerHTML = `
          <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:10px;">
            ${renderCupcakeVisual()}
          </div>

          <div style="margin-top:10px;display:flex;flex-direction:column;gap:10px;">
            <div>
              <div style="font-size:11px;font-weight:700;opacity:0.8;margin-bottom:6px;">1. Rasa Base Kue</div>
              <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;">${baseBtns}</div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <div>
                <div style="font-size:11px;font-weight:700;opacity:0.8;margin-bottom:6px;">2. Warna Krim</div>
                <div style="display:flex;gap:6px;">${frostBtns}</div>
              </div>
              <button id="ck-spread" style="
                padding:10px 14px; border-radius:12px; border:0;
                background:linear-gradient(135deg,#38bdf8,#6366f1); color:#fff; font-weight:700; font-size:12px;
              ">🧁 Oles Krim (${frostProgress}/3)</button>
            </div>

            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <span style="font-size:11px;font-weight:700;opacity:0.8;">3. Topping (${placedToppings.length}/3)</span>
                ${placedToppings.length > 0 ? `<button id="ck-clear-top" style="background:none;border:0;color:#fca5a5;font-size:11px;cursor:pointer;">Hapus topping</button>` : ""}
              </div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">${toppingBtns}</div>
            </div>

            <div style="display:flex;gap:8px;align-items:center;">
              ${candleActionBtn}
              <button id="ck-reset" style="
                padding:10px 12px; border-radius:12px; border:1px solid rgba(255,255,255,0.18);
                background:rgba(255,255,255,0.08); color:#fff; font-size:12px;
              ">Reset</button>
            </div>

            <input id="ck-wish" type="text" maxlength="40" placeholder="Tulis harapan kecil (opsional)..." value="${wishText.replace(/"/g, "&quot;")}" style="
              width:100%; box-sizing:border-box; padding:10px 12px; border-radius:12px;
              border:1px solid rgba(255,255,255,0.16); background:rgba(255,255,255,0.06);
              color:#fff; font-size:12px; outline:none;
            " />

            <button id="ck-finish" style="
              width:100%; padding:12px; border-radius:12px; border:0;
              background:linear-gradient(135deg,#f59e0b,#ec4899); color:#fff; font-weight:700; font-size:13px;
            ">🎁 Selesai & Simpan Cupcake</button>
          </div>

          ${doneHtml}
        `;

        ui.body.querySelectorAll("[data-base]").forEach((btn) => {
          btn.onclick = () => {
            base = BASES.find((b) => b.id === btn.dataset.base) || base;
            window.AudioSFX?.playPop?.();
            render();
          };
        });

        ui.body.querySelectorAll("[data-frost]").forEach((btn) => {
          btn.onclick = () => {
            frosting = FROSTINGS.find((f) => f.id === btn.dataset.frost) || frosting;
            window.AudioSFX?.playPop?.();
            render();
          };
        });

        ui.body.querySelector("#ck-spread").onclick = () => {
          if (frostProgress < 3) frostProgress += 1;
          window.AudioSFX?.playPop?.();
          render();
        };

        ui.body.querySelectorAll("[data-top]").forEach((btn) => {
          btn.onclick = () => {
            if (frostProgress === 0) {
              core.toast("Oles krim dulu sebelum menaruh topping ya!");
              return;
            }
            if (placedToppings.length >= 3) {
              core.toast("Maksimal 3 topping biar tetap rapi");
              return;
            }
            const t = TOPPINGS.find((item) => item.id === btn.dataset.top);
            if (t) {
              placedToppings.push(t);
              window.AudioSFX?.playPop?.();
              render();
            }
          };
        });

        const clearTop = ui.body.querySelector("#ck-clear-top");
        if (clearTop) {
          clearTop.onclick = () => {
            placedToppings = [];
            render();
          };
        }

        const addCandle = ui.body.querySelector("#ck-add-candle");
        if (addCandle) {
          addCandle.onclick = () => {
            if (frostProgress === 0) {
              core.toast("Oles krim dulu sebelum pasang lilin!");
              return;
            }
            hasCandle = true;
            candleLit = true;
            window.AudioSFX?.playPop?.();
            render();
          };
        }

        const blowBtn = ui.body.querySelector("#ck-blow");
        if (blowBtn) {
          blowBtn.onclick = () => {
            candleLit = false;
            window.AudioSFX?.playPour?.();
            core.toast("Fuuuuh~ semoga harapannya terkabul!");
            render();
          };
        }

        const relightBtn = ui.body.querySelector("#ck-relight");
        if (relightBtn) {
          relightBtn.onclick = () => {
            candleLit = true;
            window.AudioSFX?.playPop?.();
            render();
          };
        }

        const wishInput = ui.body.querySelector("#ck-wish");
        if (wishInput) {
          wishInput.oninput = (e) => {
            wishText = e.target.value;
          };
        }

        ui.body.querySelector("#ck-reset").onclick = () => {
          window.AudioSFX?.playPop?.();
          resetCake();
        };

        ui.body.querySelector("#ck-finish").onclick = () => {
          if (frostProgress < 3) {
            core.toast("Oles krim sampai rata (3/3) dulu ya!");
            return;
          }
          const isNew = core.unlockRecipe("cupcake_ultah");
          const bonus =
            (placedToppings.length > 0 ? 4 : 0) +
            (hasCandle && !candleLit ? 4 : 0) +
            (wishText.trim() ? 3 : 0);
          const coins = 15 + bonus + (isNew ? 10 : 0);
          core.addToInventory("cupcake_ultah", 1);
          core.addCoins(coins, "Cupcake Spesial");
          ui.refreshCoins();
          finished = { coins, isNew };
          render();
        };

        const tableBtn = ui.body.querySelector("#ck-table");
        if (tableBtn) {
          tableBtn.onclick = () => core.setTableGift("cupcake_ultah", "Desy");
        }

        const newBtn = ui.body.querySelector("#ck-new");
        if (newBtn) newBtn.onclick = resetCake;
      }

      ui.hintBtn.onclick = () => {
        if (frostProgress < 3) core.toast("Tap tombol 'Oles Krim' sampai 3/3 supaya krimnya tebal.");
        else if (placedToppings.length === 0) core.toast("Pilih sampai 3 topping favorit untuk hiasan.");
        else if (!hasCandle) core.toast("Coba pasang lilin lalu tiup untuk bonus +4 koin!");
        else if (candleLit) core.toast("Tap 'Tiup Lilin!' sebelum menyimpan cupcake.");
        else core.toast("Sudah cantik! Tekan 'Selesai & Simpan Cupcake'.");
      };

      render();
    }
  };
})();
