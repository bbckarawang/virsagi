/**
 * VirSagi Hub — Kalender, Catatan & Utilitas
 * Data utama diambil dinamis dari tab LIBUR di Google Sheets.
 * ID_HOLIDAYS tetap disimpan sebagai fallback offline (2026–2027).
 */
const ID_HOLIDAYS = {
  // === 2026 (Libur Nasional) ===
  '2026-01-01': 'Tahun Baru 2026 Masehi',
  '2026-01-16': 'Isra Mikraj Nabi Muhammad SAW',
  '2026-02-17': 'Tahun Baru Imlek 2577 Kongzili',
  '2026-03-19': 'Hari Suci Nyepi (Tahun Baru Saka 1948)',
  '2026-03-21': 'Idulfitri 1447 H',
  '2026-03-22': 'Idulfitri 1447 H',
  '2026-04-03': 'Wafat Yesus Kristus',
  '2026-04-05': 'Kebangkitan Yesus Kristus (Paskah)',
  '2026-05-01': 'Hari Buruh Internasional',
  '2026-05-14': 'Kenaikan Yesus Kristus',
  '2026-05-27': 'Iduladha 1447 H',
  '2026-05-31': 'Hari Raya Waisak 2570 BE',
  '2026-06-01': 'Hari Lahir Pancasila',
  '2026-06-16': '1 Muharam Tahun Baru Islam 1448 H',
  '2026-08-17': 'Proklamasi Kemerdekaan RI',
  '2026-08-25': 'Maulid Nabi Muhammad SAW',
  '2026-12-25': 'Kelahiran Yesus Kristus (Natal)',
  // === 2026 (Cuti Bersama) ===
  '2026-02-16': 'Cuti Bersama Imlek 2577',
  '2026-03-18': 'Cuti Bersama Nyepi 1948',
  '2026-03-20': 'Cuti Bersama Idulfitri 1447 H',
  '2026-03-23': 'Cuti Bersama Idulfitri 1447 H',
  '2026-03-24': 'Cuti Bersama Idulfitri 1447 H',
  '2026-05-15': 'Cuti Bersama Kenaikan Yesus Kristus',
  '2026-05-28': 'Cuti Bersama Iduladha 1447 H',
  '2026-12-24': 'Cuti Bersama Natal',

  // === 2027 (Libur Nasional) ===
  '2027-01-01': 'Tahun Baru 2027 Masehi',
  '2027-01-05': 'Isra Mikraj Nabi Muhammad SAW',
  '2027-02-06': 'Tahun Baru Imlek 2578 Kongzili',
  '2027-03-08': 'Hari Suci Nyepi (Tahun Baru Saka 1949)',
  '2027-03-10': 'Idulfitri 1448 H',
  '2027-03-11': 'Idulfitri 1448 H',
  '2027-03-26': 'Wafat Yesus Kristus',
  '2027-03-28': 'Kebangkitan Yesus Kristus (Paskah)',
  '2027-05-01': 'Hari Buruh Internasional',
  '2027-05-06': 'Kenaikan Yesus Kristus',
  '2027-05-17': 'Iduladha 1448 H',
  '2027-05-20': 'Hari Raya Waisak 2571 BE',
  '2027-06-01': 'Hari Lahir Pancasila',
  '2027-06-06': '1 Muharam Tahun Baru Islam 1449 H',
  '2027-08-15': 'Maulid Nabi Muhammad SAW',
  '2027-08-17': 'Proklamasi Kemerdekaan RI',
  '2027-12-25': 'Kelahiran Yesus Kristus (Natal)',
  '2027-12-26': 'Isra Mikraj Nabi Muhammad SAW',
  // === 2027 (Cuti Bersama) ===
  '2027-02-05': 'Cuti Bersama Imlek 2578',
  '2027-03-09': 'Cuti Bersama Idulfitri 1448 H',
  '2027-03-12': 'Cuti Bersama Idulfitri 1448 H',
  '2027-03-15': 'Cuti Bersama Idulfitri 1448 H',
  '2027-03-25': 'Cuti Bersama Wafat Yesus Kristus',
  '2027-05-18': 'Cuti Bersama Iduladha 1448 H',
  '2027-05-19': 'Cuti Bersama Waisak 2571 BE',
  '2027-12-24': 'Cuti Bersama Natal'
};

const MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const VirSagiTools = {
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  activeNoteCat: 'todo',

  init() {
    this.ensureModal();
    this.bindUI();
    this.renderAll();
  },

  bindUI() {
    // Navigasi bulan kalender
    document.getElementById('btnPrevMonth')?.addEventListener('click', () => {
      this.calMonth -= 1;
      if (this.calMonth < 0) { this.calMonth = 11; this.calYear -= 1; }
      this.renderCalendar();
    });
    document.getElementById('btnNextMonth')?.addEventListener('click', () => {
      this.calMonth += 1;
      if (this.calMonth > 11) { this.calMonth = 0; this.calYear += 1; }
      this.renderCalendar();
    });

    // Filter notes (todo / quick / calendar)
    document.querySelectorAll('#noteFilter .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#noteFilter .seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeNoteCat = btn.dataset.cat || 'todo';
        this.renderNotes();
      });
    });

    // Tambah note & edit emergency
    document.getElementById('btnAddNote')?.addEventListener('click', () => {
      this.openNoteModal(this.activeNoteCat);
    });
    document.getElementById('btnEditEmergency')?.addEventListener('click', () => {
      const existing = (window.AppState.notes || []).find(n => n.category === 'emergency');
      this.openNoteModal('emergency', existing);
    });

    // Kalkulator diskon bertingkat
    ['discPrice', 'disc1', 'disc2'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', () => this.calcDiscount());
    });

    // Konversi cepat
    ['convType', 'convValue'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', () => this.calcConvert());
      document.getElementById(id)?.addEventListener('change', () => this.calcConvert());
    });

    // Buku tabungan bersama
    document.getElementById('btnAddTabungan')?.addEventListener('click', () => this.addTabungan());
  },

  renderAll() {
    this.renderCalendar();
    this.renderEmergency();
    this.renderNotes();
    this.renderTabungan();
  },

  formatRupiah(num) {
    const val = Math.round(Number(num) || 0);
    const sign = val < 0 ? '-' : '';
    return `${sign}Rp${Math.abs(val).toLocaleString('id-ID')}`;
  },

  escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  },

  // ========== KALENDER INDONESIA ==========
  renderCalendar() {
    const label = document.getElementById('calMonthLabel');
    const grid = document.getElementById('calendarGrid');
    const hList = document.getElementById('holidayList');
    if (!grid || !label) return;

    label.textContent = `${MONTH_NAMES_ID[this.calMonth]} ${this.calYear}`;
    const firstDay = new Date(this.calYear, this.calMonth, 1).getDay(); // 0=Min
    const daysInMonth = new Date(this.calYear, this.calMonth + 1, 0).getDate();
    const today = new Date();
    const dynamicHolidays = window.AppState.holidays || {};

    const calNotesByDate = {};
    (window.AppState.notes || []).forEach(n => {
      if (n.category === 'calendar' && n.date_ref) {
        const key = String(n.date_ref).slice(0, 10);
        if (!calNotesByDate[key]) calNotesByDate[key] = [];
        calNotesByDate[key].push(n);
      }
    });

    const dayHeaders = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    let html = dayHeaders.map(d => `<div class="cal-day head">${d}</div>`).join('');
    for (let i = 0; i < firstDay; i++) {
      html += `<div class="cal-day" style="opacity:0"></div>`;
    }

    const monthEvents = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const mStr = String(this.calMonth + 1).padStart(2, '0');
      const dStr = String(day).padStart(2, '0');
      const key = `${this.calYear}-${mStr}-${dStr}`;
      const dow = new Date(this.calYear, this.calMonth, day).getDay();
      const holiday = dynamicHolidays[key] || ID_HOLIDAYS[key];
      const dayNotes = calNotesByDate[key] || [];
      const isToday = today.getFullYear() === this.calYear &&
        today.getMonth() === this.calMonth && today.getDate() === day;

      const cls = ['cal-day'];
      if (holiday || dow === 0) cls.push('holiday');
      if (isToday) cls.push('today');

      const dot = dayNotes.length > 0 ? `<div style="font-size:8px;color:var(--accent-2);line-height:1">●</div>` : '';
      html += `<div class="${cls.join(' ')}" data-date="${key}" style="cursor:pointer">${day}${dot}</div>`;

      if (holiday) monthEvents.push({ day, title: holiday, type: 'holiday' });
      dayNotes.forEach(n => monthEvents.push({ day, title: n.title || n.content, type: 'note' }));
    }

    grid.innerHTML = html;
    grid.querySelectorAll('[data-date]').forEach(el => {
      el.addEventListener('click', () => {
        const dt = el.dataset.date;
        this.openNoteModal('calendar', { date_ref: dt });
      });
    });

    if (hList) {
      if (monthEvents.length === 0) {
        hList.innerHTML = `<p class="muted">Tidak ada tanggal merah atau catatan di bulan ini. Ketuk tanggal untuk menambah catatan.</p>`;
      } else {
        hList.innerHTML = monthEvents.map(ev => `
          <div class="result-box" style="padding:8px 10px">
            <span style="color:${ev.type === 'holiday' ? 'var(--danger)' : 'var(--accent-2)'};font-weight:600">
              ${ev.day} ${MONTH_NAMES_ID[this.calMonth]} — ${this.escapeHtml(ev.title)}
            </span>
          </div>
        `).join('');
      }
    }
  },

  // ========== EMERGENCY NOTE ==========
  renderEmergency() {
    const el = document.getElementById('emergencyContent');
    if (!el) return;
    const item = (window.AppState.notes || []).find(n => n.category === 'emergency');
    if (!item || !item.content) {
      el.className = 'note-body muted';
      el.textContent = 'Belum ada catatan darurat (mis. kontak darurat, golongan darah, plat nomor).';
      return;
    }
    el.className = 'note-body';
    el.innerHTML = `<div style="white-space:pre-line;font-size:13px;line-height:1.5">${this.escapeHtml(item.content)}</div>`;
  },

  // ========== QUICK NOTES & TO-DO ==========
  renderNotes() {
    const list = document.getElementById('notesList');
    if (!list) return;
    const items = (window.AppState.notes || []).filter(n => n.category === this.activeNoteCat);

    if (items.length === 0) {
      list.innerHTML = `<p class="muted">Belum ada item di kategori ini.</p>`;
      return;
    }

    list.innerHTML = items.map(item => {
      const done = String(item.is_done) === '1';
      const dateTag = item.date_ref ? `<span class="badge" style="margin-right:6px">${this.escapeHtml(String(item.date_ref).slice(0, 10))}</span>` : '';
      const toggleBtn = this.activeNoteCat === 'todo'
        ? `<button type="button" class="btn ghost sm" data-toggle="${item.id}">${done ? '☑' : '☐'}</button>`
        : '';
      return `
        <div class="result-box" style="flex-direction:row;align-items:center;justify-content:space-between;gap:8px">
          <div style="flex:1;min-width:0;${done ? 'opacity:0.55;text-decoration:line-through' : ''}">
            <div style="font-weight:600;word-break:break-word">${dateTag}${this.escapeHtml(item.title || 'Tanpa judul')}</div>
            ${item.content ? `<div class="muted" style="white-space:pre-line;word-break:break-word">${this.escapeHtml(item.content)}</div>` : ''}
          </div>
          <div style="display:flex;gap:4px">
            ${toggleBtn}
            <button type="button" class="btn ghost sm" data-del-note="${item.id}" style="color:var(--danger)">✕</button>
          </div>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-toggle]').forEach(btn => {
      btn.addEventListener('click', () => this.toggleTodo(btn.dataset.toggle));
    });
    list.querySelectorAll('[data-del-note]').forEach(btn => {
      btn.addEventListener('click', () => this.deleteNote(btn.dataset.delNote));
    });
  },

  async toggleTodo(id) {
    try {
      const res = await window.App.apiPost({ action: 'toggleTodo', id });
      if (!res.ok) throw new Error(res.error);
      window.App.beep(660, 35);
      await window.App.syncAll(false);
    } catch (err) {
      window.App.toast('Gagal update to-do: ' + err.message);
    }
  },

  async deleteNote(id) {
    try {
      const res = await window.App.apiPost({ action: 'deleteNote', id });
      if (!res.ok) throw new Error(res.error);
      window.App.toast('Catatan dihapus');
      await window.App.syncAll(false);
    } catch (err) {
      window.App.toast('Gagal hapus: ' + err.message);
    }
  },

  // ========== CUSTOM MODAL (TANPA ALERT/PROMPT) ==========
  ensureModal() {
    if (document.getElementById('vsModal')) return;
    const modal = document.createElement('div');
    modal.id = 'vsModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(4,7,18,0.75);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;z-index:80;padding:16px;';
    modal.innerHTML = `
      <div class="card" style="width:100%;max-width:400px;background:#111936">
        <div class="card-head">
          <h2 id="vsModalTitle">Tambah Catatan</h2>
          <button type="button" id="vsModalClose" class="icon-btn sm">✕</button>
        </div>
        <div class="form-grid">
          <input id="vsNoteDate" type="date" class="input" style="display:none" />
          <input id="vsNoteTitle" type="text" class="input" placeholder="Judul..." />
          <textarea id="vsNoteContent" class="input" rows="4" placeholder="Isi catatan..."></textarea>
          <button type="button" id="vsModalSave" class="btn primary full">Simpan</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('vsModalClose').addEventListener('click', () => {
      modal.style.display = 'none';
    });
    modal.addEventListener('click', e => {
      if (e.target === modal) modal.style.display = 'none';
    });
  },

  openNoteModal(category, existing = null) {
    const modal = document.getElementById('vsModal');
    const titleEl = document.getElementById('vsModalTitle');
    const dateInput = document.getElementById('vsNoteDate');
    const titleInput = document.getElementById('vsNoteTitle');
    const contentInput = document.getElementById('vsNoteContent');
    const saveBtn = document.getElementById('vsModalSave');

    const titles = {
      todo: 'Tambah To-Do',
      quick: 'Tambah Quick Note',
      calendar: 'Catatan Tanggal',
      emergency: 'Edit Emergency Note'
    };
    titleEl.textContent = titles[category] || 'Catatan';

    dateInput.style.display = category === 'calendar' ? 'block' : 'none';
    dateInput.value = existing?.date_ref ? String(existing.date_ref).slice(0, 10) : new Date().toISOString().slice(0, 10);

    titleInput.style.display = category === 'emergency' ? 'none' : 'block';
    titleInput.value = existing?.title || '';
    contentInput.value = existing?.content || '';
    contentInput.placeholder = category === 'emergency'
      ? 'Contoh:\nGol. Darah: O\nKontak Darurat: ...\nPlat Motor: ...'
      : 'Detail catatan (opsional)...';

    saveBtn.onclick = async () => {
      const t = category === 'emergency' ? 'Emergency Note' : titleInput.value.trim();
      const c = contentInput.value.trim();
      if (!t && !c) {
        window.App.toast('Isi judul atau catatan dulu');
        return;
      }
      saveBtn.disabled = true;
      saveBtn.textContent = 'Menyimpan...';
      try {
        const res = await window.App.apiPost({
          action: 'saveNote',
          id: existing?.id || undefined,
          category,
          title: t || c.slice(0, 32),
          content: c,
          date_ref: category === 'calendar' ? dateInput.value : '',
          author: window.AppState.activeUser,
          is_done: existing?.is_done === '1'
        });
        if (!res.ok) throw new Error(res.error);
        modal.style.display = 'none';
        window.App.toast('Catatan tersimpan');
        await window.App.syncAll(false);
      } catch (err) {
        window.App.toast('Gagal simpan: ' + err.message);
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Simpan';
      }
    };

    modal.style.display = 'flex';
  },

  // ========== KALKULATOR DISKON BERTINGKAT ==========
  calcDiscount() {
    const price = Number(document.getElementById('discPrice')?.value) || 0;
    const d1 = Math.max(0, Math.min(100, Number(document.getElementById('disc1')?.value) || 0));
    const d2 = Math.max(0, Math.min(100, Number(document.getElementById('disc2')?.value) || 0));

    const after1 = price * (1 - d1 / 100);
    const finalPrice = after1 * (1 - d2 / 100);
    const saved = price - finalPrice;
    const effPct = price > 0 ? ((saved / price) * 100).toFixed(1) : '0';

    const box = document.getElementById('discResult');
    if (box) {
      box.innerHTML = `
        <span>Harga Akhir: <strong>${this.formatRupiah(finalPrice)}</strong></span>
        <span class="muted">Hemat: ${this.formatRupiah(saved)} (${effPct}%)</span>
      `;
    }
  },

  // ========== KONVERSI CEPAT ==========
  calcConvert() {
    const type = document.getElementById('convType')?.value || 'weight';
    const val = Number(document.getElementById('convValue')?.value);
    const box = document.getElementById('convResult');
    if (!box) return;
    if (isNaN(val) || document.getElementById('convValue')?.value === '') {
      box.textContent = 'Hasil akan tampil di sini.';
      return;
    }

    if (type === 'weight') {
      box.innerHTML = `<span>${val} kg = <strong>${(val * 1000).toLocaleString('id-ID')} g</strong></span>
        <span class="muted">${val} g = ${(val / 1000).toLocaleString('id-ID')} kg</span>`;
    } else if (type === 'volume') {
      box.innerHTML = `<span>${val} L = <strong>${(val * 1000).toLocaleString('id-ID')} mL</strong></span>
        <span class="muted">${val} mL = ${(val / 1000).toLocaleString('id-ID')} L</span>`;
    } else {
      box.innerHTML = `<span>${val} km = <strong>${(val * 1000).toLocaleString('id-ID')} m</strong></span>
        <span class="muted">${val} m = ${(val * 100).toLocaleString('id-ID')} cm • ${(val / 1000).toLocaleString('id-ID')} km</span>`;
    }
  },

  // ========== BUKU TABUNGAN BERSAMA ==========
  async addTabungan() {
    const type = document.getElementById('tabType')?.value || 'masuk';
    const amount = Number(document.getElementById('tabAmount')?.value) || 0;
    const desc = (document.getElementById('tabDesc')?.value || '').trim();
    const btn = document.getElementById('btnAddTabungan');

    if (amount <= 0) {
      window.App.toast('Masukkan nominal lebih dari 0');
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }
    try {
      const res = await window.App.apiPost({
        action: 'addTabungan',
        type,
        amount,
        description: desc || (type === 'masuk' ? 'Setoran' : 'Penarikan'),
        author: window.AppState.activeUser,
        date: new Date().toISOString().slice(0, 10)
      });
      if (!res.ok) throw new Error(res.error);
      document.getElementById('tabAmount').value = '';
      document.getElementById('tabDesc').value = '';
      window.App.beep(720, 45);
      window.App.toast('Transaksi tersimpan');
      await window.App.syncAll(false);
    } catch (err) {
      window.App.toast('Gagal simpan transaksi: ' + err.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Simpan Transaksi'; }
    }
  },

  async deleteTabungan(id) {
    try {
      const res = await window.App.apiPost({ action: 'deleteTabungan', id });
      if (!res.ok) throw new Error(res.error);
      window.App.toast('Transaksi dihapus');
      await window.App.syncAll(false);
    } catch (err) {
      window.App.toast('Gagal hapus: ' + err.message);
    }
  },

  renderTabungan() {
    const saldoEl = document.getElementById('tabunganSaldo');
    const listEl = document.getElementById('tabunganList');
    if (saldoEl) saldoEl.textContent = this.formatRupiah(window.AppState.saldo);
    if (!listEl) return;

    const rows = [...(window.AppState.tabungan || [])].reverse();
    if (rows.length === 0) {
      listEl.innerHTML = `<p class="muted">Belum ada catatan tabungan bersama.</p>`;
      return;
    }

    listEl.innerHTML = rows.slice(0, 20).map(r => {
      const isOut = r.type === 'keluar';
      const color = isOut ? 'var(--danger)' : 'var(--ok)';
      const sign = isOut ? '−' : '+';
      const tgl = r.date ? String(r.date).slice(0, 10) : '';
      return `
        <div class="result-box" style="flex-direction:row;align-items:center;justify-content:space-between;gap:8px">
          <div style="flex:1;min-width:0">
            <div style="font-weight:600;word-break:break-word">${this.escapeHtml(r.description || 'Transaksi')}</div>
            <div class="muted">${this.escapeHtml(tgl)} • ${this.escapeHtml(r.author || '')}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <strong style="color:${color};white-space:nowrap">${sign}${this.formatRupiah(r.amount)}</strong>
            <button type="button" class="btn ghost sm" data-del-tab="${r.id}" style="color:var(--danger)">✕</button>
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-del-tab]').forEach(btn => {
      btn.addEventListener('click', () => this.deleteTabungan(btn.dataset.delTab));
    });
  }
};

window.VirSagiTools = VirSagiTools;
