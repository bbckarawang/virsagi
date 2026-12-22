KT.register('squishy', (() => {
  const ITEMS = [
    {
      id: 'bun',
      label: 'Roti',
      emoji: '🍞',
      render: () => `
        <svg viewBox="0 0 140 120" class="sq-svg" aria-hidden="true">
          <defs>
            <radialGradient id="sqBunTop" cx="35%" cy="28%" r="75%">
              <stop offset="0%" stop-color="#ffe7b5"/>
              <stop offset="55%" stop-color="#f2a950"/>
              <stop offset="100%" stop-color="#b8651f"/>
            </radialGradient>
            <linearGradient id="sqBunBase" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#f7c87e"/>
              <stop offset="100%" stop-color="#c97b32"/>
            </linearGradient>
          </defs>
          <!-- Badan roti oval empuk -->
          <path d="M16 74 C12 36, 40 16, 70 16 C100 16, 128 36, 124 74 C122 96, 102 106, 70 106 C38 106, 18 96, 16 74 Z" fill="url(#sqBunTop)" stroke="#9e5316" stroke-width="3"/>
          <path d="M22 82 C36 96, 104 96, 118 82 C116 98, 98 106, 70 106 C42 106, 24 98, 22 82 Z" fill="url(#sqBunBase)" opacity="0.75"/>
          <!-- Garis belahan roti -->
          <path d="M40 36 Q70 28 100 36" fill="none" stroke="#fff3d1" stroke-width="4" stroke-linecap="round" opacity="0.85"/>
          <path d="M44 40 Q70 32 96 40" fill="none" stroke="#a85b1b" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>
          <!-- Wijen -->
          <ellipse cx="48" cy="54" rx="4" ry="2.2" transform="rotate(-18 48 54)" fill="#fff6e0"/>
          <ellipse cx="70" cy="48" rx="4" ry="2.2" fill="#fff6e0"/>
          <ellipse cx="92" cy="55" rx="4" ry="2.2" transform="rotate(18 92 55)" fill="#fff6e0"/>
          <!-- Wajah imut -->
          <circle cx="52" cy="73" r="4.5" fill="#4a2810"/>
          <circle cx="88" cy="73" r="4.5" fill="#4a2810"/>
          <circle cx="53.5" cy="71.5" r="1.5" fill="#fff"/>
          <circle cx="89.5" cy="71.5" r="1.5" fill="#fff"/>
          <ellipse cx="40" cy="80" rx="6" ry="3.5" fill="#ff8f8f" opacity="0.65"/>
          <ellipse cx="100" cy="80" rx="6" ry="3.5" fill="#ff8f8f" opacity="0.65"/>
          <path d="M62 77 Q70 84 78 77" fill="none" stroke="#4a2810" stroke-width="3" stroke-linecap="round"/>
        </svg>
      `
    },
    {
      id: 'bear',
      label: 'Beruang',
      emoji: '🧸',
      render: () => `
        <svg viewBox="0 0 140 130" class="sq-svg" aria-hidden="true">
          <defs>
            <radialGradient id="sqBearBody" cx="36%" cy="28%" r="75%">
              <stop offset="0%" stop-color="#f3c5a2"/>
              <stop offset="60%" stop-color="#c9855a"/>
              <stop offset="100%" stop-color="#874c2b"/>
            </radialGradient>
          </defs>
          <!-- Telinga -->
          <circle cx="34" cy="34" r="20" fill="url(#sqBearBody)" stroke="#703c1f" stroke-width="3"/>
          <circle cx="106" cy="34" r="20" fill="url(#sqBearBody)" stroke="#703c1f" stroke-width="3"/>
          <circle cx="34" cy="34" r="10" fill="#ffd6c2" opacity="0.85"/>
          <circle cx="106" cy="34" r="10" fill="#ffd6c2" opacity="0.85"/>
          <!-- Kepala & pipi chubby -->
          <path d="M22 72 C22 36, 44 26, 70 26 C96 26, 118 36, 118 72 C122 102, 102 118, 70 118 C38 118, 18 102, 22 72 Z" fill="url(#sqBearBody)" stroke="#703c1f" stroke-width="3"/>
          <!-- Moncong -->
          <ellipse cx="70" cy="84" rx="22" ry="16" fill="#ffebd6"/>
          <!-- Mata -->
          <circle cx="48" cy="68" r="5" fill="#3a1e0e"/>
          <circle cx="92" cy="68" r="5" fill="#3a1e0e"/>
          <circle cx="49.8" cy="66.2" r="1.7" fill="#fff"/>
          <circle cx="93.8" cy="66.2" r="1.7" fill="#fff"/>
          <!-- Pipi merah -->
          <ellipse cx="34" cy="79" rx="7" ry="4" fill="#ff8f9c" opacity="0.65"/>
          <ellipse cx="106" cy="79" rx="7" ry="4" fill="#ff8f9c" opacity="0.65"/>
          <!-- Hidung & mulut -->
          <ellipse cx="70" cy="79" rx="6.5" ry="4.5" fill="#4a2613"/>
          <path d="M62 88 Q70 94 70 84 Q70 94 78 88" fill="none" stroke="#4a2613" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `
    },
    {
      id: 'cake',
      label: 'Kue',
      emoji: '🧁',
      render: () => `
        <svg viewBox="0 0 140 132" class="sq-svg" aria-hidden="true">
          <defs>
            <linearGradient id="sqCup" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#4d8dff"/>
              <stop offset="50%" stop-color="#8ab8ff"/>
              <stop offset="100%" stop-color="#3b6fd4"/>
            </linearGradient>
            <radialGradient id="sqCream" cx="35%" cy="25%" r="75%">
              <stop offset="0%" stop-color="#fff5fa"/>
              <stop offset="65%" stop-color="#ffb8d9"/>
              <stop offset="100%" stop-color="#e36fa6"/>
            </radialGradient>
          </defs>
          <!-- Cupcake wrapper -->
          <path d="M32 76 L108 76 L98 118 Q70 124 42 118 Z" fill="url(#sqCup)" stroke="#2c53a3" stroke-width="3" stroke-linejoin="round"/>
          <path d="M46 78 L52 118 M70 78 L70 120 M94 78 L88 118" stroke="#2c53a3" stroke-width="2.5" opacity="0.45"/>
          <!-- Krim swirl -->
          <path d="M22 76 C16 58, 34 48, 44 48 C42 32, 60 22, 70 14 C80 22, 98 32, 96 48 C106 48, 124 58, 118 76 C114 86, 26 86, 22 76 Z" fill="url(#sqCream)" stroke="#c7528a" stroke-width="3" stroke-linejoin="round"/>
          <!-- Meses / sprinkle -->
          <rect x="44" y="58" width="9" height="4" rx="2" transform="rotate(-25 44 58)" fill="#ffe066"/>
          <rect x="68" y="42" width="9" height="4" rx="2" transform="rotate(20 68 42)" fill="#74c0fc"/>
          <rect x="88" y="56" width="9" height="4" rx="2" transform="rotate(30 88 56)" fill="#69db7c"/>
          <rect x="58" y="68" width="9" height="4" rx="2" transform="rotate(-12 58 68)" fill="#ff6b6b"/>
          <rect x="80" y="67" width="8" height="4" rx="2" transform="rotate(-35 80 67)" fill="#ffd43b"/>
          <!-- Ceri di puncak -->
          <circle cx="70" cy="18" r="9" fill="#ff4d6d" stroke="#b51f3e" stroke-width="2.5"/>
          <circle cx="67" cy="15" r="2.8" fill="#ffb3c1"/>
        </svg>
      `
    }
  ];

  const MODES = [
    { id: 'throw',   label: 'Lempar' },
    { id: 'squeeze', label: 'Remas' },
    { id: 'stretch', label: 'Tarik' },
    { id: 'twist',   label: 'Pelintir' }
  ];

  let activeIdx = 0;
  let mode = 'throw';
  let actionCount = 0;
  let rafId = null;

  // Physics state
  let x = 0, y = 0;
  let vx = 0, vy = 0;
  let rot = 0, vRot = 0;
  let sx = 1, sy = 1;
  let skewX = 0;
  let targetSx = 1, targetSy = 1, targetRot = 0, targetSkew = 0;
  let isDragging = false;
  let lastPtrX = 0, lastPtrY = 0, lastPtrT = 0;
  let startPtrX = 0, startPtrY = 0;

  function mount(container) {
    actionCount = 0;
    mode = 'throw';
    x = 0; y = 0; vx = 0; vy = 0; rot = 0; vRot = 0;
    sx = 1; sy = 1; skewX = 0;
    targetSx = 1; targetSy = 1; targetRot = 0; targetSkew = 0;
    isDragging = false;

    container.innerHTML = `
      <style>
        .sq-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          width: 100%;
          height: 100%;
          touch-action: none;
        }
        .sq-top {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          width: 100%;
        }
        .sq-meta {
          font-size: 13px;
          color: #9aa4c7;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .sq-modes {
          display: flex;
          gap: 6px;
          background: rgba(255,255,255,0.06);
          padding: 4px;
          border-radius: 999px;
          border: 1px solid rgba(255,255,255,0.08);
        }
        .sq-mode-btn {
          border: none;
          background: transparent;
          color: #9aa4c7;
          font-size: 12px;
          font-weight: 700;
          padding: 6px 12px;
          border-radius: 999px;
          cursor: pointer;
          transition: background 0.15s ease, color 0.15s ease;
        }
        .sq-mode-btn.active {
          background: #7c8cff;
          color: #fff;
        }
        .sq-arena {
          position: relative;
          width: 100%;
          max-width: 360px;
          flex: 1;
          min-height: 280px;
          border-radius: 24px;
          background:
            radial-gradient(circle at 50% 25%, rgba(124,140,255,0.08), transparent 65%),
            linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.03) 86%, rgba(255,255,255,0.08) 100%);
          border: 1px solid rgba(255,255,255,0.1);
          overflow: hidden;
          touch-action: none;
        }
        .sq-shadow {
          position: absolute;
          left: 50%;
          bottom: 22px;
          width: 120px;
          height: 20px;
          margin-left: -60px;
          border-radius: 50%;
          background: rgba(0,0,0,0.45);
          filter: blur(8px);
          pointer-events: none;
          will-change: transform, opacity;
        }
        .sq-entity {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 140px;
          height: 132px;
          margin-left: -70px;
          margin-top: -66px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: grab;
          will-change: transform;
          touch-action: none;
          filter: drop-shadow(0 12px 18px rgba(0,0,0,0.35));
        }
        .sq-entity:active { cursor: grabbing; }
        .sq-svg {
          width: 100%;
          height: 100%;
          pointer-events: none;
        }
        .sq-picker {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          justify-content: center;
          padding-bottom: 4px;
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
        <div class="sq-top">
          <div class="sq-meta" id="sq-meta">Mode Lempar: geser & lempar • 0x</div>
          <div class="sq-modes" id="sq-modes"></div>
        </div>
        <div class="sq-arena" id="sq-arena">
          <div class="sq-shadow" id="sq-shadow"></div>
          <div class="sq-entity" id="sq-entity"></div>
        </div>
        <div class="sq-picker" id="sq-picker"></div>
      </div>
    `;

    const arena = container.querySelector('#sq-arena');
    const entity = container.querySelector('#sq-entity');
    const shadow = container.querySelector('#sq-shadow');
    const meta = container.querySelector('#sq-meta');
    const modesEl = container.querySelector('#sq-modes');
    const picker = container.querySelector('#sq-picker');

    function getHint() {
      if (mode === 'throw') return 'Mode Lempar: geser & lempar';
      if (mode === 'squeeze') return 'Mode Remas: tekan & tahan';
      if (mode === 'stretch') return 'Mode Tarik: seret untuk melar';
      return 'Mode Pelintir: geser kiri/kanan';
    }

    function updateMeta() {
      meta.textContent = `${getHint()} • ${actionCount}x`;
    }

    function bumpAction() {
      actionCount++;
      updateMeta();
    }

    function applyItem() {
      const item = ITEMS[activeIdx];
      entity.innerHTML = item.render();
      picker.querySelectorAll('.sq-chip').forEach((el, i) => {
        el.classList.toggle('active', i === activeIdx);
      });
    }

    function setMode(nextMode) {
      mode = nextMode;
      modesEl.querySelectorAll('.sq-mode-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.mode === mode);
      });
      // Posisi kembali tenang saat ganti mode
      vx = 0; vy = 0; vRot = 0;
      targetSx = 1; targetSy = 1; targetRot = 0; targetSkew = 0;
      if (mode !== 'throw') {
        const r = arena.getBoundingClientRect();
        x = 0;
        y = Math.max(0, r.height / 2 - 96);
      }
      updateMeta();
    }

    MODES.forEach(m => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sq-mode-btn' + (m.id === mode ? ' active' : '');
      b.dataset.mode = m.id;
      b.textContent = m.label;
      b.addEventListener('click', () => {
        KTAudio.unlock();
        KTAudio.clickSoft();
        setMode(m.id);
      });
      modesEl.appendChild(b);
    });

    ITEMS.forEach((item, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sq-chip';
      btn.textContent = `${item.emoji} ${item.label}`;
      btn.addEventListener('click', () => {
        KTAudio.unlock();
        KTAudio.clickSoft();
        activeIdx = i;
        applyItem();
        // Sedikit efek membal saat ganti bentuk
        sx = 1.18; sy = 0.84;
      });
      picker.appendChild(btn);
    });

    entity.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      KTAudio.unlock();
      isDragging = true;
      entity.setPointerCapture(e.pointerId);
      startPtrX = e.clientX;
      startPtrY = e.clientY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      lastPtrT = performance.now();
      vx = 0; vy = 0; vRot = 0;
      bumpAction();

      if (mode === 'squeeze') {
        targetSx = 1.32;
        targetSy = 0.52;
        KTAudio.squishySqueeze(true);
      } else if (mode === 'throw') {
        sx = 1.08; sy = 0.92;
        KTAudio.vibrate(10);
      } else {
        KTAudio.vibrate(8);
      }
    });

    entity.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const now = performance.now();
      const dt = Math.max(8, now - lastPtrT);
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      const totalDx = e.clientX - startPtrX;
      const totalDy = e.clientY - startPtrY;

      if (mode === 'throw') {
        x += dx;
        y += dy;
        vx = (dx / dt) * 16.67;
        vy = (dy / dt) * 16.67;
        vRot = vx * 0.4;
        // Efek lentur tipis mengikuti arah tarikan cepat
        const stretch = Math.min(0.18, Math.hypot(vx, vy) * 0.009);
        targetSx = 1 + stretch;
        targetSy = 1 - stretch * 0.7;
      } else if (mode === 'stretch') {
        const pullX = Math.max(-110, Math.min(110, totalDx));
        const pullY = Math.max(-110, Math.min(110, totalDy));
        const dist = Math.hypot(pullX, pullY);
        targetSx = Math.max(0.68, 1 - dist * 0.002 + Math.abs(pullX) * 0.0045);
        targetSy = Math.max(0.68, 1 + Math.abs(pullY) * 0.0055 - Math.abs(pullX) * 0.0018);
        targetSkew = pullX * 0.16;
        targetRot = pullX * 0.08;
      } else if (mode === 'twist') {
        targetSkew = Math.max(-42, Math.min(42, totalDx * 0.42));
        targetRot = Math.max(-65, Math.min(65, totalDx * 0.52));
        targetSx = 1 - Math.min(0.22, Math.abs(totalDx) * 0.0015);
        targetSy = 1 + Math.min(0.16, Math.abs(totalDx) * 0.001);
      }

      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      lastPtrT = now;
    });

    const release = () => {
      if (!isDragging) return;
      isDragging = false;

      if (mode === 'squeeze') {
        KTAudio.squishySqueeze(false);
        targetSx = 1;
        targetSy = 1;
      } else if (mode === 'stretch' || mode === 'twist') {
        KTAudio.squishySqueeze(false);
        targetSx = 1;
        targetSy = 1;
        targetSkew = 0;
        targetRot = 0;
      } else if (mode === 'throw') {
        targetSx = 1;
        targetSy = 1;
        // Batasi kecepatan lemparan ekstrem
        vx = Math.max(-28, Math.min(28, vx));
        vy = Math.max(-28, Math.min(28, vy));
      }
    };
    entity.addEventListener('pointerup', release);
    entity.addEventListener('pointercancel', release);

    function tick() {
      const r = arena.getBoundingClientRect();
      const maxX = Math.max(40, r.width / 2 - 64);
      const minY = -Math.max(40, r.height / 2 - 62);
      const maxY = Math.max(40, r.height / 2 - 86);

      if (mode === 'throw' && !isDragging) {
        vy += 0.72; // gravitasi
        x += vx;
        y += vy;
        rot += vRot;
        vx *= 0.992;
        vRot *= 0.96;

        // Pantulan kiri / kanan
        if (x > maxX) {
          x = maxX;
          vx = -vx * 0.68;
          if (Math.abs(vx) > 2.2) {
            sx = 0.72; sy = 1.24;
            KTAudio.vibrate(10);
          }
        } else if (x < -maxX) {
          x = -maxX;
          vx = -vx * 0.68;
          if (Math.abs(vx) > 2.2) {
            sx = 0.72; sy = 1.24;
            KTAudio.vibrate(10);
          }
        }

        // Pantulan atas / lantai
        if (y < minY) {
          y = minY;
          vy = -vy * 0.55;
          sx = 1.22; sy = 0.76;
        } else if (y > maxY) {
          y = maxY;
          if (Math.abs(vy) > 2.5) {
            const impact = Math.min(0.42, Math.abs(vy) * 0.024);
            sx = 1 + impact;
            sy = 1 - impact;
            KTAudio.vibrate(12);
            KTAudio.popIt(true);
            vy = -vy * 0.52;
            vx *= 0.88;
            vRot *= 0.72;
          } else {
            vy = 0;
            vx *= 0.84;
            vRot *= 0.75;
            rot *= 0.88;
          }
        }
      } else if (mode !== 'throw') {
        // Duduk manis di lantai arena saat mode non-lempar
        y += (maxY - y) * 0.16;
        x += (0 - x) * 0.16;
      }

      // Kecepatan kembali lentur (slow rising khusus saat melepas remasan)
      const scaleEase = mode === 'squeeze' && !isDragging ? 0.055 : 0.18;
      sx += (targetSx - sx) * scaleEase;
      sy += (targetSy - sy) * scaleEase;
      skewX += (targetSkew - skewX) * 0.2;
      if (mode !== 'throw' || isDragging) {
        rot += (targetRot - rot) * 0.2;
      }

      const origin = mode === 'stretch' || mode === 'squeeze' ? 'center bottom' : 'center center';
      entity.style.transformOrigin = origin;
      entity.style.transform =
        `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ` +
        `rotate(${rot.toFixed(1)}deg) ` +
        `skewX(${skewX.toFixed(1)}deg) ` +
        `scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

      // Bayangan di lantai mengikuti posisi X dan ketinggian Y
      const heightRatio = Math.max(0, Math.min(1, (maxY - y) / Math.max(1, maxY - minY)));
      const shScale = (1 - heightRatio * 0.45) * sx;
      const shOpacity = Math.max(0.12, 0.55 - heightRatio * 0.35);
      shadow.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scaleX(${shScale.toFixed(2)})`;
      shadow.style.opacity = shOpacity.toFixed(2);

      rafId = requestAnimationFrame(tick);
    }

    applyItem();
    setMode('throw');
    rafId = requestAnimationFrame(tick);
  }

  function unmount() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    isDragging = false;
  }

  return { mount, unmount };
})());
