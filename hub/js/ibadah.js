/**
 * VirSagi Hub — Ibadah Module
 */
const DZIKIR_LIST = [
  { latin: 'SubhanAllah', arab: 'سُبْحَانَ اللّٰهِ' },
  { latin: 'Alhamdulillah', arab: 'اَلْحَمْدُ لِلّٰهِ' },
  { latin: 'Allahu Akbar', arab: 'اَللّٰهُ أَكْبَرُ' },
  { latin: 'La ilaha illallah', arab: 'لَا إِلٰهَ إِلَّا اللّٰهُ' }
];

const Ibadah = {
  tasbihCount: Number(localStorage.getItem('virsagi_tasbih') || 0),
  tasbihTotal: Number(localStorage.getItem('virsagi_tasbih_total') || 0),
  tasbihTarget: Number(localStorage.getItem('virsagi_tasbih_target') || 33),
  dzikirIndex: 0,
  qiblaAngle: 295.1,
  compassActive: false,
  prayerLoadedKey: '',
  prayerTimings: null,
  isRamadhan: false,
  countdownTimer: null,

  init() {
    this.buildCompassTicks();
    this.bindUI();
    this.renderTasbih();
    this.updateQiblaFromCoords(
      window.AppState.lastCoords?.lat || VIRSAGI_CONFIG.DEFAULT_LAT,
      window.AppState.lastCoords?.lng || VIRSAGI_CONFIG.DEFAULT_LNG
    );
  },

  bindUI() {
    // Sub-tab navigasi Ibadah
    document.querySelectorAll('#ibadahSubtabs .subtab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.subtab;
        document.querySelectorAll('#ibadahSubtabs .subtab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('#tab-ibadah .subtab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(target)?.classList.add('active');
      });
    });

    // Pilihan dzikir
    document.querySelectorAll('#dzikirSelector .chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#dzikirSelector .chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.dzikirIndex = Number(chip.dataset.dzikir) || 0;
        const d = DZIKIR_LIST[this.dzikirIndex] || DZIKIR_LIST[0];
        document.getElementById('dzikirLatin').textContent = d.latin;
        document.getElementById('dzikirArab').textContent = d.arab;
      });
    });

    // Target tasbih
    const sel = document.getElementById('tasbihTargetSelect');
    if (sel) {
      sel.value = String(this.tasbihTarget);
      sel.addEventListener('change', () => {
        this.tasbihTarget = Number(sel.value) || 33;
        localStorage.setItem('virsagi_tasbih_target', String(this.tasbihTarget));
        if (this.tasbihCount > this.tasbihTarget) this.tasbihCount = this.tasbihCount % this.tasbihTarget;
        this.renderTasbih();
      });
    }

    // Ketuk tasbih
    document.getElementById('btnTasbihTap')?.addEventListener('click', () => {
      this.tasbihCount += 1;
      this.tasbihTotal += 1;
      const hitTarget = this.tasbihCount >= this.tasbihTarget;

      if (navigator.vibrate) {
        navigator.vibrate(hitTarget ? [90, 50, 90] : 28);
      }
      window.App.beep(hitTarget ? 880 : 540, hitTarget ? 90 : 30);

      if (hitTarget) {
        window.App.toast(`Alhamdulillah, selesai ${this.tasbihTarget}x!`);
        this.tasbihCount = 0;
      }

      localStorage.setItem('virsagi_tasbih', String(this.tasbihCount));
      localStorage.setItem('virsagi_tasbih_total', String(this.tasbihTotal));
      this.renderTasbih();
    });

    document.getElementById('btnTasbihReset')?.addEventListener('click', () => {
      this.tasbihCount = 0;
      localStorage.setItem('virsagi_tasbih', '0');
      this.renderTasbih();
      window.App.toast('Hitungan tasbih direset ke 0');
    });

    document.getElementById('btnEnableCompass')?.addEventListener('click', () => this.toggleCompass());
    document.getElementById('btnFindMosque')?.addEventListener('click', () => this.findNearbyMosques());
  },

  // ========== TASBIH RING 33 MANIK-MANIK ==========
  renderTasbih() {
    const cEl = document.getElementById('tasbihCount');
    const tLbl = document.getElementById('tasbihTargetLabel');
    const totEl = document.getElementById('tasbihTotal');
    const progEl = document.getElementById('tasbihProgress');
    const targEl = document.getElementById('tasbihTargetStat');
    const svg = document.getElementById('tasbihBeadsSvg');

    if (cEl) cEl.textContent = String(this.tasbihCount);
    if (tLbl) tLbl.textContent = `/ ${this.tasbihTarget}`;
    if (totEl) totEl.textContent = String(this.tasbihTotal);
    if (targEl) targEl.textContent = String(this.tasbihTarget);
    const pct = Math.min(100, Math.round((this.tasbihCount / this.tasbihTarget) * 100));
    if (progEl) progEl.textContent = `${pct}%`;

    if (!svg) return;
    const totalBeads = 33;
    const filledBeads = Math.round((this.tasbihCount / this.tasbihTarget) * totalBeads);
    const cx = 120, cy = 120, r = 98;
    let html = `<rect x="${cx - 6}" y="8" width="12" height="16" rx="4" fill="#0f766e" />`;
    for (let i = 0; i < totalBeads; i++) {
      const angle = ((i / totalBeads) * 360 - 90) * (Math.PI / 180);
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      const isActive = i === filledBeads - 1 && filledBeads > 0;
      const isFilled = i < filledBeads;
      const fill = isActive ? '#2dd4bf' : (isFilled ? '#0f766e' : 'rgba(148,163,184,0.38)');
      const beadR = isActive ? 8.2 : 6.6;
      html += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${beadR}" fill="${fill}" stroke="rgba(255,255,255,0.22)" stroke-width="0.8" />`;
    }
    svg.innerHTML = html;
  },

  // ========== KOMPAS KIBLAT (SVG DIAL + KA'BAH) ==========
  buildCompassTicks() {
    const g = document.getElementById('qiblaTicks');
    if (!g) return;
    let html = '';
    for (let deg = 0; deg < 360; deg += 5) {
      const isMajor = deg % 30 === 0;
      const isMid = deg % 15 === 0;
      const r1 = isMajor ? 88 : (isMid ? 92 : 96);
      const r2 = 104;
      const rad = (deg - 90) * Math.PI / 180;
      const x1 = 130 + r1 * Math.cos(rad);
      const y1 = 130 + r1 * Math.sin(rad);
      const x2 = 130 + r2 * Math.cos(rad);
      const y2 = 130 + r2 * Math.sin(rad);
      html += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#0f172a" stroke-width="${isMajor ? 2.6 : 1.3}" />`;
    }
    g.innerHTML = html;
  },

  calcQiblaBearing(lat, lng) {
    const kaabaLat = 21.422487 * Math.PI / 180;
    const kaabaLng = 39.826206 * Math.PI / 180;
    const uLat = lat * Math.PI / 180;
    const uLng = lng * Math.PI / 180;
    const y = Math.sin(kaabaLng - uLng);
    const x = Math.cos(uLat) * Math.tan(kaabaLat) - Math.sin(uLat) * Math.cos(kaabaLng - uLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  },

  updateQiblaFromCoords(lat, lng) {
    this.qiblaAngle = this.calcQiblaBearing(lat, lng);
    const badge = document.getElementById('qiblaDegreeBadge');
    if (badge) badge.textContent = `${this.qiblaAngle.toFixed(1)}°`;
    const pointerGroup = document.getElementById('qiblaPointerGroup');
    if (pointerGroup) pointerGroup.setAttribute('transform', `rotate(${this.qiblaAngle.toFixed(1)} 130 130)`);
  },

  async toggleCompass() {
    const btn = document.getElementById('btnEnableCompass');
    const dial = document.getElementById('qiblaDial');
    const status = document.getElementById('qiblaStatusText');
    if (!window.DeviceOrientationEvent) {
      window.App.toast('Sensor kompas tidak didukung di perangkat ini.');
      return;
    }

    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const perm = await DeviceOrientationEvent.requestPermission();
        if (perm !== 'granted') {
          window.App.toast('Izin sensor kompas ditolak.');
          return;
        }
      }
    } catch (_) {}

    if (this.compassActive) return;
    this.compassActive = true;
    if (btn) btn.textContent = 'Kompas Aktif';

    const handler = (e) => {
      let heading = null;

      // iOS Safari
      if (typeof e.webkitCompassHeading === 'number') {
        heading = e.webkitCompassHeading;
      }
      // Android Chrome (hanya terima data absolut agar tidak berlawanan arah)
      else if (e.absolute === true && typeof e.alpha === 'number') {
        heading = (360 - e.alpha) % 360;
      }

      if (heading === null || !dial) return;

      dial.setAttribute('transform', `rotate(${(-heading).toFixed(1)} 130 130)`);

      if (status) {
        const diff = Math.abs(((this.qiblaAngle - heading + 540) % 360) - 180);
        const hText = `${Math.round(heading)}°`;
        status.textContent = diff <= 8
          ? `Pas menghadap Kiblat! (Arah HP: ${hText})`
          : `Arah HP: ${hText} • Putar hingga Ka'bah tepat di atas.`;
      }
    };

    // Gunakan deviceorientationabsolute saja jika tersedia di Android Chrome
    if ('ondeviceorientationabsolute' in window) {
      window.addEventListener('deviceorientationabsolute', handler, true);
    } else {
      window.addEventListener('deviceorientation', handler, true);
    }

    window.App.toast('Pegang HP mendatar & jauhkan dari magnet.');
  },

  // ========== JADWAL SHOLAT & COUNTDOWN BERBUKA ==========
  async loadPrayerTimes() {
    const lat = window.AppState.lastCoords?.lat || VIRSAGI_CONFIG.DEFAULT_LAT;
    const lng = window.AppState.lastCoords?.lng || VIRSAGI_CONFIG.DEFAULT_LNG;
    const today = new Date();
    const dStr = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;
    const cacheKey = `${dStr}_${lat.toFixed(2)}_${lng.toFixed(2)}`;
    if (this.prayerLoadedKey === cacheKey) return;

    this.updateQiblaFromCoords(lat, lng);
    const grid = document.getElementById('prayerTimesGrid');
    const dateLbl = document.getElementById('prayerDateLabel');
    const locLbl = document.getElementById('prayerLocationLabel');
    if (locLbl) {
      locLbl.textContent = window.AppState.lastCoords
        ? `Koordinat aktif: ${lat.toFixed(3)}, ${lng.toFixed(3)}`
        : 'Koordinat default: Karawang (klik Locate untuk akurat).';
    }

    try {
      const url = `https://api.aladhan.com/v1/timings/${dStr}?latitude=${lat}&longitude=${lng}&method=20`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const t = json.data?.timings || {};
      const hijri = json.data?.date?.hijri;

      this.prayerTimings = t;
      this.isRamadhan = hijri && Number(hijri.month?.number) === 9;

      if (dateLbl && hijri) {
        dateLbl.textContent = `${hijri.day} ${hijri.month.en} ${hijri.year}H`;
      }

      const ramBadge = document.getElementById('ramadhanBadge');
      if (ramBadge) ramBadge.style.display = this.isRamadhan ? 'inline-block' : 'none';

      this.renderPrayerGrid();
      this.startCountdown();
      this.prayerLoadedKey = cacheKey;
    } catch (_) {
      if (grid) grid.innerHTML = `<div class="muted">Gagal memuat jadwal sholat.</div>`;
    }
  },

  parseTodayTime(hhmm) {
    if (!hhmm) return null;
    const [h, m] = hhmm.slice(0, 5).split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d;
  },

  renderPrayerGrid(nextKey = '') {
    const grid = document.getElementById('prayerTimesGrid');
    const t = this.prayerTimings;
    if (!grid || !t) return;
    const items = [
      ['Imsak', t.Imsak], ['Subuh', t.Fajr], ['Dzuhur', t.Dhuhr],
      ['Ashar', t.Asr], ['Maghrib', t.Maghrib], ['Isya', t.Isha]
    ];
    grid.innerHTML = items.map(([label, val]) => `
      <div class="prayer-item ${label === nextKey ? 'next' : ''}">
        <small>${label}</small>
        <strong>${val ? val.slice(0, 5) : '—'}</strong>
      </div>
    `).join('');
  },

  startCountdown() {
    if (this.countdownTimer) clearInterval(this.countdownTimer);
    const tick = () => {
      const t = this.prayerTimings;
      if (!t) return;
      const now = new Date();
      const titleEl = document.getElementById('countdownTitle');
      const timeEl = document.getElementById('prayerCountdown');
      const subEl = document.getElementById('countdownSubtitle');

      if (this.isRamadhan) {
        const maghrib = this.parseTodayTime(t.Maghrib);
        if (maghrib && now < maghrib) {
          if (titleEl) titleEl.textContent = 'Countdown Berbuka Puasa';
          if (timeEl) timeEl.textContent = this.formatDiff(maghrib - now);
          if (subEl) subEl.textContent = `Maghrib hari ini pukul ${t.Maghrib.slice(0, 5)}`;
          this.renderPrayerGrid('Maghrib');
          return;
        }
        const imsakTomorrow = this.parseTodayTime(t.Imsak);
        if (imsakTomorrow) {
          imsakTomorrow.setDate(imsakTomorrow.getDate() + 1);
          if (titleEl) titleEl.textContent = 'Menuju Waktu Imsak';
          if (timeEl) timeEl.textContent = this.formatDiff(imsakTomorrow - now);
          if (subEl) subEl.textContent = `Imsak esok pukul ${t.Imsak.slice(0, 5)}`;
          this.renderPrayerGrid('Imsak');
          return;
        }
      }

      const schedule = [
        ['Imsak', t.Imsak], ['Subuh', t.Fajr], ['Dzuhur', t.Dhuhr],
        ['Ashar', t.Asr], ['Maghrib', t.Maghrib], ['Isya', t.Isha]
      ];
      let target = null;
      let targetName = '';
      for (const [name, hhmm] of schedule) {
        const dt = this.parseTodayTime(hhmm);
        if (dt && dt > now) { target = dt; targetName = name; break; }
      }
      if (!target) {
        target = this.parseTodayTime(t.Imsak);
        if (target) target.setDate(target.getDate() + 1);
        targetName = 'Imsak';
      }
      if (target && timeEl) {
        if (titleEl) titleEl.textContent = `Menuju Waktu ${targetName}`;
        timeEl.textContent = this.formatDiff(target - now);
        if (subEl) subEl.textContent = `${targetName} pukul ${String(target.getHours()).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`;
        this.renderPrayerGrid(targetName);
      }
    };
    tick();
    this.countdownTimer = setInterval(tick, 1000);
  },

  formatDiff(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return [h, m, sec].map(v => String(v).padStart(2, '0')).join(':');
  },

  // ========== MASJID TERDEKAT (3 MIRROR OVERPASS + NOMINATIM) ==========
  async findNearbyMosques() {
    const list = document.getElementById('mosqueList');
    const mapsBtn = document.getElementById('btnOpenMosqueMaps');
    if (!list) return;

    window.App.showLoading('Mencari masjid terdekat...');
    let lat = window.AppState.lastCoords?.lat || VIRSAGI_CONFIG.DEFAULT_LAT;
    let lng = window.AppState.lastCoords?.lng || VIRSAGI_CONFIG.DEFAULT_LNG;

    if (window.Tracker && navigator.geolocation) {
      try {
        const pos = await window.Tracker.getPosition();
        lat = pos.lat;
        lng = pos.lng;
        window.AppState.lastCoords = { lat, lng };
      } catch (_) {}
    }

    if (mapsBtn) {
      mapsBtn.href = `https://www.google.com/maps/search/masjid/@${lat},${lng},15z`;
    }

    try {
      let places = [];

      // 1. Coba Overpass API (3 mirror) dengan timeout singkat
      const ql = `[out:json][timeout:10];nwr["amenity"="place_of_worship"]["religion"="muslim"](around:3000,${lat},${lng});out center 10;`;
      const overpassMirrors = [
        `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(ql)}`,
        `https://overpass.kumi.systems/api/interpreter?data=${encodeURIComponent(ql)}`,
        `https://maps.mail.ru/osm/tools/overpass/api/interpreter?data=${encodeURIComponent(ql)}`
      ];

      for (const url of overpassMirrors) {
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 6000);
          const res = await fetch(url, { method: 'GET', signal: ctrl.signal });
          clearTimeout(timer);
          if (res.ok) {
            const data = await res.json();
            places = (data.elements || []).map(el => ({
              name: el.tags?.name || 'Masjid / Mushola',
              mLat: Number(el.lat || el.center?.lat),
              mLng: Number(el.lon || el.center?.lon)
            }));
            if (places.length > 0) break;
          }
        } catch (_) {}
      }

      // 2. Fallback utama: OpenStreetMap Nominatim (lebih stabil di HP)
      if (places.length === 0) {
        const d = 0.045; // ±5 km
        const viewbox = `${lng - d},${lat + d},${lng + d},${lat - d}`;
        const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=masjid&bounded=1&viewbox=${viewbox}&limit=10`;
        const res = await fetch(nomUrl, { method: 'GET' });
        if (res.ok) {
          const nomData = await res.json();
          places = (Array.isArray(nomData) ? nomData : []).map(item => ({
            name: item.name || (item.display_name || 'Masjid').split(',')[0],
            mLat: Number(item.lat),
            mLng: Number(item.lon)
          }));
        }
      }

      const sorted = places
        .filter(item => item.mLat && item.mLng)
        .map(item => ({ ...item, distNum: this.distanceKmRaw(lat, lng, item.mLat, item.mLng) }))
        .sort((a, b) => a.distNum - b.distNum)
        .slice(0, 8);

      if (sorted.length === 0) {
        list.innerHTML = `<p class="muted">Tidak ada masjid terdata di sekitar sini. Gunakan tombol Google Maps di bawah.</p>`;
        return;
      }

      list.innerHTML = sorted.map(el => {
        const dist = el.distNum < 1 ? `${Math.round(el.distNum * 1000)} m` : `${el.distNum.toFixed(1)} km`;
        const mapUrl = `https://www.google.com/maps?q=${el.mLat},${el.mLng}`;
        return `
          <div class="result-box">
            <strong>${el.name}</strong>
            <span class="muted">${dist} • <a href="${mapUrl}" target="_blank" rel="noopener" style="color:var(--accent)">Buka Maps</a></span>
          </div>
        `;
      }).join('');
      window.App.toast(`Ditemukan ${sorted.length} masjid terdekat`);
    } catch (_) {
      list.innerHTML = `<p class="muted">Gagal menghubungi server peta. Gunakan tombol Google Maps di bawah.</p>`;
      window.App.toast('Gagal memuat dari server peta');
    } finally {
      window.App.hideLoading();
    }
  },

  distanceKmRaw(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
};

window.Ibadah = Ibadah;
