/* =========================================================
   VirSagi Watch & Listen Together - Mode 1: Watching (Tahap 2)
   Cinema Screen + YouTube IFrame API & Direct MP4 Support
   + Ambient Glow + Back-View Avatars + 2-Way Sync
   + Shared Playlist + Floating & Head Reactions + Live Mini-Chat
   ========================================================= */

(function (global) {
  'use strict';

  const PLAYLIST_STORAGE_KEY = 'virsagi_wl_video_playlist_v1';
  const DRIFT_TOLERANCE_SEC = 1.8;

  const WatchMode = {
    initialized: false,
    playlist: [],
    currentVideoId: null,
    activeType: 'mp4',          // 'mp4' | 'youtube'
    ytPlayer: null,
    ytReady: false,
    ytApiLoading: false,
    pendingYtId: null,
    suppressSyncUntil: 0,
    ambientTimer: null,
    heartbeatTimer: null,
    headBubbleTimers: { Irfan: null, Desy: null },
    ambientColors: [
      'rgba(246, 211, 101, 0.36)',
      'rgba(196, 113, 237, 0.38)',
      'rgba(96, 165, 250, 0.34)',
      'rgba(244, 114, 182, 0.35)'
    ],
    ambientIdx: 0,

    /* 1. Dipanggil otomatis oleh WatchListenHub saat tab Watching dibuka */
    onEnter() {
      if (!this.initialized) {
        this.loadPlaylist();
        this.renderUI();
        this.bindEvents();
        this.startAmbientGlowLoop();
        this.startHeartbeatLoop();
        this.initialized = true;
      }
    },

    /* 2. Render Antarmuka Ruang Bioskop */
    renderUI() {
      const mount = document.getElementById('wl-watching-mount');
      if (!mount) return;

      mount.innerHTML = `
        <div class="wc-cinema-stage">
          <!-- Header Judul & Tombol Sync Manual -->
          <div class="wc-now-playing">
            <div class="wc-np-title" id="wc-np-title">🎬 Pilih atau tempel video untuk ditonton berdua</div>
            <button type="button" class="wc-sync-pill" id="wc-btn-force-sync" title="Samakan posisi detik video dengan pasangan">
              🔄 Sync Posisi
            </button>
          </div>

          <!-- Layar Bioskop + Ambient Glow -->
          <div class="wc-screen-frame" id="wc-screen-frame">
            <video id="wc-video-player" class="wc-video" controls playsinline preload="metadata"></video>
            
            <!-- Wadah YouTube IFrame Player -->
            <div id="wc-yt-wrap" class="wc-video" style="display:none; width:100%; height:100%; position:relative;">
              <div id="wc-yt-player"></div>
            </div>

            <div id="wc-screen-empty" class="wc-screen-empty">
              <div style="font-size: 30px; margin-bottom: 6px;">🍿✨</div>
              <strong>Layar Bioskop Siap</strong>
              <span style="margin-top: 4px; font-size: 11px;">Tempel link YouTube atau direct .mp4 (Catbox.moe / Dropbox ?raw=1) di bawah</span>
            </div>

            <!-- Layer Emoji Melayang -->
            <div id="wc-floating-layer" class="wc-floating-layer"></div>
          </div>

          <!-- Kursi Bioskop & Avatar Tampak Belakang (Irfan & Desy) -->
          <div class="wc-audience-row">
            <!-- Avatar Irfan (Virgo) -->
            <div class="wc-seat-unit irfan">
              <div class="wc-head-bubble" id="wc-bubble-Irfan"></div>
              <div class="wc-avatar-back">
                <div class="wc-head"></div>
                <div class="wc-shoulders"></div>
                <div class="wc-chair-back"></div>
              </div>
              <div class="wc-seat-label">Irfan ♍</div>
            </div>

            <!-- Avatar Desy (Sagittarius) -->
            <div class="wc-seat-unit desy">
              <div class="wc-head-bubble" id="wc-bubble-Desy"></div>
              <div class="wc-avatar-back">
                <div class="wc-head"></div>
                <div class="wc-shoulders"></div>
                <div class="wc-chair-back"></div>
              </div>
              <div class="wc-seat-label">Desy ♐</div>
            </div>
          </div>

          <!-- Tombol Floating Reaction Cepat -->
          <div class="wc-reaction-bar">
            <button type="button" class="wc-react-btn" data-emoji="❤️">❤️</button>
            <button type="button" class="wc-react-btn" data-emoji="😂">😂</button>
            <button type="button" class="wc-react-btn" data-emoji="😮">😮</button>
            <button type="button" class="wc-react-btn" data-emoji="😭">😭</button>
            <button type="button" class="wc-react-btn" data-emoji="🍿">🍿</button>
            <button type="button" class="wc-react-btn" data-emoji="🥰">🥰</button>
          </div>

          <!-- Live Mini-Chat Transparan -->
          <div class="wc-minichat-box">
            <div id="wc-chat-feed" class="wc-chat-feed">
              <div class="wc-chat-msg" style="color: var(--wl-text-muted);">
                💬 Obrolan bioskop aktif — pesan muncul di sini & di atas avatar.
              </div>
            </div>
            <div class="wc-chat-input-row">
              <input type="text" id="wc-chat-input" class="wc-chat-input" placeholder="Komentar adegan ini..." maxlength="140" autocomplete="off" />
              <button type="button" id="wc-chat-send" class="wc-chat-send">Kirim</button>
            </div>
          </div>
        </div>

        <!-- Playlist Berdua -->
        <div class="wc-playlist-card">
          <div class="wc-playlist-head">
            <h4>🎞️ Playlist Nonton Berdua</h4>
            <button type="button" id="wc-btn-next-video" class="wl-chip-btn">Next ⏭</button>
          </div>

          <div class="wc-add-row">
            <input type="url" id="wc-video-url" class="wl-input" placeholder="Tempel link YouTube atau direct .mp4 (Catbox / Dropbox ?raw=1)" autocomplete="off" />
            <input type="text" id="wc-video-title" class="wl-input" placeholder="Judul video / film (opsional)" autocomplete="off" />
            <div class="wc-add-btns">
              <button type="button" id="wc-btn-play-now" class="wl-btn-primary" style="padding: 10px 12px; font-size: 12px;">
                ▶ Putar Sekarang
              </button>
              <button type="button" id="wc-btn-add-queue" class="wl-btn-secondary" style="font-size: 12px;">
                + Tambah Antrean
              </button>
            </div>
          </div>

          <div id="wc-queue-list" class="wc-queue-list"></div>
        </div>
      `;

      this.renderPlaylist();
    },

    /* 3. Event Listeners Pemutar Video, Reaksi, Chat & Playlist */
    bindEvents() {
      const video = document.getElementById('wc-video-player');
      if (!video) return;

      // Sinkronisasi 2 Arah untuk HTML5 <video> (.mp4)
      video.addEventListener('play', () => {
        if (this.activeType !== 'mp4' || Date.now() < this.suppressSyncUntil) return;
        this.sendWatchPacket({
          action: 'playback',
          state: 'play',
          currentTime: video.currentTime
        });
      });

      video.addEventListener('pause', () => {
        if (this.activeType !== 'mp4' || Date.now() < this.suppressSyncUntil) return;
        this.sendWatchPacket({
          action: 'playback',
          state: 'pause',
          currentTime: video.currentTime
        });
      });

      video.addEventListener('seeked', () => {
        if (this.activeType !== 'mp4' || Date.now() < this.suppressSyncUntil) return;
        this.sendWatchPacket({
          action: 'playback',
          state: video.paused ? 'pause' : 'play',
          currentTime: video.currentTime
        });
      });

      video.addEventListener('ended', () => {
        if (this.activeType !== 'mp4') return;
        this.playNextInQueue(true);
      });

      // Tombol Sync Manual (Mendukung YouTube & MP4)
      document.getElementById('wc-btn-force-sync').addEventListener('click', () => {
        if (!this.hasActiveMedia()) {
          WatchListenHub.toast('Belum ada video yang dimuat');
          return;
        }
        const st = this.getCurrentPlaybackState();
        this.sendWatchPacket({
          action: 'playback',
          state: st.paused ? 'pause' : 'play',
          currentTime: st.currentTime,
          force: true
        });
        WatchListenHub.toast('Posisi video disinkronkan ke pasangan');
      });

      // Floating Reactions
      document.querySelectorAll('.wc-react-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const emoji = btn.dataset.emoji;
          const myRole = WatchListenHub.userRole || 'Irfan';
          this.triggerReaction(emoji, myRole);
          this.sendWatchPacket({
            action: 'reaction',
            emoji: emoji
          });
        });
      });

      // Live Mini-Chat
      const chatInput = document.getElementById('wc-chat-input');
      const sendChat = () => {
        const text = chatInput.value.trim();
        if (!text) return;
        const myRole = WatchListenHub.userRole || 'Irfan';
        this.appendChatMessage(myRole, text);
        this.showHeadBubble(myRole, text);
        this.sendWatchPacket({
          action: 'minichat',
          text: text
        });
        chatInput.value = '';
      };

      document.getElementById('wc-chat-send').addEventListener('click', sendChat);
      chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') sendChat();
      });

      // Tambah Video Sekarang / Antrean
      document.getElementById('wc-btn-play-now').addEventListener('click', () => this.handleAddVideo(true));
      document.getElementById('wc-btn-add-queue').addEventListener('click', () => this.handleAddVideo(false));
      document.getElementById('wc-btn-next-video').addEventListener('click', () => this.playNextInQueue(true));
    },

    /* 3B. Helper Deteksi & YouTube IFrame Player API */
    extractYouTubeId(url) {
      if (!url) return null;
      const patterns = [
        /(?:youtube\.com\/watch\?.*v=)([a-zA-Z0-9_-]{11})/i,
        /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/i,
        /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/i,
        /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/i,
        /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/i
      ];
      for (const re of patterns) {
        const m = url.match(re);
        if (m && m[1]) return m[1];
      }
      return null;
    },

    ensureYouTubePlayer(videoId) {
      this.pendingYtId = videoId;

      const initPlayer = () => {
        if (this.ytPlayer && this.ytReady) {
          this.ytPlayer.loadVideoById(videoId);
          return;
        }
        const wrap = document.getElementById('wc-yt-wrap');
        if (wrap && !document.getElementById('wc-yt-player')) {
          wrap.innerHTML = '<div id="wc-yt-player"></div>';
        }
        if (this.ytPlayer) return;

        this.ytPlayer = new global.YT.Player('wc-yt-player', {
          width: '100%',
          height: '100%',
          videoId: videoId,
          playerVars: {
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            autoplay: 1
          },
          events: {
            onReady: (e) => {
              this.ytReady = true;
              const iframe = e.target.getIframe();
              if (iframe) {
                iframe.style.width = '100%';
                iframe.style.height = '100%';
                iframe.style.border = '0';
                iframe.style.display = 'block';
              }
              if (this.pendingYtId && this.pendingYtId !== videoId) {
                e.target.loadVideoById(this.pendingYtId);
              } else {
                e.target.playVideo();
              }
            },
            onStateChange: (e) => {
              if (this.activeType !== 'youtube' || !global.YT) return;
              const S = global.YT.PlayerState;
              if (e.data === S.ENDED) {
                this.playNextInQueue(true);
                return;
              }
              if (Date.now() < this.suppressSyncUntil) return;
              if (e.data === S.PLAYING) {
                this.sendWatchPacket({
                  action: 'playback',
                  state: 'play',
                  currentTime: this.getYtTime()
                });
              } else if (e.data === S.PAUSED) {
                this.sendWatchPacket({
                  action: 'playback',
                  state: 'pause',
                  currentTime: this.getYtTime()
                });
              }
            },
            onError: (e) => {
              if (global.WatchListenHub) {
                if (e.data === 101 || e.data === 150) {
                  WatchListenHub.toast('Video YouTube ini melarang putar di luar YouTube (embed dimatikan)');
                } else {
                  WatchListenHub.toast('Video YouTube gagal dimuat, cek kembali tautannya');
                }
              }
            }
          }
        });
      };

      if (global.YT && typeof global.YT.Player === 'function') {
        initPlayer();
        return;
      }

      const prevReady = global.onYouTubeIframeAPIReady;
      global.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === 'function') prevReady();
        initPlayer();
      };

      if (!this.ytApiLoading) {
        this.ytApiLoading = true;
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
    },

    getYtTime() {
      if (this.ytPlayer && this.ytReady && typeof this.ytPlayer.getCurrentTime === 'function') {
        return this.ytPlayer.getCurrentTime() || 0;
      }
      return 0;
    },

    hasActiveMedia() {
      if (this.activeType === 'youtube') {
        return !!(this.ytPlayer && this.ytReady && this.pendingYtId);
      }
      const video = document.getElementById('wc-video-player');
      return !!(video && video.src);
    },

    getCurrentPlaybackState() {
      if (this.activeType === 'youtube') {
        const S = global.YT ? global.YT.PlayerState : null;
        const state = this.ytPlayer && typeof this.ytPlayer.getPlayerState === 'function'
          ? this.ytPlayer.getPlayerState()
          : -1;
        return {
          paused: S ? state !== S.PLAYING : true,
          currentTime: this.getYtTime()
        };
      }
      const video = document.getElementById('wc-video-player');
      return {
        paused: !video || video.paused,
        currentTime: video ? video.currentTime : 0
      };
    },

    /* 4. Kirim & Terima Data PeerJS Khusus Watching */
    sendWatchPacket(payload) {
      if (global.WatchListenHub) {
        global.WatchListenHub.send({
          target: 'watching',
          ...payload
        });
      }
    },

    onPeerData(data) {
      if (!this.initialized) this.onEnter();

      const sender = data.sender || 'Pasangan';

      switch (data.action) {
        case 'playback':
          this.applyRemotePlayback(data);
          break;

        case 'heartbeat':
          this.applyRemoteHeartbeat(data);
          break;

        case 'reaction':
          this.triggerReaction(data.emoji, sender);
          break;

        case 'minichat':
          this.appendChatMessage(sender, data.text);
          this.showHeadBubble(sender, data.text);
          if (global.WatchListenHub) global.WatchListenHub.playTone('receive');
          break;

        case 'playlist-sync':
          if (Array.isArray(data.playlist)) {
            this.playlist = data.playlist;
            this.savePlaylist();
            this.renderPlaylist();
          }
          if (data.playItem) {
            this.loadVideoItem(data.playItem, false);
          }
          break;
      }
    },

    applyRemotePlayback(data) {
      if (!this.hasActiveMedia()) return;

      this.suppressSyncUntil = Date.now() + 900;

      if (this.activeType === 'youtube') {
        const cur = this.getYtTime();
        if (typeof data.currentTime === 'number') {
          const diff = Math.abs(cur - data.currentTime);
          if (data.force || diff > DRIFT_TOLERANCE_SEC) {
            this.ytPlayer.seekTo(data.currentTime, true);
          }
        }
        if (data.state === 'play') {
          this.ytPlayer.playVideo();
        } else if (data.state === 'pause') {
          this.ytPlayer.pauseVideo();
        }
        return;
      }

      const video = document.getElementById('wc-video-player');
      if (!video || !video.src) return;

      if (typeof data.currentTime === 'number') {
        const diff = Math.abs(video.currentTime - data.currentTime);
        if (data.force || diff > DRIFT_TOLERANCE_SEC) {
          video.currentTime = data.currentTime;
        }
      }

      if (data.state === 'play' && video.paused) {
        video.play().catch(() => {
          WatchListenHub.toast('Ketuk layar video sekali untuk mengizinkan autoplay');
        });
      } else if (data.state === 'pause' && !video.paused) {
        video.pause();
      }
    },

    applyRemoteHeartbeat(data) {
      if (!this.hasActiveMedia()) return;
      const st = this.getCurrentPlaybackState();
      if (st.paused) return;

      if (typeof data.currentTime === 'number') {
        const diff = Math.abs(st.currentTime - data.currentTime);
        if (diff > DRIFT_TOLERANCE_SEC) {
          this.suppressSyncUntil = Date.now() + 700;
          if (this.activeType === 'youtube') {
            this.ytPlayer.seekTo(data.currentTime, true);
          } else {
            const video = document.getElementById('wc-video-player');
            if (video) video.currentTime = data.currentTime;
          }
        }
      }
    },

    startHeartbeatLoop() {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = setInterval(() => {
        if (!this.hasActiveMedia() || WatchListenHub.activeMode !== 'watching') return;
        const st = this.getCurrentPlaybackState();
        if (!st.paused) {
          this.sendWatchPacket({
            action: 'heartbeat',
            currentTime: st.currentTime
          });
        }
      }, 4500);
    },

    /* 5. Ambient Cinema Glow (Dinamis Mengikuti Video / Nuansa Kosmik) */
    startAmbientGlowLoop() {
      const canvas = document.createElement('canvas');
      canvas.width = 8;
      canvas.height = 8;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      clearInterval(this.ambientTimer);
      this.ambientTimer = setInterval(() => {
        const frame = document.getElementById('wc-screen-frame');
        const video = document.getElementById('wc-video-player');
        if (!frame) return;

        let applied = false;
        if (this.activeType === 'mp4' && video && !video.paused && video.readyState >= 2 && ctx) {
          try {
            ctx.drawImage(video, 0, 0, 8, 8);
            const pixels = ctx.getImageData(0, 0, 8, 8).data;
            let r = 0, g = 0, b = 0, count = 0;
            for (let i = 0; i < pixels.length; i += 4) {
              r += pixels[i];
              g += pixels[i + 1];
              b += pixels[i + 2];
              count++;
            }
            r = Math.round(r / count);
            g = Math.round(g / count);
            b = Math.round(b / count);
            frame.style.setProperty('--wc-ambient', `rgba(${r}, ${g}, ${b}, 0.55)`);
            applied = true;
          } catch (_) {
            // Fallback halus jika host video membatasi pembacaan piksel canvas
          }
        }

        if (!applied) {
          this.ambientIdx = (this.ambientIdx + 1) % this.ambientColors.length;
          frame.style.setProperty('--wc-ambient', this.ambientColors[this.ambientIdx]);
        }
      }, 1400);
    },

    /* 6. Floating Reaction & Reaksi di Atas Kepala Avatar */
    triggerReaction(emoji, senderRole) {
      const layer = document.getElementById('wc-floating-layer');
      if (layer) {
        const span = document.createElement('span');
        span.className = 'wc-float-emoji';
        span.textContent = emoji;
        const baseLeft = senderRole === 'Desy' ? 58 : 22;
        const jitter = Math.floor(Math.random() * 20) - 8;
        span.style.left = Math.max(8, Math.min(86, baseLeft + jitter)) + '%';
        layer.appendChild(span);
        setTimeout(() => span.remove(), 2500);
      }

      this.showHeadBubble(senderRole, emoji);
    },

    showHeadBubble(senderRole, content) {
      const roleKey = senderRole === 'Desy' ? 'Desy' : 'Irfan';
      const bubble = document.getElementById(`wc-bubble-${roleKey}`);
      if (!bubble) return;

      bubble.textContent = content;
      bubble.classList.add('show');

      clearTimeout(this.headBubbleTimers[roleKey]);
      this.headBubbleTimers[roleKey] = setTimeout(() => {
        bubble.classList.remove('show');
      }, 3200);
    },

    /* 7. Live Mini-Chat */
    appendChatMessage(sender, text) {
      const feed = document.getElementById('wc-chat-feed');
      if (!feed) return;

      const row = document.createElement('div');
      row.className = 'wc-chat-msg';
      const roleClass = sender === 'Desy' ? 'desy' : 'irfan';
      row.innerHTML = `<strong class="${roleClass}">${WatchListenHub.escapeHtml(sender)}:</strong> <span>${WatchListenHub.escapeHtml(text)}</span>`;
      feed.appendChild(row);
      feed.scrollTop = feed.scrollHeight;
    },

    /* 8. Manajemen Playlist Berdua */
    normalizeMediaUrl(raw) {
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

    handleAddVideo(playImmediately) {
      const urlInput = document.getElementById('wc-video-url');
      const titleInput = document.getElementById('wc-video-title');
      const url = this.normalizeMediaUrl(urlInput.value);

      if (!url) {
        WatchListenHub.toast('Tempel link YouTube atau direct .mp4 terlebih dahulu');
        urlInput.focus();
        return;
      }

      const ytId = this.extractYouTubeId(url);
      const defaultLabel = ytId ? `YouTube #${this.playlist.length + 1}` : `Video #${this.playlist.length + 1}`;
      const title = titleInput.value.trim() || defaultLabel;

      const item = {
        id: 'vid_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        url: url,
        type: ytId ? 'youtube' : 'mp4',
        ytId: ytId || null,
        title: title,
        addedBy: WatchListenHub.userRole || 'Irfan'
      };

      this.playlist.push(item);
      this.savePlaylist();
      this.renderPlaylist();

      urlInput.value = '';
      titleInput.value = '';

      if (playImmediately || !this.currentVideoId) {
        this.loadVideoItem(item, true);
      } else {
        this.sendWatchPacket({
          action: 'playlist-sync',
          playlist: this.playlist
        });
        WatchListenHub.toast('Ditambahkan ke antrean nonton berdua');
      }
    },

    loadVideoItem(item, broadcast) {
      const video = document.getElementById('wc-video-player');
      const ytWrap = document.getElementById('wc-yt-wrap');
      const emptyOverlay = document.getElementById('wc-screen-empty');
      const npTitle = document.getElementById('wc-np-title');
      if (!video || !ytWrap || !item) return;

      this.currentVideoId = item.id;
      this.suppressSyncUntil = Date.now() + 1200;

      const ytId = item.ytId || this.extractYouTubeId(item.url);

      if (ytId) {
        this.activeType = 'youtube';
        video.pause();
        video.removeAttribute('src');
        video.load();
        video.style.display = 'none';
        ytWrap.style.display = 'block';
        this.ensureYouTubePlayer(ytId);
      } else {
        this.activeType = 'mp4';
        if (this.ytPlayer && this.ytReady && typeof this.ytPlayer.pauseVideo === 'function') {
          this.ytPlayer.pauseVideo();
        }
        ytWrap.style.display = 'none';
        video.style.display = 'block';
        video.src = item.url;
        video.load();
        video.play().catch(() => {});
      }

      if (emptyOverlay) emptyOverlay.classList.add('hidden');
      if (npTitle) npTitle.textContent = `${ytId ? '▶️' : '🎬'} ${item.title}`;

      this.renderPlaylist();

      if (broadcast) {
        this.sendWatchPacket({
          action: 'playlist-sync',
          playlist: this.playlist,
          playItem: item
        });
      }
    },

    playNextInQueue(broadcast) {
      if (this.playlist.length === 0) return;
      const idx = this.playlist.findIndex(v => v.id === this.currentVideoId);
      const nextIdx = idx + 1;
      if (nextIdx < this.playlist.length) {
        this.loadVideoItem(this.playlist[nextIdx], broadcast);
      } else {
        WatchListenHub.toast('Sudah di akhir playlist berdua');
      }
    },

    removePlaylistItem(id) {
      this.playlist = this.playlist.filter(v => v.id !== id);
      this.savePlaylist();
      this.renderPlaylist();
      this.sendWatchPacket({
        action: 'playlist-sync',
        playlist: this.playlist
      });
    },

    loadPlaylist() {
      try {
        const raw = localStorage.getItem(PLAYLIST_STORAGE_KEY);
        this.playlist = raw ? JSON.parse(raw) : [];
      } catch (_) {
        this.playlist = [];
      }
    },

    savePlaylist() {
      try {
        localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(this.playlist));
      } catch (_) {}
    },

    renderPlaylist() {
      const listEl = document.getElementById('wc-queue-list');
      if (!listEl) return;

      if (this.playlist.length === 0) {
        listEl.innerHTML = `<div class="wl-empty-history">Antrean video masih kosong.<br>Tempel link YouTube atau .mp4 di atas agar otomatis berlanjut saat selesai.</div>`;
        return;
      }

      listEl.innerHTML = '';
      this.playlist.forEach((item, index) => {
        const isYt = item.type === 'youtube' || !!this.extractYouTubeId(item.url);
        const row = document.createElement('div');
        row.className = 'wc-queue-item' + (item.id === this.currentVideoId ? ' playing' : '');

        const info = document.createElement('div');
        info.className = 'wc-queue-info';
        info.innerHTML = `
          <div class="wc-queue-title">${index + 1}. ${isYt ? '▶️' : '🎬'} ${WatchListenHub.escapeHtml(item.title)}</div>
          <div class="wc-queue-meta">${isYt ? 'YouTube' : 'MP4'} • Ditambahkan oleh ${WatchListenHub.escapeHtml(item.addedBy || 'Berdua')}</div>
        `;
        info.addEventListener('click', () => this.loadVideoItem(item, true));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'wc-queue-del';
        delBtn.textContent = '✕';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.removePlaylistItem(item.id);
        });

        row.appendChild(info);
        row.appendChild(delBtn);
        listEl.appendChild(row);
      });
    }
  };

  global.WatchMode = WatchMode;
})(window);
