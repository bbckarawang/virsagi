KT.register('switch', (() => {
  let isOn = false;
  let flips = 0;

  function mount(container) {
    isOn = false;
    flips = 0;
    container.innerHTML = `
      <style>
        .sw-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 24px;
          width: 100%;
          height: 100%;
          border-radius: 24px;
          transition: background 0.25s ease;
        }
        .sw-wrap.on {
          background: radial-gradient(circle at 50% 25%, rgba(255, 224, 102, 0.24), transparent 60%);
        }
        .sw-bulb {
          font-size: 56px;
          filter: grayscale(1) opacity(0.35);
          transition: filter 0.2s ease, transform 0.2s ease;
        }
        .sw-wrap.on .sw-bulb {
          filter: grayscale(0) opacity(1) drop-shadow(0 0 22px rgba(255, 212, 59, 0.75));
          transform: scale(1.06);
        }
        .sw-plate {
          width: 170px;
          height: 220px;
          border-radius: 26px;
          background: linear-gradient(145deg, #e9edf7, #cfd6e8);
          padding: 26px;
          box-shadow: 0 18px 36px rgba(0,0,0,0.42), inset 0 2px 4px rgba(255,255,255,0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        .sw-screw {
          position: absolute;
          left: 50%;
          width: 10px;
          height: 10px;
          margin-left: -5px;
          border-radius: 50%;
          background: radial-gradient(circle at 30% 30%, #f8fafc, #94a3b8);
          box-shadow: inset 0 1px 2px rgba(0,0,0,0.35);
        }
        .sw-screw.top { top: 10px; }
        .sw-screw.bottom { bottom: 10px; }
        .sw-rocker {
          width: 96px;
          height: 136px;
          border-radius: 14px;
          border: 2px solid #b8c1d6;
          background: linear-gradient(180deg, #dde3f0 0%, #f5f7fc 50%, #c6cfe3 100%);
          box-shadow: 0 10px 18px rgba(0,0,0,0.28), inset 0 3px 6px rgba(255,255,255,0.8);
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          padding: 16px 0;
          font-weight: 800;
          font-size: 13px;
          color: #475569;
          transition: transform 0.08s ease, background 0.12s ease, box-shadow 0.12s ease;
        }
        .sw-wrap.on .sw-rocker {
          background: linear-gradient(180deg, #c6cfe3 0%, #f5f7fc 50%, #dde3f0 100%);
          box-shadow: 0 -4px 10px rgba(0,0,0,0.18), 0 8px 16px rgba(0,0,0,0.24), inset 0 -3px 6px rgba(255,255,255,0.8);
          transform: perspective(300px) rotateX(8deg);
        }
        .sw-wrap:not(.on) .sw-rocker {
          transform: perspective(300px) rotateX(-8deg);
        }
        .sw-led {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #94a3b8;
          transition: background 0.15s ease, box-shadow 0.15s ease;
        }
        .sw-wrap.on .sw-led {
          background: #22c55e;
          box-shadow: 0 0 10px #22c55e;
        }
        .sw-meta {
          font-size: 13px;
          color: #9aa4c7;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
      </style>
      <div class="sw-wrap" id="sw-wrap">
        <div class="sw-bulb">💡</div>
        <div class="sw-plate">
          <div class="sw-screw top"></div>
          <button type="button" class="sw-rocker" id="sw-rocker" aria-label="Sakelar">
            <span>I</span>
            <span class="sw-led"></span>
            <span>O</span>
          </button>
          <div class="sw-screw bottom"></div>
        </div>
        <div class="sw-meta" id="sw-meta">Status: OFF • Klik: 0</div>
      </div>
    `;

    const wrap = container.querySelector('#sw-wrap');
    const rocker = container.querySelector('#sw-rocker');
    const meta = container.querySelector('#sw-meta');

    rocker.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      KTAudio.unlock();
      isOn = !isOn;
      flips++;
      wrap.classList.toggle('on', isOn);
      KTAudio.toggleSwitch(isOn);
      meta.textContent = `Status: ${isOn ? 'ON' : 'OFF'} • Klik: ${flips}`;
    });
  }

  return { mount, unmount() {} };
})());
