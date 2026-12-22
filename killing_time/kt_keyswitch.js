KT.register('keyswitch', (() => {
  // 4 tombol tanpa label: warna stem berbeda hanya terlihat samar dari balik keycap transparan
  const SWITCHES = [
    { id: 'clicky',  stem: '#2563eb' }, // Blue
    { id: 'tactile', stem: '#b45309' }, // Brown
    { id: 'thocky',  stem: '#dc2626' }, // Red
    { id: 'thocky',  stem: '#94a3b8' }  // Silver / Clear
  ];

  let count = 0;

  function mount(container) {
    count = 0;
    container.innerHTML = `
      <style>
        .ks-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 30px;
          width: 100%;
          height: 100%;
          touch-action: none;
        }
        .ks-count {
          font-size: 14px;
          color: #9aa4c7;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .ks-stage {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px 0 8px;
          position: relative;
        }
        /* Bayangan bawah housing */
        .ks-shadow {
          position: absolute;
          bottom: -4px;
          left: 10px;
          right: 40px;
          height: 22px;
          border-radius: 50%;
          background: rgba(0, 0, 0, 0.55);
          filter: blur(10px);
          pointer-events: none;
        }
        /* Base housing 4 slot gelap semi-transparan */
        .ks-housing {
          display: flex;
          gap: 2px;
          padding: 12px 6px 6px;
          border-radius: 14px;
          background:
            linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(30,34,46,0.92) 22%, rgba(12,14,22,0.98) 100%);
          border: 1.5px solid rgba(255, 255, 255, 0.14);
          box-shadow:
            0 16px 32px rgba(0, 0, 0, 0.58),
            inset 0 2px 3px rgba(255, 255, 255, 0.16),
            inset 0 -4px 8px rgba(0, 0, 0, 0.65);
          position: relative;
          z-index: 2;
        }
        /* Ring & kait gantungan kunci di sisi kanan */
        .ks-clasp {
          width: 34px;
          height: 20px;
          margin-left: -4px;
          margin-top: 28px;
          position: relative;
          display: flex;
          align-items: center;
          z-index: 1;
          pointer-events: none;
        }
        .ks-ring {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 3px solid #cbd5e1;
          box-shadow: 0 2px 6px rgba(0,0,0,0.45);
          background: transparent;
        }
        .ks-hook {
          width: 22px;
          height: 16px;
          margin-left: -3px;
          border: 3px solid #94a3b8;
          border-left-color: #e2e8f0;
          border-radius: 4px 10px 10px 4px;
          box-shadow: 0 3px 6px rgba(0,0,0,0.45);
        }

        /* Slot per tombol */
        .ks-unit {
          width: 68px;
          height: 92px;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
        }
        /* Sekat samar antar slot di base housing */
        .ks-unit:not(:last-child)::after {
          content: '';
          position: absolute;
          right: -1px;
          top: 40px;
          bottom: 0;
          width: 1px;
          background: rgba(255, 255, 255, 0.08);
          pointer-events: none;
        }

        /* Switch clear housing di bagian bawah */
        .ks-switch-base {
          width: 48px;
          height: 36px;
          border-radius: 6px 6px 4px 4px;
          background:
            linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(226,232,240,0.68) 45%, rgba(148,163,184,0.42) 100%);
          border: 1px solid rgba(255, 255, 255, 0.45);
          box-shadow:
            inset 0 2px 4px rgba(255, 255, 255, 0.6),
            inset 0 -3px 6px rgba(0, 0, 0, 0.35),
            0 2px 4px rgba(0, 0, 0, 0.5);
          position: relative;
          margin-bottom: 18px;
          overflow: hidden;
          pointer-events: none;
        }
        /* Garis detail mekanik dalam switch transparan */
        .ks-switch-base::before {
          content: '';
          position: absolute;
          left: 8px;
          right: 8px;
          top: 6px;
          bottom: 8px;
          border: 1px solid rgba(255, 255, 255, 0.35);
          border-radius: 2px;
          background: linear-gradient(180deg, rgba(255,255,255,0.2), rgba(15,23,42,0.32));
        }

        /* Keycap transparan gelap (smoky) + stem di dalamnya */
        .ks-key {
          position: absolute;
          left: 50%;
          top: -12px;
          width: 62px;
          height: 62px;
          margin-left: -31px;
          border: none;
          padding: 0;
          background: transparent;
          cursor: pointer;
          touch-action: none;
          transform: translateY(0);
          transition: transform 0.055s cubic-bezier(.25,1,.5,1);
          z-index: 4;
          outline: none;
        }
        .ks-key.down {
          transform: translateY(15px);
        }

        /* Batang stem (+) yang kelihatan dari balik keycap */
        .ks-stem {
          position: absolute;
          left: 50%;
          top: 18px;
          width: 14px;
          height: 36px;
          margin-left: -7px;
          border-radius: 3px;
          background: linear-gradient(90deg, rgba(0,0,0,0.25), var(--stem) 45%, rgba(0,0,0,0.35));
          opacity: 0.72;
          pointer-events: none;
        }
        .ks-stem::before,
        .ks-stem::after {
          content: '';
          position: absolute;
          left: 50%;
          top: 3px;
          background: var(--stem);
          border-radius: 1px;
          opacity: 0.9;
        }
        .ks-stem::before {
          width: 4px;
          height: 12px;
          margin-left: -2px;
        }
        .ks-stem::after {
          width: 12px;
          height: 4px;
          margin-left: -6px;
          top: 7px;
        }

        /* Sisi miring (skirt) keycap smoky transparan */
        .ks-skirt {
          position: absolute;
          inset: 2px 0 0 0;
          border-radius: 10px 10px 12px 12px;
          background:
            linear-gradient(115deg, rgba(255,255,255,0.24) 0%, rgba(45,50,64,0.62) 28%, rgba(16,18,26,0.78) 72%, rgba(255,255,255,0.12) 100%);
          border: 1.2px solid rgba(255, 255, 255, 0.24);
          border-bottom-color: rgba(255, 255, 255, 0.08);
          box-shadow:
            inset 0 2px 6px rgba(255, 255, 255, 0.22),
            inset 0 -8px 14px rgba(0, 0, 0, 0.52),
            0 6px 10px rgba(0, 0, 0, 0.45);
          clip-path: polygon(10% 0%, 90% 0%, 100% 100%, 0% 100%);
          pointer-events: none;
        }

        /* Permukaan atas keycap yang sedikit cekung (dishevel/scoop) */
        .ks-top {
          position: absolute;
          left: 6px;
          right: 6px;
          top: 2px;
          height: 38px;
          border-radius: 9px 9px 11px 11px;
          background:
            radial-gradient(ellipse at 50% 42%, rgba(15, 18, 28, 0.58) 0%, rgba(40, 44, 58, 0.66) 68%, rgba(255, 255, 255, 0.22) 100%);
          border: 1.2px solid rgba(255, 255, 255, 0.34);
          box-shadow:
            inset 0 3px 6px rgba(0, 0, 0, 0.55),
            inset 0 -2px 4px rgba(255, 255, 255, 0.22),
            0 2px 4px rgba(0, 0, 0, 0.35);
          pointer-events: none;
        }
        /* Pantulan kilap tipis di tepi atas keycap */
        .ks-top::after {
          content: '';
          position: absolute;
          left: 6px;
          right: 6px;
          top: 3px;
          height: 6px;
          border-radius: 999px;
          background: linear-gradient(180deg, rgba(255,255,255,0.32), transparent);
        }
      </style>

      <div class="ks-wrap">
        <div class="ks-count" id="ks-count">Total Tekan: 0</div>
        <div class="ks-stage">
          <div class="ks-shadow"></div>
          <div class="ks-housing" id="ks-housing"></div>
          <div class="ks-clasp" aria-hidden="true">
            <div class="ks-ring"></div>
            <div class="ks-hook"></div>
          </div>
        </div>
        <button class="kt-btn" id="ks-reset">🔄 Reset Counter</button>
      </div>
    `;

    const housing = container.querySelector('#ks-housing');
    const countEl = container.querySelector('#ks-count');

    SWITCHES.forEach((sw) => {
      const unit = document.createElement('div');
      unit.className = 'ks-unit';
      unit.innerHTML = `
        <div class="ks-switch-base"></div>
        <button type="button" class="ks-key" aria-label="Tombol keyboard mekanikal" style="--stem:${sw.stem};">
          <span class="ks-stem"></span>
          <span class="ks-skirt"></span>
          <span class="ks-top"></span>
        </button>
      `;

      const keyBtn = unit.querySelector('.ks-key');

      keyBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        KTAudio.unlock();
        if (keyBtn.classList.contains('down')) return;
        keyBtn.classList.add('down');
        count++;
        countEl.textContent = `Total Tekan: ${count}`;
        KTAudio.keySwitch(sw.id, true);
      });

      const release = () => {
        if (!keyBtn.classList.contains('down')) return;
        keyBtn.classList.remove('down');
        KTAudio.keySwitch(sw.id, false);
      };

      keyBtn.addEventListener('pointerup', release);
      keyBtn.addEventListener('pointerleave', release);
      keyBtn.addEventListener('pointercancel', release);

      housing.appendChild(unit);
    });

    container.querySelector('#ks-reset').addEventListener('click', () => {
      KTAudio.clickSoft();
      count = 0;
      countEl.textContent = 'Total Tekan: 0';
    });
  }

  return { mount, unmount() {} };
})());
