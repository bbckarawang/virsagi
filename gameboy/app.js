/**
 * SUP GAME BOX - CORE ENGINE
 * Arsitektur modular berbasis games.json
 */
window.SUP_GAMES = window.SUP_GAMES || {};

const SUPConsole = (() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // State Konsol
  let state = 'BOOT'; // BOOT | MENU | PLAYING | ERROR
  let gameList = [];
  let selectedIndex = 0;
  let scrollOffset = 0;
  const VISIBLE_ITEMS = 7;

  let activeGame = null;
  let activeGameId = null;
  let animationFrameId = null;
  let lastTimestamp = 0;
  let bootTimer = 0;
  let errorMessage = '';

  // Sistem Input Terpadu (Touch + Mouse + Keyboard)
  const keysPressed = {};
  const keysJustPressed = {};

  const KEY_MAP = {
    ArrowUp: 'UP',
    KeyW: 'UP',
    ArrowDown: 'DOWN',
    KeyS: 'DOWN',
    ArrowLeft: 'LEFT',
    KeyA: 'LEFT',
    ArrowRight: 'RIGHT',
    KeyD: 'RIGHT',
    KeyZ: 'A',
    Space: 'A',
    KeyX: 'B',
    KeyC: 'X',
    KeyV: 'Y',
    Enter: 'START',
    ShiftLeft: 'SELECT',
    ShiftRight: 'SELECT',
    Escape: 'RESET'
  };

  // Web Audio API (Retro 8-Bit Sound Generator)
  let audioCtx = null;
  function playTone(freq = 520, duration = 0.06, type = 'square', volume = 0.06) {
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(volume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
      // Abaikan jika browser memblokir audio sebelum interaksi pertama
    }
  }

  // Controller API yang dikirim ke setiap Game
  const controls = {
    isPressed: (btn) => !!keysPressed[btn],
    justPressed: (btn) => !!keysJustPressed[btn],
    beep: (freq, dur, type) => playTone(freq, dur, type)
  };

  function pressButton(btn) {
    if (!btn) return;
    if (!keysPressed[btn]) {
      keysJustPressed[btn] = true;
    }
    keysPressed[btn] = true;

    // Visual highlight pada tombol fisik
    document.querySelectorAll(`[data-key="${btn}"]`).forEach(el => el.classList.add('active'));

    // Tombol RESET selalu mengembalikan ke Menu Utama
    if (btn === 'RESET') {
      playTone(300, 0.1, 'sawtooth');
      returnToMenu();
    }
  }

  function releaseButton(btn) {
    if (!btn) return;
    keysPressed[btn] = false;
    document.querySelectorAll(`[data-key="${btn}"]`).forEach(el => el.classList.remove('active'));
  }

  // Setup Event Listener Tombol Layar & Keyboard
  function initControls() {
    document.querySelectorAll('[data-key]').forEach(btnEl => {
      const keyName = btnEl.getAttribute('data-key');

      const startHandler = (e) => {
        e.preventDefault();
        pressButton(keyName);
      };
      const endHandler = (e) => {
        e.preventDefault();
        releaseButton(keyName);
      };

      btnEl.addEventListener('touchstart', startHandler, { passive: false });
      btnEl.addEventListener('touchend', endHandler, { passive: false });
      btnEl.addEventListener('touchcancel', endHandler, { passive: false });
      btnEl.addEventListener('mousedown', startHandler);
      btnEl.addEventListener('mouseup', endHandler);
      btnEl.addEventListener('mouseleave', endHandler);
    });

    window.addEventListener('keydown', (e) => {
      const mapped = KEY_MAP[e.code];
      if (mapped) {
        e.preventDefault();
        pressButton(mapped);
      }
    });

    window.addEventListener('keyup', (e) => {
      const mapped = KEY_MAP[e.code];
      if (mapped) {
        e.preventDefault();
        releaseButton(mapped);
      }
    });
  }

  // Memuat daftar game dari games.json
  async function loadCatalog() {
    try {
      const response = await fetch(`games.json?v=${Date.now()}`);
      if (!response.ok) throw new Error('Gagal membaca games.json');
      gameList = await response.json();
    } catch (err) {
      console.error(err);
      gameList = [];
    }
  }

  // Memuat file JS game secara dinamis
  function launchGame(gameMeta) {
    playTone(660, 0.08);
    setTimeout(() => playTone(880, 0.12), 80);

    // Jika game sudah pernah dimuat ke memori
    if (window.SUP_GAMES[gameMeta.id]) {
      startLoadedGame(gameMeta.id);
      return;
    }

    state = 'LOADING';
    const script = document.createElement('script');
    script.src = `${gameMeta.file}?v=${Date.now()}`;
    script.onload = () => {
      if (window.SUP_GAMES[gameMeta.id]) {
        startLoadedGame(gameMeta.id);
      } else {
        showError(`Module "${gameMeta.id}" invalid`);
      }
    };
    script.onerror = () => {
      showError(`File tidak ditemukan:\n${gameMeta.file}`);
    };
    document.body.appendChild(script);
  }

  function startLoadedGame(id) {
    activeGameId = id;
    activeGame = window.SUP_GAMES[id];
    state = 'PLAYING';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (typeof activeGame.init === 'function') {
      activeGame.init(canvas, ctx, controls);
    }
  }

  function returnToMenu() {
    if (activeGame && typeof activeGame.destroy === 'function') {
      activeGame.destroy();
    }
    activeGame = null;
    activeGameId = null;
    state = 'MENU';
  }

  function showError(msg) {
    state = 'ERROR';
    errorMessage = msg;
    playTone(180, 0.25, 'sawtooth');
  }

  // Update Logika Menu Utama
  function updateMenu() {
    if (gameList.length === 0) return;

    if (controls.justPressed('DOWN')) {
      selectedIndex = (selectedIndex + 1) % gameList.length;
      playTone(580, 0.04);
    }
    if (controls.justPressed('UP')) {
      selectedIndex = (selectedIndex - 1 + gameList.length) % gameList.length;
      playTone(580, 0.04);
    }

    // Atur scroll otomatis
    if (selectedIndex < scrollOffset) {
      scrollOffset = selectedIndex;
    } else if (selectedIndex >= scrollOffset + VISIBLE_ITEMS) {
      scrollOffset = selectedIndex - VISIBLE_ITEMS + 1;
    }

    if (controls.justPressed('START') || controls.justPressed('A')) {
      launchGame(gameList[selectedIndex]);
    }
  }

  // Render Boot Screen
  function renderBoot() {
    ctx.fillStyle = '#071324';
    ctx.fillRect(0, 0, 320, 240);

    ctx.fillStyle = '#ffcc00';
    ctx.font = 'bold 20px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SUPER 400 IN 1', 160, 105);

    ctx.fillStyle = '#4deeea';
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillText('GAME BOX SYSTEM', 160, 132);

    ctx.fillStyle = '#ffffff';
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillText('LOADING CARTRIDGE...', 160, 175);
  }

  // Render Menu Utama Retro 400-in-1
  function renderMenu() {
    // Background biru klasik gimbot
    ctx.fillStyle = '#0b2240';
    ctx.fillRect(0, 0, 320, 240);

    // Header Banner
    ctx.fillStyle = '#e62429';
    ctx.fillRect(0, 0, 320, 34);
    ctx.fillStyle = '#ffde00';
    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('★ 400 IN 1 GAME LIST ★', 160, 22);

    if (gameList.length === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '9px "Press Start 2P", monospace';
      ctx.fillText('TIDAK ADA GAME DI', 160, 110);
      ctx.fillText('games.json', 160, 130);
      return;
    }

    // Daftar Game
    ctx.textAlign = 'left';
    for (let i = 0; i < VISIBLE_ITEMS; i++) {
      const itemIdx = scrollOffset + i;
      if (itemIdx >= gameList.length) break;

      const item = gameList[itemIdx];
      const y = 56 + i * 22;
      const isSelected = itemIdx === selectedIndex;

      if (isSelected) {
        ctx.fillStyle = '#ffde00';
        ctx.fillRect(14, y - 13, 292, 18);
        ctx.fillStyle = '#0b2240';
        ctx.fillText(`► ${String(itemIdx + 1).padStart(2, '0')}.${item.title.toUpperCase()}`, 20, y);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.font = '9px "Press Start 2P", monospace';
        ctx.fillText(`  ${String(itemIdx + 1).padStart(2, '0')}.${item.title.toUpperCase()}`, 20, y);
      }
    }

    // Footer Bar
    ctx.fillStyle = '#061529';
    ctx.fillRect(0, 214, 320, 26);
    ctx.fillStyle = '#7fdbff';
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('START/A: PLAY   R: MENU', 160, 230);
  }

  function renderLoading() {
    ctx.fillStyle = '#0b2240';
    ctx.fillRect(0, 0, 320, 240);
    ctx.fillStyle = '#ffde00';
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('INSERTING GAME...', 160, 122);
  }

  function renderError() {
    ctx.fillStyle = '#2b0909';
    ctx.fillRect(0, 0, 320, 240);
    ctx.fillStyle = '#ff5555';
    ctx.font = '9px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GAME BELUM TERPASANG', 160, 85);

    ctx.fillStyle = '#ffffff';
    ctx.font = '7px "Press Start 2P", monospace';
    const lines = errorMessage.split('\n');
    lines.forEach((line, idx) => {
      ctx.fillText(line, 160, 115 + idx * 16);
    });

    ctx.fillStyle = '#ffde00';
    ctx.fillText('TEKAN [R] UNTUK KEMBALI', 160, 185);
  }

  // Main Game Loop
  function loop(timestamp) {
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
    lastTimestamp = timestamp;

    if (state === 'BOOT') {
      bootTimer += dt;
      renderBoot();
      if (bootTimer >= 1.4 || controls.justPressed('START') || controls.justPressed('A')) {
        playTone(780, 0.08);
        state = 'MENU';
      }
    } else if (state === 'MENU') {
      updateMenu();
      renderMenu();
    } else if (state === 'LOADING') {
      renderLoading();
    } else if (state === 'ERROR') {
      renderError();
      if (controls.justPressed('START') || controls.justPressed('B')) {
        returnToMenu();
      }
    } else if (state === 'PLAYING' && activeGame) {
      if (typeof activeGame.update === 'function') {
        activeGame.update(dt, controls);
      }
      if (typeof activeGame.render === 'function') {
        activeGame.render(ctx);
      }
    }

    // Reset state justPressed di akhir frame
    for (const k in keysJustPressed) {
      keysJustPressed[k] = false;
    }

    animationFrameId = requestAnimationFrame(loop);
  }

  async function init() {
    initControls();
    await loadCatalog();
    lastTimestamp = performance.now();
    animationFrameId = requestAnimationFrame(loop);
  }

  return { init };
})();

window.addEventListener('DOMContentLoaded', SUPConsole.init);
