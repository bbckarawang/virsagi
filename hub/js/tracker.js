/**
 * VirSagi Hub — Locate & Status Module (Tahap 2)
 */
const WEATHER_CODES = {
  0: 'Cerah', 1: 'Cerah berawan', 2: 'Berawan sebagian', 3: 'Mendung',
  45: 'Berkabut', 48: 'Kabut tebal', 51: 'Gerimis ringan', 53: 'Gerimis',
  55: 'Gerimis lebat', 61: 'Hujan ringan', 63: 'Hujan sedang', 65: 'Hujan lebat',
  80: 'Hujan lokal', 81: 'Hujan deras', 95: 'Badai petir'
};

const Tracker = {
  selectedStatus: 'Aman di tempat',

  init() {
    this.bindUI();
    this.updateNetworkBadge();
    if (navigator.connection) {
      navigator.connection.addEventListener('change', () => this.updateNetworkBadge());
    }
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
      btn.textContent = 'Mengambil GPS & cuaca...';
    }

    try {
      const custom = (document.getElementById('customStatusInput')?.value || '').trim();
      const statusText = custom || this.selectedStatus;

      const [coords, battery] = await Promise.all([
        this.getPosition(),
        this.getBatteryInfo()
      ]);
      const net = this.getNetworkInfo();
      const weather = await this.getWeather(coords.lat, coords.lng);

      window.AppState.lastCoords = { lat: coords.lat, lng: coords.lng };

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
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Locate & Lapor Sekarang';
      }
    }
  },

  renderDuoCards() {
    this.fillCard('cardIrfan', 'Irfan');
    this.fillCard('cardDesy', 'Desy');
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
