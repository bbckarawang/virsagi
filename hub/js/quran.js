/**
 * VirSagi Hub — Al-Qur'an Digital (EQuran.id API v2)
 * Fitur: 114 surat, cari surat, Arab + Latin + Terjemahan ID, audio 6 qari (surat penuh & per ayat),
 *        dan bookmark "Terakhir Dibaca" (localStorage).
 */
const Quran = {
  API_BASE: 'https://equran.id/api/v2',
  SURAH_LIST_KEY: 'virsagi_quran_surah_list',
  LAST_READ_KEY: 'virsagi_quran_last_read',
  QARI_KEY: 'virsagi_quran_qari',

  QARI_LIST: {
    '01': 'Abdullah Al-Juhany',
    '02': 'Abdul Muhsin Al-Qasim',
    '03': 'Abdurrahman As-Sudais',
    '04': 'Ibrahim Al-Dossari',
    '05': 'Misyari Rasyid Al-Afasy',
    '06': 'Yasser Al-Dosari'
  },

  surahs: [],
  currentSurah: null,
  selectedQari: '05',
  showLatin: true,
  showTrans: true,
  audioEl: null,
  playingAyat: null,
  initialized: false,

  init() {
    if (this.initialized) return;
    if (!document.getElementById('ibadah-quran')) return;
    this.initialized = true;

    try {
      const savedQari = localStorage.getItem(this.QARI_KEY);
      if (savedQari && this.QARI_LIST[savedQari]) this.selectedQari = savedQari;
    } catch (_) {}

    this.audioEl = document.getElementById('quranAudioPlayer');
    this.bindUI();
    this.renderLastRead();
    this.loadSurahList();
  },

  bindUI() {
    // Pencarian surat
    const searchInput = document.getElementById('quranSearchInput');
    searchInput?.addEventListener('input', (e) => {
      this.renderSurahList(e.target.value);
    });

    // Kembali ke daftar surat
    document.getElementById('btnQuranBack')?.addEventListener('click', () => {
      this.stopAudio();
      document.getElementById('quranReaderView').style.display = 'none';
      document.getElementById('quranListView').style.display = 'flex';
      this.renderLastRead();
    });

    // Pilihan Qari
    const qariSelect = document.getElementById('quranQariSelect');
    if (qariSelect) {
      qariSelect.value = this.selectedQari;
      qariSelect.addEventListener('change', (e) => {
        this.selectedQari = e.target.value;
        try { localStorage.setItem(this.QARI_KEY, this.selectedQari); } catch (_) {}
        if (this.currentSurah) {
          this.stopAudio();
        }
      });
    }

    // Putar 1 surat penuh
    document.getElementById('btnPlayFullSurah')?.addEventListener('click', () => {
      if (!this.currentSurah) return;
      const url = this.currentSurah.audioFull?.[this.selectedQari];
      if (!url || !this.audioEl) return;
      this.playingAyat = null;
      this.updateAyatPlayButtons();
      this.audioEl.src = url;
      this.audioEl.style.display = 'block';
      this.audioEl.play().catch(() => {});
    });

    // Toggle Latin & Terjemahan
    const btnLatin = document.getElementById('btnToggleLatin');
    const btnTrans = document.getElementById('btnToggleTrans');
    btnLatin?.addEventListener('click', () => {
      this.showLatin = !this.showLatin;
      btnLatin.classList.toggle('active', this.showLatin);
      document.querySelectorAll('.quran-latin').forEach(el => {
        el.style.display = this.showLatin ? 'block' : 'none';
      });
    });
    btnTrans?.addEventListener('click', () => {
      this.showTrans = !this.showTrans;
      btnTrans.classList.toggle('active', this.showTrans);
      document.querySelectorAll('.quran-trans').forEach(el => {
        el.style.display = this.showTrans ? 'block' : 'none';
      });
    });

    // Reset state tombol play ketika audio selesai
    this.audioEl?.addEventListener('ended', () => {
      this.playingAyat = null;
      this.updateAyatPlayButtons();
    });

    // Lanjut Terakhir Dibaca
    document.getElementById('quranLastReadCard')?.addEventListener('click', () => {
      const saved = this.getLastRead();
      if (saved) this.openSurah(saved.nomor, saved.ayat);
    });
  },

  // ========== DAFTAR 114 SURAT ==========
  async loadSurahList() {
    const listEl = document.getElementById('quranSurahList');
    if (!listEl) return;

    // Cek cache localStorage terlebih dahulu agar instan
    try {
      const cached = localStorage.getItem(this.SURAH_LIST_KEY);
      if (cached) {
        this.surahs = JSON.parse(cached);
        if (this.surahs.length) {
          this.renderSurahList('');
          return;
        }
      }
    } catch (_) {}

    listEl.innerHTML = `<div class="muted" style="text-align:center;padding:18px">Memuat daftar 114 surat...</div>`;
    try {
      const res = await fetch(`${this.API_BASE}/surat`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      this.surahs = json.data || [];
      try { localStorage.setItem(this.SURAH_LIST_KEY, JSON.stringify(this.surahs)); } catch (_) {}
      this.renderSurahList('');
    } catch (_) {
      listEl.innerHTML = `<div class="muted" style="text-align:center;padding:18px">Gagal memuat daftar surat. Cek koneksi internet.</div>`;
    }
  },

  renderSurahList(keyword = '') {
    const listEl = document.getElementById('quranSurahList');
    if (!listEl) return;
    const q = String(keyword || '').trim().toLowerCase();
    const filtered = this.surahs.filter(s =>
      !q ||
      String(s.namaLatin || '').toLowerCase().includes(q) ||
      String(s.arti || '').toLowerCase().includes(q) ||
      String(s.nomor) === q
    );

    if (!filtered.length) {
      listEl.innerHTML = `<div class="muted" style="text-align:center;padding:18px">Surat tidak ditemukan.</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(s => `
      <button type="button" class="quran-surah-item" onclick="Quran.openSurah(${s.nomor})">
        <div class="quran-num-badge">${s.nomor}</div>
        <div class="quran-surah-meta">
          <div class="quran-surah-latin">${s.namaLatin}</div>
          <div class="quran-surah-sub">${s.arti} • ${s.jumlahAyat} ayat</div>
        </div>
        <div class="quran-surah-arab">${s.nama}</div>
      </button>
    `).join('');
  },

  // ========== BACA SURAT & AYAT ==========
  async openSurah(nomor, scrollToAyat = null) {
    const listView = document.getElementById('quranListView');
    const readerView = document.getElementById('quranReaderView');
    const ayatList = document.getElementById('quranAyatList');
    const titleEl = document.getElementById('quranReaderTitle');
    const subEl = document.getElementById('quranReaderSub');

    if (!listView || !readerView || !ayatList) return;
    this.stopAudio();

    listView.style.display = 'none';
    readerView.style.display = 'flex';
    if (titleEl) titleEl.textContent = 'Memuat surat...';
    if (subEl) subEl.textContent = '';
    ayatList.innerHTML = `<div class="muted" style="text-align:center;padding:20px">Memuat ayat...</div>`;

    try {
      const res = await fetch(`${this.API_BASE}/surat/${nomor}`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const s = json.data;
      if (!s) throw new Error('Data kosong');

      this.currentSurah = s;
      if (titleEl) titleEl.textContent = `${s.nomor}. ${s.namaLatin}`;
      if (subEl) subEl.textContent = `${s.arti} • ${s.jumlahAyat} ayat • ${s.tempatTurun || ''}`;

      const saved = this.getLastRead();
      const ayats = s.ayat || [];

      ayatList.innerHTML = ayats.map(a => {
        const isMarked = saved && saved.nomor === s.nomor && saved.ayat === a.nomorAyat;
        return `
          <div class="quran-ayat-card ${isMarked ? 'bookmarked' : ''}" id="quranAyat-${a.nomorAyat}">
            <div class="quran-ayat-head">
              <span class="quran-ayat-no">Ayat ${a.nomorAyat}</span>
              <div class="quran-ayat-actions">
                <button type="button" class="quran-chip-btn quran-play-btn" data-ayat="${a.nomorAyat}" onclick="Quran.playAyat(${a.nomorAyat})">▶ Putar</button>
                <button type="button" class="quran-chip-btn ${isMarked ? 'active' : ''}" data-bm="${a.nomorAyat}" onclick="Quran.saveLastRead(${s.nomor}, '${String(s.namaLatin).replace(/'/g, "\\'")}', ${a.nomorAyat})">${isMarked ? '🔖 Tersimpan' : '🔖 Tandai'}</button>
              </div>
            </div>
            <div class="quran-arab">${a.teksArab}</div>
            <div class="quran-latin" style="display:${this.showLatin ? 'block' : 'none'}">${a.teksLatin}</div>
            <div class="quran-trans" style="display:${this.showTrans ? 'block' : 'none'}">${a.teksIndonesia}</div>
          </div>
        `;
      }).join('');

      if (scrollToAyat) {
        setTimeout(() => {
          const target = document.getElementById(`quranAyat-${scrollToAyat}`);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (_) {
      ayatList.innerHTML = `<div class="muted" style="text-align:center;padding:20px">Gagal memuat surat. Cek koneksi internet.</div>`;
    }
  },

  playAyat(nomorAyat) {
    if (!this.currentSurah || !this.audioEl) return;
    if (this.playingAyat === nomorAyat && !this.audioEl.paused) {
      this.stopAudio();
      return;
    }
    const ayatObj = (this.currentSurah.ayat || []).find(a => a.nomorAyat === nomorAyat);
    const url = ayatObj?.audio?.[this.selectedQari];
    if (!url) return;

    this.playingAyat = nomorAyat;
    this.updateAyatPlayButtons();
    this.audioEl.src = url;
    this.audioEl.style.display = 'block';
    this.audioEl.play().catch(() => {});
  },

  stopAudio() {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.style.display = 'none';
    }
    this.playingAyat = null;
    this.updateAyatPlayButtons();
  },

  updateAyatPlayButtons() {
    document.querySelectorAll('.quran-play-btn').forEach(btn => {
      const no = Number(btn.dataset.ayat);
      const isPlaying = this.playingAyat === no;
      btn.textContent = isPlaying ? '⏸ Jeda' : '▶ Putar';
      btn.classList.toggle('active', isPlaying);
    });
  },

  // ========== BOOKMARK TERAKHIR DIBACA ==========
  getLastRead() {
    try {
      const raw = localStorage.getItem(this.LAST_READ_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  },

  saveLastRead(nomor, namaLatin, ayat) {
    try {
      localStorage.setItem(this.LAST_READ_KEY, JSON.stringify({ nomor, namaLatin, ayat }));
    } catch (_) {}

    document.querySelectorAll('.quran-ayat-card').forEach(el => el.classList.remove('bookmarked'));
    document.getElementById(`quranAyat-${ayat}`)?.classList.add('bookmarked');

    document.querySelectorAll('[data-bm]').forEach(btn => {
      const active = Number(btn.dataset.bm) === ayat;
      btn.classList.toggle('active', active);
      btn.textContent = active ? '🔖 Tersimpan' : '🔖 Tandai';
    });

    this.renderLastRead();
  },

  renderLastRead() {
    const card = document.getElementById('quranLastReadCard');
    const txt = document.getElementById('quranLastReadText');
    if (!card || !txt) return;
    const saved = this.getLastRead();
    if (!saved) {
      card.style.display = 'none';
      return;
    }
    card.style.display = 'flex';
    txt.textContent = `${saved.namaLatin} — Ayat ${saved.ayat}`;
  }
};

window.Quran = Quran;
document.addEventListener('DOMContentLoaded', () => Quran.init());
