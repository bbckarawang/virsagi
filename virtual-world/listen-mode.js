/* =========================================================
   VirSagi Watch & Listen Together - Mode 2A: Listening (Tahap 3)
   Facing Avatars + 4 Center Visuals (Vinyl, Cassette, Spotify, Circular Visualizer)
   + Room-Filling Music Notes + 2-Way Audio Sync & Shared Music List
   ========================================================= */

(function (global) {
  'use strict';

  const MUSIC_STORAGE_KEY = 'virsagi_wl_music_list_v1';
  const DRIFT_TOLERANCE_SEC = 1.6;
  const NOTE_EMOJIS = ['🎵', '🎶', '✨', '🎼', '💫', '🎧'];

  const ListenMode = {
    initialized: false,
    activeSubMode: 'music',     // 'music' | 'karaoke'
    visualStyle: 'vinyl',       // 'vinyl' | 'cassette' | 'spotify' | 'visualizer'
    tracks: [],
    currentTrack: null,
    suppressSyncUntil: 0,
    audioCtx: null,
    analyser: null,
    dataArray: null,
    sourceConnected: false,
    animFrameId: null,
    noteSpawnTimer: null,
    heartbeatTimer: null,
    karaokeHook: null,

    /* 1. Dipanggil saat tab Listening dibuka */
    onEnter() {
      if (!this.initialized) {
        this.loadTracks();
        this.renderUI();
        this.bindEvents();
        this.startVisualizerLoop();
        this.startNoteAmbientLoop();
        this.startHeartbeatLoop();
        this.initialized = true;
      }
      if (this.karaokeHook && typeof this.karaokeHook.onMount === 'function') {
        this.karaokeHook.onMount();
      }
    },

    /* Hook untuk Tahap 4 (Karaoke .lrc) */
    registerKaraoke(karaokeModule) {
      this.karaokeHook = karaokeModule;
      if (this.initialized && typeof karaokeModule.onMount === 'function') {
        karaokeModule.onMount();
      }
    },

    /* 2. Render Antarmuka Music & Karaoke Container */
    renderUI() {
      const mount = document.getElementById('wl-listening-mount');
      if (!mount) return;

      mount.innerHTML = `
        <!-- Sub-Mode Switcher: Listening vs Karaoke -->
        <div class="ls-submode-bar">
          <button type="button" class="ls-sub-btn active" data-sub="music">🎧 Listening to Music</button>
          <button type="button" class="ls-sub-btn" data-sub="karaoke">🎙️ Karaoke Duet</button>
        </div>

        <!-- SUBVIEW A: LISTENING TO MUSIC -->
        <div id="ls-subview-music" class="ls-subview active">
          <div class="ls-music-stage" id="ls-music-stage">
            <!-- Layer Emoji Nada Memenuhi Ruangan -->
            <div id="ls-notes-layer" class="ls-notes-layer"></div>

            <!-- Arena 2 Avatar Berhadapan + Tampilan Tengah -->
            <div class="ls-arena">
              <!-- Avatar Kiri: Irfan (Virgo) -->
              <div class="ls-avatar-side">
                <div class="ls-avatar-card left">
                  <span class="ls-headphone-badge">🎧</span>
                  <div class="ls-side-head"></div>
                  <div class="ls-side-body"></div>
                </div>
                <span class="ls-side-name">Irfan ♍</span>
              </div>

              <!-- Tampilan Tengah (4 Mode) -->
              <div class="ls-center-visual">
                <!-- 1. Piringan Hitam -->
                <div class="ls-visual-pane active" id="ls-pane-vinyl">
                  <div class="ls-vinyl-disc">
                    <div class="ls-vinyl-label">
                      <div class="ls-vinyl-song" id="ls-vinyl-song">VirSagi FM</div>
                      <div class="ls-vinyl-couple">Irfan & Desy</div>
                      <div class="ls-vinyl-hole"></div>
                    </div>
                  </div>
                </div>

                <!-- 2. Kaset Pita -->
                <div class="ls-visual-pane" id="ls-pane-cassette">
                  <div class="ls-cassette-body">
                    <div class="ls-cassette-sticker">
                      <div class="ls-cassette-song" id="ls-cassette-song">VirSagi Mixtape</div>
                      <div class="ls-cassette-couple">♍ Irfan & Desy ♐</div>
                    </div>
                    <div class="ls-cassette-window">
                      <div class="ls-reel"></div>
                      <div class="ls-reel"></div>
                    </div>
                    <div class="ls-cassette-bottom"></div>
                  </div>
                </div>

                <!-- 3. Logo Spotify -->
                <div class="ls-visual-pane" id="ls-pane-spotify">
                  <div class="ls-spotify-orb">
                    <div class="ls-spotify-waves">
                      <div class="ls-sp-arc w1"></div>
                      <div class="ls-sp-arc w2"></div>
                      <div class="ls-sp-arc w3"></div>
                    </div>
                    <div class="ls-spotify-tag">IRFAN • DESY</div>
                  </div>
                </div>

                <!-- 4. Circular Audio Visualizer -->
                <div class="ls-visual-pane" id="ls-pane-visualizer">
                  <canvas id="ls-visualizer-canvas" width="220" height="220"></canvas>
                </div>
              </div>

              <!-- Avatar Kanan: Desy (Sagittarius) -->
              <div class="ls-avatar-side">
                <div class="ls-avatar-card right">
                  <span class="ls-headphone-badge">🎧</span>
                  <div class="ls-side-head"></div>
                  <div class="ls-side-body"></div>
                </div>
                <span class="ls-side-name">Desy ♐</span>
              </div>
            </div>

            <!-- Pemilih 4 Tampilan Tengah -->
            <div class="ls-visual-switcher">
              <button type="button" class="ls-vis-btn active" data-vis="vinyl">💿 Vinyl</button>
              <button type="button" class="ls-vis-btn" data-vis="cassette">📼 Kaset</button>
              <button type="button" class="ls-vis-btn" data-vis="spotify">🟢 Spotify</button>
              <button type="button" class="ls-vis-btn" data-vis="visualizer">⭕ Wave</button>
            </div>

            <!-- Kontrol Pemutar Audio -->
            <div class="ls-player-box">
              <div class="ls-track-caption" id="ls-track-caption">🎵 Pilih atau tempel link .mp3 untuk didengarkan berdua</div>
              <audio id="ls-audio-player" class="ls-audio-el" controls preload="metadata"></audio>
            </div>
          </div>
        </div>

        <!-- SUBVIEW B: KARAOKE DUET (Wadah Tahap 4) -->
        <div id="ls-subview-karaoke" class="ls-subview">
          <div id="ls-karaoke-mount">
            <div class="wl-stage-placeholder">
              <div class="wl-big-icon">🎙️✨</div>
              <h3>Karaoke Duet Mode (Tahap 4)</h3>
              <p>Pemutar lirik .lrc real-time (Catbox / upload file HP) dengan penanda duet Irfan & Desy akan terpasang di sini.</p>
            </div>
          </div>
        </div>

        <!-- Input & Daftar Lagu Berdua (Dipakai bersama Listening & Karaoke) -->
        <div class="wc-playlist-card">
          <div class="wc-playlist-head">
            <h4>🎶 Daftar Lagu Berdua (.mp3)</h4>
            <button type="button" id="ls-btn-sync-audio" class="wl-chip-btn">🔄 Sync Lagu</button>
          </div>

          <div class="wc-add-row">
            <input type="url" id="ls-mp3-url" class="wl-input" placeholder="Tempel direct link .mp3 (Catbox.moe / Dropbox ?raw=1)" autocomplete="off" />
            <input type="text" id="ls-mp3-title" class="wl-input" placeholder="Judul lagu (untuk label Vinyl & Kaset)" autocomplete="off" />
            <div class="wc-add-btns">
              <button type="button" id="ls-btn-play-now" class="wl-btn-primary" style="padding: 10px 12px; font-size: 12px;">
                ▶ Putar Berdua
              </button>
              <button type="button" id="ls-btn-save-track" class="wl-btn-secondary" style="font-size: 12px;">
                + Simpan Lagu
              </button>
            </div>
          </div>

          <div id="ls-track-list" class="wc-queue-list"></div>
        </div>
      `;

      this.renderTrackList();
    },

    /* 3. Event Listeners */
    bindEvents() {
      const audio = document.getElementById('ls-audio-player');
      const stage = document.getElementById('ls-music-stage');
      if (!audio) return;

      // Sub-mode toggle (Listening vs Karaoke)
      document.querySelectorAll('.ls-sub-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.switchSubMode(btn.dataset.sub, true);
        });
      });

      // Switcher 4 visual tengah
      document.querySelectorAll('.ls-vis-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.setVisualStyle(btn.dataset.vis, true);
        });
      });

      // Audio state & 2-way sync
      audio.addEventListener('play', () => {
        if (stage) stage.classList.add('is-playing');
        this.ensureAudioAnalyser(audio);
        if (Date.now() < this.suppressSyncUntil) return;
        this.sendListenPacket({
          action: 'playback',
          state: 'play',
          currentTime: audio.currentTime
        });
      });

      audio.addEventListener('pause', () => {
        if (stage) stage.classList.remove('is-playing');
        if (Date.now() < this.suppressSyncUntil) return;
        this.sendListenPacket({
          action: 'playback',
          state: 'pause',
          currentTime: audio.currentTime
        });
      });

      audio.addEventListener('seeked', () => {
        if (Date.now() < this.suppressSyncUntil) return;
        this.sendListenPacket({
          action: 'playback',
          state: audio.paused ? 'pause' : 'play',
          currentTime: audio.currentTime
        });
      });

      audio.addEventListener('ended', () => {
        if (stage) stage.classList.remove('is-playing');
        this.playNextTrack(true);
      });

      // Buka kunci AudioContext jika sempat suspended saat tombol disentuh
      const unlockAudioCtx = () => {
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
          this.audioCtx.resume().catch(() => {});
        }
      };
      audio.addEventListener('click', unlockAudioCtx);
      audio.addEventListener('touchstart', unlockAudioCtx, { passive: true });

      // Manual Sync
      document.getElementById('ls-btn-sync-audio').addEventListener('click', () => {
        unlockAudioCtx();
        if (!audio.src) {
          WatchListenHub.toast('Belum ada lagu yang dimuat');
          return;
        }
        this.sendListenPacket({
          action: 'playback',
          state: audio.paused ? 'pause' : 'play',
          currentTime: audio.currentTime,
          force: true
        });
        WatchListenHub.toast('Posisi lagu disinkronkan ke pasangan');
      });

      // Tambah / Putar Lagu
      document.getElementById('ls-btn-play-now').addEventListener('click', () => {
        unlockAudioCtx();
        this.handleAddTrack(true);
      });
      document.getElementById('ls-btn-save-track').addEventListener('click', () => this.handleAddTrack(false));
    },

    switchSubMode(sub, broadcast) {
      this.activeSubMode = sub;
      document.querySelectorAll('.ls-sub-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.sub === sub);
      });
      document.querySelectorAll('.ls-subview').forEach(v => {
        v.classList.toggle('active', v.id === `ls-subview-${sub}`);
      });

      if (broadcast) {
        this.sendListenPacket({ action: 'submode', submode: sub });
      }
    },

    setVisualStyle(style, broadcast) {
      this.visualStyle = style;
      document.querySelectorAll('.ls-vis-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.vis === style);
      });
      document.querySelectorAll('.ls-visual-pane').forEach(p => {
        p.classList.toggle('active', p.id === `ls-pane-${style}`);
      });

      if (broadcast) {
        this.sendListenPacket({ action: 'visual-style', style: style });
      }
    },

    /* 4. Web Audio API Circular Visualizer & Bass Note Spawner */
    ensureAudioAnalyser(audioEl) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        if (!this.audioCtx) {
          this.audioCtx = new AudioContext();
        }
        if (this.audioCtx.state === 'suspended') {
          this.audioCtx.resume().catch(() => {});
          // Jangan sambungkan media element dulu selama masih suspended
          // agar suara asli <audio> tidak ikut bisu di perangkat penerima
          return;
        }
        if (this.sourceConnected) return;

        const source = this.audioCtx.createMediaElementSource(audioEl);
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 128;
        source.connect(this.analyser);
        this.analyser.connect(this.audioCtx.destination);
        this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.sourceConnected = true;
      } catch (_) {
        // Jika sumber audio tanpa CORS header, visualizer tetap jalan via gelombang simulasi
        this.analyser = null;
      }
    },

    startVisualizerLoop() {
      let phase = 0;
      const draw = () => {
        this.animFrameId = requestAnimationFrame(draw);
        const canvas = document.getElementById('ls-visualizer-canvas');
        const audio = document.getElementById('ls-audio-player');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const baseRadius = 46;
        const bars = 48;

        ctx.clearRect(0, 0, w, h);

        let hasLiveData = false;
        let bassSum = 0;

        if (this.analyser && this.dataArray && audio && !audio.paused) {
          this.analyser.getByteFrequencyData(this.dataArray);
          for (let i = 0; i < 10; i++) bassSum += this.dataArray[i];
          if (bassSum > 0) hasLiveData = true;
        }

        // Trigger ekstra emoji nada saat dentuman bass tinggi
        if (hasLiveData && bassSum / 10 > 185 && Math.random() < 0.16) {
          this.spawnMusicNote();
        }

        phase += 0.06;

        // Lingkaran Inti Virgo-Sagittarius
        const pulseRadius = baseRadius + (hasLiveData ? (bassSum / 10) * 0.05 : (audio && !audio.paused ? Math.sin(phase) * 3 : 0));
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#f6d365');
        grad.addColorStop(0.5, '#fda085');
        grad.addColorStop(1, '#c471ed');

        ctx.beginPath();
        ctx.arc(cx, cy, pulseRadius, 0, Math.PI * 2);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Batang Frekuensi Melingkar
        for (let i = 0; i < bars; i++) {
          const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
          let barHeight = 6;

          if (audio && !audio.paused) {
            if (hasLiveData) {
              const val = this.dataArray[i % this.dataArray.length] || 0;
              barHeight = 6 + (val / 255) * 36;
            } else {
              // Simulasi gelombang ritmis saat CORS tidak tersedia
              barHeight = 8 + Math.abs(Math.sin(phase + i * 0.35) * Math.cos(phase * 0.7 - i * 0.2)) * 28;
            }
          }

          const x1 = cx + Math.cos(angle) * (pulseRadius + 5);
          const y1 = cy + Math.sin(angle) * (pulseRadius + 5);
          const x2 = cx + Math.cos(angle) * (pulseRadius + 5 + barHeight);
          const y2 = cy + Math.sin(angle) * (pulseRadius + 5 + barHeight);

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = i % 2 === 0 ? '#f6d365' : '#c471ed';
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      };

      draw();
    },

    /* 5. Emoji Nada Musik Memenuhi Ruangan */
    startNoteAmbientLoop() {
      clearInterval(this.noteSpawnTimer);
      this.noteSpawnTimer = setInterval(() => {
        const audio = document.getElementById('ls-audio-player');
        if (audio && !audio.paused && WatchListenHub.activeMode === 'listening') {
          this.spawnMusicNote();
        }
      }, 650);
    },

    spawnMusicNote() {
      const layer = document.getElementById('ls-notes-layer');
      if (!layer) return;

      const note = document.createElement('span');
      note.className = 'ls-note-particle';
      note.textContent = NOTE_EMOJIS[Math.floor(Math.random() * NOTE_EMOJIS.length)];
      note.style.left = (6 + Math.random() * 88) + '%';
      note.style.fontSize = (14 + Math.floor(Math.random() * 10)) + 'px';
      note.style.setProperty('--dx', (Math.floor(Math.random() * 60) - 30) + 'px');
      note.style.setProperty('--dur', (2.6 + Math.random() * 1.4).toFixed(2) + 's');

      layer.appendChild(note);
      setTimeout(() => note.remove(), 4100);
    },

    /* 6. Komunikasi PeerJS Dua Arah */
    sendListenPacket(payload) {
      if (global.WatchListenHub) {
        global.WatchListenHub.send({
          target: 'listening',
          ...payload
        });
      }
    },

    onPeerData(data) {
      if (!this.initialized) this.onEnter();

      switch (data.action) {
        case 'playback':
          this.applyRemotePlayback(data);
          break;

        case 'heartbeat':
          this.applyRemoteHeartbeat(data);
          break;

        case 'visual-style':
          if (data.style) this.setVisualStyle(data.style, false);
          break;

        case 'submode':
          if (data.submode) this.switchSubMode(data.submode, false);
          break;

        case 'track-sync':
          if (Array.isArray(data.tracks)) {
            this.tracks = data.tracks;
            this.saveTracks();
            this.renderTrackList();
          }
          if (data.playTrack) {
            this.loadTrack(data.playTrack, false);
          }
          break;

        case 'karaoke-lrc':
          if (this.karaokeHook && typeof this.karaokeHook.onPeerLrc === 'function') {
            this.karaokeHook.onPeerLrc(data);
          }
          break;
      }
    },

    applyRemotePlayback(data) {
      const audio = document.getElementById('ls-audio-player');
      if (!audio || !audio.src) return;

      this.suppressSyncUntil = Date.now() + 700;

      if (typeof data.currentTime === 'number') {
        const diff = Math.abs(audio.currentTime - data.currentTime);
        if (data.force || diff > DRIFT_TOLERANCE_SEC) {
          audio.currentTime = data.currentTime;
        }
      }

      if (data.state === 'play' && audio.paused) {
        audio.play().catch(() => {
          WatchListenHub.toast('Ketuk tombol Play sekali untuk mengizinkan audio');
        });
      } else if (data.state === 'pause' && !audio.paused) {
        audio.pause();
      }
    },

    applyRemoteHeartbeat(data) {
      const audio = document.getElementById('ls-audio-player');
      if (!audio || !audio.src || audio.paused) return;
      if (typeof data.currentTime === 'number') {
        const diff = Math.abs(audio.currentTime - data.currentTime);
        if (diff > DRIFT_TOLERANCE_SEC) {
          this.suppressSyncUntil = Date.now() + 600;
          audio.currentTime = data.currentTime;
        }
      }
    },

    startHeartbeatLoop() {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = setInterval(() => {
        const audio = document.getElementById('ls-audio-player');
        if (audio && !audio.paused && audio.src && WatchListenHub.activeMode === 'listening') {
          this.sendListenPacket({
            action: 'heartbeat',
            currentTime: audio.currentTime
          });
        }
      }, 4500);
    },

    /* 7. Manajemen Lagu & Label Custom Vinyl/Kaset */
    normalizeAudioUrl(raw) {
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

    handleAddTrack(playNow) {
      const urlInput = document.getElementById('ls-mp3-url');
      const titleInput = document.getElementById('ls-mp3-title');
      const url = this.normalizeAudioUrl(urlInput.value);

      if (!url) {
        WatchListenHub.toast('Tempel tautan direct .mp3 terlebih dahulu');
        urlInput.focus();
        return;
      }

      const title = titleInput.value.trim() || `Lagu Berdua #${this.tracks.length + 1}`;
      const track = {
        id: 'trk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        url: url,
        title: title,
        addedBy: WatchListenHub.userRole || 'Irfan'
      };

      this.tracks.unshift(track);
      this.saveTracks();
      this.renderTrackList();

      urlInput.value = '';
      titleInput.value = '';

      if (playNow || !this.currentTrack) {
        this.loadTrack(track, true);
      } else {
        this.sendListenPacket({
          action: 'track-sync',
          tracks: this.tracks
        });
        WatchListenHub.toast('Lagu disimpan ke daftar berdua');
      }
    },

    loadTrack(track, broadcast) {
      const audio = document.getElementById('ls-audio-player');
      if (!audio || !track) return;

      this.currentTrack = track;
      this.suppressSyncUntil = Date.now() + 900;

      audio.muted = false;
      audio.volume = 1;
      audio.removeAttribute('crossorigin');
      audio.src = track.url;
      audio.load();
      audio.play().catch(() => {
        if (global.WatchListenHub) {
          global.WatchListenHub.toast('Ketuk tombol Play sekali di pemutar untuk mendengar lagu 🎵');
        }
      });

      // Perbarui label pada Vinyl, Kaset Pita & Caption
      const captionEl = document.getElementById('ls-track-caption');
      const vinylSong = document.getElementById('ls-vinyl-song');
      const cassetteSong = document.getElementById('ls-cassette-song');

      if (captionEl) captionEl.textContent = `🎵 ${track.title}`;
      if (vinylSong) vinylSong.textContent = track.title;
      if (cassetteSong) cassetteSong.textContent = track.title;

      this.renderTrackList();

      if (this.karaokeHook && typeof this.karaokeHook.onTrackChanged === 'function') {
        this.karaokeHook.onTrackChanged(track);
      }

      if (broadcast) {
        this.sendListenPacket({
          action: 'track-sync',
          tracks: this.tracks,
          playTrack: track
        });
      }
    },

    playNextTrack(broadcast) {
      if (this.tracks.length === 0 || !this.currentTrack) return;
      const idx = this.tracks.findIndex(t => t.id === this.currentTrack.id);
      const nextIdx = (idx + 1) % this.tracks.length;
      if (this.tracks[nextIdx]) {
        this.loadTrack(this.tracks[nextIdx], broadcast);
      }
    },

    removeTrack(id) {
      this.tracks = this.tracks.filter(t => t.id !== id);
      this.saveTracks();
      this.renderTrackList();
      this.sendListenPacket({
        action: 'track-sync',
        tracks: this.tracks
      });
    },

    loadTracks() {
      try {
        const raw = localStorage.getItem(MUSIC_STORAGE_KEY);
        this.tracks = raw ? JSON.parse(raw) : [];
      } catch (_) {
        this.tracks = [];
      }
    },

    saveTracks() {
      try {
        localStorage.setItem(MUSIC_STORAGE_KEY, JSON.stringify(this.tracks));
      } catch (_) {}
    },

    renderTrackList() {
      const listEl = document.getElementById('ls-track-list');
      if (!listEl) return;

      if (this.tracks.length === 0) {
        listEl.innerHTML = `<div class="wl-empty-history">Belum ada lagu tersimpan.<br>Tempel link direct .mp3 di atas untuk mulai mendengarkan berdua.</div>`;
        return;
      }

      listEl.innerHTML = '';
      this.tracks.forEach((track, idx) => {
        const isCurrent = this.currentTrack && this.currentTrack.id === track.id;
        const row = document.createElement('div');
        row.className = 'wc-queue-item' + (isCurrent ? ' playing' : '');

        const info = document.createElement('div');
        info.className = 'wc-queue-info';
        info.innerHTML = `
          <div class="wc-queue-title">${idx + 1}. ${WatchListenHub.escapeHtml(track.title)}</div>
          <div class="wc-queue-meta">Disimpan oleh ${WatchListenHub.escapeHtml(track.addedBy || 'Berdua')}</div>
        `;
        info.addEventListener('click', () => this.loadTrack(track, true));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'wc-queue-del';
        delBtn.textContent = '✕';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.removeTrack(track.id);
        });

        row.appendChild(info);
        row.appendChild(delBtn);
        listEl.appendChild(row);
      });
    }
  };

  global.ListenMode = ListenMode;
})(window);
```[cite: 8]
