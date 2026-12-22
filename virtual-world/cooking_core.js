// cooking_core.js — Pusat data, npoint.io sync, toast & registry game masak
(function () {
  const NPOINT_URL = "https://api.npoint.io/06278a986aee142dc219";

  const DEFAULT_STATE = {
    coins: 100,
    unlockedRecipes: ["es_teh", "nasi_goreng"],
    inventory: {},
    tableGift: null,
    stats: { totalCooked: 0, bestGerobak: 0, bestBbq: 0, bestBerdua: 0 }
  };

  let state = JSON.parse(localStorage.getItem("virsagi_cooking_state") || "null") || { ...DEFAULT_STATE };
  let activeGame = null;
  let saveTimer = null;

  const CookingCore = {
    // Daftar game & lokasinya di peta VirSagiLand
    games: {
      merge_resep:     { id: "merge_resep",     title: "Merge & Match Resep",   area: "house",   icon: "📖" },
      dapur_kucing:    { id: "dapur_kucing",    title: "Dapur Kucing VirSagi",  area: "house",   icon: "🐱" },
      dapur_berdua:    { id: "dapur_berdua",    title: "Dapur Berdua (Co-op)",  area: "house",   icon: "👩‍❤️‍👨" },
      barista:         { id: "barista",         title: "Barista Aesthetic",     area: "cafe",    icon: "🍵" },
      cake_decor:      { id: "cake_decor",      title: "Dekorasi Kue / Cupcake",area: "cafe",    icon: "🧁" },
      gerobak_virsagi: { id: "gerobak_virsagi", title: "Gerobak VirSagi",       area: "mall",    icon: "🛒" },
      bento_maker:     { id: "bento_maker",     title: "Bekal Piknik / Bento",  area: "beach",   icon: "🍱" },
      bbq_pantai:      { id: "bbq_pantai",      title: "Bakar-Bakar / BBQ",     area: "beach",   icon: "🍢" }
    },

    getState() { return state; },

    async syncFromCloud() {
      try {
        const res = await fetch(NPOINT_URL, { cache: "no-store" });
        if (!res.ok) return state;
        const data = await res.json();
        state = {
          ...DEFAULT_STATE,
          ...data,
          stats: { ...DEFAULT_STATE.stats, ...(data.stats || {}) }
        };
        localStorage.setItem("virsagi_cooking_state", JSON.stringify(state));
        return state;
      } catch (err) {
        this.toast("Mode offline: pakai data lokal sementara");
        return state;
      }
    },

    saveToCloud(immediate = false) {
      localStorage.setItem("virsagi_cooking_state", JSON.stringify(state));
      clearTimeout(saveTimer);
      const push = async () => {
        try {
          await fetch(NPOINT_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(state)
          });
        } catch (_) {
          // tetap aman di localStorage
        }
      };
      if (immediate) push();
      else saveTimer = setTimeout(push, 800);
    },

    addCoins(amount, reason = "") {
      state.coins = Math.max(0, (state.coins || 0) + amount);
      this.saveToCloud();
      if (amount > 0) this.toast(`+${amount} Koin ${reason ? "• " + reason : ""}`);
      if (window.AudioSFX?.playDing) window.AudioSFX.playDing();
    },

    unlockRecipe(recipeId) {
      if (!state.unlockedRecipes.includes(recipeId)) {
        state.unlockedRecipes.push(recipeId);
        this.saveToCloud();
        const item = window.COOKED_ITEMS?.[recipeId];
        this.toast(`Resep baru terbuka: ${item ? item.name : recipeId}!`);
        return true;
      }
      return false;
    },

    addToInventory(itemId, qty = 1) {
      state.inventory[itemId] = (state.inventory[itemId] || 0) + qty;
      state.stats.totalCooked = (state.stats.totalCooked || 0) + qty;
      this.saveToCloud();

      // Jembatan ke inventaris VirSagiLand lama jika ada fungsi addItem di items.js / engine.js
      if (typeof window.addItemToInventory === "function") {
        window.addItemToInventory(itemId, qty);
      }
    },

    setTableGift(itemId, by = "Desy") {
      if (!state.inventory[itemId] || state.inventory[itemId] <= 0) return false;
      state.inventory[itemId] -= 1;
      state.tableGift = { itemId, by, at: Date.now() };
      this.saveToCloud(true);
      this.toast("Hidangan ditaruh di meja Ruang Ngobrol!");
      return true;
    },

    // Toast custom (tanpa alert browser bawaan)
    toast(msg) {
      let el = document.getElementById("virsagi-cook-toast");
      if (!el) {
        el = document.createElement("div");
        el.id = "virsagi-cook-toast";
        el.style.cssText = `
          position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%);
          background: rgba(32, 24, 38, 0.92); color: #fff; padding: 10px 16px;
          border-radius: 999px; font-size: 13px; z-index: 99999; pointer-events: none;
          box-shadow: 0 6px 20px rgba(0,0,0,0.3); opacity: 0; transition: opacity .22s ease;
          max-width: 88vw; text-align: center;
        `;
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.style.opacity = "1";
      clearTimeout(el._t);
      el._t = setTimeout(() => (el.style.opacity = "0"), 2200);
    },

    // Overlay container standar mobile-first untuk semua mini-game masak
    openOverlay(gameId) {
      const meta = this.games[gameId];
      if (!meta) return null;
      this.closeOverlay();

      const wrap = document.createElement("div");
      wrap.id = "virsagi-cook-overlay";
      wrap.style.cssText = `
        position: fixed; inset: 0; z-index: 9000; background: #1e1824; color: #fff;
        display: flex; flex-direction: column; max-width: 480px; margin: 0 auto;
        font-family: system-ui, -apple-system, sans-serif; touch-action: manipulation;
      `;
      wrap.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:rgba(255,255,255,0.06);border-bottom:1px solid rgba(255,255,255,0.1);">
          <button id="vc-back" style="background:rgba(255,255,255,0.12);border:0;color:#fff;border-radius:10px;padding:6px 10px;font-size:16px;">←</button>
          <div style="font-weight:700;font-size:14px;">${meta.icon} ${meta.title}</div>
          <div style="display:flex;gap:6px;align-items:center;">
            <span id="vc-coins" style="font-size:12px;background:#f59e0b22;color:#fbbf24;padding:4px 8px;border-radius:999px;">🪙 ${state.coins}</span>
            <button id="vc-hint" style="background:#3b82f633;border:1px solid #60a5fa55;color:#bfdbfe;border-radius:10px;padding:5px 9px;font-size:12px;">💡 Hint</button>
          </div>
        </div>
        <div id="vc-body" style="flex:1;overflow-y:auto;padding:12px;"></div>
      `;
      document.body.appendChild(wrap);

      const fab = document.getElementById("vc-fab-btn");
      if (fab) fab.style.display = "none";

      wrap.querySelector("#vc-back").onclick = () => this.closeOverlay();
      activeGame = gameId;
      return {
        body: wrap.querySelector("#vc-body"),
        hintBtn: wrap.querySelector("#vc-hint"),
        refreshCoins: () => {
          const c = wrap.querySelector("#vc-coins");
          if (c) c.textContent = `🪙 ${state.coins}`;
        }
      };
    },

    closeOverlay() {
      const el = document.getElementById("virsagi-cook-overlay");
      if (el) el.remove();
      activeGame = null;
    },

    open(gameId) {
      const mod = window.CookingGames?.[gameId];
      if (!mod || typeof mod.start !== "function") {
        this.toast("Game ini belum dimuat");
        return;
      }
      const ui = this.openOverlay(gameId);
      if (ui) mod.start(ui, this);
    }
  };
// Menu Hub Mengambang — akses cepat ke semua 8 game masak
  CookingCore.openHub = function () {
    this.closeOverlay();
    const areaLabel = {
      house: "Rumah VirSagi",
      cafe: "Kafe",
      mall: "Mal / Stasiun",
      beach: "Pantai / Gunung"
    };

    const cards = Object.values(this.games).map(g => `
      <button data-vc-open="${g.id}" style="
        background: rgba(255,255,255,0.07);
        border: 1px solid rgba(255,255,255,0.14);
        border-radius: 14px;
        padding: 12px 10px;
        color: #fff;
        text-align: left;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 4px;
      ">
        <span style="font-size:26px;">${g.icon}</span>
        <span style="font-weight:700;font-size:12.5px;line-height:1.25;">${g.title}</span>
        <span style="font-size:10px;opacity:0.7;">📍 ${areaLabel[g.area] || g.area}</span>
      </button>
    `).join("");

    const wrap = document.createElement("div");
    wrap.id = "virsagi-cook-overlay";
    wrap.style.cssText = `
      position: fixed; inset: 0; z-index: 9000; background: #1e1824; color: #fff;
      display: flex; flex-direction: column; max-width: 480px; margin: 0 auto;
      font-family: system-ui, -apple-system, sans-serif;
    `;
    wrap.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:rgba(255,255,255,0.06);border-bottom:1px solid rgba(255,255,255,0.1);">
        <button id="vc-hub-close" style="background:rgba(255,255,255,0.12);border:0;color:#fff;border-radius:10px;padding:6px 10px;font-size:14px;">✕</button>
        <div style="font-weight:800;font-size:14px;">🍳 Dapur VirSagi</div>
        <span style="font-size:12px;background:#f59e0b22;color:#fbbf24;padding:4px 8px;border-radius:999px;">🪙 ${state.coins}</span>
      </div>
      <div style="flex:1;overflow-y:auto;padding:12px;display:grid;grid-template-columns:repeat(2,1fr);gap:10px;align-content:start;">
        ${cards}
      </div>
    `;
    document.body.appendChild(wrap);

    const fab = document.getElementById("vc-fab-btn");
    if (fab) fab.style.display = "none";

    wrap.querySelector("#vc-hub-close").onclick = () => this.closeOverlay();
    wrap.querySelectorAll("[data-vc-open]").forEach(btn => {
      btn.onclick = () => this.open(btn.dataset.vcOpen);
    });
  };

  function injectCookFab() {
    if (document.getElementById("vc-fab-btn")) return;
    const fab = document.createElement("button");
    fab.id = "vc-fab-btn";
    fab.type = "button";
    fab.textContent = "🍳";
    fab.title = "Buka Dapur VirSagi";
    fab.style.cssText = `
      display: none;
      position: fixed; left: 12px; top: 62px; z-index: 8500;
      width: 44px; height: 44px; border-radius: 50%;
      border: 2px solid rgba(255,255,255,0.45);
      background: linear-gradient(135deg, #f97316, #ec4899);
      color: #fff; font-size: 20px; cursor: pointer;
      box-shadow: 0 6px 18px rgba(0,0,0,0.45);
    `;
    fab.onclick = () => CookingCore.openHub();
    document.body.appendChild(fab);

    // Otomatis tampil hanya setelah login & saat overlay dapur tertutup
    setInterval(() => {
      const cookOpen = !!document.getElementById("virsagi-cook-overlay");
      const isVisible = (el) => {
        if (!el) return false;
        const st = getComputedStyle(el);
        return st.display !== "none" && st.visibility !== "hidden" && st.opacity !== "0";
      };

      const loginEl = document.querySelector("#login-screen, #loginScreen, #login-modal, #loginModal, .login-screen, #start-screen, #auth-screen, #role-screen, #role-select");
      const loginVisible = isVisible(loginEl);

      // Default false: hanya tampil jika login tidak terlihat DAN ada tanda sudah masuk game
      const inGame =
        (typeof myRole !== "undefined" && !!myRole) ||
        isVisible(document.querySelector("#game-screen, #gameScreen, #game-ui, #gameUI, #controls, #chat-input, #rn-overlay"));

      fab.style.display = (!loginVisible && inGame && !cookOpen) ? "block" : "none";
    }, 400);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectCookFab);
  } else {
    injectCookFab();
  }
  window.CookingCore = CookingCore;
  window.CookingGames = window.CookingGames || {};
  CookingCore.syncFromCloud();
})();
