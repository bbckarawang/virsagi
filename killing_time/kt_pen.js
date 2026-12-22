KT.register('pen', (() => {
  let extended = false;
  let clicks = 0;

  function mount(container) {
    extended = false;
    clicks = 0;
    container.innerHTML = `
      <style>
        .pn-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 20px;
          width: 100%;
          height: 100%;
          touch-action: none;
        }
        .pn-info {
          font-size: 13px;
          color: #9aa4c7;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .pn-pen {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          cursor: pointer;
          padding: 16px 40px;
        }
        .pn-clicker {
          width: 22px;
          height: 36px;
          border-radius: 6px 6px 2px 2px;
          background: linear-gradient(90deg, #94a3b8, #f8fafc 45%, #64748b);
          box-shadow: 0 2px 6px rgba(0,0,0,0.45);
          transform: translateY(0);
          transition: transform 0.08s ease;
          z-index: 1;
        }
        .pn-pen.out .pn-clicker {
          transform: translateY(10px);
        }
        .pn-pen.pressing .pn-clicker {
          transform: translateY(18px);
        }
        .pn-body {
          width: 44px;
          height: 186px;
          border-radius: 8px 8px 4px 4px;
          background: linear-gradient(90deg, #1d4ed8 0%, #60a5fa 38%, #2563eb 72%, #1e3a8a 100%);
          box-shadow: 0 14px 28px rgba(0,0,0,0.45), inset 0 2px 4px rgba(255,255,255,0.25);
          position: relative;
          z-index: 2;
        }
        .pn-clip {
          position: absolute;
          right: -12px;
          top: 12px;
          width: 12px;
          height: 112px;
          border-radius: 0 8px 8px 4px;
          background: linear-gradient(90deg, #cbd5e1, #f8fafc, #94a3b8);
          box-shadow: 2px 6px 10px rgba(0,0,0,0.4);
        }
        .pn-grip {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 62px;
          border-radius: 0 0 4px 4px;
          background: repeating-linear-gradient(
            0deg,
            #0f172a 0px,
            #0f172a 6px,
            #1e293b 6px,
            #1e293b 10px
          );
        }
        .pn-cone {
          width: 0;
          height: 0;
          border-left: 22px solid transparent;
          border-right: 22px solid transparent;
          border-top: 52px solid #cbd5e1;
          position: relative;
          z-index: 2;
          filter: drop-shadow(0 8px 10px rgba(0,0,0,0.35));
        }
        .pn-tip {
          width: 6px;
          height: 24px;
          margin-top: -22px;
          background: linear-gradient(90deg, #475569, #e2e8f0, #334155);
          border-radius: 0 0 4px 4px;
          transition: transform 0.08s cubic-bezier(.34,1.56,.64,1);
          position: relative;
          z-index: 1;
        }
        .pn-tip::after {
          content: '';
          position: absolute;
          bottom: -3px;
          left: 50%;
          transform: translateX(-50%);
          width: 4px;
          height: 5px;
          border-radius: 50%;
          background: #0f172a;
        }
        .pn-pen.out .pn-tip {
          transform: translateY(16px);
        }
      </style>
      <div class="pn-wrap">
        <div class="pn-info" id="pn-info">Ujung: Masuk • Cetek: 0x</div>
        <div class="pn-pen" id="pn-pen" role="button" aria-label="Bolpoin cetek">
          <div class="pn-clicker"></div>
          <div class="pn-body">
            <div class="pn-clip"></div>
            <div class="pn-grip"></div>
          </div>
          <div class="pn-cone"></div>
          <div class="pn-tip"></div>
        </div>
        <div class="kt-btn" style="font-size:12px; opacity:0.8; cursor:default;">
          Tap bolpoin untuk cetek-cetek
        </div>
      </div>
    `;

    const pen = container.querySelector('#pn-pen');
    const info = container.querySelector('#pn-info');

    pen.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      KTAudio.unlock();
      pen.classList.add('pressing');
      extended = !extended;
      clicks++;
      pen.classList.toggle('out', extended);
      KTAudio.penClick(extended);
      info.textContent = `Ujung: ${extended ? 'Keluar' : 'Masuk'} • Cetek: ${clicks}x`;
    });

    const up = () => pen.classList.remove('pressing');
    pen.addEventListener('pointerup', up);
    pen.addEventListener('pointercancel', up);
    pen.addEventListener('pointerleave', up);
  }

  return { mount, unmount() {} };
})());
