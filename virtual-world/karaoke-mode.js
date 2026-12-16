/* =========================================================
   VirSagi Watch & Listen Together - Mode 2B: Karaoke Duet (Tahap 4)
   Zero-Delay .lrc Sync + Catbox URL / Local File / Paste
   + Duet Role Tags ([I] Irfan, [D] Desy, [ID] Duet)
   ========================================================= */

(function (global) {
  'use strict';

  const LRC_CACHE_KEY = 'virsagi_wl_lrc_cache_v1';

  const KaraokeMode = {
    mounted: false,
    lines: [],
    activeIndex: -1,
    rawLrcText: '',
    rafId: null,

    /* 1. Daftarkan otomatis ke ListenMode saat skrip dimuat */
    bootstrap() {
      if (global.ListenMode && typeof global.ListenMode.registerKaraoke === 'function') {
        global.ListenMode.registerKaraoke(this);
      }
    },

    /* 2. Dipanggil oleh ListenMode saat tab Listening dibuka */
    onMount() {
      if (!this.mounted) {
        this.renderUI();
        this.bindEvents();
        this.startSyncLoop();
        this.mounted = true;
      }
      this.syncHeaderFromTrack();
    },

    /* 3. Render Antarmuka Karaoke */
    renderUI() {
      const mount = document.getElementById('ls-karaoke-mount');
      if (!mount) return;

      mount.innerHTML = `
        <div class="kr-stage">
          <!-- Header Judul & Play/Pause Cepat -->
          <div class="kr-header">
            <div class="kr-song-info">
              <div class="kr-song-title" id="kr-song-title">🎙️ Pilih lagu .mp3 di bawah untuk karaoke</div>
              <div class="kr-time-status" id="kr-time-status">00:00 / 00:00 • Lirik belum dimuat</div>
            </div>
            <div class="kr-mini-controls">
              <button type="button" id="kr-btn-playpause" class="kr-play-btn">▶ Play</button>
            </div>
          </div>

          <!-- Legenda Penanda Duet -->
          <div class="kr-duet-legend">
            <span class="kr-badge-irfan">● [I] Irfan ♍</span>
            <span class="kr-badge-desy">● [D] Desy ♐</span>
            <span class="kr-badge-duet">● [ID] Duet Berdua</span>
          </div>

          <!-- Layar Lirik Karaoke -->
          <div id="kr-lyrics-viewport" class="kr-lyrics-viewport">
            <div class="kr-empty-lyrics">
              Belum ada lirik <strong>.lrc</strong> dimuat.<br>
              Tempel link <strong>Catbox.moe .lrc</strong>, pilih file dari HP, atau tempel teks lirik di bawah.
            </div>
          </div>

          <!-- Panel Memuat Lirik .lrc -->
          <div class="kr-loader-box">
            <div class="kr-loader-row">
              <input type="url" id="kr-lrc-url" class="wl-input" style="padding: 9px 11px; font-size: 12px;" placeholder="Tempel link direct .lrc (Catbox.moe / Dropbox ?raw=1)" autocomplete="off" />
              <button type="button" id="kr-btn-load-url" class="wl-btn-primary" style="padding: 9px 12px; font-size: 12px;">Muat</button>
            </div>

            <div class="kr-loader-actions">
              <label class="wl-btn-secondary" style="text-align: center; cursor: pointer; padding: 8px 6px; font-size: 11.5px;">
                📂 File .lrc HP
                <input type="file" id="kr-lrc-file" accept=".lrc,.txt,text/plain" style="display:none;" />
              </label>
              <button type="button" id="kr-btn-toggle-paste" class="wl-btn-secondary" style="padding: 8px 6px; font-size: 11.5px;">
                📋 Tempel Teks
              </button>
              <button type="button" id="kr-btn-clear-lrc" class="wl-chip-btn danger" style="padding: 8px 10px;">
                Hapus
              </button>
            </div>

            <!-- Drawer Paste Teks .lrc -->
            <div id="kr-paste-drawer" class="kr-paste-drawer">
              <textarea id="kr-paste-text" class="kr-textarea" placeholder="[00:12.50][I] Baris nyanyian Irfan&#10;[00:17.20][D] Baris nyanyian Desy&#10;[00:22.00][ID] Menyanyi bersama..."></textarea>
              <button type="button" id="kr-btn-apply-paste" class="wl-btn-primary" style="padding: 9px; font-size: 12px;">
                ✨ Pasang & Kirim Lirik ke Pasangan
              </button>
            </div>
          </div>
        </div>
      `;
    },

    /* 4. Event Listeners */
    bindEvents() {
      // Tombol Play/Pause mini yang mengontrol #ls-audio-player
      document.getElementById('kr-btn-playpause').addEventListener('click', () => {
        const audio = document.getElementById('ls-audio-player');
        if (!audio || !audio.src) {
          WatchListenHub.toast('Pilih atau putar lagu .mp3 terlebih dahulu');
          return;
        }
        if (audio.paused) audio.play().catch(() => {});
        else audio.pause();
      });

      // Muat dari URL .lrc (Catbox / Dropbox)
      document.getElementById('kr-btn-load-url').addEventListener('click', async () => {
        const input = document.getElementById('kr-lrc-url');
        const url = this.normalizeLrcUrl(input.value);
        if (!url) {
          WatchListenHub.toast('Masukkan link file .lrc yang valid');
          return;
        }
        try {
          WatchListenHub.toast('Mengunduh lirik .lrc...');
          const res = await fetch(url);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const text = await res.text();
          this.applyLrcText(text, true);
          input.value = '';
        } catch (err) {
          WatchListenHub.toast('Gagal mengambil .lrc dari link (cek CORS / URL)');
        }
      });

      // Pilih file .lrc langsung dari HP
      document.getElementById('kr-lrc-file').addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          this.applyLrcText(String(reader.result || ''), true);
          e.target.value = '';
        };
        reader.readAsText(file);
      });

      // Toggle drawer tempel teks
      document.getElementById('kr-btn-toggle-paste').addEventListener('click', () => {
        const drawer = document.getElementById('kr-paste-drawer');
        if (drawer) drawer.classList.toggle('open');
      });

      document.getElementById('kr-btn-apply-paste').addEventListener('click', () => {
        const area = document.getElementById('kr-paste-text');
        const text = area ? area.value.trim() : '';
        if (!text) {
          WatchListenHub.toast('Tempel isi lirik .lrc terlebih dahulu');
          return;
        }
        this.applyLrcText(text, true);
        area.value = '';
        document.getElementById('kr-paste-drawer').classList.remove('open');
      });

      // Hapus lirik aktif
      document.getElementById('kr-btn-clear-lrc').addEventListener('click', () => {
        this.lines = [];
        this.activeIndex = -1;
        this.rawLrcText = '';
        this.renderLyrics();
        this.saveCachedLrcForCurrentTrack('');
        WatchListenHub.toast('Lirik karaoke dibersihkan');
      });
    },

    /* 5. Hook Saat Lagu Berubah & Saat Menerima Lirik dari Pasangan */
    onTrackChanged(track) {
      this.syncHeaderFromTrack();
      if (!track) return;
      const cached = this.getCachedLrc(track.url);
      if (cached) {
        this.applyLrcText(cached, false);
      } else {
        this.lines = [];
        this.activeIndex = -1;
        this.renderLyrics();
      }
    },

    onPeerLrc(data) {
      if (!this.mounted) this.onMount();
      if (typeof data.lrcText === 'string' && data.lrcText.trim()) {
        this.applyLrcText(data.lrcText, false);
        WatchListenHub.toast(`🎙️ ${data.sender || 'Pasangan'} memuat lirik karaoke!`);
      }
    },

    syncHeaderFromTrack() {
      const titleEl = document.getElementById('kr-song-title');
      if (!titleEl) return;
      const track = global.ListenMode && global.ListenMode.currentTrack;
      titleEl.textContent = track ? `🎙️ ${track.title}` : '🎙️ Pilih lagu .mp3 di bawah untuk karaoke';
    },

    /* 6. Parser .lrc + Penanda Duet [I], [D], [ID] */
    normalizeLrcUrl(raw) {
      let url = (raw || '').trim();
      if (!url) return '';
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      if (/dropbox\.com/i.test(url)) {
        url = url.replace(/[?&]dl=0/i, '?raw=1');
        if (!/[?&]raw=1/i.test(url)) {
          url += (url.includes('?') ? '&' : '?') + 'raw=1';
        }
      }
      return url;
    },

    parseLrc(rawText) {
      const result = [];
      const rawLines = String(rawText || '').split(/\r?\n/);
      const timeRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

      rawLines.forEach(line => {
        const matches = [...line.matchAll(timeRegex)];
        if (matches.length === 0) return;

        let lyricBody = line.replace(timeRegex, '').trim();
        let role = 'ALL'; // 'I' | 'D' | 'ID' | 'ALL'

        // Cek penanda duet di awal teks lirik: [I], [D], atau [ID]
        const roleMatch = lyricBody.match(/^\[(I|D|ID)\]\s*(.*)$/i);
        if (roleMatch) {
          role = roleMatch[1].toUpperCase();
          lyricBody = roleMatch[2].trim();
        }

        if (!lyricBody) lyricBody = '♪ ♫ ♪';

        matches.forEach(m => {
          const min = parseInt(m[1], 10);
          const sec = parseInt(m[2], 10);
          const msRaw = m[3] ? m[3].padEnd(3, '0').slice(0, 3) : '000';
          const timeSec = min * 60 + sec + parseInt(msRaw, 10) / 1000;
          result.push({ time: timeSec, text: lyricBody, role: role });
        });
      });

      result.sort((a, b) => a.time - b.time);
      return result;
    },

    applyLrcText(rawText, broadcast) {
      const parsed = this.parseLrc(rawText);
      if (parsed.length === 0) {
        WatchListenHub.toast('Format .lrc tidak dikenali (pastikan ada timestamp [00:10.00])');
        return;
      }

      this.rawLrcText = rawText;
      this.lines = parsed;
      this.activeIndex = -1;
      this.renderLyrics();
      this.saveCachedLrcForCurrentTrack(rawText);

      if (broadcast && global.ListenMode) {
        global.ListenMode.sendListenPacket({
          action: 'karaoke-lrc',
          lrcText: rawText
        });
        WatchListenHub.toast(`Lirik siap (${parsed.length} baris) & terkirim ke pasangan`);
      }
    },

    renderLyrics() {
      const viewport = document.getElementById('kr-lyrics-viewport');
      if (!viewport) return;

      if (this.lines.length === 0) {
        viewport.innerHTML = `
          <div class="kr-empty-lyrics">
            Belum ada lirik <strong>.lrc</strong> dimuat.<br>
            Tempel link <strong>Catbox.moe .lrc</strong>, pilih file dari HP, atau tempel teks lirik di bawah.
          </div>
        `;
        return;
      }

      viewport.innerHTML = '';
      this.lines.forEach((item, idx) => {
        const div = document.createElement('div');
        div.className = `kr-line role-${item.role}`;
        div.dataset.idx = String(idx);

        let badgeHtml = '';
        if (item.role === 'I') badgeHtml = `<span class="kr-role-tag" style="color:#f6d365;">Irfan</span>`;
        else if (item.role === 'D') badgeHtml = `<span class="kr-role-tag" style="color:#d896ff;">Desy</span>`;
        else if (item.role === 'ID') badgeHtml = `<span class="kr-role-tag" style="color:#fda085;">Duet</span>`;

        div.innerHTML = `${badgeHtml}<span>${WatchListenHub.escapeHtml(item.text)}</span>`;

        // Ketuk baris lirik untuk loncat detik lagu (otomatis tersinkron ke pasangan)
        div.addEventListener('click', () => {
          const audio = document.getElementById('ls-audio-player');
          if (audio && audio.src) {
            audio.currentTime = item.time;
            if (audio.paused) audio.play().catch(() => {});
          }
        });

        viewport.appendChild(div);
      });
    },

    /* 7. Loop Sinkronisasi Zero-Delay Berdasarkan Waktu Lokal */
    startSyncLoop() {
      const tick = () => {
        this.rafId = requestAnimationFrame(tick);
        const audio = document.getElementById('ls-audio-player');
        const playBtn = document.getElementById('kr-btn-playpause');
        const statusEl = document.getElementById('kr-time-status');

        if (!audio) return;

        if (playBtn) {
          playBtn.textContent = audio.paused ? '▶ Play' : '⏸ Pause';
        }

        if (statusEl) {
          const cur = this.formatTime(audio.currentTime || 0);
          const dur = this.formatTime(audio.duration || 0);
          const lrcNote = this.lines.length > 0 ? `${this.lines.length} baris lirik` : 'Tanpa lirik';
          statusEl.textContent = `${cur} / ${dur} • ${lrcNote}`;
        }

        if (this.lines.length === 0) return;

        const now = audio.currentTime || 0;
        let foundIdx = -1;
        for (let i = 0; i < this.lines.length; i++) {
          if (now >= this.lines[i].time) foundIdx = i;
          else break;
        }

        if (foundIdx !== this.activeIndex) {
          this.activeIndex = foundIdx;
          this.highlightActiveLine(foundIdx);
        }
      };

      tick();
    },

    highlightActiveLine(idx) {
      const viewport = document.getElementById('kr-lyrics-viewport');
      if (!viewport) return;

      const all = viewport.querySelectorAll('.kr-line');
      all.forEach((el, i) => {
        el.classList.toggle('active', i === idx);
      });

      if (idx >= 0 && all[idx]) {
        const activeEl = all[idx];
        const targetScroll = activeEl.offsetTop - viewport.clientHeight / 2 + activeEl.clientHeight / 2;
        viewport.scrollTo({
          top: Math.max(0, targetScroll),
          behavior: 'smooth'
        });
      }
    },

    formatTime(sec) {
      if (!isFinite(sec) || sec < 0) return '00:00';
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    },

    /* 8. Cache Lirik per Lagu di Memori Lokal */
    getCacheMap() {
      try {
        const raw = localStorage.getItem(LRC_CACHE_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch (_) {
        return {};
      }
    },

    getCachedLrc(trackUrl) {
      if (!trackUrl) return '';
      const map = this.getCacheMap();
      return map[trackUrl] || '';
    },

    saveCachedLrcForCurrentTrack(rawText) {
      const track = global.ListenMode && global.ListenMode.currentTrack;
      if (!track || !track.url) return;
      try {
        const map = this.getCacheMap();
        if (rawText) map[track.url] = rawText;
        else delete map[track.url];
        localStorage.setItem(LRC_CACHE_KEY, JSON.stringify(map));
      } catch (_) {}
    }
  };

  global.KaraokeMode = KaraokeMode;
  KaraokeMode.bootstrap();
})(window);
