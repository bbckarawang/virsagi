/**
 * VirSagi Hub — Ibadah Module (Tahap 2)
 */
const Ibadah = {
  tasbihCount: Number(localStorage.getItem('virsagi_tasbih') || 0),
  qiblaAngle: 295.1, // default perkiraan arah kiblat Karawang
  compassActive: false,
  prayerLoadedKey: '',

  init() {
    this.updateTasbihUI();
    this.bindUI();
    this.updateQiblaFromCoords(
      window.AppState.lastCoords?.lat || VIRSAGI_CONFIG.DEFAULT_LAT,
      window.AppState.lastCoords?.lng || VIRSAGI_CONFIG.DEFAULT_LNG
    );
  },

  bindUI() {
    const btnTap = document.getElementById('btnTasbihTap');
    const btnReset = document.getElementById('btnTasbihReset');
    if (btnTap) {
      btnTap.addEventListener('click', () => {
        this.tasbihCount += 1;
        localStorage.setItem('virsagi_tasbih', String(this.tasbihCount));
        this.updateTasbihUI();
        if (navigator.vibrate) {
          navigator.vibrate(this.tasbihCount % 33 === 0 ? [80, 40, 80] : 28);
        }
        window.App.beep(this.tasbihCount % 33 === 0 ? 880 : 520, 30);
      });
    }
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        this.tasbihCount = 0;
        localStorage.setItem('virsagi_tasbih', '0');
        this.updateTasbihUI();
        window.App.toast('Tasbih direset ke 0');
      });
    }

    const btnCompass = document.getElementById('btnEnableCompass');
    if (btnCompass) {
      btnCompass.addEventListener('click', () => this.toggleCompass());
    }

    const btnMosque = document.getElementById('btnFindMosque');
    if (btnMosque) {
      btnMosque.addEventListener('click', () => this.findNearbyMosques());
    }
  },

  updateTasbihUI() {
    const el = document.getElementById('tasbihCount');
    if (el) el.textContent = String(this.tasbihCount);
  },

  calcQiblaBearing(lat, lng) {
    const kaabaLat = 21.422487 * Math.PI / 180;
    const kaabaLng = 39.826206 * Math.PI / 180;
    const uLat = lat * Math.PI / 180;
    const uLng = lng * Math.PI / 180;
    const y = Math.sin(kaabaLng - uLng);
    const x = Math.cos(uLat) * Math.tan(kaabaLat) - Math.sin(uLat) * Math.cos(kaabaLng - uLng);
    let deg = Math.atan2(y, x) * 180 / Math.PI;
    return (deg + 360) % 360;
  },

  updateQiblaFromCoords(lat, lng) {
    this.qiblaAngle = this.calcQiblaBearing(lat, lng);
    const badge = document.getElementById('qiblaDegreeBadge');
    if (badge) badge.textContent = `${this.qiblaAngle.toFixed(1)}°`;
  },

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
      // Method 20 = Kemenag RI
      const url = `https://api.aladhan.com/v1/timings/${dStr}?latitude=${lat}&longitude=${lng}&method=20`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const t = json.data?.timings || {};
      const hijri = json.data?.date?.hijri;
      if (dateLbl && hijri) {
        dateLbl.textContent = `${hijri.day} ${hijri.month.en} ${hijri.year}H`;
      }

      const items = [
        ['Imsak', t.Imsak],
        ['Subuh', t.Fajr],
        ['Dzuhur', t.Dhuhr],
        ['Ashar', t.Asr],
        ['Maghrib', t.Maghrib],
        ['Isya', t.Isha]
      ];
      if (grid) {
        grid.innerHTML = items.map(([label, val]) => `
          <div class="prayer-item">
            <small>${label}</small>
            <strong>${val ? val.slice(0, 5) : '—'}</strong>
          </div>
        `).join('');
      }
      this.prayerLoadedKey = cacheKey;
    } catch (err) {
      if (grid) grid.innerHTML = `<div class="muted">Gagal memuat jadwal sholat.</div>`;
    }
  },

  async toggleCompass() {
    const btn = document.getElementById('btnEnableCompass');
    const needle = document.getElementById('qiblaNeedle');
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
      const heading = typeof e.webkitCompassHeading === 'number'
        ? e.webkitCompassHeading
        : (typeof e.alpha === 'number' ? (360 - e.alpha) : null);
      if (heading === null || !needle) return;
      const rotation = this.qiblaAngle - heading;
      needle.style.transform = `rotate(${rotation}deg)`;
    };

    window.addEventListener('deviceorientationabsolute', handler, true);
    window.addEventListener('deviceorientation', handler, true);
    window.App.toast('Putar HP pelan sampai panah menghadap ke atas.');
  },

  async findNearbyMosques() {
    const list = document.getElementById('mosqueList');
    if (!list) return;
    list.innerHTML = `<p class="muted">Mencari masjid terdekat...</p>`;

    let lat = window.AppState.lastCoords?.lat || VIRSAGI_CONFIG.DEFAULT_LAT;
    let lng = window.AppState.lastCoords?.lng || VIRSAGI_CONFIG.DEFAULT_LNG;

    // Coba ambil GPS fresh jika diizinkan
    if (window.Tracker && navigator.geolocation) {
      try {
        const pos = await window.Tracker.getPosition();
        lat = pos.lat;
        lng = pos.lng;
        window.AppState.lastCoords = { lat, lng };
      } catch (_) {}
    }

    try {
      const query = `[out:json][timeout:15];(node["amenity"="place_of_worship"]["religion"="muslim"](around:2500,${lat},${lng});way["amenity"="place_of_worship"]["religion"="muslim"](around:2500,${lat},${lng}););out center 8;`;
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: query
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const elements = (data.elements || []).slice(0, 6);

      if (elements.length === 0) {
        list.innerHTML = `<p class="muted">Tidak ditemukan masjid dalam radius 2,5 km.</p>`;
        return;
      }

      list.innerHTML = elements.map(el => {
        const mLat = el.lat || el.center?.lat;
        const mLng = el.lon || el.center?.lon;
        const name = (el.tags && el.tags.name) ? el.tags.name : 'Masjid / Mushola';
        const dist = this.distanceKm(lat, lng, mLat, mLng);
        const mapUrl = `https://www.google.com/maps?q=${mLat},${mLng}`;
        return `
          <div class="result-box">
            <strong>${name}</strong>
            <span class="muted">${dist} • <a href="${mapUrl}" target="_blank" rel="noopener" style="color:var(--accent)">Buka Maps</a></span>
          </div>
        `;
      }).join('');
    } catch (_) {
      list.innerHTML = `<p class="muted">Gagal memuat daftar masjid. Coba lagi sebentar.</p>`;
    }
  },

  distanceKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) ** 2;
    const d = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(1)} km`;
  }
};

window.Ibadah = Ibadah;
