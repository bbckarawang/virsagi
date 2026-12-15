// engine.js - Mesin Utama Brick Game 9999 in 1
import { audio } from './audio.js';

// Daftar 26 Game (A - Z) dan Modul JS-nya
const GAME_CATALOG = {
  A: { title: 'Tank Battle', module: './games/game-a.js' },
  B: { title: 'Brick Breaker', module: './games/game-b.js' },
  C: { title: 'Car Racing', module: './games/game-c.js' },
  D: { title: 'Wall Shooter', module: './games/game-d.js' },
  E: { title: 'Snake', module: './games/game-e.js' },
  F: { title: 'Frog River', module: './games/game-f.js' },
  G: { title: 'Space Invaders', module: './games/game-g.js' },
  H: { title: 'Dance Target', module: './games/game-h.js' },
  // I - P ditangani oleh 1 modul efisien: tetris-classic.js
  I: { title: 'Tetris Classic', module: './games/tetris-classic.js', mode: 'I' },
  J: { title: 'Tetris Rising', module: './games/tetris-classic.js', mode: 'J' },
  K: { title: 'Tetris Morph', module: './games/tetris-classic.js', mode: 'K' },
  L: { title: 'Tetris Rise+Morph', module: './games/tetris-classic.js', mode: 'L' },
  M: { title: 'Tetris Shift', module: './games/tetris-classic.js', mode: 'M' },
  N: { title: 'Tetris Shift+Rise', module: './games/tetris-classic.js', mode: 'N' },
  O: { title: 'Tetris Shift+Morph', module: './games/tetris-classic.js', mode: 'O' },
  P: { title: 'Tetris Extreme', module: './games/tetris-classic.js', mode: 'P' },
  // Q - Z nantinya ditangani oleh tetris-advanced.js
  Q: { title: 'Pentomino', module: './games/tetris-advanced.js', mode: 'Q' },
  R: { title: 'Pento Rising', module: './games/tetris-advanced.js', mode: 'R' },
  S: { title: 'Tetris Bomber', module: './games/tetris-advanced.js', mode: 'S' },
  T: { title: 'Tetris Stealth', module: './games/tetris-advanced.js', mode: 'T' },
  U: { title: 'Tetris Mirror', module: './games/tetris-advanced.js', mode: 'U' },
  V: { title: 'Tetris Reverse', module: './games/tetris-advanced.js', mode: 'V' },
  W: { title: 'Bomber Rising', module: './games/tetris-advanced.js', mode: 'W' },
  X: { title: 'Pento Morph', module: './games/tetris-advanced.js', mode: 'X' },
  Y: { title: 'Pento Shift', module: './games/tetris-advanced.js', mode: 'Y' },
  Z: { title: 'Pento Extreme', module: './games/tetris-advanced.js', mode: 'Z' }
};

// Font Bitmap 5x7 untuk Huruf Menu A - Z di Layar LCD
const FONT_5X7 = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01110','10001','10000','10000','10000','10001','01110'],
  D: ['11100','10010','10001','10001','10001','10010','11100'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01110','10001','10000','10111','10001','10001','01110'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['01110','00100','00100','00100','00100','00100','01110'],
  J: ['00111','00010','00010','00010','10010','10010','01100'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','11011','10001'],
  X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  Z: ['11111','00001','00010','00100','01000','10000','11111']
};

const LETTERS = Object.keys(GAME_CATALOG);

class BrickEngine {
  constructor() {
    this.COLS = 10;
    this.ROWS = 20;
    this.mainPixels = [];
    this.nextPixels = [];

    this.powered = true;
    this.state = 'MENU'; // MENU | PLAYING | PAUSED | GAMEOVER
    this.selectedIdx = 8; // Default mulai di Huruf 'I' (Tetris Klasik)
    this.speed = 1;
    this.level = 1;
    this.score = 0;
    this.hiScore = Number(localStorage.getItem('brick_hiscore') || 0);

    this.activeGame = null;
    this.loopTimer = null;
    this.demoStep = 0;

    this.initDOM();
    this.bindEvents();
    this.updateHUD();
    this.startMenuLoop();
  }

  initDOM() {
    const mainGrid = document.getElementById('main-grid');
    for (let i = 0; i < this.ROWS * this.COLS; i++) {
      const cell = document.createElement('div');
      cell.className = 'pixel';
      mainGrid.appendChild(cell);
      this.mainPixels.push(cell);
    }

    const nextGrid = document.getElementById('next-grid');
    for (let i = 0; i < 16; i++) {
      const cell = document.createElement('div');
      cell.className = 'pixel';
      nextGrid.appendChild(cell);
      this.nextPixels.push(cell);
    }

    // Hiasan kotak-kotak di samping bezel layar
    ['decor-left', 'decor-right'].forEach((id) => {
      const el = document.getElementById(id);
      for (let i = 0; i < 28; i++) {
        const box = document.createElement('div');
        box.className = Math.random() > 0.35 ? 'decor-cell' : 'decor-cell empty';
        el.appendChild(box);
      }
    });

    // Muat tema tersimpan
    const savedTheme = localStorage.getItem('brick_theme') || 'blue';
    document.body.setAttribute('data-theme', savedTheme);
  }

  // API Rendering yang dipakai oleh seluruh file game (.js)
  clearMain() {
    for (let i = 0; i < this.mainPixels.length; i++) {
      this.mainPixels[i].classList.remove('on');
    }
  }

  setPixel(x, y, on = true) {
    if (x < 0 || x >= this.COLS || y < 0 || y >= this.ROWS) return;
    const idx = y * this.COLS + x;
    this.mainPixels[idx].classList.toggle('on', Boolean(on));
  }

  renderMatrix(matrix) {
    for (let y = 0; y < this.ROWS; y++) {
      for (let x = 0; x < this.COLS; x++) {
        this.setPixel(x, y, matrix[y]?.[x] ? true : false);
      }
    }
  }

  renderNext(matrix4x4) {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const idx = y * 4 + x;
        this.nextPixels[idx].classList.toggle('on', Boolean(matrix4x4?.[y]?.[x]));
      }
    }
  }

  addScore(points) {
    this.score += points;
    if (this.score > this.hiScore) {
      this.hiScore = this.score;
      localStorage.setItem('brick_hiscore', String(this.hiScore));
    }
    this.updateHUD();
  }

  updateHUD() {
    document.getElementById('val-hiscore').textContent = String(this.hiScore).padStart(5, '0');
    document.getElementById('val-score').textContent = String(this.score).padStart(5, '0');
    document.getElementById('val-speed').textContent = String(this.speed).padStart(2, '0');
    document.getElementById('val-level').textContent = String(this.level).padStart(2, '0');
    document.getElementById('icon-pause').classList.toggle('active', this.state === 'PAUSED');
    document.getElementById('icon-sound').classList.toggle('active', audio.enabled);
  }

  // Layar Menu Pemilihan Huruf A - Z
  startMenuLoop() {
    this.stopLoop();
    this.state = 'MENU';
    this.score = 0;
    this.renderNext(null);
    this.updateHUD();

    const drawMenu = () => {
      if (!this.powered || this.state !== 'MENU') return;
      this.clearMain();

      const letter = LETTERS[this.selectedIdx];
      const glyph = FONT_5X7[letter];

      // Gambar huruf besar di bagian atas layar
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 5; c++) {
          if (glyph[r][c] === '1') {
            this.setPixel(2 + c, 2 + r, true);
          }
        }
      }

      // Animasi mini blok berputar di bawah huruf (khas layar standby Brick Game)
      this.demoStep = (this.demoStep + 1) % 4;
      const demoShapes = [
        [[1,1],[1,1]],
        [[1,1,1],[0,1,0]],
        [[1,1,0],[0,1,1]],
        [[1,1,1,1]]
      ];
      const shape = demoShapes[this.demoStep];
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c]) this.setPixel(3 + c, 13 + r, true);
        }
      }
    };

    drawMenu();
    this.loopTimer = setInterval(drawMenu, 350);
  }

  stopLoop() {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  async launchSelectedGame() {
    const letter = LETTERS[this.selectedIdx];
    const entry = GAME_CATALOG[letter];
    this.stopLoop();
    this.score = 0;
    this.updateHUD();

    try {
      const mod = await import(entry.module);
      this.activeGame = mod.createGame(this, {
        letter,
        mode: entry.mode || letter,
        speed: this.speed,
        level: this.level,
        audio
      });
      this.state = 'PLAYING';
      this.updateHUD();
      this.activeGame.start();
    } catch (err) {
      // Jika modul game huruf tersebut belum dibuat di fase berikutnya
      audio.gameOver();
      this.showNotReadyBadge(letter);
    }
  }

  showNotReadyBadge(letter) {
    this.clearMain();
    const glyph = FONT_5X7[letter];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === '1') this.setPixel(2 + c, 4 + r, true);
      }
    }
    // Tanda tanya / garis tunggu di bawah
    [3,4,5,6].forEach((x) => this.setPixel(x, 14, true));
    setTimeout(() => this.startMenuLoop(), 900);
  }

  triggerGameOver() {
    this.state = 'GAMEOVER';
    audio.gameOver();
    let row = this.ROWS - 1;
    const curtain = setInterval(() => {
      if (row < 0) {
        clearInterval(curtain);
        setTimeout(() => this.startMenuLoop(), 500);
        return;
      }
      for (let x = 0; x < this.COLS; x++) this.setPixel(x, row, true);
      row--;
    }, 35);
  }

  handleInput(btn) {
    if (!this.powered) return;

    if (this.state === 'MENU') {
      if (btn === 'UP' || btn === 'ROTATE') {
        this.selectedIdx = (this.selectedIdx + 1) % LETTERS.length;
        audio.move();
        this.startMenuLoop();
      } else if (btn === 'DOWN') {
        this.selectedIdx = (this.selectedIdx - 1 + LETTERS.length) % LETTERS.length;
        audio.move();
        this.startMenuLoop();
      } else if (btn === 'LEFT') {
        this.speed = (this.speed % 10) + 1;
        audio.move();
        this.updateHUD();
      } else if (btn === 'RIGHT') {
        this.level = (this.level % 10) + 1;
        audio.move();
        this.updateHUD();
      }
      return;
    }

    if (this.state === 'PLAYING' && this.activeGame?.onInput) {
      this.activeGame.onInput(btn);
    }
  }

  bindEvents() {
    // Ganti tema casing
    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const theme = btn.getAttribute('data-set-theme');
        document.body.setAttribute('data-theme', theme);
        localStorage.setItem('brick_theme', theme);
        audio.move();
      });
    });

    // Tombol kontrol game (Touch & Mouse)
    document.querySelectorAll('[data-btn]').forEach((btn) => {
      const code = btn.getAttribute('data-btn');
      const press = (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        this.handleInput(code);
      };
      const release = () => btn.classList.remove('pressed');

      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
    });

    // Tombol Start / Pause
    document.getElementById('btn-pause').addEventListener('click', () => {
      if (!this.powered) return;
      if (this.state === 'MENU') {
        audio.rotate();
        this.launchSelectedGame();
      } else if (this.state === 'PLAYING') {
        this.state = 'PAUSED';
        this.activeGame?.pause?.();
        audio.move();
        this.updateHUD();
      } else if (this.state === 'PAUSED') {
        this.state = 'PLAYING';
        this.activeGame?.resume?.();
        audio.rotate();
        this.updateHUD();
      }
    });

    // Tombol Sound
    document.getElementById('btn-sound').addEventListener('click', () => {
      if (!this.powered) return;
      const isOn = audio.toggle();
      if (isOn) audio.move();
      this.updateHUD();
    });

    // Tombol On/Off
    document.getElementById('btn-power').addEventListener('click', () => {
      this.powered = !this.powered;
      const lcd = document.getElementById('lcd-screen');
      lcd.classList.toggle('powered-off', !this.powered);
      if (this.powered) {
        audio.boot();
        this.startMenuLoop();
      } else {
        this.stopLoop();
        this.activeGame?.destroy?.();
      }
    });

    // Tombol Reset (Kembali ke Menu Pemilihan Huruf)
    document.getElementById('btn-reset').addEventListener('click', () => {
      if (!this.powered) return;
      audio.boot();
      this.activeGame?.destroy?.();
      this.activeGame = null;
      this.startMenuLoop();
    });

    // Dukungan Keyboard untuk Testing di Laptop
    window.addEventListener('keydown', (e) => {
      const map = {
        ArrowUp: 'UP',
        ArrowDown: 'DOWN',
        ArrowLeft: 'LEFT',
        ArrowRight: 'RIGHT',
        Space: 'ROTATE',
        z: 'ROTATE',
        Z: 'ROTATE'
      };
      if (e.key === 'Enter') {
        document.getElementById('btn-pause').click();
        return;
      }
      if (map[e.key]) {
        e.preventDefault();
        this.handleInput(map[e.key]);
      }
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new BrickEngine();
});
