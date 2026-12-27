/**
 * VirSagi Monster Lab — monster_app.js
 * Otak utama: loop HTML5 Canvas, logika evolusi 3 bulan, kapsul stasis,
 * offline-first cache, dan sinkronisasi Google Sheets via Apps Script.
 */

(function () {
  const CFG = window.MONSTER_CONFIG;
  const CACHE_KEY = 'vs_monster_cache_v1';

  const app = {
    canvas: null,
    ctx: null,
    w: 0,
    h: 0,
    dpr: 1,
    rafId: null,
    startTime: performance.now(),

    layer: 'habitat',     // 'cell' | 'habitat' | 'orbit'
    orbitTab: 'pods',     // 'pods' | 'dex'
    activeTray: null,     // null | 'feed' | 'play'

    monsters: [],
    history: [],
    state: {},
    activeId: '',

    mood: 'normal',
    moodTimer: 0,
    particles: [],

    petMode: false,
    isRubbing: false,
    lastRubX: 0,
    lastRubY: 0,
    rubDistance: 0,
    lastPetSoundTs: 0,

    saveTimer: null,
    syncing: false,
    online: true,
    modalResolver: null
  };

  /* ==================== INISIALISASI ==================== */

  function init() {
    app.canvas = document.getElementById('worldCanvas');
    app.ctx = app.canvas.getContext('2d');

    bindEvents();
    handleResize();
    window.addEventListener('resize', handleResize);

    // Muat cache lokal dulu biar instan tanpa layar kosong
    loadLocalCache();
    syncMuteIcon();

    // Mulai loop render canvas
    loop();

    // Tarik data terbaru dari Google Sheets
    syncFromServer().finally(() => {
      if (!getActiveMonster()) {
        if (app.monsters.length > 0) {
          const fallback = app.monsters.find(m => m.status === 'ACTIVE') || app.monsters[0];
          app.activeId = String(fallback.id);
        } else {
          createFirstEgg();
        }
      }
      applyPassiveDecay();
      checkEvolution();
      refreshUI();
      saveLocalCache();

      const loader = document.getElementById('loadingScreen');
      if (loader) loader.classList.add('hide');
    });

    // Cek berkala tiap 60 detik untuk decay halus & evolusi real-time
    setInterval(() => {
      applyPassiveDecay();
      checkEvolution();
      refreshUI();
    }, 60000);
  }

  function handleResize() {
    app.dpr = Math.min(window.devicePixelRatio || 1, 2);
    app.w = window.innerWidth;
    app.h = window.innerHeight;
    app.canvas.width = Math.floor(app.w * app.dpr);
    app.canvas.height = Math.floor(app.h * app.dpr);
    app.canvas.style.width = app.w + 'px';
    app.canvas.style.height = app.h + 'px';
    app.ctx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0);
  }

  /* ==================== EVENT BINDING ==================== */

  function bindEvents() {
    // Zoom Dial (Sel / Hab / Orb)
    document.querySelectorAll('.dial-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        window.MonsterAudio.init();
        window.MonsterAudio.dial();
        setLayer(btn.dataset.layer);
      });
    });

    // Dock bawah (Habitat)
    document.querySelectorAll('.dock-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        window.MonsterAudio.init();
        const act = btn.dataset.action;
        if (act === 'feed') toggleTray('feed');
        else if (act === 'play') toggleTray('play');
        else if (act === 'pet') togglePetMode();
        else if (act === 'pod') confirmStoreInPod();
      });
    });

    // Tab Orbit (Kapsul / Dex)
    document.querySelectorAll('.orbit-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        window.MonsterAudio.tap();
        app.orbitTab = tab.dataset.tab;
        document.querySelectorAll('.orbit-tab').forEach(t => t.classList.toggle('active', t === tab));
        renderOrbitPanel();
      });
    });

    // Ketuk nama monster untuk ganti nama
    document.getElementById('btnRename').addEventListener('click', openRenameModal);

    // Mute / Unmute
    document.getElementById('btnMute').addEventListener('click', () => {
      window.MonsterAudio.toggleMute();
      syncMuteIcon();
      toast(window.MonsterAudio.muted ? 'Suara dimatikan' : 'Suara aktif');
    });

    // Sinkronisasi manual
    document.getElementById('btnSync').addEventListener('click', () => {
      window.MonsterAudio.tap();
      syncFromServer(true);
    });

    // Tambah telur baru
    document.getElementById('btnNewEgg').addEventListener('click', openNewEggModal);

    // Sentuh & gosok (wipe) monster di kanvas
    const isNearMonster = (x, y) => {
      const cx = app.w * 0.5;
      const cy = app.h * 0.48;
      return Math.hypot(x - cx, y - cy) <= Math.min(app.w, app.h) * 0.30;
    };

    app.canvas.addEventListener('pointerdown', e => {
      if (app.layer !== 'habitat') return;
      const m = getActiveMonster();
      if (!m || !isNearMonster(e.clientX, e.clientY)) return;
      window.MonsterAudio.init();
      app.isRubbing = true;
      app.lastRubX = e.clientX;
      app.lastRubY = e.clientY;
      app.rubDistance = 0;
    });

    app.canvas.addEventListener('pointermove', e => {
      if (!app.isRubbing || app.layer !== 'habitat') return;
      const m = getActiveMonster();
      if (!m) return;

      const step = Math.hypot(e.clientX - app.lastRubX, e.clientY - app.lastRubY);
      app.lastRubX = e.clientX;
      app.lastRubY = e.clientY;

      if (!isNearMonster(e.clientX, e.clientY)) return;

      app.rubDistance += step;
      if (step > 4) {
        spawnParticles(e.clientX, e.clientY, 'heart', '#FF9EC7', 2);
        setMood('happy', 1.4);
      }

      // Setiap gosokan cukup panjang (~90px), tambah stat & bunyi lembut
      if (app.rubDistance >= 90) {
        app.rubDistance = 0;
        const now = Date.now();
        if (now - app.lastPetSoundTs > 500) {
          app.lastPetSoundTs = now;
          doPet(e.clientX, e.clientY);
        }
      }
    });

    const stopRubbing = () => { app.isRubbing = false; app.rubDistance = 0; };
    app.canvas.addEventListener('pointerup', stopRubbing);
    app.canvas.addEventListener('pointercancel', stopRubbing);
    app.canvas.addEventListener('pointerleave', stopRubbing);
    // Modal buttons
    document.getElementById('modalCancel').addEventListener('click', () => closeModal(null));
    document.getElementById('modalConfirm').addEventListener('click', () => {
      const inp = document.getElementById('modalInput');
      const val = inp.classList.contains('hidden') ? true : inp.value.trim();
      closeModal(val);
    });
    document.getElementById('modalBackdrop').addEventListener('click', e => {
      if (e.target.id === 'modalBackdrop') closeModal(null);
    });
  }

  /* ==================== LAYER & TRAY ==================== */

  function setLayer(layerName) {
    app.layer = layerName;
    app.activeTray = null;
    app.petMode = false;
    updatePetHint();
    renderTray();

    document.querySelectorAll('.dial-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.layer === layerName);
    });

    document.getElementById('habitatHud').classList.toggle('hidden', layerName !== 'habitat');
    document.getElementById('tapHint').classList.toggle('hidden', layerName !== 'habitat');
    document.getElementById('cellPanel').classList.toggle('open', layerName === 'cell');
    document.getElementById('orbitPanel').classList.toggle('open', layerName === 'orbit');

    refreshUI();
  }

  function toggleTray(type) {
    window.MonsterAudio.tap();
    app.petMode = false;
    app.activeTray = (app.activeTray === type) ? null : type;
    updatePetHint();
    renderTray();
  }

  function togglePetMode() {
    window.MonsterAudio.tap();
    app.activeTray = null;
    app.petMode = !app.petMode;
    renderTray();
    updatePetHint();
    if (app.petMode) {
      toast('Gosok kiri–kanan atau atas–bawah pada monster 🤍');
    }
  }

  function updatePetHint() {
    const hint = document.getElementById('tapHint');
    if (hint) {
      hint.textContent = app.petMode
        ? 'Usap / gosok tubuh monster sekarang 🤍'
        : 'Usap monster untuk mengelus';
    }
    document.querySelectorAll('.dock-btn').forEach(b => {
      if (b.dataset.action === 'pet') {
        b.classList.toggle('active', app.petMode);
      }
    });
  }
  function renderTray() {
    const tray = document.getElementById('itemTray');
    document.querySelectorAll('.dock-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.action === app.activeTray);
    });

    if (!app.activeTray) {
      tray.classList.remove('open');
      tray.innerHTML = '';
      return;
    }

    const items = window.MONSTER_CARE_ITEMS[app.activeTray] || [];
    tray.innerHTML = '';
    items.forEach(item => {
      const btn = document.createElement('button');
      btn.className = 'tray-chip';
      btn.innerHTML = `<span>${item.icon}</span><span>${item.label}</span>`;
      btn.addEventListener('click', () => {
        if (app.activeTray === 'feed') doFeed(item);
        else doPlay(item);
      });
      tray.appendChild(btn);
    });
    tray.classList.add('open');
  }

  /* ==================== INTERAKSI PERAWATAN ==================== */

  function doFeed(item) {
    const m = getActiveMonster();
    if (!m) return;
    if (m.status === 'POD') {
      toast('Panggil dulu monster dari kapsul ✨');
      return;
    }

    m.hunger = clamp((Number(m.hunger) || 0) + item.hunger, 0, 100);
    m.energy = clamp((Number(m.energy) || 0) + item.energy, 0, 100);
    m.bond = clamp((Number(m.bond) || 0) + item.bond, 0, 100);
    m.last_care_ts = Date.now();
    m.updated_at = Date.now();
    updateCareStats(m, 'feeds', item.elementBias);

    setMood('excited', 2.4);
    spawnParticles(app.w * 0.5, app.h * 0.44, 'star', getPalette(m).accent, 10);
    window.MonsterAudio.feed();
    toast(`${m.name} suka ${item.icon} ${item.label}!`);

    checkEvolution();
    refreshUI();
    scheduleSave(m);
  }

  function doPlay(item) {
    const m = getActiveMonster();
    if (!m) return;
    if (m.status === 'POD') {
      toast('Panggil dulu monster dari kapsul ✨');
      return;
    }

    m.happiness = clamp((Number(m.happiness) || 0) + item.happiness, 0, 100);
    m.energy = clamp((Number(m.energy) || 0) + item.energy, 0, 100);
    m.bond = clamp((Number(m.bond) || 0) + item.bond, 0, 100);
    m.last_care_ts = Date.now();
    m.updated_at = Date.now();
    updateCareStats(m, 'plays', item.elementBias);

    if (item.id === 'bubble') {
      setMood('happy', 2.8);
      spawnParticles(app.w * 0.5, app.h * 0.44, 'bubble', '#A6EFFF', 14);
      window.MonsterAudio.play();
      toast(`Main gelembung bareng ${m.name}! 🫧`);
    } else if (item.id === 'stargaze') {
      setMood('sleepy', 3.0);
      spawnParticles(app.w * 0.5, app.h * 0.36, 'star', '#FFD966', 16);
      window.MonsterAudio.pet();
      toast(`Menatap bintang bareng ${m.name}... ✨`);
    } else {
      setMood('excited', 2.6);
      spawnParticles(app.w * 0.5, app.h * 0.45, 'heart', '#FF9EC7', 10);
      spawnParticles(app.w * 0.5, app.h * 0.42, 'star', '#FFD166', 8);
      window.MonsterAudio.feed();
      toast(`${m.name} melompat senang! 🎈`);
    }

    checkEvolution();
    refreshUI();
    scheduleSave(m);
  }

  function doPet(px, py) {
    const m = getActiveMonster();
    if (!m) return;

    m.happiness = clamp((Number(m.happiness) || 0) + 8, 0, 100);
    m.bond = clamp((Number(m.bond) || 0) + 3, 0, 100);
    m.last_care_ts = Date.now();
    m.updated_at = Date.now();
    updateCareStats(m, 'pets', 'cloud');

    setMood('happy', 2.0);
    spawnParticles(px || app.w * 0.5, py || app.h * 0.45, 'heart', '#FF9EC7', 7);
    window.MonsterAudio.pet();
    refreshUI();
    scheduleSave(m);
  }

  function updateCareStats(m, counterKey, elementBias) {
    let stats = { feeds: 0, plays: 0, pets: 0, element_points: {} };
    try {
      if (m.care_stats_json) stats = JSON.parse(m.care_stats_json);
    } catch (_) {}
    stats[counterKey] = (stats[counterKey] || 0) + 1;
    if (!stats.element_points) stats.element_points = {};
    if (elementBias) {
      stats.element_points[elementBias] = (stats.element_points[elementBias] || 0) + 1;
    }
    m.care_stats_json = JSON.stringify(stats);
  }

  /* ==================== DECAY & EVOLUSI (5–10 TAHUN READY) ==================== */

  function applyPassiveDecay() {
    const m = getActiveMonster();
    if (!m || m.status !== 'ACTIVE') return;

    const now = Date.now();
    const lastTs = Number(m.last_care_ts) || now;
    const hoursPassed = (now - lastTs) / 3600000;

    // Decay sangat lembut supaya tidak bikin stres & tetap santai
    if (hoursPassed >= 1) {
      const steps = Math.min(48, Math.floor(hoursPassed));
      const newHunger = clamp((Number(m.hunger) || 80) - steps * 0.9, 15, 100);
      const newHappy = clamp((Number(m.happiness) || 80) - steps * 0.7, 20, 100);
      const newEnergy = clamp((Number(m.energy) || 80) - steps * 0.5, 25, 100);
      if (newHunger !== m.hunger || newHappy !== m.happiness || newEnergy !== m.energy) {
        m.hunger = Math.round(newHunger);
        m.happiness = Math.round(newHappy);
        m.energy = Math.round(newEnergy);
      }
    }
  }

  function checkEvolution() {
    const m = getActiveMonster();
    if (!m || m.status !== 'ACTIVE') return;

    const now = Date.now();
    const currentSub = Number(m.sub_tier) || 0;
    if (currentSub >= CFG.MAX_WEEKS) return;

    const lastEvolve = Number(m.last_evolve_ts) || Number(m.birth_ts) || now;
    const elapsedDays = (now - lastEvolve) / CFG.DAY_MS;

    if (elapsedDays >= CFG.EVOLVE_DAYS) {
      const oldStage = Number(m.stage) || 0;
      const nextSub = Math.min(CFG.MAX_WEEKS, currentSub + 1);
      const nextStage = window.MonsterGenes.stageFromWeek(nextSub);

      // Penentuan cabang elemen pada tahap awal (berdasarkan pola rawat)
      if (nextStage <= 3) {
        const dominant = getDominantElement(m);
        if (dominant && dominant !== m.element) {
          m.element = dominant;
          const updatedTraits = window.MonsterGenes.resolveTraits(m.gene_seed, dominant);
          m.appearance_json = JSON.stringify(updatedTraits);
          m.pod_color = updatedTraits.palette.pod;
          m.branch_path = (m.branch_path ? m.branch_path + '>' : '') + dominant;
        }
      }

      m.sub_tier = nextSub;
      m.stage = nextStage;
      m.last_evolve_ts = now;
      m.updated_at = now;
      m.total_care_days = Math.max(1, Math.floor((now - (Number(m.birth_ts) || now)) / CFG.DAY_MS));

      const stageInfo = window.MonsterGenes.getStageInfo(nextStage);
      const eventType = nextStage > oldStage ? 'EVOLVE' : 'GROWTH';
      const detail = {
        message: nextStage > oldStage
          ? `Berevolusi ke tahap ${stageInfo.label} (Minggu ${nextSub})`
          : `Aura mingguan bertambah (Minggu ${nextSub})`,
        element: m.element
      };

      const logEntry = makeLog(m, eventType, detail);
      app.history.push(logEntry);

      setMood('excited', 4.5);
      spawnParticles(app.w * 0.5, app.h * 0.45, 'star', '#FFD966', 24);
      window.MonsterAudio.evolve();
      toast(nextStage > oldStage
        ? `✨ ${m.name} berevolusi jadi ${stageInfo.label}!`
        : `🌟 ${m.name} tumbuh ke Minggu ${nextSub}!`);

      saveMonsterRemote(m, false, logEntry);
      saveLocalCache();
    }
  }

  function getDominantElement(m) {
    try {
      const stats = JSON.parse(m.care_stats_json || '{}');
      const pts = stats.element_points || {};
      let best = m.element;
      let max = 0;
      Object.keys(pts).forEach(k => {
        if (window.MONSTER_ELEMENTS[k] && pts[k] > max) {
          max = pts[k];
          best = k;
        }
      });
      return best;
    } catch (_) {
      return m.element;
    }
  }

  /* ==================== KAPSUL POD & TELUR BARU ==================== */

  async function confirmStoreInPod() {
    const m = getActiveMonster();
    if (!m) return;
    if (m.status === 'POD') {
      toast(`${m.name} sudah di dalam kapsul.`);
      return;
    }

    const ok = await openModal({
      title: 'Simpan ke Kapsul?',
      desc: `${m.name} akan tidur aman di dalam Stasis Pod. Kebutuhan lapar & energinya akan dibekukan sampai kamu memanggilnya lagi.`,
      confirmText: 'Simpan'
    });
    if (!ok) return;

    m.status = 'POD';
    m.updated_at = Date.now();
    const log = makeLog(m, 'POD_IN', { message: 'Disimpan ke dalam Stasis Pod' });
    app.history.push(log);

    window.MonsterAudio.pod();
    toast(`🔮 ${m.name} tidur tenang di kapsul.`);
    setLayer('orbit');
    saveLocalCache();
    postAction({ action: 'toggle_pod', monster_id: m.id, status: 'POD', log });
  }

  async function summonFromPod(monsterId) {
    const target = app.monsters.find(x => String(x.id) === String(monsterId));
    if (!target) return;

    app.monsters.forEach(x => {
      x.status = String(x.id) === String(monsterId) ? 'ACTIVE' : 'POD';
      x.updated_at = Date.now();
    });
    app.activeId = String(target.id);
    target.last_care_ts = Date.now(); // segar saat baru keluar kapsul

    const log = makeLog(target, 'POD_OUT', { message: 'Dipanggil keluar dari Stasis Pod' });
    app.history.push(log);

    window.MonsterAudio.summon();
    spawnParticles(app.w * 0.5, app.h * 0.48, 'star', getPalette(target).accent, 18);
    toast(`✨ ${target.name} siap bermain!`);
    setLayer('habitat');
    saveLocalCache();
    postAction({ action: 'toggle_pod', monster_id: target.id, status: 'ACTIVE', log });
  }

  async function openNewEggModal() {
    window.MonsterAudio.tap();
    const name = await openModal({
      title: 'Telur Kosmik Baru',
      desc: 'Beri nama awal untuk telur baru (bisa diganti kapan saja nanti).',
      inputValue: 'Bintang Kecil',
      confirmText: 'Adopsi Telur'
    });
    if (!name) return;

    // Masukkan monster aktif sebelumnya ke kapsul otomatis
    app.monsters.forEach(x => {
      if (x.status === 'ACTIVE') {
        x.status = 'POD';
        x.updated_at = Date.now();
      }
    });

    const egg = window.MonsterGenes.createNewEgg(name);
    app.monsters.push(egg);
    app.activeId = String(egg.id);

    const log = makeLog(egg, 'ADOPT_EGG', { message: `Telur baru diadopsi: ${name}`, element: egg.element });
    app.history.push(log);

    window.MonsterAudio.evolve();
    toast(`🥚 ${name} menanti dirawat!`);
    setLayer('habitat');
    saveLocalCache();
    saveMonsterRemote(egg, true, log);
  }

  async function openRenameModal() {
    const m = getActiveMonster();
    if (!m) return;
    window.MonsterAudio.tap();
    const nextName = await openModal({
      title: 'Ganti Nama Monster',
      inputValue: m.name,
      confirmText: 'Simpan Nama'
    });
    if (!nextName || nextName === m.name) return;

    const oldName = m.name;
    m.name = nextName;
    m.updated_at = Date.now();

    const log = makeLog(m, 'RENAME', { message: `Berganti nama dari ${oldName} ke ${nextName}` });
    app.history.push(log);

    toast(`Nama diubah jadi ${nextName}`);
    refreshUI();
    saveLocalCache();
    saveMonsterRemote(m, false, log);
  }

  function createFirstEgg() {
    const egg = window.MonsterGenes.createNewEgg('Spica Junior');
    app.monsters = [egg];
    app.activeId = String(egg.id);
    const log = makeLog(egg, 'ADOPT_EGG', { message: 'Telur pertama lahir di VirSagi Monster Lab', element: egg.element });
    app.history.push(log);
    saveMonsterRemote(egg, true, log);
  }

  /* ==================== RENDER UI & PANELS ==================== */

  function refreshUI() {
    const m = getActiveMonster();
    if (!m) return;

    const stageInfo = window.MonsterGenes.getStageInfo(m.stage);
    const elInfo = window.MONSTER_ELEMENTS[m.element] || window.MONSTER_ELEMENTS.starlight;

    document.getElementById('uiName').textContent = m.name;
    document.getElementById('uiMeta').textContent =
      `${stageInfo.label} • Mgg ${m.sub_tier || 0}/${CFG.MAX_WEEKS}` +
      (m.status === 'POD' ? ' • Di Kapsul' : '');

    // Layer Sel stats
    setStatBar('Hunger', m.hunger);
    setStatBar('Happy', m.happiness);
    setStatBar('Energy', m.energy);
    setStatBar('Bond', m.bond);

    const ageDays = Math.max(0, Math.floor((Date.now() - (Number(m.birth_ts) || Date.now())) / CFG.DAY_MS));
    document.getElementById('geneElement').textContent = elInfo.label;
    document.getElementById('geneAge').textContent = `${ageDays} hari`;
    document.getElementById('geneSeed').textContent = String(m.gene_seed || '—').slice(0, 12);
    document.getElementById('geneStage').textContent = `${stageInfo.label} (${m.sub_tier || 0}/12)`;

    if ((Number(m.sub_tier) || 0) >= CFG.MAX_WEEKS) {
      document.getElementById('cellNextEvolve').textContent = 'Wujud Puncak ★';
    } else {
      const remMs = ((Number(m.last_evolve_ts) || Date.now()) + CFG.EVOLVE_DAYS * CFG.DAY_MS) - Date.now();
      const remDays = Math.max(0, Math.ceil(remMs / CFG.DAY_MS));
      document.getElementById('cellNextEvolve').textContent = remDays <= 0 ? 'Siap tumbuh!' : `Tumbuh ~${remDays}h lagi`;
    }

    if (app.layer === 'orbit') renderOrbitPanel();
  }

  function setStatBar(suffix, value) {
    const v = Math.round(clamp(Number(value) || 0, 0, 100));
    document.getElementById('val' + suffix).textContent = v + '%';
    document.getElementById('bar' + suffix).style.width = v + '%';
  }

  function renderOrbitPanel() {
    const podList = document.getElementById('podList');
    const dexLog = document.getElementById('dexLog');
    podList.classList.toggle('hidden', app.orbitTab !== 'pods');
    dexLog.classList.toggle('hidden', app.orbitTab !== 'dex');

    if (app.orbitTab === 'pods') {
      podList.innerHTML = '';
      if (app.monsters.length === 0) {
        podList.innerHTML = '<div style="font-size:12px;opacity:.7;text-align:center;padding:12px;">Belum ada koleksi monster.</div>';
        return;
      }
      app.monsters.forEach(m => {
        const stageInfo = window.MonsterGenes.getStageInfo(m.stage);
        const elInfo = window.MONSTER_ELEMENTS[m.element] || window.MONSTER_ELEMENTS.starlight;
        const isAct = m.status === 'ACTIVE' && String(m.id) === String(app.activeId);

        const card = document.createElement('div');
        card.className = 'pod-card' + (isAct ? ' is-active' : '');
        card.innerHTML = `
          <div class="pod-info">
            <strong>${escapeHtml(m.name)}</strong>
            <small>${stageInfo.label} • ${elInfo.label} • Mgg ${m.sub_tier || 0}/12</small>
          </div>
          <button class="pill-btn ${isAct ? '' : 'primary'}">${isAct ? 'Aktif' : 'Panggil'}</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (isAct) setLayer('habitat');
          else summonFromPod(m.id);
        });
        podList.appendChild(card);
      });
    } else {
      dexLog.innerHTML = '';
      const logs = [...app.history].reverse().slice(0, 40);
      if (logs.length === 0) {
        dexLog.innerHTML = '<div style="font-size:12px;opacity:.7;text-align:center;padding:12px;">Belum ada catatan Monster Dex.</div>';
        return;
      }
      logs.forEach(l => {
        let msg = l.event_type;
        try {
          const d = typeof l.detail_json === 'string' ? JSON.parse(l.detail_json) : l.detail_json;
          if (d && d.message) msg = d.message;
        } catch (_) {}
        const dt = new Date(Number(l.timestamp) || Date.now());
        const dateStr = dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
        const item = document.createElement('div');
        item.className = 'dex-item';
        item.innerHTML = `<b>${escapeHtml(l.monster_name || 'Monster')}</b> — ${escapeHtml(msg)}<small>${dateStr}</small>`;
        dexLog.appendChild(item);
      });
    }
  }

  /* ==================== LOOP CANVAS 60FPS ==================== */

  function loop() {
    const timeSec = (performance.now() - app.startTime) / 1000;
    const active = getActiveMonster();
    const palette = getPalette(active);

    if (app.moodTimer > 0) {
      app.moodTimer -= 1 / 60;
      if (app.moodTimer <= 0) app.mood = 'normal';
    }

    // 1. Latar habitat kosmik
    window.MonsterRenderer.drawHabitat(app.ctx, app.w, app.h, palette, timeSec, app.layer);

    // 2. Konten utama sesuai Layer Zoom Dial
    if (app.layer === 'orbit') {
      const pods = app.monsters.slice(0, 6);
      const count = Math.max(1, pods.length);
      const usableW = app.w - 84;
      const centerX = usableW * 0.5 + 14;
      const centerY = app.h * 0.25;
      const radius = Math.min(44, Math.max(30, app.w * 0.095));

      pods.forEach((m, idx) => {
        const offsetX = count === 1 ? 0 : (idx - (count - 1) / 2) * (radius * 2.1);
        const px = clamp(centerX + offsetX, radius + 16, usableW - radius + 10);
        const py = centerY + Math.sin(timeSec * 1.3 + idx * 1.4) * 10;
        window.MonsterRenderer.drawStasisPod(app.ctx, m, px, py, radius, timeSec + idx);
      });
    } else if (active) {
      const sizeBase = Math.min(app.w, app.h) * (app.layer === 'cell' ? 0.2 : 0.24);
      const cy = app.h * (app.layer === 'cell' ? 0.28 : 0.48);
      const drawMood = active.status === 'POD'
        ? 'pod'
        : (Number(active.hunger) < 30 ? 'hungry' : app.mood);

      window.MonsterRenderer.drawMonster(app.ctx, active, app.w * 0.5, cy, sizeBase, timeSec, drawMood);
    }

    // 3. Partikel interaksi
    updateAndDrawParticles();

    app.rafId = requestAnimationFrame(loop);
  }

  function spawnParticles(x, y, type, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = 1.6 + Math.random() * 2.8;
      app.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        scale: 0.7 + Math.random() * 0.7,
        life: 1,
        type,
        color
      });
    }
  }

  function updateAndDrawParticles() {
    for (let i = app.particles.length - 1; i >= 0; i--) {
      const p = app.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      p.life -= 0.022;
      if (p.life <= 0) app.particles.splice(i, 1);
    }
    if (app.particles.length > 0) {
      window.MonsterRenderer.drawParticles(app.ctx, app.particles);
    }
  }

  /* ==================== SINKRONISASI GOOGLE SHEETS ==================== */

  async function syncFromServer(showToast = false) {
    setSyncState('syncing');
    try {
      const res = await fetch(`${CFG.API_URL}?action=get_all`, { cache: 'no-store' });
      const data = await res.json();
      if (data && data.ok) {
        if (Array.isArray(data.monsters) && data.monsters.length > 0) {
          app.monsters = data.monsters.map(normalizeMonster);
        }
        if (Array.isArray(data.history)) {
          app.history = data.history;
        }
        if (data.state) {
          app.state = data.state;
          if (data.state.active_monster_id) {
            app.activeId = String(data.state.active_monster_id);
          }
        }
        app.online = true;
        setSyncState('ok');
        saveLocalCache();
        refreshUI();
        if (showToast) toast('Data tersinkron dengan server ☁️');
      } else {
        setSyncState('offline');
      }
    } catch (_) {
      app.online = false;
      setSyncState('offline');
      if (showToast) toast('Mode offline aktif (data lokal aman)');
    }
  }

  function scheduleSave(monster) {
    saveLocalCache();
    clearTimeout(app.saveTimer);
    app.saveTimer = setTimeout(() => {
      saveMonsterRemote(monster, false, null);
    }, 1200);
  }

  async function saveMonsterRemote(monster, setActive = false, log = null) {
    return postAction({
      action: 'save_monster',
      monster,
      set_active: setActive,
      log
    });
  }

  async function postAction(payload) {
    setSyncState('syncing');
    try {
      const res = await fetch(CFG.API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data && data.ok) {
        setSyncState('ok');
        return true;
      }
      setSyncState('offline');
      return false;
    } catch (_) {
      setSyncState('offline');
      return false;
    }
  }

  function setSyncState(state) {
    const dot = document.getElementById('syncDot');
    if (!dot) return;
    dot.classList.remove('syncing', 'offline');
    if (state === 'syncing') dot.classList.add('syncing');
    else if (state === 'offline') dot.classList.add('offline');
  }

  /* ==================== CACHE LOKAL & HELPER ==================== */

  function loadLocalCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.monsters)) app.monsters = parsed.monsters;
      if (Array.isArray(parsed.history)) app.history = parsed.history;
      if (parsed.activeId) app.activeId = String(parsed.activeId);
    } catch (_) {}
  }

  function saveLocalCache() {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        monsters: app.monsters,
        history: app.history.slice(-100),
        activeId: app.activeId
      }));
    } catch (_) {}
  }

  function normalizeMonster(m) {
    return {
      ...m,
      stage: Number(m.stage) || 0,
      sub_tier: Number(m.sub_tier) || 0,
      birth_ts: Number(m.birth_ts) || Date.now(),
      last_evolve_ts: Number(m.last_evolve_ts) || Date.now(),
      last_care_ts: Number(m.last_care_ts) || Date.now(),
      hunger: Number(m.hunger) || 80,
      happiness: Number(m.happiness) || 80,
      energy: Number(m.energy) || 80,
      bond: Number(m.bond) || 10
    };
  }

  function getActiveMonster() {
    if (!app.monsters.length) return null;
    return app.monsters.find(m => String(m.id) === String(app.activeId))
      || app.monsters.find(m => m.status === 'ACTIVE')
      || app.monsters[0];
  }

  function getPalette(monster) {
    const el = monster && window.MONSTER_ELEMENTS[monster.element]
      ? monster.element
      : 'starlight';
    return window.MONSTER_ELEMENTS[el];
  }

  function makeLog(monster, eventType, detailObj) {
    const now = Date.now();
    return {
      log_id: 'LOG-' + now + '-' + Math.floor(Math.random() * 900 + 100),
      monster_id: monster.id,
      monster_name: monster.name,
      event_type: eventType,
      stage: monster.stage,
      sub_tier: monster.sub_tier,
      detail_json: JSON.stringify(detailObj || {}),
      timestamp: now
    };
  }

  function setMood(mood, sec) {
    app.mood = mood;
    app.moodTimer = sec;
  }

  function syncMuteIcon() {
    document.getElementById('btnMute').textContent = window.MonsterAudio.muted ? '🔇' : '🔊';
  }

  function toast(msg) {
    const wrap = document.getElementById('toastWrap');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  function openModal({ title, desc = '', inputValue = null, confirmText = 'OK' }) {
    return new Promise(resolve => {
      app.modalResolver = resolve;
      document.getElementById('modalTitle').textContent = title;
      const descEl = document.getElementById('modalDesc');
      descEl.textContent = desc;
      descEl.classList.toggle('hidden', !desc);

      const inp = document.getElementById('modalInput');
      if (inputValue !== null) {
        inp.value = inputValue;
        inp.classList.remove('hidden');
        setTimeout(() => inp.focus(), 60);
      } else {
        inp.classList.add('hidden');
      }

      document.getElementById('modalConfirm').textContent = confirmText;
      document.getElementById('modalBackdrop').classList.add('open');
    });
  }

  function closeModal(result) {
    document.getElementById('modalBackdrop').classList.remove('open');
    if (app.modalResolver) {
      const fn = app.modalResolver;
      app.modalResolver = null;
      fn(result);
    }
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  document.addEventListener('DOMContentLoaded', init);
})();
