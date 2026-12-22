// merge_resep.js — Mini-game santai gabungkan bahan & buka Buku Resep
(function () {
  window.CookingGames = window.CookingGames || {};

  function sameCombo(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    const s1 = [...a].sort().join("|");
    const s2 = [...b].sort().join("|");
    return s1 === s2;
  }

  window.CookingGames.merge_resep = {
    start(ui, core) {
      const ingredients = window.COOKING_INGREDIENTS || {};
      const cookedItems = window.COOKED_ITEMS || {};

      // Hanya ambil resep yang punya kombinasi bahan di items.js
      const recipes = Object.values(cookedItems).filter(
        (item) => Array.isArray(item.combo) && item.combo.length > 0
      );

      let bowl = [];
      let lastResult = null;

      function render() {
        const state = core.getState();
        const unlocked = state.unlockedRecipes || [];

        const slotsHtml = [0, 1, 2]
          .map((idx) => {
            const ingId = bowl[idx];
            const ing = ingId ? ingredients[ingId] : null;
            return `
              <button data-remove="${idx}" style="
                height:72px; border-radius:14px; border:2px dashed ${ing ? "#fbbf24" : "rgba(255,255,255,0.22)"};
                background:${ing ? "rgba(251,191,36,0.14)" : "rgba(255,255,255,0.04)"};
                color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px;
                font-size:12px; cursor:pointer;
              ">
                <span style="font-size:24px;">${ing ? ing.icon : "＋"}</span>
                <span style="opacity:${ing ? "1" : "0.45"};">${ing ? ing.name : "Slot " + (idx + 1)}</span>
              </button>
            `;
          })
          .join("");

        const resultHtml = lastResult
          ? `
            <div style="
              margin-top:10px; padding:10px 12px; border-radius:12px;
              background:rgba(16,185,129,0.16); border:1px solid rgba(16,185,129,0.4);
              display:flex; align-items:center; justify-content:space-between; gap:10px;
            ">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-size:28px;">${lastResult.icon}</span>
                <div>
                  <div style="font-weight:700;font-size:13px;">Berhasil: ${lastResult.name}!</div>
                  <div style="font-size:11px;opacity:0.85;">${lastResult.isNew ? "Resep baru terbuka • +15 Koin" : "Masuk inventaris • +5 Koin"}</div>
                </div>
              </div>
              <span style="font-size:11px;background:#10b98133;color:#a7f3d0;padding:3px 8px;border-radius:999px;">
                Stok: ${state.inventory[lastResult.id] || 0}
              </span>
            </div>
          `
          : "";

        const ingButtonsHtml = Object.values(ingredients)
          .map(
            (ing) => `
              <button data-add="${ing.id}" style="
                padding:8px 6px; border-radius:12px; border:1px solid rgba(255,255,255,0.12);
                background:rgba(255,255,255,0.07); color:#fff; display:flex; flex-direction:column;
                align-items:center; gap:3px; font-size:11px; cursor:pointer;
              ">
                <span style="font-size:22px;">${ing.icon}</span>
                <span>${ing.name}</span>
              </button>
            `
          )
          .join("");

        const recipeCardsHtml = recipes
          .map((r) => {
            const isOpen = unlocked.includes(r.id);
            const comboText = r.combo
              .map((id) => (ingredients[id] ? `${ingredients[id].icon} ${ingredients[id].name}` : id))
              .join(" + ");
            return `
              <div style="
                display:flex; align-items:center; justify-content:space-between; gap:10px;
                padding:9px 10px; border-radius:12px;
                background:${isOpen ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.03)"};
                border:1px solid ${isOpen ? "rgba(251,191,36,0.35)" : "rgba(255,255,255,0.08)"};
              ">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span style="font-size:24px;filter:${isOpen ? "none" : "grayscale(1) opacity(0.4)"};">${isOpen ? r.icon : "❔"}</span>
                  <div>
                    <div style="font-weight:700;font-size:13px;">${isOpen ? r.name : "Resep Terkunci"}</div>
                    <div style="font-size:11px;opacity:0.75;">
                      ${isOpen ? comboText : `Butuh ${r.combo.length} bahan rahasia`}
                    </div>
                  </div>
                </div>
                <span style="font-size:11px;opacity:0.8;">
                  ${isOpen ? `×${state.inventory[r.id] || 0}` : "🔒"}
                </span>
              </div>
            `;
          })
          .join("");

        ui.body.innerHTML = `
          <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:12px;">
            <div style="font-size:12px;opacity:0.8;margin-bottom:8px;">Mangkuk Racik (tap bahan untuk melepas)</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
              ${slotsHtml}
            </div>
            <div style="display:flex;gap:8px;margin-top:10px;">
              <button id="mr-clear" style="
                flex:1; padding:10px; border-radius:12px; border:1px solid rgba(255,255,255,0.18);
                background:rgba(255,255,255,0.08); color:#fff; font-weight:600; font-size:13px;
              ">Kosongkan</button>
              <button id="mr-cook" style="
                flex:2; padding:10px; border-radius:12px; border:0;
                background:linear-gradient(135deg,#f59e0b,#ec4899); color:#fff; font-weight:700; font-size:13px;
              ">🍳 Gabungkan</button>
            </div>
            ${resultHtml}
          </div>

          <div style="margin-top:14px;">
            <div style="font-size:12px;font-weight:700;opacity:0.85;margin-bottom:8px;">🧺 Rak Bahan</div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
              ${ingButtonsHtml}
            </div>
          </div>

          <div style="margin-top:16px;padding-bottom:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <div style="font-size:12px;font-weight:700;opacity:0.85;">📖 Buku Resep</div>
              <div style="font-size:11px;opacity:0.7;">
                ${recipes.filter((r) => unlocked.includes(r.id)).length}/${recipes.length} terbuka
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${recipeCardsHtml}
            </div>
          </div>
        `;

        // Event: hapus dari mangkuk
        ui.body.querySelectorAll("[data-remove]").forEach((btn) => {
          btn.onclick = () => {
            const i = Number(btn.dataset.remove);
            if (bowl[i]) {
              bowl.splice(i, 1);
              window.AudioSFX?.playPop?.();
              render();
            }
          };
        });

        // Event: tambah bahan ke mangkuk
        ui.body.querySelectorAll("[data-add]").forEach((btn) => {
          btn.onclick = () => {
            const id = btn.dataset.add;
            if (bowl.length >= 3) {
              core.toast("Mangkuk penuh (maks 3 bahan)");
              return;
            }
            if (bowl.includes(id)) {
              core.toast("Bahan itu sudah ada di mangkuk");
              return;
            }
            bowl.push(id);
            window.AudioSFX?.playPop?.();
            render();
          };
        });

        // Kosongkan
        ui.body.querySelector("#mr-clear").onclick = () => {
          bowl = [];
          lastResult = null;
          window.AudioSFX?.playPop?.();
          render();
        };

        // Gabungkan
        ui.body.querySelector("#mr-cook").onclick = () => {
          if (bowl.length < 2) {
            core.toast("Pilih minimal 2 bahan dulu ya");
            return;
          }

          const match = recipes.find((r) => sameCombo(r.combo, bowl));
          if (!match) {
            window.AudioSFX?.playFail?.();
            lastResult = null;
            core.toast("Kombinasi belum pas, coba racik lagi!");
            bowl = [];
            render();
            return;
          }

          const isNew = core.unlockRecipe(match.id);
          core.addToInventory(match.id, 1);
          core.addCoins(isNew ? 15 : 5, isNew ? "Resep baru!" : match.name);
          ui.refreshCoins();

          lastResult = { ...match, isNew };
          bowl = [];
          render();
        };
      }

      // Tombol Hint di header overlay
      ui.hintBtn.onclick = () => {
        const unlocked = core.getState().unlockedRecipes || [];
        const locked = recipes.filter((r) => !unlocked.includes(r.id));
        if (locked.length === 0) {
          core.toast("Semua resep di Buku Resep sudah terbuka!");
          return;
        }
        const pick = locked[0];
        const firstIng = ingredients[pick.combo[0]];
        core.toast(
          `Petunjuk: salah satu resep butuh ${pick.combo.length} bahan, dimulai dari ${firstIng ? firstIng.icon + " " + firstIng.name : pick.combo[0]}`
        );
      };

      render();
    }
  };
})();
