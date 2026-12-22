KT.register('popit', (() => {
  const ROW_COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'];

  function mount(container) {
    container.innerHTML = `
      <style>
        .pi-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 18px;
          width: 100%;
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
          transition: transform 0.32s cubic-bezier(.34,1.56,.64,1);
        }
        .pi-board.flipping {
          transform: rotateY(180deg) scale(0.95);
        }
        .pi-row {
          display: grid;
          grid-template-columns: repeat(6, 1fr);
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
      </style>
      <div class="pi-wrap">
        <div class="pi-board" id="pi-board"></div>
        <button class="kt-btn" id="pi-flip">🔁 Flip Papan</button>
      </div>
    `;

    const board = container.querySelector('#pi-board');

    function build() {
      board.innerHTML = '';
      ROW_COLORS.forEach(color => {
        const row = document.createElement('div');
        row.className = 'pi-row';
        for (let i = 0; i < 6; i++) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pi-cell';
          btn.style.setProperty('--c', color);
          btn.addEventListener('pointerdown', () => {
            KTAudio.unlock();
            const isIn = btn.classList.toggle('pressed');
            KTAudio.popIt(isIn);
          });
          row.appendChild(btn);
        }
        board.appendChild(row);
      });
    }

    container.querySelector('#pi-flip').addEventListener('click', () => {
      KTAudio.unlock();
      KTAudio.popIt(false);
      board.classList.add('flipping');
      setTimeout(() => {
        board.querySelectorAll('.pi-cell.pressed').forEach(el => el.classList.remove('pressed'));
        board.classList.remove('flipping');
        KT.toast('Papan dibalik!');
      }, 220);
    });

    build();
  }

  return { mount, unmount() {} };
})());
