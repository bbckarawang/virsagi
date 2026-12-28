/**
 * VirSagi Hub — Core App
 */
const VIRSAGI_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbzlSjp5jLmEX9-h4ripQf5ipFYKr88VZ0kWUb0irAvsiP2KkZ7W9TIQT7fIzFdmwtK5/exec',
  DEFAULT_LAT: -6.3054,
  DEFAULT_LNG: 107.3016
};

window.AppState = {
  activeUser: localStorage.getItem('virsagi_user') || 'Irfan',
  status: [],
  notes: [],
  tabungan: [],
  saldo: 0,
  tabunganTarget: { name: 'Target Bersama', amount: 0 },
  holidays: {},
  lastCoords: null
};

const App = {
  init() {
    this.bindUI();
    this.updateUserLabel();
    if (window.Tracker) window.Tracker.init();
    if (window.Ibadah) window.Ibadah.init();
    if (window.VirSagiTools) window.VirSagiTools.init();
    this.syncAll(false, true);
  },

  bindUI() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.target;
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(target)?.classList.add('active');
        if (target === 'tab-ibadah' && window.Ibadah) {
          window.Ibadah.loadPrayerTimes();
        }
      });
    });

    document.getElementById('btnUserSwitch')?.addEventListener('click', () => {
      window.AppState.activeUser = window.AppState.activeUser === 'Irfan' ? 'Desy' : 'Irfan';
      localStorage.setItem('virsagi_user', window.AppState.activeUser);
      this.updateUserLabel();
      this.toast(`Mode pengguna: ${window.AppState.activeUser}`);
    });

    document.getElementById('btnRefresh')?.addEventListener('click', () => this.syncAll(true, true));
  },

  showLoading(text = 'Memuat data...') {
    const ov = document.getElementById('loadingOverlay');
    const lbl = document.getElementById('loadingText');
    if (lbl) lbl.textContent = text;
    if (ov) ov.classList.add('show');
  },

  hideLoading() {
    document.getElementById('loadingOverlay')?.classList.remove('show');
  },

  updateUserLabel() {
    const lbl = document.getElementById('activeUserLabel');
    if (lbl) lbl.textContent = window.AppState.activeUser;
  },

  setSyncLabel(text) {
    const el = document.getElementById('syncLabel');
    if (el) el.textContent = text;
  },

  toast(message, duration = 2600) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = message;
    container.appendChild(t);
    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transition = 'opacity 0.25s ease';
      setTimeout(() => t.remove(), 260);
    }, duration);
  },

  beep(freq = 640, ms = 45) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = 'sine';
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => { osc.stop(); ctx.close(); }, ms);
    } catch (_) {}
  },

  async apiGet(action = 'getAll') {
    const url = `${VIRSAGI_CONFIG.API_URL}?action=${encodeURIComponent(action)}&t=${Date.now()}`;
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  },

  async apiPost(payload) {
    const res = await fetch(VIRSAGI_CONFIG.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  },

  async syncAll(showToast = false, withLoader = false) {
    this.setSyncLabel('Menyinkronkan...');
    if (withLoader) this.showLoading('Menyinkronkan data...');
    try {
      const data = await this.apiGet('getAll');
      if (!data.ok) throw new Error(data.error || 'Gagal memuat data');

      window.AppState.status = Array.isArray(data.status) ? data.status : [];
      window.AppState.notes = Array.isArray(data.notes) ? data.notes : [];
      window.AppState.tabungan = Array.isArray(data.tabungan) ? data.tabungan : [];
      window.AppState.saldo = Number(data.saldo) || 0;
      if (data.tabunganTarget && typeof data.tabunganTarget === 'object') {
        window.AppState.tabunganTarget = {
          name: String(data.tabunganTarget.name || 'Target Bersama'),
          amount: Math.max(0, Number(data.tabunganTarget.amount) || 0)
        };
      }

      const holidayMap = {};
      (Array.isArray(data.holidays) ? data.holidays : []).forEach(h => {
        if (h.date && h.title) holidayMap[String(h.date).slice(0, 10)] = String(h.title);
      });
      window.AppState.holidays = holidayMap;

      const mine = window.AppState.status.find(
        s => String(s.user).toLowerCase() === window.AppState.activeUser.toLowerCase()
      );
      if (mine && mine.lat && mine.lng) {
        window.AppState.lastCoords = { lat: Number(mine.lat), lng: Number(mine.lng) };
      }

      if (window.Tracker) window.Tracker.renderDuoCards();
      if (window.VirSagiTools?.renderAll) window.VirSagiTools.renderAll();

      const timeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      this.setSyncLabel(`Tersinkron ${timeStr}`);
      if (showToast) this.toast('Data berhasil diperbarui');
    } catch (err) {
      this.setSyncLabel('Gagal sinkronisasi');
      this.toast('Gagal memuat data: ' + err.message);
    } finally {
      if (withLoader) this.hideLoading();
    }
  },

  formatRelativeTime(iso) {
    if (!iso) return 'Belum ada';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
    if (diffMin < 1) return 'Baru saja';
    if (diffMin < 60) return `${diffMin} mnt lalu`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} jam lalu`;
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
  }
};

window.App = App;
document.addEventListener('DOMContentLoaded', () => App.init());
