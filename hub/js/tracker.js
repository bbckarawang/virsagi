/**
 * VirSagi Hub — Locate & Status Module (with Radar Loading & Toggle Duo Map)
 */
const WEATHER_CODES = {
  0: 'Cerah', 1: 'Cerah berawan', 2: 'Berawan sebagian', 3: 'Mendung',
  45: 'Berkabut', 48: 'Kabut tebal', 51: 'Gerimis ringan', 53: 'Gerimis',
  55: 'Gerimis lebat', 61: 'Hujan ringan', 63: 'Hujan sedang', 65: 'Hujan lebat',
  80: 'Hujan lokal', 81: 'Hujan deras', 95: 'Badai petir'
};

const AVATARS = {
  Irfan: 'https://bbckarawang.github.io/virsagi/hub/ava_virgo.png',
  Desy: 'https://bbckarawang.github.io/virsagi/hub/ava_sagi.png'
};

const Tracker = {
  selectedStatus: 'Aman di tempat',
  map: null,
  layerGroup: null,
  lastBounds: null,

  init() {
    this.ensureRadarOverlay();
    this.bindUI();
    this.initDuoMap();
    this.updateNetworkBadge();
    if (navigator.connection) {
      navigator.connection.addEventListener('change', () => this.updateNetworkBadge());
    }
  },

  initDuoMap() {
    const btnToggle = document.getElementById('btnToggleDuoMap');
    const card = document.getElementById('duoMapCard');

    if (btnToggle && card && !btnToggle.dataset.bound) {
      btnToggle.dataset.bound = '1';
      btnToggle.addEventListener('click', () => {
        const sedangTutup = card.style.display === 'none';

        if (sedangTutup) {
          card.style.display = 'flex';
          btnToggle.textContent = '✕ Tutup Peta Jarak';

          if (!this.map && typeof L !== 'undefined') {
            const el = document.getElementById('duoMap');
            if (el) {
              this.map = L.map(el, {
                zoomControl: true,
                attributionControl: false
              }).setView([VIRSAGI_CONFIG.DEFAULT_LAT, VIRSAGI_CONFIG.DEFAULT_LNG], 12);

              L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19
              }).addTo(this.map);

              this.layerGroup = L.layerGroup().addTo(this.map);
            }
          }

          setTimeout(() => {
            if (this.map) {
              this.map.invalidateSize();
              this.renderDuoMap();
            }
          }, 150);
        } else {
          card.style.display = 'none';
          btnToggle.textContent = '🗺️ Buka Peta Jarak (Leaflet)';
        }
      });
    }

    document.getElementById('btnFitDuoMap')?.addEventListener('click', () => {
      if (this.map && this.lastBounds) {
        this.map.fitBounds(this.lastBounds, { padding: [46, 46], maxZoom: 16 });
      }
    });
  },

  ensureRadarOverlay() {
    if (document.getElementById('radarOverlay')) return;
    const ov = document.createElement('div');
    ov.id = 'radarOverlay';
    ov.className = 'radar-overlay';
    ov.innerHTML = `
      <div class="radar-scope">
        <div class="radar-ring r1"></div>
        <div class="radar-ring r2"></div>
        <div class="radar-ring r3"></div>
        <div class="radar-sweep"></div>
        <div class="radar-pin">📍</div>
      </div>
      <div id="radarStepText" class="radar-step">Mengunci sinyal GPS...</div>
      <div id="radarSubText" class="radar-sub">VirSagi Locate</div>
    `;
    document.body.appendChild(ov);
  },

  showRadar(stepText, subText = 'VirSagi Locate') {
    const ov = document.getElementById('radarOverlay');
    const step = document.getElementById('radarStepText');
    const sub = document.getElementById('radarSubText');
    if (step) step.textContent = stepText;
    if (sub) sub.textContent = subText;
    if (ov) ov.classList.add('show');
  },

  hideRadar() {
    document.getElementById('radarOverlay')?.classList.remove('show');
  },

  bindUI() {
    const chips = document.querySelectorAll('#statusChips .chip');
    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        chips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.selectedStatus = chip.dataset.status || chip.textContent.trim();
        const custom = document.getElementById('customStatusInput');
        if (custom) custom.value = '';
      });
    });

    const btnSend = document.getElementById('btnLocateSend');
    if (btnSend) {
      btnSend.addEventListener('click', () => this.locateAndReport());
    }
  },

  getNetworkInfo() {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!conn) {
      return { type: navigator.onLine ? 'Online' : 'Offline', downlink: '' };
    }
    const rawType = conn.type || conn.effectiveType || 'Online';
    const label = rawType === 'wifi' ? 'WiFi'
      : rawType === 'cellular' ? (conn.effectiveType || 'Seluler').toUpperCase()
      : rawType.toUpperCase();
    const downlink = conn.downlink ? `${conn.downlink} Mbps` : '';
    return { type: label, downlink };
  },

  updateNetworkBadge() {
    const badge = document.getElementById('myNetBadge');
    if (!badge) return;
    const net = this.getNetworkInfo();
    badge.textContent = net.downlink ? `${net.type} • ${net.downlink}` : net.type;
  },

  async getBatteryInfo() {
    if (!navigator.getBattery) return { pct: '', charging: '' };
    try {
      const b = await navigator.getBattery();
      return {
        pct: Math.round(b.level * 100),
        charging: b.charging ? 'Charging' : 'Baterai'
      };
    } catch (_) {
      return { pct: '', charging: '' };
    }
  },

  getPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        return reject(new Error('GPS tidak didukung browser ini'));
      }
      navigator.geolocation.getCurrentPosition(
        pos => resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy)
        }),
        err => reject(new Error(err.message || 'Izin lokasi ditolak')),
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 }
      );
    });
  },

  async getWeather(lat, lng) {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&timezone=auto`;
      const res = await fetch(url);
      if (!res.ok) return { temp: '', desc: '' };
      const data = await res.json();
      const cur = data.current || {};
      const temp = typeof cur.temperature_2m === 'number' ? `${Math.round(cur.temperature_2m)}°C` : '';
      const desc = WEATHER_CODES[cur.weather_code] || 'Cerah';
      return { temp, desc };
    } catch (_) {
      return { temp: '', desc: '' };
    }
  },

  async locateAndReport() {
    const btn = document.getElementById('btnLocateSend');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Memindai lokasi...';
    }

    this.showRadar('Mengunci sinyal GPS...', 'Membaca koordinat & baterai');

    try {
      const custom = (document.getElementById('customStatusInput')?.value || '').trim();
      const statusText = custom || this.selectedStatus;

      const [coords, battery] = await Promise.all([
        this.getPosition(),
        this.getBatteryInfo()
      ]);
      const net = this.getNetworkInfo();

      this.showRadar('Mengecek cuaca sekitar...', `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`);
      const weather = await this.getWeather(coords.lat, coords.lng);

      window.AppState.lastCoords = { lat: coords.lat, lng: coords.lng };

      this.showRadar(`Mengirim laporan ${window.AppState.activeUser}...`, weather.temp ? `${weather.temp} • ${weather.desc}` : 'Menyimpan ke VirSagi');
      const payload = {
        action: 'updateStatus',
        user: window.AppState.activeUser,
        lat: coords.lat,
        lng: coords.lng,
        accuracy: coords.accuracy,
        status_text: statusText,
        battery_pct: battery.pct,
        battery_charging: battery.charging,
        net_type: net.type,
        net_downlink: net.downlink,
        weather_temp: weather.temp,
        weather_desc: weather.desc
      };

      const res = await window.App.apiPost(payload);
      if (!res.ok) throw new Error(res.error || 'Gagal menyimpan status');

      window.App.beep(760, 60);
      if (navigator.vibrate) navigator.vibrate(40);
      window.App.toast(`Status ${window.AppState.activeUser} terkirim!`);
      await window.App.syncAll(false);
    } catch (err) {
      window.App.toast('Gagal lapor: ' + err.message, 3200);
    } finally {
      this.hideRadar();
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Locate & Lapor Sekarang';
      }
    }
  },

  calcDistanceKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  },

  formatDistance(km) {
    return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
  },

  renderDuoCards() {
    this.fillCard('cardIrfan', 'Irfan');
    this.fillCard('cardDesy', 'Desy');
    if (this.map) {
      this.renderDuoMap();
    }
  },

  renderDuoMap() {
    if (!this.map || !this.layerGroup) return;

    this.layerGroup.clearLayers();
    const distEl = document.getElementById('duoDistanceLabel');

    const getUser = (name) => (window.AppState.status || []).find(
      r => String(r.user).toLowerCase() === name.toLowerCase()
    );
    const irfan = getUser('Irfan');
    const desy = getUser('Desy');

    const points = [];
    const addAvatarMarker = (person, name) => {
      if (!person || !person.lat || !person.lng) return;
      const lat = Number(person.lat);
      const lng = Number(person.lng);
      if (isNaN(lat) || isNaN(lng)) return;

      const cls = name.toLowerCase();
      const icon = L.divIcon({
        className: '',
        html: `<div class="ava-marker-wrap ${cls}"><img src="${AVATARS[name]}" alt="${name}" /></div>`,
        iconSize: [48, 48],
        iconAnchor: [24, 24]
      });

      const waktu = window.App.formatRelativeTime(person.updated_at);
      const popup = `<strong>${name}</strong><br>${person.status_text || '—'}<br><small>${waktu}${person.battery_pct !== '' ? ' • 🔋 ' + person.battery_pct + '%' : ''}</small>`;
      L.marker([lat, lng], { icon }).bindPopup(popup).addTo(this.layerGroup);
      points.push([lat, lng]);
    };

    addAvatarMarker(irfan, 'Irfan');
    addAvatarMarker(desy, 'Desy');

    if (points.length === 2) {
      const [p1, p2] = points;
      const km = this.calcDistanceKm(p1[0], p1[1], p2[0], p2[1]);
      const distText = this.formatDistance(km);
      if (distEl) distEl.textContent = distText;

      L.polyline([p1, p2], {
        color: '#fb7185',
        weight: 3,
        dashArray: '7 7',
        opacity: 0.9
      }).addTo(this.layerGroup);

      const midLat = (p1[0] + p2[0]) / 2;
      const midLng = (p1[1] + p2[1]) / 2;
      const pillIcon = L.divIcon({
        className: '',
        html: `<div class="dist-pill-marker">♥ ${distText}</div>`,
        iconSize: [86, 26],
        iconAnchor: [43, 13]
      });
      L.marker([midLat, midLng], { icon: pillIcon, interactive: false }).addTo(this.layerGroup);

      this.lastBounds = L.latLngBounds(points);
      this.map.fitBounds(this.lastBounds, { padding: [46, 46], maxZoom: 16 });
    } else if (points.length === 1) {
      if (distEl) distEl.textContent = 'Menunggu lokasi pasangan';
      this.lastBounds = L.latLngBounds(points);
      this.map.setView(points[0], 15);
    } else {
      if (distEl) distEl.textContent = 'Belum ada lokasi';
    }
  },

  fillCard(cardId, name) {
    const card = document.getElementById(cardId);
    if (!card) return;
    const data = (window.AppState.status || []).find(
      r => String(r.user).toLowerCase() === name.toLowerCase()
    );
    const set = (field, val) => {
      const el = card.querySelector(`[data-field="${field}"]`);
      if (el) el.textContent = val;
    };

    if (!data || !data.updated_at) {
      set('updated', 'Belum ada');
      set('status', '—');
      set('battery', '—');
      set('net', '—');
      set('weather', '—');
      set('coords', '—');
      return;
    }

    set('updated', window.App.formatRelativeTime(data.updated_at));
    set('status', data.status_text || '—');
    set('battery', data.battery_pct !== '' ? `${data.battery_pct}%${data.battery_charging === 'Charging' ? ' ⚡' : ''}` : '—');
    set('net', data.net_type ? (data.net_downlink ? `${data.net_type} ${data.net_downlink}` : data.net_type) : '—');
    set('weather', data.weather_temp ? `${data.weather_temp} ${data.weather_desc || ''}`.trim() : '—');

    const mapLink = card.querySelector('[data-field="mapLink"]');
    if (data.lat && data.lng) {
      set('coords', `${Number(data.lat).toFixed(4)}, ${Number(data.lng).toFixed(4)}`);
      if (mapLink) {
        mapLink.href = `https://www.google.com/maps?q=${data.lat},${data.lng}`;
        mapLink.classList.remove('disabled');
      }
    } else {
      set('coords', '—');
      if (mapLink) mapLink.classList.add('disabled');
    }
  }
};

window.Tracker = Tracker;
