KT.register('zipper', (() => {
  const TEETH = 26;
  let lastIndex = 0;

  function mount(container) {
    lastIndex = 0;
    container.innerHTML = `
      <style>
        .zp-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          width: 100%;
          height: 100%;
          justify-content: center;
        }
        .zp-pct {
          font-size: 14px;
          color: #9aa4c7;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
        }
        .zp-track {
          position: relative;
          width: 140px;
          height: 360px;
          border-radius: 26px;
          background: linear-gradient(90deg, #1b2240 0%, #252e54 45%, #252e54 55%, #1b2240 100%);
          border: 1px solid rgba(255,255,255,0.1);
          box-shadow: 0 14px 30px rgba(0,0,0,0.4), inset 0 0 14px rgba(0,0,0,0.35);
          overflow: hidden;
          touch-action: none;
          cursor: grab;
        }
        .zp-track:active { cursor: grabbing; }
        .zp-inside {
          position: absolute;
          left: 50%;
          top: 0;
          transform: translateX(-50%);
          width: 0;
          height: 0;
          background: linear-gradient(180deg, #ff7eb6, #7c8cff);
          border-radius: 0 0 40px 40px;
          opacity: 0.85;
        }
        .zp-tooth {
          position: absolute;
          width: 18px;
          height: 7px;
          border-radius: 3px;
          background: linear-gradient(180deg, #e2e8f0, #94a3b8);
          box-shadow: 0 1px 2px rgba(0,0,0,0.45);
          transition: transform 0.08s ease;
        }
        .zp-slider {
          position: absolute;
          left: 50%;
          top: 10px;
          transform: translateX(-50%);
          width: 34px;
          height: 62px;
          z-index: 5;
          pointer-events: none;
        }
        .zp-head {
          width: 34px;
          height: 28px;
          border-radius: 8px 8px 12px 12px;
          background: linear-gradient(145deg, #f8fafc, #94a3b8);
          border: 2px solid #475569;
          box-shadow: 0 4px 10px rgba(0,0,0,0.45);
        }
        .zp-pull {
          width: 16px;
          height: 36px;
          margin: -4px auto 0;
          border-radius: 5px 5px 8px 8px;
          border: 3px solid #cbd5e1;
          background: linear-gradient(180deg, #e2e8f0, #64748b);
          box-shadow: 0 4px 8px rgba(0,0,0,0.4);
        }
      </style>
      <div class="zp-wrap">
        <div class="zp-pct" id="zp-pct">Tertutup • 0%</div>
        <div class="zp-track" id="zp-track">
          <div class="zp-inside" id="zp-inside"></div>
          <div id="zp-teeth"></div>
          <div class="zp-slider" id="zp-slider">
            <div class="zp-head"></div>
            <div class="zp-pull"></div>
          </div>
        </div>
      </div>
    `;

    const track = container.querySelector('#zp-track');
    const inside = container.querySelector('#zp-inside');
    const teethWrap = container.querySelector('#zp-teeth');
    const slider = container.querySelector('#zp-slider');
    const pctEl = container.querySelector('#zp-pct');

    const teethNodes = [];
    for (let i = 0; i < TEETH; i++) {
      const y = 20 + i * 12;
      const t = document.createElement('div');
      t.className = 'zp-tooth';
      t.dataset.side = i % 2 === 0 ? 'L' : 'R';
      t.style.top = `${y}px`;
      t.style.left = '50%';
      t.style.marginLeft = i % 2 === 0 ? '-14px' : '-4px';
      teethWrap.appendChild(t);
      teethNodes.push({ el: t, side: i % 2 === 0 ? -1 : 1 });
    }

    function applyProgress(p) {
      const clamped = Math.max(0, Math.min(1, p));
      const idx = Math.round(clamped * TEETH);
      const yPos = 10 + clamped * 290;
      slider.style.top = `${yPos}px`;

      inside.style.height = `${yPos + 14}px`;
      inside.style.width = `${clamped * 76}px`;

      teethNodes.forEach((node, i) => {
        if (i < idx) {
          const spread = (1 - i / Math.max(1, idx)) * 32 + 12;
          node.el.style.transform = `translateX(${node.side * spread}px) rotate(${node.side * 12}deg)`;
        } else {
          node.el.style.transform = 'translateX(0px)';
        }
      });

      if (idx !== lastIndex) {
        const opening = idx > lastIndex;
        lastIndex = idx;
        KTAudio.zipTooth(opening);
      }

      const pct = Math.round(clamped * 100);
      const label = pct === 0 ? 'Tertutup' : pct === 100 ? 'Terbuka' : 'Menarik';
      pctEl.textContent = `${label} • ${pct}%`;
    }

    let dragging = false;
    function updateFromEvent(e) {
      const rect = track.getBoundingClientRect();
      const y = e.clientY - rect.top - 24;
      applyProgress(y / (rect.height - 64));
    }

    track.addEventListener('pointerdown', (e) => {
      KTAudio.unlock();
      dragging = true;
      track.setPointerCapture(e.pointerId);
      updateFromEvent(e);
    });
    track.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      updateFromEvent(e);
    });
    const end = () => { dragging = false; };
    track.addEventListener('pointerup', end);
    track.addEventListener('pointercancel', end);

    applyProgress(0);
  }

  return { mount, unmount() {} };
})());
