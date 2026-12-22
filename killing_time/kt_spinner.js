KT.register('spinner', (() => {
  let rafId = null;
  let angle = 0;
  let velocity = 0;
  let lastPointerAngle = null;
  let lastTime = 0;
  let isDragging = false;
  let lastTickSector = 0;

  function mount(container) {
    container.innerHTML = `
      <style>
        .sp-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 20px;
          width: 100%;
          height: 100%;
          touch-action: none;
        }
        .sp-rpm {
          font-size: 28px;
          font-weight: 800;
          letter-spacing: 0.5px;
          color: #f4f6ff;
          font-variant-numeric: tabular-nums;
        }
        .sp-rpm span {
          font-size: 13px;
          font-weight: 600;
          color: #9aa4c7;
          margin-left: 4px;
        }
        .sp-area {
          width: 280px;
          height: 280px;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: grab;
        }
        .sp-area:active { cursor: grabbing; }
        .sp-rotor {
          width: 250px;
          height: 250px;
          position: relative;
          will-change: transform;
        }
        .sp-arm {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 82px;
          height: 112px;
          margin-left: -41px;
          margin-top: -108px;
          transform-origin: 41px 108px;
          border-radius: 50px 50px 26px 26px;
          background: linear-gradient(145deg, #6b7cff, #3b46a8);
          box-shadow: inset 0 4px 10px rgba(255,255,255,0.28), 0 8px 20px rgba(0,0,0,0.35);
          display: flex;
          justify-content: center;
          padding-top: 12px;
        }
        .sp-arm::after {
          content: '';
          width: 50px;
          height: 50px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 35%, #e5e9ff, #7c85a8 60%, #2a3154);
          border: 5px solid #1c2240;
          box-shadow: inset 0 2px 6px rgba(0,0,0,0.5);
        }
        .sp-center {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 72px;
          height: 72px;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, #ff9ec7, #e14d93 65%, #7c1f4f);
          border: 4px solid #1b203b;
          box-shadow: 0 6px 16px rgba(0,0,0,0.45), inset 0 3px 6px rgba(255,255,255,0.35);
        }
        .sp-actions { display: flex; gap: 10px; }
      </style>
      <div class="sp-wrap">
        <div class="sp-rpm" id="sp-rpm">0 <span>RPM</span></div>
        <div class="sp-area" id="sp-area">
          <div class="sp-rotor" id="sp-rotor">
            <div class="sp-arm" style="transform: rotate(0deg);"></div>
            <div class="sp-arm" style="transform: rotate(120deg);"></div>
            <div class="sp-arm" style="transform: rotate(240deg);"></div>
            <div class="sp-center"></div>
          </div>
        </div>
        <div class="sp-actions">
          <button class="kt-btn" id="sp-boost">⚡ Putar Kencang</button>
          <button class="kt-btn" id="sp-stop">✋ Stop</button>
        </div>
      </div>
    `;

    const area = container.querySelector('#sp-area');
    const rotor = container.querySelector('#sp-rotor');
    const rpmEl = container.querySelector('#sp-rpm');

    function getPointerAngle(e) {
      const r = area.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      return Math.atan2(e.clientY - cy, e.clientX - cx);
    }

    area.addEventListener('pointerdown', (e) => {
      KTAudio.unlock();
      isDragging = true;
      area.setPointerCapture(e.pointerId);
      lastPointerAngle = getPointerAngle(e);
      lastTime = performance.now();
    });

    area.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const cur = getPointerAngle(e);
      let delta = cur - lastPointerAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;

      const now = performance.now();
      const dt = Math.max(8, now - lastTime);
      angle += delta;
      velocity = (delta / dt) * 16.67; // rad per frame (~60fps)
      lastPointerAngle = cur;
      lastTime = now;
    });

    const endDrag = () => { isDragging = false; };
    area.addEventListener('pointerup', endDrag);
    area.addEventListener('pointercancel', endDrag);

    container.querySelector('#sp-boost').addEventListener('click', () => {
      KTAudio.unlock();
      velocity += (velocity < 0 ? -0.45 : 0.45);
      KTAudio.vibrate(15);
    });

    container.querySelector('#sp-stop').addEventListener('click', () => {
      velocity = 0;
      KTAudio.clickSoft();
    });

    function tick() {
      if (!isDragging) {
        angle += velocity;
        velocity *= 0.992;
        if (Math.abs(velocity) < 0.001) velocity = 0;
      }

      rotor.style.transform = `rotate(${angle}rad)`;

      const rpm = Math.round((Math.abs(velocity) * 60 * 60) / (Math.PI * 2));
      rpmEl.innerHTML = `${rpm} <span>RPM</span>`;

      const sector = Math.floor(angle / ((Math.PI * 2) / 3));
      if (sector !== lastTickSector && Math.abs(velocity) > 0.03) {
        lastTickSector = sector;
        KTAudio.spinnerTick(Math.min(1, Math.abs(velocity) / 0.8));
      }

      rafId = requestAnimationFrame(tick);
    }

    lastTime = performance.now();
    tick();
  }

  function unmount() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    velocity = 0;
  }

  return { mount, unmount };
})());
