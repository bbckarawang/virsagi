KT.register('zipper', (() => {
  const TEETH = 28;
  const TOP_Y = 24;
  const BOTTOM_Y = 324;
  const CENTER_X = 80;
  const MAX_SPREAD = 42;
  const STEP_Y = (BOTTOM_Y - TOP_Y) / (TEETH - 1);

  let lastIndex = 0;

  // Rumus tunggal jarak bukaan agar kain & gigi selalu presisi sejajar
  function getSpread(y, headY) {
    if (y >= headY) return 0;
    const t = Math.min(1, (headY - y) / 280);
    return Math.pow(t, 0.88) * MAX_SPREAD;
  }

  function mount(container) {
    lastIndex = 0;
    container.innerHTML = `
      <style>
        .zp-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          width: 100%;
          height: 100%;
        }
        .zp-pct {
          font-size: 14px;
          color: #9aa4c7;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
        }
        .zp-track {
          position: relative;
          width: 160px;
          height: 360px;
          border-radius: 26px;
          overflow: hidden;
          border: 1px solid rgba(255,255,255,0.12);
          box-shadow: 0 14px 30px rgba(0,0,0,0.42), inset 0 0 16px rgba(0,0,0,0.35);
          touch-action: none;
          cursor: grab;
        }
        .zp-track:active { cursor: grabbing; }
        .zp-svg {
          width: 100%;
          height: 100%;
          display: block;
          pointer-events: none;
        }
        .zp-slider {
          position: absolute;
          left: 50%;
          top: 0;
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
          width: 15px;
          height: 34px;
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
          <svg class="zp-svg" viewBox="0 0 160 360" id="zp-svg" aria-hidden="true">
            <defs>
              <linearGradient id="zpInsideGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#f472b6"/>
                <stop offset="100%" stop-color="#818cf8"/>
              </linearGradient>
              <linearGradient id="zpFabricL" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#171d36"/>
                <stop offset="100%" stop-color="#273158"/>
              </linearGradient>
              <linearGradient id="zpFabricR" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#273158"/>
                <stop offset="100%" stop-color="#171d36"/>
              </linearGradient>
              <linearGradient id="zpToothGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#f1f5f9"/>
                <stop offset="100%" stop-color="#94a3b8"/>
              </linearGradient>
            </defs>
            <!-- Lapisan dalam (pink-ungu) -->
            <rect width="160" height="360" fill="url(#zpInsideGrad)"/>
            <!-- Kain penutup kiri & kanan yang mengikuti bentuk V -->
            <path id="zp-flap-l" fill="url(#zpFabricL)"/>
            <path id="zp-flap-r" fill="url(#zpFabricR)"/>
            <!-- Garis jahitan tipis di tepi kain -->
            <path id="zp-seam-l" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1.2" stroke-dasharray="4 4"/>
            <path id="zp-seam-r" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1.2" stroke-dasharray="4 4"/>
            <!-- Gigi resleting -->
            <g id="zp-teeth-layer"></g>
          </svg>
          <div class="zp-slider" id="zp-slider">
            <div class="zp-head"></div>
            <div class="zp-pull"></div>
          </div>
        </div>
      </div>
    `;

    const track = container.querySelector('#zp-track');
    const flapL = container.querySelector('#zp-flap-l');
    const flapR = container.querySelector('#zp-flap-r');
    const seamL = container.querySelector('#zp-seam-l');
    const seamR = container.querySelector('#zp-seam-r');
    const teethLayer = container.querySelector('#zp-teeth-layer');
    const slider = container.querySelector('#zp-slider');
    const pctEl = container.querySelector('#zp-pct');

    // Buat node SVG untuk setiap gigi
    const svgNS = 'http://www.w3.org/2000/svg';
    const teethNodes = [];
    for (let i = 0; i < TEETH; i++) {
      const rect = document.createElementNS(svgNS, 'rect');
      rect.setAttribute('width', '16');
      rect.setAttribute('height', '6.5');
      rect.setAttribute('rx', '2.5');
      rect.setAttribute('fill', 'url(#zpToothGrad)');
      rect.setAttribute('stroke', '#475569');
      rect.setAttribute('stroke-width', '0.7');
      teethLayer.appendChild(rect);
      teethNodes.push({
        el: rect,
        y: TOP_Y + i * STEP_Y,
        side: i % 2 === 0 ? -1 : 1
      });
    }

    function buildEdgePath(headY, side, offset = 0) {
      let d = '';
      for (let y = 0; y <= 360; y += 12) {
        const s = getSpread(y, headY);
        const x = CENTER_X + side * (s + offset);
        d += y === 0 ? `M ${x.toFixed(1)} ${y}` : ` L ${x.toFixed(1)} ${y}`;
      }
      return d;
    }

    function applyProgress(p) {
      const clamped = Math.max(0, Math.min(1, p));
      const idx = Math.round(clamped * TEETH);
      const headY = TOP_Y + clamped * (BOTTOM_Y - TOP_Y - 12);

      // Posisikan kepala resleting
      slider.style.top = `${headY - 10}px`;

      // Update bentuk kain kiri & kanan agar rapi mengikuti bukaan V
      const edgeL = buildEdgePath(headY, -1, 0);
      const edgeR = buildEdgePath(headY, 1, 0);
      flapL.setAttribute('d', `${edgeL} L 0 360 L 0 0 Z`);
      flapR.setAttribute('d', `${edgeR} L 160 360 L 160 0 Z`);
      seamL.setAttribute('d', buildEdgePath(headY, -1, 16));
      seamR.setAttribute('d', buildEdgePath(headY, 1, -16));

      // Posisikan tiap gigi menempel pas di tepi kain
      teethNodes.forEach((node) => {
        const s = getSpread(node.y, headY);
        const sNext = getSpread(node.y + 8, headY);
        const slope = (s - sNext) / 8;
        const angle = (Math.atan(slope) * 180) / Math.PI;

        if (node.side === -1) {
          // Gigi kiri menempel di tepi kain kiri
          const tx = CENTER_X - s - 12;
          node.el.setAttribute('transform', `translate(${tx.toFixed(1)}, ${(node.y - 3.25).toFixed(1)}) rotate(${(-angle).toFixed(1)}, 12, 3.25)`);
        } else {
          // Gigi kanan menempel di tepi kain kanan
          const tx = CENTER_X + s - 4;
          node.el.setAttribute('transform', `translate(${tx.toFixed(1)}, ${(node.y - 3.25).toFixed(1)}) rotate(${(angle).toFixed(1)}, 4, 3.25)`);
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
      const y = e.clientY - rect.top - TOP_Y;
      applyProgress(y / (BOTTOM_Y - TOP_Y - 12));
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
