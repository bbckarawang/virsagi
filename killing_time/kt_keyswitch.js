KT.register('keyswitch', (() => {
  const SWITCHES = [
    { id: 'clicky',  label: 'Blue',  sub: 'Clicky',  cap: '#3b82f6', side: '#1d4ed8' },
    { id: 'tactile', label: 'Brown', sub: 'Tactile', cap: '#b45309', side: '#78350f' },
    { id: 'thocky',  label: 'Red',   sub: 'Thocky',  cap: '#ef4444', side: '#991b1b' }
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
          gap: 24px;
          width: 100%;
        }
        .ks-count {
          font-size: 14px;
          color: #9aa4c7;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .ks-deck {
          display: flex;
          gap: 16px;
          padding: 24px 20px;
          background: #1d2340;
          border-radius: 26px;
          border: 1px solid rgba(255,255,255,0.1);
          box-shadow: 0 14px 32px rgba(0,0,0,0.4), inset 0 2px 6px rgba(255,255,255,0.06);
        }
        .ks-slot {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .ks-socket {
          width: 82px;
          height: 82px;
          border-radius: 18px;
          background: #0f1324;
          padding: 6px;
          box-shadow: inset 0 4px 10px rgba(0,0,0,0.65);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .ks-cap {
          width: 100%;
          height: 100%;
          border: none;
          border-radius: 13px;
          background: linear-gradient(165deg, rgba(255,255,255,0.22), transparent 55%), var(--cap);
          box-shadow: 0 9px 0 var(--side), 0 14px 20px rgba(0,0,0,0.45);
          transform: translateY(-4px);
          transition: transform 0.05s ease, box-shadow 0.05s ease;
          cursor: pointer;
          color: #fff;
          font-weight: 800;
          font-size: 13px;
          letter-spacing: 0.4px;
          touch-action: none;
        }
        .ks-cap.down {
          transform: translateY(4px);
          box-shadow: 0 1px 0 var(--side), 0 3px 6px rgba(0,0,0,0.4);
        }
        .ks-sub {
          font-size: 12px;
          color: #9aa4c7;
          font-weight: 600;
        }
      </style>
      <div class="ks-wrap">
        <div class="ks-count" id="ks-count">Total Tekan: 0</div>
        <div class="ks-deck" id="ks-deck"></div>
        <button class="kt-btn" id="ks-reset">🔄 Reset Counter</button>
      </div>
    `;

    const deck = container.querySelector('#ks-deck');
    const countEl = container.querySelector('#ks-count');

    SWITCHES.forEach(sw => {
      const slot = document.createElement('div');
      slot.className = 'ks-slot';
      slot.innerHTML = `
        <div class="ks-socket">
          <button type="button" class="ks-cap" style="--cap:${sw.cap}; --side:${sw.side};">
            ${sw.label}
          </button>
        </div>
        <span class="ks-sub">${sw.sub}</span>
      `;
      const cap = slot.querySelector('.ks-cap');

      cap.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        KTAudio.unlock();
        if (cap.classList.contains('down')) return;
        cap.classList.add('down');
        count++;
        countEl.textContent = `Total Tekan: ${count}`;
        KTAudio.keySwitch(sw.id, true);
      });

      const release = () => {
        if (!cap.classList.contains('down')) return;
        cap.classList.remove('down');
        KTAudio.keySwitch(sw.id, false);
      };
      cap.addEventListener('pointerup', release);
      cap.addEventListener('pointerleave', release);
      cap.addEventListener('pointercancel', release);

      deck.appendChild(slot);
    });

    container.querySelector('#ks-reset').addEventListener('click', () => {
      KTAudio.clickSoft();
      count = 0;
      countEl.textContent = 'Total Tekan: 0';
    });
  }

  return { mount, unmount() {} };
})());
