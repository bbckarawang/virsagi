KT.register('squishy', (() => {
  const ITEMS = [
    { id: 'bun',  label: 'Roti',   emoji: '🥯', c1: '#ffe0a3', c2: '#e89f4e' },
    { id: 'bear', label: 'Beruang', emoji: '🧸', c1: '#f8d2c1', c2: '#c98468' },
    { id: 'cake', label: 'Kue',    emoji: '🧁', c1: '#ffd6e7', c2: '#ff7eb6' }
  ];

  let activeIdx = 0;
  let squishCount = 0;

  function mount(container) {
    squishCount = 0;
    container.innerHTML = `
      <style>
        .sq-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 24px;
          width: 100%;
          touch-action: none;
        }
        .sq-meta {
          font-size: 13px;
          color: #9aa4c7;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .sq-stage {
          width: 240px;
          height: 220px;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding-bottom: 18px;
          position: relative;
        }
        .sq-shadow {
          position: absolute;
          bottom: 10px;
          width: 148px;
          height: 26px;
          border-radius: 50%;
          background: rgba(0,0,0,0.42);
          filter: blur(8px);
          transition: transform 1.2s cubic-bezier(.2,.8,.2,1), opacity 1.2s ease;
        }
        .sq-body {
          width: 168px;
          height: 152px;
          border-radius: 54% 46% 48% 52% / 58% 56% 44% 42%;
          background: radial-gradient(circle at 34% 26%, #ffffffaa, transparent 35%),
                      radial-gradient(circle at 50% 35%, var(--c1), var(--c2) 78%);
          box-shadow: inset -10px -14px 24px rgba(0,0,0,0.22),
                      inset 10px 10px 18px rgba(255,255,255,0.4),
                      0 14px 26px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 64px;
          transform-origin: center bottom;
          cursor: pointer;
          position: relative;
          z-index: 2;
          /* Slow rising saat dilepas */
          transition: transform 1.35s cubic-bezier(.22,1,.36,1), filter 0.35s ease;
          touch-action: none;
        }
        .sq-body.pressed {
          /* Langsung gepeng saat ditekan */
          transition: transform 0.14s ease-out, filter 0.14s ease-out;
          transform: scaleX(1.26) scaleY(0.56) translateY(6px);
          filter: brightness(0.95);
        }
        .sq-body.pressed + .sq-shadow {
          transition: transform 0.14s ease-out;
          transform: scaleX(1.24);
          opacity: 0.65;
        }
        .sq-picker {
          display: flex;
          gap: 10px;
        }
        .sq-chip {
          padding: 8px 14px;
          border-radius: 999px;
          border: 1px solid rgba(255,255,255,0.12);
          background: #1d2342;
          color: #f4f6ff;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        .sq-chip.active {
          background: #7c8cff;
          border-color: transparent;
        }
      </style>
      <div class="sq-wrap">
        <div class="sq-meta" id="sq-meta">Tekan & tahan untuk meremas • 0x</div>
        <div class="sq-stage">
          <div class="sq-body" id="sq-body"></div>
          <div class="sq-shadow"></div>
        </div>
        <div class="sq-picker" id="sq-picker"></div>
      </div>
    `;

    const body = container.querySelector('#sq-body');
    const meta = container.querySelector('#sq-meta');
    const picker = container.querySelector('#sq-picker');

    function applyItem() {
      const item = ITEMS[activeIdx];
      body.style.setProperty('--c1', item.c1);
      body.style.setProperty('--c2', item.c2);
      body.textContent = item.emoji;
      picker.querySelectorAll('.sq-chip').forEach((el, i) => {
        el.classList.toggle('active', i === activeIdx);
      });
    }

    ITEMS.forEach((item, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sq-chip';
      btn.textContent = `${item.emoji} ${item.label}`;
      btn.addEventListener('click', () => {
        KTAudio.clickSoft();
        activeIdx = i;
        applyItem();
      });
      picker.appendChild(btn);
    });

    let holding = false;
    body.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      KTAudio.unlock();
      if (holding) return;
      holding = true;
      body.setPointerCapture(e.pointerId);
      body.classList.add('pressed');
      squishCount++;
      meta.textContent = `Tekan & tahan untuk meremas • ${squishCount}x`;
      KTAudio.squishySqueeze(true);
    });

    const release = () => {
      if (!holding) return;
      holding = false;
      body.classList.remove('pressed');
      KTAudio.squishySqueeze(false);
    };
    body.addEventListener('pointerup', release);
    body.addEventListener('pointercancel', release);

    applyItem();
  }

  return { mount, unmount() {} };
})());
