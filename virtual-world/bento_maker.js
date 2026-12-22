// bento_maker.js — Mini-game santai menyusun & menghias kotak bekal piknik (Bento)
(function () {
  window.CookingGames = window.CookingGames || {};

  const SLOTS = [
    { id: "nasi",  label: "Nasi Utama", bg: "#fef3c722", border: "#fcd34d" },
    { id: "lauk",  label: "Lauk Utama", bg: "#fed7aa22", border: "#fb923c" },
    { id: "sayur", label: "Pelengkap",  bg: "#bbf7d022", border: "#4ade80" },
    { id: "buah",  label: "Buah/Hiasan",bg: "#fbcfe822", border: "#f472b6" }
  ];

  const CHOICES = {
    nasi: [
      { id: "onigiri",   name: "Onigiri",     icon: "🍙" },
      { id: "nasi_bear", name: "Nasi Beruang",icon: "🐻" },
      { id: "nasi_cat",  name: "Nasi Kucing", icon: "🐱" },
      { id: "nasi_gorg", name: "Nasi Goreng", icon: "🍚" }
    ],
    lauk: [
      { id: "egg_roll",  name: "Tamagoyaki",  icon: "🥚" },
      { id: "chicken",   name: "Karage",      icon: "🍗" },
      { id: "shrimp",    name: "Ebi Furai",   icon: "🍤" },
      { id: "sausage",   name: "Sosis Gurita",icon: "🐙" }
    ],
    sayur: [
      { id: "broccoli",  name: "Brokoli",     icon: "🥦" },
      { id: "corn",      name: "Jagung",      icon: "🌽" },
      { id: "tomato",    name: "Tomat Ceri",  icon: "🍅" },
      { id: "edamame",   name: "Edamame",     icon: "🫛" }
    ],
    buah: [
      { id: "strawberry",name: "Stroberi",    icon: "🍓" },
      { id: "apple",     name: "Apel Kelinci",icon: "🍎" },
      { id: "heart",     name: "Nori Hati",   icon: "❤️" },
      { id: "star",      name: "Keju Bintang",icon: "⭐" }
    ]
  };

  window.CookingGames.bento_maker = {
    start(ui, core) {
      let activeSlot = "nasi";
      let box = { nasi: null, lauk: null, sayur: null, buah: null };
      let boxTheme = "#7c2d12"; // cokelat kayu hangat
      let bentoNote = "";
      let finished = null;

      const THEMES = [
        { name: "Kayu", color: "#7c2d12" },
        { name: "Pastel", color: "#be185d" },
        { name: "Matcha", color: "#14532d" },
        { name: "Malam", color: "#312e81" }
      ];

      function filledCount() {
        return SLOTS.filter((s) => !!box[s.id]).length;
      }

      function randomize() {
        SLOTS.forEach((s) => {
          const list = CHOICES[s.id];
          box[s.id] = list[Math.floor(Math.random() * list.length)];
        });
        finished = null;
        window.AudioSFX?.playPop?.();
        render();
      }

      function render() {
        const count = filledCount();
        const themeBtns = THEMES.map(
          (t) => `
            <button data-theme="${t.color}" style="
              width:26px;height:26px;border-radius:99px;background:${t.color};
              border:2px solid ${boxTheme === t.color ? "#fff" : "rgba(255,255,255,0.25)"};
              cursor:pointer;
            " title="Kotak ${t.name}"></button>
          `
        ).join("");

        const gridHtml = SLOTS.map((s) => {
          const item = box[s.id];
          const isSelected = activeSlot === s.id;
          return `
            <button data-slot="${s.id}" style="
              height:92px; border-radius:14px; padding:8px; cursor:pointer;
              background:${item ? s.bg : "rgba(255,255,255,0.06)"};
              border:2px solid ${isSelected ? "#fbbf24" : item ? s.border : "rgba(255,255,255,0.2)"};
              display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px;
              color:#fff; transition:transform .12s ease;
            ">
              <span style="font-size:${item ? "36px" : "22px"};line-height:1;">${item ? item.icon : "＋"}</span>
              <span style="font-size:11px;font-weight:${item ? "700" : "500"};opacity:${item ? "1" : "0.65"};">
                ${item ? item.name : s.label}
              </span>
            </button>
          `;
        }).join("");

        const currentSlotObj = SLOTS.find((s) => s.id === activeSlot);
        const choiceButtons = (CHOICES[activeSlot] || [])
          .map((item) => {
            const isPicked = box[activeSlot]?.id === item.id;
            return `
              <button data-pick="${item.id}" style="
                padding:10px 6px; border-radius:12px; cursor:pointer;
                background:${isPicked ? "rgba(251,191,36,0.22)" : "rgba(255,255,255,0.07)"};
                border:1px solid ${isPicked ? "#fbbf24" : "rgba(255,255,255,0.14)"};
                color:#fff; display:flex; flex-direction:column; align-items:center; gap:4px; font-size:11px;
              ">
                <span style="font-size:26px;">${item.icon}</span>
                <span>${item.name}</span>
              </button>
            `;
          })
          .join("");

        const doneBanner = finished
          ? `
            <div style="
              margin-top:12px; padding:12px; border-radius:14px; text-align:center;
              background:rgba(16,185,129,0.16); border:1px solid rgba(16,185,129,0.45);
            ">
              <div style="font-size:28px;">🍱✨</div>
              <div style="font-weight:700;font-size:14px;margin-top:2px;">Bento Piknik Siap Dibawa!</div>
              <div style="font-size:12px;opacity:0.88;margin-top:2px;">
                +${finished.coins} Koin • Masuk inventaris ${finished.isNew ? "• Resep Baru!" : ""}
              </div>
              ${bentoNote ? `<div style="font-size:11px;font-style:italic;opacity:0.85;margin-top:6px;">Catatan: "${bentoNote}"</div>` : ""}
              <div style="display:flex;gap:8px;margin-top:10px;">
                <button id="bt-table" style="
                  flex:1; padding:9px; border-radius:10px; border:1px solid rgba(255,255,255,0.25);
                  background:rgba(255,255,255,0.1); color:#fff; font-weight:600; font-size:12px;
                ">🎁 Taruh di Meja Ngobrol</button>
                <button id="bt-new" style="
                  flex:1; padding:9px; border-radius:10px; border:0;
                  background:linear-gradient(135deg,#10b981,#06b6d4); color:#fff; font-weight:700; font-size:12px;
                ">Bikin Lagi</button>
              </div>
            </div>
          `
          : "";

        ui.body.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <div style="font-size:12px;opacity:0.85;">Pilih warna kotak:</div>
            <div style="display:flex;gap:6px;align-items:center;">${themeBtns}</div>
          </div>

          <div style="
            padding:12px; border-radius:18px; background:${boxTheme};
            border:3px solid rgba(255,255,255,0.28); box-shadow:0 8px 24px rgba(0,0,0,0.35);
          ">
            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">
              ${gridHtml}
            </div>
          </div>

          <div style="margin-top:12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <div style="font-size:12px;font-weight:700;">Isi untuk: ${currentSlotObj.label}</div>
              <button id="bt-random" style="
                background:rgba(255,255,255,0.1);border:0;color:#fde68a;border-radius:8px;
                padding:4px 8px;font-size:11px;cursor:pointer;
              ">🎲 Acak Cantik</button>
            </div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
              ${choiceButtons}
            </div>
          </div>

          <div style="margin-top:10px;display:flex;flex-direction:column;gap:8px;">
            <input id="bt-note" type="text" maxlength="40" placeholder="Tulis pesan manis di tutup bento (opsional)..." value="${bentoNote.replace(/"/g, "&quot;")}" style="
              width:100%; box-sizing:border-box; padding:10px 12px; border-radius:12px;
              border:1px solid rgba(255,255,255,0.16); background:rgba(255,255,255,0.06);
              color:#fff; font-size:12px; outline:none;
            " />
            <div style="display:flex;gap:8px;">
              <button id="bt-clear" style="
                flex:1; padding:11px; border-radius:12px; border:1px solid rgba(255,255,255,0.18);
                background:rgba(255,255,255,0.08); color:#fff; font-weight:600; font-size:13px;
              ">Kosongkan</button>
              <button id="bt-finish" style="
                flex:2; padding:11px; border-radius:12px; border:0;
                background:linear-gradient(135deg,#f59e0b,#ec4899); color:#fff; font-weight:700; font-size:13px;
              ">🍱 Kemas Bento (${count}/4)</button>
            </div>
          </div>

          ${doneBanner}
        `;

        ui.body.querySelectorAll("[data-theme]").forEach((btn) => {
          btn.onclick = () => {
            boxTheme = btn.dataset.theme;
            window.AudioSFX?.playPop?.();
            render();
          };
        });

        ui.body.querySelectorAll("[data-slot]").forEach((btn) => {
          btn.onclick = () => {
            activeSlot = btn.dataset.slot;
            window.AudioSFX?.playPop?.();
            render();
          };
        });

        ui.body.querySelectorAll("[data-pick]").forEach((btn) => {
          btn.onclick = () => {
            const pick = (CHOICES[activeSlot] || []).find((i) => i.id === btn.dataset.pick);
            if (!pick) return;
            box[activeSlot] = pick;
            finished = null;
            window.AudioSFX?.playPop?.();

            // Otomatis pindah ke petak kosong berikutnya biar praktis
            const nextEmpty = SLOTS.find((s) => !box[s.id]);
            if (nextEmpty) activeSlot = nextEmpty.id;
            render();
          };
        });

        const noteInput = ui.body.querySelector("#bt-note");
        if (noteInput) {
          noteInput.oninput = (e) => {
            bentoNote = e.target.value;
          };
        }

        ui.body.querySelector("#bt-random").onclick = randomize;

        ui.body.querySelector("#bt-clear").onclick = () => {
          box = { nasi: null, lauk: null, sayur: null, buah: null };
          activeSlot = "nasi";
          bentoNote = "";
          finished = null;
          window.AudioSFX?.playPop?.();
          render();
        };

        ui.body.querySelector("#bt-finish").onclick = () => {
          if (filledCount() < 4) {
            core.toast("Isi ke-4 petak bento dulu biar lengkap ya!");
            return;
          }
          const isNew = core.unlockRecipe("bento_special");
          const coins = 18 + (bentoNote.trim() ? 4 : 0) + (isNew ? 10 : 0);
          core.addToInventory("bento_special", 1);
          core.addCoins(coins, "Bento Piknik");
          ui.refreshCoins();
          finished = { coins, isNew };
          render();
        };

        const tableBtn = ui.body.querySelector("#bt-table");
        if (tableBtn) {
          tableBtn.onclick = () => {
            core.setTableGift("bento_special", "Desy");
          };
        }

        const newBtn = ui.body.querySelector("#bt-new");
        if (newBtn) {
          newBtn.onclick = () => {
            box = { nasi: null, lauk: null, sayur: null, buah: null };
            activeSlot = "nasi";
            bentoNote = "";
            finished = null;
            render();
          };
        }
      }

      ui.hintBtn.onclick = () => {
        const empty = SLOTS.find((s) => !box[s.id]);
        if (empty) {
          core.toast(`Tap petak "${empty.label}" lalu pilih isian favoritmu di bawah.`);
        } else {
          core.toast("Semua petak penuh! Tulis pesan manis (bonus +4 koin) lalu tekan Kemas Bento.");
        }
      };

      render();
    }
  };
})();
