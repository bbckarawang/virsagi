KT.register('popit', (() => {
  const ROWS = 6;
  const COLS = 6;
  const ROW_COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'];

  // Menyimpan status sisi yang sedang menghadap ke atas (true = tertekan masuk)
  let gridState = [];
  let isFlipped = false;

  function initState() {
    gridState = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    isFlipped = false;
  }

  function mount(container) {
    initState();

    container.innerHTML = `
      <style>
        .pi-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          width: 100%;
        }
        .pi-status {
          font-size: 13px;
          color: #9aa4c7;
          font-weight: 600;
        }
        .pi-board {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 14px;
          background: #232a47;
          border-radius: 26px;
          border: 2px solid rgba(255,255,255,0.1);
          box-shadow: 0 14px 32px rgba(0,0,0,0.38), inset 0 2px 6px rgba(255,255,255,0.08);
          width: 100%;
          max-width: 332px;
          transition: transform 0.3s cubic-bezier(.34,1.4,.64,1);
        }
        .pi-board.flipping {
          transform: rotateY(90deg) scale(0.95);
        }
        .pi-row {
          display: grid;
          grid-template-columns: repeat(${COLS}, 1fr);
          gap: 8px;
        }
        .pi-cell {
          aspect-ratio: 1 / 1;
          border-radius: 50%;
          border: none;
          cursor: pointer;
          position: relative;
          background: var(--c);
          box-shadow:
            inset 0 -5px 8px rgba(0,0,0,0.28),
            inset 0 4px 6px rgba(255,255,255,0.35),
            0 4px 8px rgba(0,0,0,0.32);
          transition: transform 0.08s ease, box-shadow 0.08s ease, filter 0.1s ease;
        }
        .pi-cell.pressed {
          transform: scale(0.92);
          filter: brightness(0.76);
          box-shadow:
            inset 0 6px 10px rgba(0,0,0,0.48),
            inset 0 -2px 4px rgba(255,255,255,0.15);
        }
        .pi-actions {
          display: flex;
          gap: 10px;
        }
      </style>
      <div class="pi-wrap">
        <div class="pi-status" id="pi-status">Sisi Depan • Tertekan: 0 / ${ROWS * COLS}</div>
        <div class="pi-board" id="pi-board"></div>
        <div class="pi-actions">
          <button class="kt-btn" id="pi-flip">🔁 Flip Papan</button>
          <button class="kt-btn" id="pi-reset">✨ Reset</button>
        </div>
      </div>
    `;

    const board = container.querySelector('#pi-board');
    const statusEl = container.querySelector('#pi-status');

    function updateStatus() {
      let count = 0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (gridState[r][c]) count++;
        }
      }
      const side = isFlipped ? 'Sisi Belakang' : 'Sisi Depan';
      statusEl.textContent = `${side} • Tertekan: ${count} / ${ROWS * COLS}`;
    }

    function renderCells() {
      board.innerHTML = '';
      for (let r = 0; r < ROWS; r++) {
        const row = document.createElement('div');
        row.className = 'pi-row';
        for (let c = 0; c < COLS; c++) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pi-cell' + (gridState[r][c] ? ' pressed' : '');
          btn.style.setProperty('--c', ROW_COLORS[r]);
          btn.addEventListener('pointerdown', () => {
            KTAudio.unlock();
            gridState[r][c] = !gridState[r][c];
            btn.classList.toggle('pressed', gridState[r][c]);
            KTAudio.popIt(gridState[r][c]);
            updateStatus();
          });
          row.appendChild(btn);
        }
        board.appendChild(row);
      }
      updateStatus();
    }

    container.querySelector('#pi-flip').addEventListener('click', () => {
      KTAudio.unlock();
      KTAudio.popIt(false);
      board.classList.add('flipping');

      setTimeout(() => {
        // Balik kiri-kanan (mirror horizontal) sekaligus invert status setiap tombol
        gridState = gridState.map(row => row.slice().reverse().map(val => !val));
        isFlipped = !isFlipped;
        renderCells();
        board.classList.remove('flipping');
        KT.toast(isFlipped ? 'Dibalik ke sisi belakang' : 'Kembali ke sisi depan');
      }, 180);
    });

    container.querySelector('#pi-reset').addEventListener('click', () => {
      KTAudio.unlock();
      KTAudio.clickSoft();
      initState();
      renderCells();
      KT.toast('Semua tombol kembali menonjol');
    });

    renderCells();
  }

  return { mount, unmount() {} };
})());
