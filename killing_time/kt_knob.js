KT.register('knob', (() => {
  const STEPS = 24; // 0..24 -> 0..100
  let step = 8;

  function mount(container) {
    container.innerHTML = `
      <style>
        .kn-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 24px;
          width: 100%;
          touch-action: none;
        }
        .kn-val {
          font-size: 36px;
          font-weight: 800;
          color: #f4f6ff;
          font-variant-numeric: tabular-nums;
        }
        .kn-val span {
          font-size: 15px;
          color: #9aa4c7;
        }
        .kn-area {
          width: 240px;
          height: 240px;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: grab;
        }
        .kn-area:active { cursor: grabbing; }
        .kn-tick {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 4px;
          height: 12px;
          margin-left: -2px;
          margin-top: -108px;
          transform-origin: 2px 108px;
          border-radius: 3px;
          background: rgba(255,255,255,0.14);
          transition: background 0.08s ease, box-shadow 0.08s ease;
        }
        .kn-tick.active {
          background: #7c8cff;
          box-shadow: 0 0 8px rgba(124,140,255,0.85);
        }
        .kn-dial {
          width: 156px;
          height: 156px;
          border-radius: 50%;
          background:
            repeating-conic-gradient(from 0deg, rgba(255,255,255,0.08) 0deg 3deg, transparent 3deg 10deg),
            radial-gradient(circle at 35% 30%, #3a446d, #181d35 72%);
          border: 4px solid #0f1324;
          box-shadow: 0 14px 28px rgba(0,0,0,0.48), inset 0 3px 8px rgba(255,255,255,0.18);
          position: relative;
          will-change: transform;
        }
        .kn-marker {
          position: absolute;
          left: 50%;
          top: 16px;
          width: 8px;
          height: 24px;
          margin-left: -4px;
          border-radius: 4px;
          background: #ff7eb6;
          box-shadow: 0 0 10px rgba(255,126,182,0.8);
        }
      </style>
      <div class="kn-wrap">
        <div class="kn-val" id="kn-val">33<span>%</span></div>
        <div class="kn-area" id="kn-area">
          <div id="kn-ticks"></div>
          <div class="kn-dial" id="kn-dial">
            <div class="kn-marker"></div>
          </div>
        </div>
        <div class="kt-btn" style="font-size:12px; opacity:0.8; cursor:default;">
          Putar melingkar searah / berlawanan jarum jam
        </div>
      </div>
    `;

    const area = container.querySelector('#kn-area');
    const dial = container.querySelector('#kn-dial');
    const valEl = container.querySelector('#kn-val');
    const ticksWrap = container.querySelector('#kn-ticks');

    const tickNodes = [];
    for (let i = 0; i <= STEPS; i++) {
      const deg = -135 + (i / STEPS) * 270;
      const t = document.createElement('div');
      t.className = 'kn-tick';
      t.style.transform = `rotate(${deg}deg)`;
      ticksWrap.appendChild(t);
      tickNodes.push(t);
    }

    function render() {
      const deg = -135 + (step / STEPS) * 270;
      dial.style.transform = `rotate(${deg}deg)`;
      const pct = Math.round((step / STEPS) * 100);
      valEl.innerHTML = `${pct}<span>%</span>`;
      tickNodes.forEach((n, i) => n.classList.toggle('active', i <= step));
    }

    function setFromPointer(e) {
      const r = area.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      // 0 deg di atas, rentang -180..180
      let deg = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
      if (deg > 180) deg -= 360;
      const clamped = Math.max(-135, Math.min(135, deg));
      const newStep = Math.round(((clamped + 135) / 270) * STEPS);

      if (newStep !== step) {
        step = newStep;
        KTAudio.knobNotch(step / STEPS);
        render();
      }
    }

    let dragging = false;
    area.addEventListener('pointerdown', (e) => {
      KTAudio.unlock();
      dragging = true;
      area.setPointerCapture(e.pointerId);
      setFromPointer(e);
    });
    area.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      setFromPointer(e);
    });
    const end = () => { dragging = false; };
    area.addEventListener('pointerup', end);
    area.addEventListener('pointercancel', end);

    render();
  }

  return { mount, unmount() {} };
})());
