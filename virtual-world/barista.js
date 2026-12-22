// barista.js — Mini-game merakit minuman aesthetic (hold-to-pour & aduk ASMR)
(function () {
  window.CookingGames = window.CookingGames || {};

  const DRINKS = [
    {
      id: "matcha_latte",
      name: "Matcha Latte",
      icon: "🍵",
      layers: [
        { label: "Es Batu", type: "ice", color: "#dbeafe" },
        { label: "Susu Segar", type: "pour", color: "#fef3c7", target: 42 },
        { label: "Matcha", type: "pour", color: "#4ade80", target: 35 }
      ]
    },
    {
      id: "es_cokelat",
      name: "Es Cokelat Oreo",
      icon: "🍫",
      layers: [
        { label: "Es Batu", type: "ice", color: "#dbeafe" },
        { label: "Susu Segar", type: "pour", color: "#fff7ed", target: 38 },
        { label: "Cokelat Kental", type: "pour", color: "#7c2d12", target: 38 },
        { label: "Remah Oreo", type: "topping", color: "#1f2937" }
      ]
    },
    {
      id: "es_cendol",
      name: "Es Cendol",
      icon: "🥤",
      layers: [
        { label: "Gula Aren", type: "pour", color: "#92400e", target: 25 },
        { label: "Cendol Hijau", type: "topping", color: "#22c55e" },
        { label: "Santan & Susu", type: "pour", color: "#fefce8", target: 48 }
      ]
    },
    {
      id: "es_teh",
      name: "Es Teh Manis",
      icon: "🧋",
      layers: [
        { label: "Es Batu", type: "ice", color: "#dbeafe" },
        { label: "Teh Hangat", type: "pour", color: "#b45309", target: 52 },
        { label: "Sirup Gula", type: "pour", color: "#fde68a", target: 22 }
      ]
    }
  ];

  window.CookingGames.barista = {
    start(ui, core) {
      let selected = null;
      let stepIdx = 0;
      let filledLayers = [];
      let currentFill = 0;
      let pourTimer = null;
      let stirCount = 0;
      let doneResult = null;
      let accuracyBonus = 0;

      function stopPour() {
        if (pourTimer) {
          clearInterval(pourTimer);
          pourTimer = null;
        }
      }

      function resetDrink(drink) {
        stopPour();
        selected = drink;
        stepIdx = 0;
        filledLayers = [];
        currentFill = 0;
        stirCount = 0;
        doneResult = null;
        accuracyBonus = 0;
        render();
      }

      function renderGlass() {
        const layersHtml = filledLayers
          .map((l) => {
            if (l.type === "ice") {
              return `
                <div style="
                  display:flex;justify-content:center;gap:6px;padding:4px 0;
                ">
                  <span style="width:18px;height:18px;border-radius:4px;background:rgba(219,234,254,0.85);border:1px solid #fff;display:inline-block;transform:rotate(-8deg);"></span>
                  <span style="width:18px;height:18px;border-radius:4px;background:rgba(219,234,254,0.85);border:1px solid #fff;display:inline-block;transform:rotate(12deg);"></span>
                  <span style="width:18px;height:18px;border-radius:4px;background:rgba(219,234,254,0.85);border:1px solid #fff;display:inline-block;transform:rotate(-5deg);"></span>
                </div>
              `;
            }
            if (l.type === "topping") {
              return `
                <div style="height:18px;background:${l.color};opacity:0.95;display:flex;align-items:center;justify-content:center;gap:4px;">
                  <span style="width:6px;height:6px;border-radius:99px;background:rgba(255,255,255,0.45);"></span>
                  <span style="width:6px;height:6px;border-radius:99px;background:rgba(255,255,255,0.45);"></span>
                  <span style="width:6px;height:6px;border-radius:99px;background:rgba(255,255,255,0.45);"></span>
                </div>
              `;
            }
            return `<div style="height:${l.pct}%;background:${l.color};transition:height .12s linear;"></div>`;
          })
          .join("");

        const activeLayer = selected?.layers[stepIdx];
        const livePourHtml =
          activeLayer && activeLayer.type === "pour" && currentFill > 0
            ? `<div id="br-live-layer" style="height:${currentFill}%;background:${activeLayer.color};opacity:0.92;"></div>`
            : "";

        const targetLinePct =
          activeLayer && activeLayer.type === "pour"
            ? Math.min(
                92,
                filledLayers
                  .filter((l) => l.type === "pour")
                  .reduce((s, l) => s + l.pct, 0) + activeLayer.target
              )
            : null;

        const targetLineHtml =
          targetLinePct !== null
            ? `<div style="position:absolute;left:0;right:0;bottom:${targetLinePct}%;border-top:2px dashed #fbbf24;pointer-events:none;">
                 <span style="position:absolute;right:4px;top:-16px;font-size:10px;color:#fbbf24;font-weight:700;">Garis pas</span>
               </div>`
            : "";

        return `
          <div style="display:flex;justify-content:center;margin:12px 0;">
            <div style="
              position:relative; width:150px; height:210px; border:3px solid rgba(255,255,255,0.65);
              border-top:0; border-radius:0 0 22px 22px; overflow:hidden;
              background:rgba(255,255,255,0.06); display:flex; flex-direction:column-reverse;
              box-shadow:inset 0 -8px 24px rgba(0,0,0,0.25);
              ${stirCount > 0 ? `filter:saturate(${1 + stirCount * 0.1});` : ""}
            ">
              ${layersHtml}
              ${livePourHtml}
              ${targetLineHtml}
            </div>
          </div>
        `;
      }

      function render() {
        if (!selected) {
          const cards = DRINKS.map(
            (d) => `
              <button data-pick="${d.id}" style="
                padding:14px 10px; border-radius:14px; border:1px solid rgba(255,255,255,0.14);
                background:rgba(255,255,255,0.07); color:#fff; display:flex; flex-direction:column;
                align-items:center; gap:6px; cursor:pointer;
              ">
                <span style="font-size:32px;">${d.icon}</span>
                <span style="font-weight:700;font-size:13px;">${d.name}</span>
                <span style="font-size:11px;opacity:0.7;">${d.layers.length} langkah</span>
              </button>
            `
          ).join("");

          ui.body.innerHTML = `
            <div style="text-align:center;margin-bottom:14px;">
              <div style="font-weight:700;font-size:15px;">Pilih Menu Kafe</div>
              <div style="font-size:12px;opacity:0.75;margin-top:2px;">Racik perlahan, dengarkan suara es & tuangan</div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">
              ${cards}
            </div>
          `;

          ui.body.querySelectorAll("[data-pick]").forEach((btn) => {
            btn.onclick = () => {
              const drink = DRINKS.find((d) => d.id === btn.dataset.pick);
              if (drink) {
                window.AudioSFX?.playPop?.();
                resetDrink(drink);
              }
            };
          });
          return;
        }

        const currentStep = selected.layers[stepIdx];
        const allLayersDone = stepIdx >= selected.layers.length;

        let actionHtml = "";
        if (doneResult) {
          actionHtml = `
            <div style="
              background:rgba(16,185,129,0.16); border:1px solid rgba(16,185,129,0.4);
              border-radius:14px; padding:12px; text-align:center;
            ">
              <div style="font-size:34px;">${selected.icon}</div>
              <div style="font-weight:700;font-size:14px;margin-top:4px;">${selected.name} Siap Disajikan!</div>
              <div style="font-size:12px;opacity:0.85;margin-top:2px;">
                +${doneResult.coins} Koin • Masuk inventaris ${doneResult.isNew ? "• Resep Baru!" : ""}
              </div>
              <div style="display:flex;gap:8px;margin-top:12px;">
                <button id="br-menu" style="flex:1;padding:10px;border-radius:12px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.08);color:#fff;font-weight:600;">Menu Lain</button>
                <button id="br-again" style="flex:1;padding:10px;border-radius:12px;border:0;background:linear-gradient(135deg,#10b981,#06b6d4);color:#fff;font-weight:700;">Bikin Lagi</button>
              </div>
            </div>
          `;
        } else if (allLayersDone) {
          actionHtml = `
            <div style="text-align:center;">
              <div style="font-size:12px;opacity:0.85;margin-bottom:8px;">Terakhir: Aduk minuman (${stirCount}/3)</div>
              <button id="br-stir" style="
                width:100%; padding:14px; border-radius:14px; border:0;
                background:linear-gradient(135deg,#f59e0b,#ec4899); color:#fff; font-weight:700; font-size:14px;
              ">🥄 Tap untuk Aduk (${stirCount}/3)</button>
            </div>
          `;
        } else if (currentStep.type === "pour") {
          actionHtml = `
            <div style="text-align:center;">
              <div style="font-size:12px;opacity:0.85;margin-bottom:8px;">
                Langkah ${stepIdx + 1}/${selected.layers.length}: Tahan untuk menuang <b>${currentStep.label}</b>
              </div>
              <button id="br-pour" style="
                width:100%; padding:14px; border-radius:14px; border:0; user-select:none; -webkit-user-select:none;
                background:linear-gradient(135deg,#38bdf8,#6366f1); color:#fff; font-weight:700; font-size:14px;
                touch-action:none;
              ">🫗 Tahan untuk Tuang ${currentStep.label}</button>
            </div>
          `;
        } else {
          actionHtml = `
            <div style="text-align:center;">
              <div style="font-size:12px;opacity:0.85;margin-bottom:8px;">
                Langkah ${stepIdx + 1}/${selected.layers.length}: Tambahkan <b>${currentStep.label}</b>
              </div>
              <button id="br-tap-add" style="
                width:100%; padding:14px; border-radius:14px; border:0;
                background:linear-gradient(135deg,#22c55e,#14b8a6); color:#fff; font-weight:700; font-size:14px;
              ">${currentStep.type === "ice" ? "🧊" : "✨"} Tambah ${currentStep.label}</button>
            </div>
          `;
        }

        ui.body.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <button id="br-back-menu" style="background:rgba(255,255,255,0.1);border:0;color:#fff;border-radius:10px;padding:6px 10px;font-size:12px;">← Daftar Menu</button>
            <div style="font-weight:700;font-size:14px;">${selected.icon} ${selected.name}</div>
            <div style="font-size:11px;opacity:0.7;">${Math.min(stepIdx + 1, selected.layers.length)}/${selected.layers.length}</div>
          </div>

          ${renderGlass()}

          <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:12px;">
            ${actionHtml}
          </div>
        `;

        ui.body.querySelector("#br-back-menu").onclick = () => {
          stopPour();
          selected = null;
          render();
        };

        const addBtn = ui.body.querySelector("#br-tap-add");
        if (addBtn) {
          addBtn.onclick = () => {
            if (currentStep.type === "ice") window.AudioSFX?.playIceClink?.();
            else window.AudioSFX?.playPop?.();
            filledLayers.push({ ...currentStep, pct: 0 });
            stepIdx += 1;
            render();
          };
        }

        const pourBtn = ui.body.querySelector("#br-pour");
        if (pourBtn) {
          const startPour = (e) => {
            e.preventDefault();
            if (pourTimer) return;
            window.AudioSFX?.playPour?.();
            pourTimer = setInterval(() => {
              currentFill = Math.min(currentStep.target + 18, currentFill + 2);
              const live = ui.body.querySelector("#br-live-layer");
              if (live) live.style.height = `${currentFill}%`;
              else render();
            }, 45);
          };

          const finishPour = () => {
            if (!pourTimer) return;
            stopPour();
            const diff = Math.abs(currentFill - currentStep.target);
            if (diff <= 6) {
              accuracyBonus += 5;
              core.toast(`Takaran ${currentStep.label} pas banget! (+5 bonus)`);
            } else {
              core.toast(`${currentStep.label} dituang`);
            }
            filledLayers.push({ ...currentStep, pct: Math.max(8, currentFill) });
            currentFill = 0;
            stepIdx += 1;
            render();
          };

          pourBtn.addEventListener("pointerdown", startPour);
          pourBtn.addEventListener("pointerup", finishPour);
          pourBtn.addEventListener("pointercancel", finishPour);
          pourBtn.addEventListener("pointerleave", finishPour);
        }

        const stirBtn = ui.body.querySelector("#br-stir");
        if (stirBtn) {
          stirBtn.onclick = () => {
            stirCount += 1;
            window.AudioSFX?.playIceClink?.();
            if (stirCount >= 3) {
              const isNew = core.unlockRecipe(selected.id);
              const coins = 12 + accuracyBonus + (isNew ? 10 : 0);
              core.addToInventory(selected.id, 1);
              core.addCoins(coins, selected.name);
              ui.refreshCoins();
              doneResult = { coins, isNew };
            }
            render();
          };
        }

        const menuBtn = ui.body.querySelector("#br-menu");
        if (menuBtn) menuBtn.onclick = () => { selected = null; render(); };

        const againBtn = ui.body.querySelector("#br-again");
        if (againBtn) againBtn.onclick = () => resetDrink(selected);
      }

      ui.hintBtn.onclick = () => {
        if (!selected) {
          core.toast("Pilih salah satu menu kafe dulu buat mulai meracik.");
          return;
        }
        const s = selected.layers[stepIdx];
        if (!s) core.toast("Tap tombol Aduk 3 kali biar lapisan minuman menyatu!");
        else if (s.type === "pour") core.toast(`Tahan tombol Tuang sampai permukaan ${s.label} sejajar garis kuning putus-putus.`);
        else core.toast(`Cukup tap tombol sekali untuk menambahkan ${s.label}.`);
      };

      render();
    }
  };
})();
