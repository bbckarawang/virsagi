KT.register('bubblewrap', (() => {
  const ROWS = 8;
  const COLS = 6;
  let totalPopped = 0;

  // 4 variasi pola kerutan plastik (garis lipatan tajam & pantulan cahaya)
  const WRINKLE_PATTERNS = [
    `
      <path d="M18 28 L46 44 L36 68 M46 44 L76 30 M46 44 L68 74 M22 58 L36 68 L48 84 M58 18 L52 38" stroke="rgba(255,255,255,0.65)" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M14 48 L36 52 L54 40 L84 46 M38 22 L42 42 L64 62" stroke="rgba(255,255,255,0.28)" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <path d="M28 32 L50 50 L40 72 M50 50 L74 38" stroke="rgba(0,0,0,0.45)" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      <polygon points="36,36 58,42 48,62" fill="rgba(255,255,255,0.12)"/>
    `,
    `
      <path d="M26 20 L48 48 L22 66 M48 48 L78 52 M48 48 L60 22 M38 78 L52 60 L72 76" stroke="rgba(255,255,255,0.62)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M18 38 L44 46 L72 28 M30 72 L50 56 L78 62" stroke="rgba(0,0,0,0.42)" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M36 30 L58 36 L66 56" stroke="rgba(255,255,255,0.3)" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <polygon points="44,34 62,48 40,58" fill="rgba(255,255,255,0.1)"/>
    `,
    `
      <path d="M20 40 L44 36 L62 56 L82 42 M44 36 L52 18 M62 56 L46 80 M26 68 L48 54" stroke="rgba(255,255,255,0.68)" stroke-width="2.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M24 32 L54 44 L76 34 M34 64 L56 62 L74 72" stroke="rgba(0,0,0,0.46)" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <polygon points="28,44 52,38 46,60" fill="rgba(255,255,255,0.13)"/>
    `,
    `
      <path d="M30 22 L42 52 L20 56 M42 52 L74 26 M42 52 L70 72 M56 18 L54 40 L80 48 M34 76 L50 64" stroke="rgba(255,255,255,0.6)" stroke-width="2.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M22 46 L46 42 L68 58 M48 26 L46 66" stroke="rgba(0,0,0,0.42)" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      <polygon points="38,34 60,44 48,66" fill="rgba(255,255,255,0.11)"/>
    `
  ];

  function createWrinkleSVG() {
    const pattern = WRINKLE_PATTERNS[Math.floor(Math.random() * WRINKLE_PATTERNS.length)];
    const rot = Math.floor(Math.random() * 360);
    return `
      <svg class="bw-wrinkle" viewBox="0 0 100 100" style="transform: rotate(${rot}deg);">
        ${pattern}
      </svg>
    `;
  }

  function mount(container) {
    totalPopped = 0;
    container.innerHTML = `
      <style>
        .bw-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
          width: 100%;
        }
        .bw-info {
          font-size: 13px;
          color: #9aa4c7;
          font-variant-numeric: tabular-nums;
        }
        .bw-sheet {
          display: grid;
          grid-template-columns: repeat(${COLS}, 1fr);
          gap: 8px;
          padding: 14px;
          background:
            radial-gradient(circle at 20% 20%, rgba(255,255,255,0.08), transparent 45%),
            linear-gradient(145deg, rgba(255,255,255,0.11), rgba(255,255,255,0.03));
          border: 1px solid rgba(255,255,255,0.16);
          border-radius: 18px;
          box-shadow: inset 0 0 18px rgba(255,255,255,0.05), 0 12px 26px rgba(0,0,0,0.34);
          width: 100%;
          max-width: 340px;
          touch-action: none;
        }
        .bw-bubble {
          aspect-ratio: 1 / 1;
          border-radius: 50%;
          border: 1px solid rgba(255,255,255,0.38);
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(circle at 30% 26%, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.32) 18%, transparent 32%),
            radial-gradient(circle at 50% 45%, rgba(200,220,255,0.22), rgba(90,115,175,0.18) 68%, rgba(20,28,52,0.38));
          box-shadow:
            inset -2px -4px 7px rgba(0,0,0,0.28),
            inset 2px 2px 5px rgba(255,255,255,0.35),
            0 3px 6px rgba(0,0,0,0.26);
          cursor: pointer;
          transition: transform 0.08s ease, box-shadow 0.12s ease, border-color 0.12s ease;
        }
        .bw-bubble.popped {
          transform: scale(0.9);
          border-color: rgba(255,255,255,0.18);
          background:
            radial-gradient(circle at 46% 52%, rgba(0,0,0,0.52) 0%, rgba(15,20,36,0.36) 52%, rgba(190,205,230,0.14) 82%, rgba(255,255,255,0.22) 100%);
          box-shadow:
            inset 0 4px 10px rgba(0,0,0,0.62),
            inset 0 -1px 3px rgba(255,255,255,0.18);
        }
        .bw-wrinkle {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          opacity: 0;
          animation: bwCrinkle 0.14s ease-out forwards;
        }
        @keyframes bwCrinkle {
          0%   { opacity: 0; transform: scale(1.25); }
          100% { opacity: 0.92; }
        }
      </style>
      <div class="bw-wrap">
        <div class="bw-info" id="bw-info">Pecah: 0 / ${ROWS * COLS}</div>
        <div class="bw-sheet" id="bw-sheet"></div>
        <button class="kt-btn" id="bw-reset">🔄 Lembar Baru</button>
      </div>
    `;

    const sheet = container.querySelector('#bw-sheet');
    const info = container.querySelector('#bw-info');

    function updateInfo() {
      info.textContent = `Pecah: ${totalPopped} / ${ROWS * COLS}`;
    }

    function popBubble(el) {
      if (!el || !el.classList.contains('bw-bubble') || el.classList.contains('popped')) return;
      el.classList.add('popped');
      el.innerHTML = createWrinkleSVG();

      totalPopped++;
      updateInfo();
      const pitch = 0.88 + Math.random() * 0.28;
      KTAudio.bubblePop(pitch);
      if (totalPopped === ROWS * COLS) {
        KT.toast('Semua gelembung pecah! 🎉');
      }
    }

    function buildSheet() {
      totalPopped = 0;
      sheet.innerHTML = '';
      for (let i = 0; i < ROWS * COLS; i++) {
        const b = document.createElement('div');
        b.className = 'bw-bubble';
        sheet.appendChild(b);
      }
      updateInfo();
    }

    let dragging = false;
    sheet.addEventListener('pointerdown', (e) => {
      KTAudio.unlock();
      dragging = true;
      popBubble(document.elementFromPoint(e.clientX, e.clientY));
    });
    sheet.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      popBubble(document.elementFromPoint(e.clientX, e.clientY));
    });
    const stopDrag = () => { dragging = false; };
    sheet.addEventListener('pointerup', stopDrag);
    sheet.addEventListener('pointercancel', stopDrag);

    container.querySelector('#bw-reset').addEventListener('click', () => {
      KTAudio.clickSoft();
      buildSheet();
      KT.toast('Lembar baru siap dipecahkan');
    });

    buildSheet();
  }

  return { mount, unmount() {} };
})());
