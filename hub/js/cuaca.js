/**
 * VirSagi Hub — Cuaca Dinamis, Pesan Lembut, Reverse Geocoding & Jam Analog WIB (Virgo–Sagittarius)
 */
const Cuaca = {
  rainCanvas: null,
  rainCtx: null,
  rainDrops: [],
  rainAnimId: null,
  clockTimerId: null,
  currentTheme: 'night-clear',
  lastGeoKey: '',

  init() {
    this.buildClockFace();
    this.startClockWIB();
    this.initRainCanvas();
    this.updateFromState();
  },

  // ========== WAKTU WIB (Asia/Jakarta) ==========
  getWibParts() {
    const now = new Date();
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    const parts = {};
    fmt.formatToParts(now).forEach(p => { parts[p.type] = p.value; });

    const dayMap = {
      Sun: 'Min', Mon: 'Sen', Tue: 'Sel', Wed: 'Rab',
      Thu: 'Kam', Fri: 'Jum', Sat: 'Sab'
    };
    const monthMap = {
      Jan: 'Jan', Feb: 'Feb', Mar: 'Mar', Apr: 'Apr', May: 'Mei', Jun: 'Jun',
      Jul: 'Jul', Aug: 'Agu', Sep: 'Sep', Oct: 'Okt', Nov: 'Nov', Dec: 'Des'
    };

    const hour = Number(parts.hour) % 24;
    const minute = Number(parts.minute) || 0;
    const second = Number(parts.second) || 0;
    return {
      hour,
      minute,
      second,
      dayStr: dayMap[parts.weekday] || parts.weekday,
      dateNum: parts.day || '',
      monthStr: monthMap[parts.month] || parts.month,
      digitalStr: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
    };
  },

  getTimeOfDay(hour) {
    if (hour >= 5 && hour < 10) return 'morning';
    if (hour >= 10 && hour < 15) return 'day';
    if (hour >= 15 && hour < 18) return 'sunset';
    return 'night';
  },

  // ========== JAM ANALOG SVG GLOWING VIRGO–SAGITTARIUS ==========
  buildClockFace() {
    const tickGroup = document.getElementById('vsClockTicks');
    if (!tickGroup) return;
    let html = '';
    for (let i = 0; i < 60; i++) {
      const isHour = i % 5 === 0;
      const rad = (i * 6 - 90) * (Math.PI / 180);
      const r1 = isHour ? 42 : 44.5;
      const r2 = 47;
      const x1 = 50 + r1 * Math.cos(rad);
      const y1 = 50 + r1 * Math.sin(rad);
      const x2 = 50 + r2 * Math.cos(rad);
      const y2 = 50 + r2 * Math.sin(rad);
      html += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${isHour ? '#c7d2fe' : 'rgba(199,210,254,0.38)'}" stroke-width="${isHour ? 1.4 : 0.7}" stroke-linecap="round" />`;
    }
    tickGroup.innerHTML = html;
  },

  startClockWIB() {
    const tick = () => {
      const p = this.getWibParts();
      const hourDeg = ((p.hour % 12) + p.minute / 60) * 30;
      const minDeg = (p.minute + p.second / 60) * 6;
      const secDeg = p.second * 6;

      const hHand = document.getElementById('vsHandHour');
      const mHand = document.getElementById('vsHandMin');
      const sHand = document.getElementById('vsHandSec');
      const datePill = document.getElementById('vsClockDate');
      const timePill = document.getElementById('vsClockDigital');

      if (hHand) hHand.setAttribute('transform', `rotate(${hourDeg.toFixed(1)} 50 50)`);
      if (mHand) mHand.setAttribute('transform', `rotate(${minDeg.toFixed(1)} 50 50)`);
      if (sHand) sHand.setAttribute('transform', `rotate(${secDeg.toFixed(1)} 50 50)`);
      if (datePill) datePill.textContent = `${p.dayStr} ${p.dateNum}`;
      if (timePill) timePill.textContent = `${p.digitalStr} WIB`;
    };
    tick();
    if (this.clockTimerId) clearInterval(this.clockTimerId);
    this.clockTimerId = setInterval(tick, 1000);
  },

  // ========== PEMETAAN CUACA & PESAN LEMBUT ==========
  classifyWeather(desc) {
    const d = String(desc || '').toLowerCase();
    if (d.includes('badai') || d.includes('petir')) return 'storm';
    if (d.includes('deras') || d.includes('lebat')) return 'heavy-rain';
    if (d.includes('gerimis')) return 'drizzle';
    if (d.includes('hujan')) return 'rain';
    if (d.includes('kabut')) return 'fog';
    if (d.includes('mendung')) return 'cloudy';
    if (d.includes('berawan')) return 'partly';
    return 'clear';
  },

  getWeatherIcon(kind, tod) {
    if (kind === 'storm') return '⛈️';
    if (kind === 'heavy-rain' || kind === 'rain') return '🌧️';
    if (kind === 'drizzle') return '🌦️';
    if (kind === 'fog') return '🌫️';
    if (kind === 'cloudy') return '☁️';
    if (kind === 'partly') return tod === 'night' ? '☁️' : '⛅';
    return tod === 'night' ? '🌙' : (tod === 'sunset' ? '🌅' : '☀️');
  },

  getSoftMessage(kind, tod) {
    if (kind === 'storm') return 'Ada badai petir, tetap di tempat aman ya.';
    if (kind === 'heavy-rain') return 'Hujan lebat turun — waktu mustajab berdoa & hati-hati di jalan.';
    if (kind === 'rain' || kind === 'drizzle') return 'Hujan turun pelan, jangan lupa payung & jaga kesehatan.';
    if (kind === 'fog') return 'Udara berkabut, kurangi kecepatan kalau sedang berkendara.';
    if (kind === 'cloudy') return 'Langit sedang teduh, semoga harimu terasa tenang.';
    if (kind === 'partly') {
      return tod === 'night'
        ? 'Malam berawan nyaman untuk istirahat.'
        : 'Berawan sejuk, cocok untuk aktivitas santai.';
    }
    if (tod === 'night') return 'Langit malam cerah, selamat beristirahat di bawah bintang.';
    if (tod === 'sunset') return 'Senja mulai turun, semoga semua urusan hari ini lancar.';
    if (tod === 'morning') return 'Pagi yang cerah, semangat menjalani hari ini!';
    return 'Cuaca cerah & terik, jangan lupa minum air putih.';
  },

  // ========== UPDATE BANNER DARI APP STATE ==========
  updateFromState() {
    const hero = document.getElementById('weatherHeroBanner');
    if (!hero) return;

    const activeUser = window.AppState?.activeUser || 'Irfan';
    const list = window.AppState?.status || [];
    const mine = list.find(s => String(s.user).toLowerCase() === activeUser.toLowerCase()) || list[0] || null;

    const p = this.getWibParts();
    const tod = this.getTimeOfDay(p.hour);
    const tempText = mine?.weather_temp ? String(mine.weather_temp).replace('C', '') : '—°';
    const descText = mine?.weather_desc || 'Menunggu data cuaca';
    const kind = mine?.weather_desc ? this.classifyWeather(mine.weather_desc) : 'clear';

    // Terapkan tema background
    const themeClass = `w-${tod}-${kind}`;
    hero.className = `card weather-hero ${themeClass}`;
    this.currentTheme = kind;

    // Isi teks cuaca
    const tempEl = document.getElementById('whTemp');
    const descEl = document.getElementById('whDesc');
    const iconEl = document.getElementById('whIcon');
    const msgEl = document.getElementById('whSoftMsg');
    const userTag = document.getElementById('whUserTag');

    if (tempEl) tempEl.textContent = tempText;
    if (descEl) descEl.textContent = descText;
    if (iconEl) iconEl.textContent = this.getWeatherIcon(kind, tod);
    if (msgEl) msgEl.textContent = this.getSoftMessage(kind, tod);
    if (userTag) userTag.textContent = activeUser;

    // Atur hujan & petir
    this.setRainMode(kind);

    // Reverse geocoding ringan (di-cache di localStorage)
    const lat = Number(mine?.lat || window.AppState?.lastCoords?.lat || VIRSAGI_CONFIG?.DEFAULT_LAT);
    const lng = Number(mine?.lng || window.AppState?.lastCoords?.lng || VIRSAGI_CONFIG?.DEFAULT_LNG);
    if (!isNaN(lat) && !isNaN(lng)) {
      this.resolvePlaceName(lat, lng);
    }
  },

  // ========== REVERSE GEOCODING RINGAN (CACHE LOCALSTORAGE) ==========
  async resolvePlaceName(lat, lng) {
    const locEl = document.getElementById('whLocation');
    if (!locEl) return;

    // Pembulatan 2 desimal (~1.1 km) agar hemat request API
    const geoKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    if (this.lastGeoKey === geoKey) return;
    this.lastGeoKey = geoKey;

    const cacheKey = `virsagi_geo_${geoKey}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        locEl.textContent = cached;
        return;
      }
    } catch (_) {}

    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=13&accept-language=id`;
      const res = await fetch(url, { method: 'GET' });
      if (!res.ok) return;
      const data = await res.json();
      const addr = data.address || {};
      const place = addr.suburb || addr.city_district || addr.town || addr.village || addr.county || addr.city || 'Karawang';
      locEl.textContent = place;
      try { localStorage.setItem(cacheKey, place); } catch (_) {}
    } catch (_) {
      locEl.textContent = 'Karawang';
    }
  },

  // ========== ANIMASI RINTIK HUJAN (CANVAS RINGAN) ==========
  initRainCanvas() {
    const canvas = document.getElementById('whRainCanvas');
    if (!canvas) return;
    this.rainCanvas = canvas;
    this.rainCtx = canvas.getContext('2d');
    this.resizeRainCanvas();
    window.addEventListener('resize', () => this.resizeRainCanvas());
  },

  resizeRainCanvas() {
    if (!this.rainCanvas || !this.rainCanvas.parentElement) return;
    const rect = this.rainCanvas.parentElement.getBoundingClientRect();
    this.rainCanvas.width = Math.max(1, Math.floor(rect.width || 420));
    this.rainCanvas.height = Math.max(1, Math.floor(rect.height || 180));
  },

  setRainMode(kind) {
    const isRain = ['drizzle', 'rain', 'heavy-rain', 'storm'].includes(kind);
    if (!this.rainCanvas || !this.rainCtx) return;

    if (!isRain) {
      if (this.rainAnimId) {
        cancelAnimationFrame(this.rainAnimId);
        this.rainAnimId = null;
      }
      this.rainCtx.clearRect(0, 0, this.rainCanvas.width, this.rainCanvas.height);
      return;
    }

    this.resizeRainCanvas();
    const count = kind === 'drizzle' ? 28 : (kind === 'rain' ? 52 : 85);
    const speedBase = kind === 'drizzle' ? 3.8 : (kind === 'rain' ? 6.2 : 8.5);
    const w = this.rainCanvas.width;
    const h = this.rainCanvas.height;

    this.rainDrops = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len: 10 + Math.random() * (kind === 'drizzle' ? 8 : 16),
      speed: speedBase + Math.random() * 3.2,
      alpha: 0.25 + Math.random() * 0.45
    }));

    if (!this.rainAnimId) {
      const draw = () => {
        if (!this.rainCanvas || !this.rainCtx) return;
        const cw = this.rainCanvas.width;
        const ch = this.rainCanvas.height;
        this.rainCtx.clearRect(0, 0, cw, ch);
        this.rainCtx.lineWidth = 1.25;
        this.rainCtx.lineCap = 'round';

        for (const d of this.rainDrops) {
          this.rainCtx.strokeStyle = `rgba(219, 234, 254, ${d.alpha})`;
          this.rainCtx.beginPath();
          this.rainCtx.moveTo(d.x, d.y);
          this.rainCtx.lineTo(d.x - 1.5, d.y + d.len);
          this.rainCtx.stroke();

          d.y += d.speed;
          d.x -= 0.6;
          if (d.y > ch + 10) {
            d.y = -d.len;
            d.x = Math.random() * (cw + 20);
          }
          if (d.x < -10) d.x = cw + 10;
        }
        this.rainAnimId = requestAnimationFrame(draw);
      };
      draw();
    }
  }
};

window.Cuaca = Cuaca;
