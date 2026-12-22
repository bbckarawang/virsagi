KT.register('spinner', (() => {
  const THEMES = [
    {
      id: 'classic',
      name: 'Classic Blue',
      emoji: '🔵',
      bg: 'linear-gradient(145deg, #6b7cff, #3b46a8)',
      border: '#1c2240',
      bearing: 'radial-gradient(circle at 35% 35%, #e5e9ff, #7c85a8 60%, #2a3154)',
      center: 'radial-gradient(circle at 35% 30%, #ff9ec7, #e14d93 65%, #7c1f4f)',
      glow: 'rgba(124, 140, 255, 0.4)'
    },
    {
      id: 'gold',
      name: 'Gold Brass',
      emoji: '🪙',
      bg: 'linear-gradient(145deg, #ffd700, #b8860b)',
      border: '#4a3300',
      bearing: 'radial-gradient(circle at 35% 35%, #ffffff, #c5a059 55%, #5c4314)',
      center: 'radial-gradient(circle at 35% 30%, #f3e5ab, #a67c1e 65%, #422d03)',
      glow: 'rgba(255, 215, 0, 0.4)'
    },
    {
      id: 'neon',
      name: 'Cyber Neon',
      emoji: '👾',
      bg: 'linear-gradient(145deg, #181b2a, #0d0f1a)',
      border: '#00f0ff',
      bearing: 'radial-gradient(circle at 35% 35%, #00ffff, #ff007f 65%, #0a001a)',
      center: 'radial-gradient(circle at 35% 30%, #ff007f, #00ffff 65%, #000000)',
      glow: 'rgba(0, 240, 255, 0.6)'
    },
    {
      id: 'rainbow',
      name: 'Rainbow Iris',
      emoji: '🌈',
      bg: 'linear-gradient(135deg, #ff5e62, #ff9966, #ffdb58, #6be585, #4389a2, #7c53c3)',
      border: '#2e1c4e',
      bearing: 'radial-gradient(circle at 35% 35%, #ffffff, #ffb3d9 40%, #833ab4 75%, #2a0845)',
      center: 'radial-gradient(circle at 35% 30%, #ffffff, #ff007f 60%, #3a005c)',
      glow: 'rgba(255, 94, 98, 0.5)'
    },
    {
      id: 'wood',
      name: 'Retro Wood',
      emoji: '🪵',
      bg: 'linear-gradient(145deg, #8a5a36, #4a2c16)',
      border: '#261408',
      bearing: 'radial-gradient(circle at 35% 35%, #fff0cc, #d4af37 55%, #593510)',
      center: 'radial-gradient(circle at 35% 30%, #e8c39e, #8b4513 65%, #2b1100)',
      glow: 'rgba(138, 90, 54, 0.35)'
    }
  ];

  let activeThemeIdx = 0;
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
          justify-content: space-between;
          gap: 16px;
          width: 100%;
          height: 100%;
          touch-action: none;
        }
        .sp-top {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          width: 100%;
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
          touch-action: none;
        }
        .sp-area:active { cursor: grabbing; }
        .sp-rotor {
          width: 240px;
          height: 240px;
          position: relative;
          will-change: transform;
        }
        .sp-arm {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 78px;
          height: 104px;
          margin-left: -39px;
          margin-top: -100px;
          transform-origin: 39px 100px;
          border-radius: 46px 46px 24px 24px;
          background: var(--sp-bg);
          border: 2px solid var(--sp-border);
          box-shadow: inset 0 4px 8px rgba(255,255,255,0.22), 0 8px 18px rgba(0,0,0,0.35);
          display: flex;
          justify-content: center;
          padding-top: 10px;
          box-sizing: border-box;
        }
        .sp-bearing {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: var(--sp-bearing);
          border: 3.5px solid var(--sp-border);
          box-shadow: inset 0 2px 5px rgba(0,0,0,0.45);
        }
        .sp-center {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 68px;
          height: 68px;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          background: var(--sp-center);
          border: 4px solid var(--sp-border);
          box-shadow: 0 6px 14px rgba(0,0,0,0.45), inset 0 3px 6px rgba(255,255,255,0.32);
        }
        .sp-actions {
          display: flex;
          gap: 10px;
        }
        .sp-picker {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          justify-content: center;
          padding: 4px 0 8px;
        }
        .sp-chip {
          padding: 6px 12px;
          border-radius: 999px;
          border: 1px solid rgba(255,255,255,0.12);
          background: #1d2342;
          color: #f4f6ff;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .sp-chip.active {
          background: #7c8cff;
          border-color: transparent;
        }
      </style>
      <div class="sp-wrap">
        <div class="sp-top">
          <div class="sp-rpm" id="sp-rpm">0 <span>RPM</span></div>
          <div class="sp-picker" id="sp-picker"></div>
        </div>
        <div class="sp-area" id="sp-area">
          <div class="sp-rotor" id="sp-rotor">
            <div class="sp-arm" style="transform: rotate(0deg);"><div class="sp-bearing"></div></div>
            <div class="sp-arm" style="transform: rotate(120deg);"><div class="sp-bearing"></div></div>
            <div class="sp-arm" style="transform: rotate(240deg);"><div class="sp-bearing"></div></div>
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
    const picker = container.querySelector('#sp-picker');

    function applyTheme() {
      const theme = THEMES[activeThemeIdx];
      rotor.style.setProperty('--sp-bg', theme.bg);
      rotor.style.setProperty('--sp-border', theme.border);
      rotor.style.setProperty('--sp-bearing', theme.bearing);
      rotor.style.setProperty('--sp-center', theme.center);
      rotor.style.setProperty('--sp-glow', theme.glow);

      picker.querySelectorAll('.sp-chip').forEach((el, i) => {
        el.classList.toggle('active', i === activeThemeIdx);
      });
    }

    THEMES.forEach((theme, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sp-chip';
      btn.textContent = `${theme.emoji} ${theme.name}`;
      btn.addEventListener('click', () => {
        KTAudio.unlock();
        KTAudio.clickSoft();
        activeThemeIdx = i;
        applyTheme();
        KTAudio.vibrate(10);
      });
      picker.appendChild(btn);
    });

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
      velocity += (velocity < 0 ? -0.42 : 0.42);
      KTAudio.vibrate(14);
    });

    container.querySelector('#sp-stop').addEventListener('click', () => {
      velocity = 0;
      KTAudio.clickSoft();
    });

    function tick() {
      if (!isDragging) {
        angle += velocity;
        velocity *= 0.993;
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

    applyTheme();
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
