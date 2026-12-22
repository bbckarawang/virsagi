KT.register('windup', (() => {
  let charge = 0;        // 0..100
  let keyAngle = 0;      // rotasi visual kunci
  let walkX = 0;         // posisi robot di lintasan (-100..100)
  let walkDir = 1;
  let walking = false;
  let stepPhase = 0;
  let lastStepTick = 0;
  let rafId = null;

  function mount(container) {
    charge = 0;
    walkX = 0;
    walkDir = 1;
    walking = false;
    stepPhase = 0;

    container.innerHTML = `
      <style>
        .wu-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 18px;
          width: 100%;
          height: 100%;
          touch-action: none;
        }
        .wu-meter {
          width: 220px;
          height: 10px;
          border-radius: 999px;
          background: rgba(255,255,255,0.1);
          overflow: hidden;
          border: 1px solid rgba(255,255,255,0.12);
        }
        .wu-meter-fill {
          height: 100%;
          width: 0%;
          background: linear-gradient(90deg, #38bdf8, #facc15, #ef4444);
          transition: width 0.08s linear;
        }
        .wu-status {
          font-size: 13px;
          color: #9aa4c7;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .wu-stage {
          width: 100%;
          max-width: 340px;
          height: 180px;
          position: relative;
          border-radius: 22px;
          background: linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.04) 76%, #2b3358 76%, #1d2340 100%);
          border: 1px solid rgba(255,255,255,0.1);
          overflow: hidden;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding-bottom: 24px;
        }
        .wu-robot {
          position: relative;
          width: 68px;
          height: 112px;
          will-change: transform;
        }
        .wu-head {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, #ff8585, #ef4444 70%, #991b1b);
          margin: 0 auto 2px;
          box-shadow: 0 3px 8px rgba(0,0,0,0.4);
        }
        .wu-torso {
          width: 34px;
          height: 44px;
          margin: 0 auto;
          border-radius: 6px;
          background: linear-gradient(145deg, #f87171, #dc2626);
          border: 2px solid #991b1b;
          position: relative;
          box-shadow: 0 6px 12px rgba(0,0,0,0.35);
        }
        .wu-arm {
          position: absolute;
          top: 6px;
          right: -24px;
          width: 28px;
          height: 8px;
          border-radius: 6px;
          background: #4ade80;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
          transform-origin: left center;
        }
        .wu-arm::after {
          content: '';
          position: absolute;
          right: -5px;
          top: -3px;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #22c55e;
        }
        .wu-key {
          position: absolute;
          left: -26px;
          top: 12px;
          width: 26px;
          height: 18px;
          transform-origin: right center;
          display: flex;
          align-items: center;
        }
        .wu-key-shaft {
          width: 12px;
          height: 5px;
          background: #38bdf8;
        }
        .wu-key-loop {
          width: 14px;
          height: 18px;
          border: 4px solid #38bdf8;
          border-radius: 50%;
        }
        .wu-legs {
          position: relative;
          height: 36px;
          display: flex;
          justify-content: center;
        }
        .wu-leg {
          position: absolute;
          top: -2px;
          width: 10px;
          height: 30px;
          background: #facc15;
          border-radius: 4px;
          transform-origin: top center;
        }
        .wu-leg::after {
          content: '';
          position: absolute;
          bottom: -4px;
          left: -2px;
          width: 24px;
          height: 9px;
          border-radius: 4px;
          background: #eab308;
        }
        .wu-controls {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .wu-crank {
          width: 96px;
          height: 96px;
          border-radius: 50%;
          border: 3px solid rgba(56,189,248,0.5);
          background: radial-gradient(circle at 35% 30%, #2b3a67, #161d36);
          box-shadow: 0 10px 22px rgba(0,0,0,0.42);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: grab;
          position: relative;
        }
        .wu-crank:active { cursor: grabbing; }
        .wu-crank-bar {
          width: 68px;
          height: 18px;
          border-radius: 999px;
          background: linear-gradient(90deg, #0ea5e9, #7dd3fc, #0ea5e9);
          box-shadow: 0 4px 10px rgba(0,0,0,0.45);
          will-change: transform;
        }
        .wu-actions { display: flex; gap: 10px; }
      </style>
      <div class="wu-wrap">
        <div class="wu-status" id="wu-status">Tenaga Pegas: 0%</div>
        <div class="wu-meter"><div class="wu-meter-fill" id="wu-fill"></div></div>
        <div class="wu-stage">
          <div class="wu-robot" id="wu-robot">
            <div class="wu-head"></div>
            <div class="wu-torso">
              <div class="wu-key" id="wu-key">
                <div class="wu-key-loop"></div>
                <div class="wu-key-shaft"></div>
              </div>
              <div class="wu-arm" id="wu-arm"></div>
            </div>
            <div class="wu-legs">
              <div class="wu-leg" id="wu-leg-l"></div>
              <div class="wu-leg" id="wu-leg-r"></div>
            </div>
          </div>
        </div>
        <div class="wu-controls">
          <div class="wu-crank" id="wu-crank" aria-label="Putar kunci">
            <div class="wu-crank-bar" id="wu-crank-bar"></div>
          </div>
          <div class="wu-actions">
            <button class="kt-btn" id="wu-tap">🔩 Putar (+10%)</button>
            <button class="kt-btn" id="wu-go">▶ Lepas!</button>
          </div>
        </div>
      </div>
    `;

    const statusEl = container.querySelector('#wu-status');
    const fillEl = container.querySelector('#wu-fill');
    const robotEl = container.querySelector('#wu-robot');
    const keyEl = container.querySelector('#wu-key');
    const armEl = container.querySelector('#wu-arm');
    const legL = container.querySelector('#wu-leg-l');
    const legR = container.querySelector('#wu-leg-r');
    const crank = container.querySelector('#wu-crank');
    const crankBar = container.querySelector('#wu-crank-bar');

    function updateUI() {
      const pct = Math.round(charge);
      fillEl.style.width = `${pct}%`;
      statusEl.textContent = walking
        ? `Berjalan... Tenaga: ${pct}%`
        : `Tenaga Pegas: ${pct}%`;
      crankBar.style.transform = `rotate(${keyAngle}deg)`;
      keyEl.style.transform = `scaleY(${Math.cos((keyAngle * Math.PI) / 180).toFixed(2)})`;
      robotEl.style.transform = `translateX(${walkX}px) scaleX(${walkDir})`;
    }

    function addCharge(amount) {
      walking = false;
      charge = Math.min(100, charge + amount);
      keyAngle += amount * 3.6;
      KTAudio.windupCrank();
      updateUI();
    }

    // Putar kunci dengan geser melingkar
    let dragging = false;
    let lastAng = 0;
    let accum = 0;

    function getAng(e) {
      const r = crank.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    }

    crank.addEventListener('pointerdown', (e) => {
      KTAudio.unlock();
      dragging = true;
      crank.setPointerCapture(e.pointerId);
      lastAng = getAng(e);
    });

    crank.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const cur = getAng(e);
      let delta = cur - lastAng;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      lastAng = cur;

      accum += Math.abs(delta);
      keyAngle += (delta * 180) / Math.PI;
      if (accum >= 0.45) {
        accum = 0;
        addCharge(6);
      } else {
        updateUI();
      }
    });

    const releaseCrank = () => {
      if (!dragging) return;
      dragging = false;
      if (charge > 10) walking = true;
      updateUI();
    };
    crank.addEventListener('pointerup', releaseCrank);
    crank.addEventListener('pointercancel', releaseCrank);

    container.querySelector('#wu-tap').addEventListener('click', () => {
      KTAudio.unlock();
      addCharge(10);
    });

    container.querySelector('#wu-go').addEventListener('click', () => {
      KTAudio.unlock();
      if (charge <= 0) {
        KT.toast('Putar kuncinya dulu!');
        return;
      }
      walking = true;
      updateUI();
    });

    function tick(now) {
      if (walking && charge > 0) {
        const speed = 0.65 + (charge / 100) * 1.45;
        stepPhase += speed * 0.22;
        walkX += walkDir * speed;
        if (walkX > 110) walkDir = -1;
        if (walkX < -110) walkDir = 1;

        keyAngle -= speed * 4.5;
        charge = Math.max(0, charge - 0.14);

        const swing = Math.sin(stepPhase) * 26;
        legL.style.transform = `rotate(${swing}deg)`;
        legR.style.transform = `rotate(${-swing}deg)`;
        armEl.style.transform = `rotate(${Math.sin(stepPhase) * 16}deg)`;

        if (now - lastStepTick > 165 - (charge / 100) * 75) {
          lastStepTick = now;
          KTAudio.windupStep(charge / 100);
        }

        if (charge <= 0) {
          walking = false;
          legL.style.transform = 'rotate(0deg)';
          legR.style.transform = 'rotate(0deg)';
          armEl.style.transform = 'rotate(0deg)';
          KT.toast('Tenaga pegas habis');
        }
        updateUI();
      }
      rafId = requestAnimationFrame(tick);
    }

    updateUI();
    rafId = requestAnimationFrame(tick);
  }

  function unmount() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    walking = false;
  }

  return { mount, unmount };
})());
