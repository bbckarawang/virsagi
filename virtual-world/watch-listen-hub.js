/* =========================================================
   VirSagi Watch & Listen Together - Hub & Mode 3 (Tahap 1)
   Modular Overlay + PeerJS Bridge + Direct Sharing + Stacked History
   ========================================================= */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'virsagi_wl_link_history_v1';
  const MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const WatchListenHub = {
    isOpen: false,
    activeMode: 'sharing', // 'watching' | 'listening' | 'sharing'
    peerSendFn: null,
    isConnected: false,
    userRole: 'Irfan',     // Bisa diatur saat integrasi ('Irfan' / 'Desy')
    selectMode: false,
    selectedIds: new Set(),
    openYears: new Set([String(new Date().getFullYear())]),
    openMonths: new Set([`${new Date().getFullYear()}-${new Date().getMonth()}`]),
    latestIncomingShare: null,
    audioCtx: null,

    /* 1. Inisialisasi DOM & Event */
    init(options = {}) {
      if (options.userRole) this.userRole = options.userRole;
      if (typeof options.sendPeer === 'function') {
        this.bindPeer(options.sendPeer, options.isConnected);
      }

      if (!document.getElementById('wl-overlay')) {
        this.renderShell();
      }
      this.renderHistory();
    },

    /* 2. Menyambungkan ke Koneksi PeerJS yang Sudah Ada */
    bindPeer(sendFn, connected = true) {
      this.peerSendFn = sendFn;
      this.setConnectionStatus(connected);
    },

    setConnectionStatus(connected) {
      this.isConnected = !!connected;
      const dot = document.getElementById('wl-conn-dot');
      const text = document.getElementById('wl-conn-text');
      if (dot && text) {
        dot.classList.toggle('offline', !this.isConnected);
        text.textContent = this.isConnected
          ? 'Terhubung • Virgo ♍ & Sagittarius ♐'
          : 'Mode Lokal • Menunggu pasangan terhubung';
      }
    },

    /* 3. Kirim & Terima Paket Data PeerJS */
    send(payload) {
      const packet = {
        module: 'watch-listen',
        sender: this.userRole,
        timestamp: Date.now(),
        ...payload
      };
      if (typeof this.peerSendFn === 'function') {
        try {
          this.peerSendFn(packet);
        } catch (err) {
          console.warn('[WatchListenHub] Gagal mengirim paket PeerJS:', err);
        }
      }
    },

    onPeerData(data) {
      if (!data || data.module !== 'watch-listen') return;

      // Rute untuk Mode 3: Sharing
      if (data.action === 'share-link') {
        this.handleIncomingShare(data);
        return;
      }

      // Rute untuk Tahap 2 (Watching) & Tahap 3-4 (Listening)
      if (data.target === 'watching' && global.WatchMode && typeof global.WatchMode.onPeerData === 'function') {
        global.WatchMode.onPeerData(data);
      } else if (data.target === 'listening' && global.ListenMode && typeof global.ListenMode.onPeerData === 'function') {
        global.ListenMode.onPeerData(data);
      }
    },

    /* 4. Kontrol Buka/Tutup Overlay & Pindah 3 Mode */
    open(mode) {
      if (!document.getElementById('wl-overlay')) this.init();
      const overlay = document.getElementById('wl-overlay');
      overlay.classList.add('wl-active');
      this.isOpen = true;
      this.playTone('open');
      if (mode) this.switchMode(mode);
    },

    close() {
      const overlay = document.getElementById('wl-overlay');
      if (overlay) overlay.classList.remove('wl-active');
      this.isOpen = false;
      this.playTone('tap');
    },

    switchMode(mode) {
      this.activeMode = mode;
      this.playTone('tap');

      document.querySelectorAll('.wl-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
      });

      document.querySelectorAll('.wl-view').forEach(view => {
        view.classList.toggle('active', view.id === `wl-view-${mode}`);
      });

      // Hook otomatis saat modul Tahap 2 & 3 dipasang
      if (mode === 'watching' && global.WatchMode && typeof global.WatchMode.onEnter === 'function') {
        global.WatchMode.onEnter();
      }
      if (mode === 'listening' && global.ListenMode && typeof global.ListenMode.onEnter === 'function') {
        global.ListenMode.onEnter();
      }
    },

    /* 5. Render Kerangka HTML Overlay */
    renderShell() {
      const container = document.createElement('div');
      container.id = 'wl-overlay';
      container.innerHTML = `
        <!-- Top Header -->
        <div class="wl-topbar">
          <div class="wl-brand">
            <div class="wl-constellation-badge">✦</div>
            <div class="wl-title-wrap">
              <h2>VirSagi Watch & Listen</h2>
              <div class="wl-status-line">
                <span id="wl-conn-dot" class="wl-dot offline"></span>
                <span id="wl-conn-text">Siap • Virgo ♍ & Sagittarius ♐</span>
              </div>
            </div>
          </div>
          <button type="button" class="wl-close-btn" id="wl-btn-close">Tutup ✕</button>
        </div>

        <!-- 3-Mode Navigation -->
        <div class="wl-mode-tabs">
          <button type="button" class="wl-tab-btn" data-mode="watching">
            <span class="wl-tab-icon">🎬</span>
            <span>Watching</span>
          </button>
          <button type="button" class="wl-tab-btn" data-mode="listening">
            <span class="wl-tab-icon">🎧</span>
            <span>Listening</span>
          </button>
          <button type="button" class="wl-tab-btn active" data-mode="sharing">
            <span class="wl-tab-icon">🔗</span>
            <span>Sharing</span>
          </button>
        </div>

        <!-- Main Body -->
        <div class="wl-body">
          <!-- VIEW 1: WATCHING (Disiapkan untuk Tahap 2) -->
          <div id="wl-view-watching" class="wl-view">
            <div id="wl-watching-mount">
              <div class="wl-stage-placeholder">
                <div class="wl-big-icon">🍿🎬</div>
                <h3>Cinema Room (Tahap 2)</h3>
                <p>Layar bioskop berdua dengan Ambient Glow, avatar tampak belakang, sinkronisasi real-time, Playlist Berdua, dan floating reaction akan dipasang di sini.</p>
              </div>
            </div>
          </div>

          <!-- VIEW 2: LISTENING & KARAOKE (Disiapkan untuk Tahap 3 & 4) -->
          <div id="wl-view-listening" class="wl-view">
            <div id="wl-listening-mount">
              <div class="wl-stage-placeholder">
                <div class="wl-big-icon">🎵🎙️</div>
                <h3>Music & Karaoke Room (Tahap 3 & 4)</h3>
                <p>Ruangan musik dengan avatar berhadapan, Piringan Hitam, Kaset Pita custom label, Circular Audio Visualizer, hujan emoji nada, dan Karaoke .lrc akan dipasang di sini.</p>
              </div>
            </div>
          </div>

          <!-- VIEW 3: SHARING (DIRECT OPEN + BROWSER HISTORY) -->
          <div id="wl-view-sharing" class="wl-view active">
            <div class="wl-share-card">
              <h3>🔗 Direct Link Sharing</h3>
              <p class="wl-share-sub">Tempel tautan TikTok, Reels, YouTube, atau web apa pun untuk langsung dibuka berdua dan tersimpan otomatis.</p>
              
              <div class="wl-input-group">
                <input type="url" id="wl-share-url" class="wl-input" placeholder="Tempel link di sini (https://...)" autocomplete="off" />
                <input type="text" id="wl-share-title" class="wl-input" placeholder="Judul / catatan singkat (opsional)" autocomplete="off" />
                
                <div class="wl-share-actions">
                  <button type="button" id="wl-btn-share-open" class="wl-btn-primary">
                    <span>🚀 Buka & Bagikan</span>
                  </button>
                  <button type="button" id="wl-btn-save-only" class="wl-btn-secondary" title="Simpan ke riwayat tanpa membuka tab">
                    Simpan
                  </button>
                </div>
              </div>

              <!-- Banner saat pasangan mengirim link -->
              <div id="wl-incoming-banner" class="wl-incoming-banner">
                <div class="wl-incoming-info">
                  <div class="wl-incoming-tag" id="wl-incoming-sender">Link Baru Diterima</div>
                  <div class="wl-incoming-title" id="wl-incoming-title">-</div>
                </div>
                <button type="button" id="wl-btn-open-incoming" class="wl-btn-primary" style="padding: 8px 12px; font-size: 12px;">
                  Buka ↗
                </button>
              </div>
            </div>

            <!-- Riwayat Link Bertumpuk (Tahun -> Bulan) -->
            <div class="wl-history-section" id="wl-history-section">
              <div class="wl-history-header">
                <h4>🗂️ Riwayat Tautan Berdua</h4>
                <div class="wl-history-controls">
                  <button type="button" id="wl-btn-toggle-select" class="wl-chip-btn">Pilih</button>
                  <button type="button" id="wl-btn-delete-selected" class="wl-chip-btn danger" style="display:none;">Hapus Terpilih (0)</button>
                  <button type="button" id="wl-btn-delete-all" class="wl-chip-btn danger">Delete All</button>
                </div>
              </div>
              <div id="wl-history-tree"></div>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(container);

      // Toast & Custom Confirm Modal
      const toastEl = document.createElement('div');
      toastEl.id = 'wl-toast';
      document.body.appendChild(toastEl);

      const modalEl = document.createElement('div');
      modalEl.id = 'wl-confirm-modal';
      modalEl.innerHTML = `
        <div class="wl-confirm-box">
          <h4 id="wl-confirm-title">Konfirmasi</h4>
          <p id="wl-confirm-desc">Yakin ingin menghapus riwayat ini?</p>
          <div class="wl-confirm-btns">
            <button type="button" id="wl-confirm-cancel" class="wl-btn-secondary">Batal</button>
            <button type="button" id="wl-confirm-ok" class="wl-btn-primary" style="background: var(--wl-danger); color: #fff;">Hapus</button>
          </div>
        </div>
      `;
      document.body.appendChild(modalEl);

      this.bindEvents();
    },

    bindEvents() {
      document.getElementById('wl-btn-close').addEventListener('click', () => this.close());

      document.querySelectorAll('.wl-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => this.switchMode(btn.dataset.mode));
      });

      document.getElementById('wl-btn-share-open').addEventListener('click', () => this.submitShare(true));
      document.getElementById('wl-btn-save-only').addEventListener('click', () => this.submitShare(false));

      document.getElementById('wl-btn-open-incoming').addEventListener('click', () => {
        if (this.latestIncomingShare && this.latestIncomingShare.url) {
          this.openExternalUrl(this.latestIncomingShare.url);
        }
      });

      // Kontrol Riwayat
      document.getElementById('wl-btn-toggle-select').addEventListener('click', () => {
        this.selectMode = !this.selectMode;
        this.selectedIds.clear();
        this.updateSelectionUI();
        this.renderHistory();
      });

      document.getElementById('wl-btn-delete-selected').addEventListener('click', () => {
        if (this.selectedIds.size === 0) return;
        this.askConfirm(
          'Hapus Tautan Terpilih?',
          `${this.selectedIds.size} tautan yang ditandai akan dihapus permanen dari riwayat perangkat ini.`,
          () => {
            const list = this.getHistory().filter(item => !this.selectedIds.has(item.id));
            this.saveHistory(list);
            this.selectedIds.clear();
            this.selectMode = false;
            this.updateSelectionUI();
            this.renderHistory();
            this.toast('Tautan terpilih berhasil dihapus');
          }
        );
      });

      document.getElementById('wl-btn-delete-all').addEventListener('click', () => {
        const current = this.getHistory();
        if (current.length === 0) {
          this.toast('Riwayat sudah kosong');
          return;
        }
        this.askConfirm(
          'Hapus Semua Riwayat?',
          `Seluruh (${current.length}) riwayat tautan akan dihapus permanen.`,
          () => {
            this.saveHistory([]);
            this.selectedIds.clear();
            this.selectMode = false;
            this.updateSelectionUI();
            this.renderHistory();
            this.toast('Semua riwayat tautan dihapus');
          }
        );
      });
    },

    /* 6. Logika Sharing Direct Link & Sinkronisasi Riwayat */
    normalizeUrl(raw) {
      let url = (raw || '').trim();
      if (!url) return '';
      if (!/^https?:\/\//i.test(url)) {
        url = 'https://' + url;
      }
      try {
        new URL(url);
        return url;
      } catch (_) {
        return '';
      }
    },

    extractFallbackTitle(url) {
      try {
        const u = new URL(url);
        const host = u.hostname.replace(/^www\./, '');
        return host;
      } catch (_) {
        return url;
      }
    },

    submitShare(shouldOpen) {
      const urlInput = document.getElementById('wl-share-url');
      const titleInput = document.getElementById('wl-share-title');
      const validUrl = this.normalizeUrl(urlInput.value);

      if (!validUrl) {
        this.toast('Masukkan tautan URL yang valid terlebih dahulu');
        urlInput.focus();
        return;
      }

      const title = titleInput.value.trim() || this.extractFallbackTitle(validUrl);
      const entry = {
        id: 'wl_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        url: validUrl,
        title: title,
        sender: this.userRole,
        createdAt: Date.now()
      };

      this.addHistoryItem(entry);
      this.send({
        action: 'share-link',
        entry: entry,
        autoOpen: shouldOpen
      });

      urlInput.value = '';
      titleInput.value = '';
      this.playTone('send');

      if (shouldOpen) {
        this.toast('Membuka & membagikan tautan...');
        this.openExternalUrl(validUrl);
      } else {
        this.toast('Tautan tersimpan ke riwayat');
      }
    },

    handleIncomingShare(data) {
      if (!data.entry || !data.entry.url) return;
      this.addHistoryItem(data.entry);
      this.latestIncomingShare = data.entry;

      const banner = document.getElementById('wl-incoming-banner');
      const senderEl = document.getElementById('wl-incoming-sender');
      const titleEl = document.getElementById('wl-incoming-title');

      if (banner && senderEl && titleEl) {
        senderEl.textContent = `✨ Dikirim oleh ${data.sender || 'Pasangan'}`;
        titleEl.textContent = data.entry.title || data.entry.url;
        banner.classList.add('show');
      }

      this.playTone('receive');
      this.toast(`🔗 ${data.sender || 'Pasangan'} membagikan tautan baru!`);

      // Direct open otomatis jika overlay terbuka & pengirim menekan "Buka & Bagikan"
      if (data.autoOpen) {
        this.openExternalUrl(data.entry.url);
      }
    },

    openExternalUrl(url) {
      const win = window.open(url, '_blank', 'noopener,noreferrer');
      if (!win) {
        // Fallback jika pop-up blocker HP menahan window.open saat event async
        this.toast('Ketuk banner "Buka ↗" di atas untuk membuka tautan');
      }
    },

    /* 7. Penyimpanan Permanen & Tampilan Bertumpuk Tahun -> Bulan */
    getHistory() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch (_) {
        return [];
      }
    },

    saveHistory(list) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      } catch (err) {
        console.warn('[WatchListenHub] Gagal menyimpan ke localStorage:', err);
      }
    },

    addHistoryItem(entry) {
      const list = this.getHistory();
      // Hindari duplikasi ID yang sama persis
      if (!list.some(item => item.id === entry.id)) {
        list.unshift(entry);
        this.saveHistory(list);
      }
      const d = new Date(entry.createdAt || Date.now());
      this.openYears.add(String(d.getFullYear()));
      this.openMonths.add(`${d.getFullYear()}-${d.getMonth()}`);
      this.renderHistory();
    },

    updateSelectionUI() {
      const toggleBtn = document.getElementById('wl-btn-toggle-select');
      const delSelBtn = document.getElementById('wl-btn-delete-selected');
      const section = document.getElementById('wl-history-section');

      if (!toggleBtn || !delSelBtn || !section) return;

      toggleBtn.classList.toggle('active', this.selectMode);
      toggleBtn.textContent = this.selectMode ? 'Selesai' : 'Pilih';
      section.classList.toggle('wl-select-mode', this.selectMode);

      delSelBtn.style.display = this.selectMode ? 'inline-block' : 'none';
      delSelBtn.textContent = `Hapus (${this.selectedIds.size})`;
    },

    renderHistory() {
      const treeEl = document.getElementById('wl-history-tree');
      if (!treeEl) return;

      const items = this.getHistory().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      if (items.length === 0) {
        treeEl.innerHTML = `<div class="wl-empty-history">Belum ada riwayat tautan tersimpan.<br>Tautan yang dibagikan akan tersusun rapi per tahun & bulan di sini.</div>`;
        return;
      }

      // Kelompokkan: Tahun -> Bulan
      const grouped = new Map();
      items.forEach(item => {
        const dt = new Date(item.createdAt || Date.now());
        const year = String(dt.getFullYear());
        const monthIdx = dt.getMonth();

        if (!grouped.has(year)) grouped.set(year, new Map());
        const monthMap = grouped.get(year);
        if (!monthMap.has(monthIdx)) monthMap.set(monthIdx, []);
        monthMap.get(monthIdx).push(item);
      });

      treeEl.innerHTML = '';

      grouped.forEach((monthMap, year) => {
        let totalInYear = 0;
        monthMap.forEach(arr => { totalInYear += arr.length; });

        const yearGroup = document.createElement('div');
        yearGroup.className = 'wl-year-group' + (this.openYears.has(year) ? ' open' : '');

        const yearBtn = document.createElement('button');
        yearBtn.type = 'button';
        yearBtn.className = 'wl-year-header';
        yearBtn.innerHTML = `
          <span>📅 Tahun ${year}</span>
          <span class="wl-year-badge">${totalInYear} tautan</span>
        `;
        yearBtn.addEventListener('click', () => {
          if (this.openYears.has(year)) this.openYears.delete(year);
          else this.openYears.add(year);
          yearGroup.classList.toggle('open');
        });

        const yearContent = document.createElement('div');
        yearContent.className = 'wl-year-content';

        monthMap.forEach((monthItems, monthIdx) => {
          const monthKey = `${year}-${monthIdx}`;
          const monthGroup = document.createElement('div');
          monthGroup.className = 'wl-month-group' + (this.openMonths.has(monthKey) ? ' open' : '');

          const monthBtn = document.createElement('button');
          monthBtn.type = 'button';
          monthBtn.className = 'wl-month-header';
          monthBtn.innerHTML = `
            <span>▸ ${MONTH_NAMES[monthIdx]}</span>
            <span>(${monthItems.length})</span>
          `;
          monthBtn.addEventListener('click', () => {
            if (this.openMonths.has(monthKey)) this.openMonths.delete(monthKey);
            else this.openMonths.add(monthKey);
            monthGroup.classList.toggle('open');
          });

          const listWrap = document.createElement('div');
          listWrap.className = 'wl-month-items';

          monthItems.forEach(item => {
            const row = document.createElement('div');
            row.className = 'wl-history-item';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'wl-item-check';
            checkbox.checked = this.selectedIds.has(item.id);
            checkbox.addEventListener('change', () => {
              if (checkbox.checked) this.selectedIds.add(item.id);
              else this.selectedIds.delete(item.id);
              this.updateSelectionUI();
            });

            const dt = new Date(item.createdAt || Date.now());
            const dateLabel = `${dt.getDate()} ${MONTH_NAMES[dt.getMonth()].slice(0, 3)} • ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;

            const main = document.createElement('div');
            main.className = 'wl-item-main';
            main.innerHTML = `
              <div class="wl-item-title">${this.escapeHtml(item.title || item.url)}</div>
              <div class="wl-item-url">${this.escapeHtml(item.url)}</div>
              <div class="wl-item-meta">
                <span class="wl-sender-pill">${this.escapeHtml(item.sender || 'Berdua')}</span>
                <span>${dateLabel}</span>
              </div>
            `;
            main.addEventListener('click', () => {
              if (this.selectMode) {
                checkbox.checked = !checkbox.checked;
                checkbox.dispatchEvent(new Event('change'));
              } else {
                this.openExternalUrl(item.url);
              }
            });

            const openIcon = document.createElement('span');
            openIcon.className = 'wl-item-open-icon';
            openIcon.textContent = '↗';
            openIcon.addEventListener('click', () => this.openExternalUrl(item.url));

            row.appendChild(checkbox);
            row.appendChild(main);
            row.appendChild(openIcon);
            listWrap.appendChild(row);
          });

          monthGroup.appendChild(monthBtn);
          monthGroup.appendChild(listWrap);
          yearContent.appendChild(monthGroup);
        });

        yearGroup.appendChild(yearBtn);
        yearGroup.appendChild(yearContent);
        treeEl.appendChild(yearGroup);
      });
    },

    /* 8. Utilitas: Custom Toast, Custom Confirm & Web Audio Chime */
    toast(msg) {
      const el = document.getElementById('wl-toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
    },

    askConfirm(title, desc, onConfirm) {
      const modal = document.getElementById('wl-confirm-modal');
      document.getElementById('wl-confirm-title').textContent = title;
      document.getElementById('wl-confirm-desc').textContent = desc;
      modal.classList.add('show');

      const cancelBtn = document.getElementById('wl-confirm-cancel');
      const okBtn = document.getElementById('wl-confirm-ok');

      const cleanup = () => {
        modal.classList.remove('show');
        cancelBtn.onclick = null;
        okBtn.onclick = null;
      };

      cancelBtn.onclick = cleanup;
      okBtn.onclick = () => {
        cleanup();
        if (typeof onConfirm === 'function') onConfirm();
      };
    },

    playTone(type) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        if (!this.audioCtx) this.audioCtx = new AudioContext();
        if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);

        const now = this.audioCtx.currentTime;
        if (type === 'receive') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(587.33, now);       // D5
          osc.frequency.setValueAtTime(880, now + 0.09);   // A5
          gain.gain.setValueAtTime(0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.start(now);
          osc.stop(now + 0.28);
        } else if (type === 'send' || type === 'open') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(523.25, now);       // C5
          osc.frequency.setValueAtTime(659.25, now + 0.07);  // E5
          gain.gain.setValueAtTime(0.05, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now);
          osc.stop(now + 0.2);
        } else {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, now);
          gain.gain.setValueAtTime(0.03, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.start(now);
          osc.stop(now + 0.08);
        }
      } catch (_) {}
    },

    escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  };

  global.WatchListenHub = WatchListenHub;
})(window);
