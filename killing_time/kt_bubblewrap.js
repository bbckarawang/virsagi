KT.register('bubblewrap', (() => {
  const ROWS = 8;
  const COLS = 6;
  let totalPopped = 0;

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
          background: linear-gradient(145deg, rgba(255,255,255,0.1), rgba(255,255,255,0.03));
          border: 1px solid rgba(255,255,255,0.14);
          border-radius: 18px;
          box-shadow: inset 0 0 18px rgba(255,255,255,0.05), 0 12px 26px rgba(0,0,0,0.3);
          width: 100%;
          max-width: 340px;
          touch-action: none;
        }
        .bw-bubble {
          aspect-ratio: 1 / 1;
          border-radius: 50%;
          border: 1px solid rgba(255,255,255,0.35);
          background: radial-gradient(circle at 32% 28%, rgba(255,255,255,0.85), rgba(180,210,255,0.28) 45%, rgba(110,140,210,0.18));
          box-shadow: inset -2px -3px 6px rgba(0,0,0,0.25), 0 3px 6px rgba(0,0,0,0.25);
          cursor: pointer;
          transition: transform 0.08s ease, background 0.12s ease, box-shadow 0.12s ease;
        }
        .bw-bubble.popped {
          transform: scale(0.88);
          border-color: rgba(255,255,255,0.12);
          background: radial-gradient(circle at 50% 50%, rgba(255,255,255,0.08), rgba(0,0,0,0.22));
          box-shadow: inset 0 2px 6px rgba(0,0,0,0.45);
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
