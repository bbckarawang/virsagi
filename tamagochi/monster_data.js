/**
 * VirSagi Monster Lab — monster_data.js
 * Kamus Gen/DNA Modular & Konfigurasi Abadi (Schema v1.0)
 */

window.MONSTER_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbz2dear7TOjtRBZSsx9nnmvSYhl3wWSLrev_9F2tYVLGL7k9ENF_IJLYxuJHoSPx10p/exec',
  SCHEMA_VERSION: '1.0',
  EVOLVE_DAYS: 7,     // Evolusi / perubahan kecil setiap 7 hari
  MAX_WEEKS: 12,      // Maksimal 12 minggu (~3 bulan) hingga wujud puncak
  DAY_MS: 86400000
};

/**
 * 6 Tahap Evolusi Utama (mapped dari sub_tier mingguan 0..12)
 */
window.MONSTER_STAGES = [
  { stage: 0, key: 'egg',      label: 'Telur',    minWeek: 0,  maxWeek: 0,  scale: 0.90 },
  { stage: 1, key: 'baby',     label: 'Bayi',     minWeek: 1,  maxWeek: 2,  scale: 0.72 },
  { stage: 2, key: 'child',    label: 'Anak',     minWeek: 3,  maxWeek: 4,  scale: 0.84 },
  { stage: 3, key: 'teen',     label: 'Remaja',   minWeek: 5,  maxWeek: 7,  scale: 0.96 },
  { stage: 4, key: 'adult',    label: 'Dewasa',   minWeek: 8,  maxWeek: 10, scale: 1.08 },
  { stage: 5, key: 'ultimate', label: 'Ultimate', minWeek: 11, maxWeek: 12, scale: 1.18 }
];

/**
 * 6 Elemen Kosmik & Palet Warna Harmonis
 */
window.MONSTER_ELEMENTS = {
  starlight: {
    id: 'starlight',
    label: 'Bintang',
    primary: '#8FA8FF',
    secondary: '#DCE4FF',
    accent: '#FFD966',
    dark: '#32427A',
    glow: 'rgba(255, 217, 102, 0.45)',
    pod: '#6C8BFF',
    bgTop: '#0B1026',
    bgBottom: '#1F2A57'
  },
  ocean: {
    id: 'ocean',
    label: 'Samudra',
    primary: '#4CC3D9',
    secondary: '#D0F5FA',
    accent: '#7FFFD4',
    dark: '#145869',
    glow: 'rgba(76, 195, 217, 0.45)',
    pod: '#2FAAC2',
    bgTop: '#071D2A',
    bgBottom: '#124659'
  },
  flora: {
    id: 'flora',
    label: 'Flora',
    primary: '#6ED18B',
    secondary: '#DCFAE5',
    accent: '#FFE58F',
    dark: '#225937',
    glow: 'rgba(110, 209, 139, 0.42)',
    pod: '#45B869',
    bgTop: '#0B1E18',
    bgBottom: '#194233'
  },
  ember: {
    id: 'ember',
    label: 'Senja',
    primary: '#FF8A65',
    secondary: '#FFE2D8',
    accent: '#FFD166',
    dark: '#6E2B1C',
    glow: 'rgba(255, 138, 101, 0.45)',
    pod: '#F06A43',
    bgTop: '#241118',
    bgBottom: '#52222A'
  },
  cloud: {
    id: 'cloud',
    label: 'Awan',
    primary: '#BFA7F2',
    secondary: '#F1EBFF',
    accent: '#FFB3D9',
    dark: '#46336B',
    glow: 'rgba(191, 167, 242, 0.45)',
    pod: '#9A7CE0',
    bgTop: '#16112B',
    bgBottom: '#352759'
  },
  crystal: {
    id: 'crystal',
    label: 'Kristal',
    primary: '#7EE0F2',
    secondary: '#E8FAFF',
    accent: '#C49BFF',
    dark: '#224C63',
    glow: 'rgba(126, 224, 242, 0.48)',
    pod: '#5AC8E0',
    bgTop: '#0D1926',
    bgBottom: '#1C3B52'
  }
};

/**
 * Katalog Bagian Tubuh Modular (ribuan kombinasi dari satu gene_seed)
 */
window.MONSTER_TRAITS = {
  body:      ['round', 'pear', 'fluffy', 'bean', 'diamond', 'cloudlet'],
  ears:      ['none', 'cat', 'bunny', 'fin', 'horn', 'leaf'],
  eyes:      ['dot', 'sparkle', 'sleepy', 'cat', 'happy', 'star'],
  tail:      ['none', 'puff', 'fox', 'comet', 'leaf', 'ribbon'],
  marking:   ['none', 'blush', 'freckles', 'moon', 'star', 'stripe'],
  accessory: ['halo', 'ring', 'satellites', 'crown', 'wings', 'aura']
};

/**
 * Item Perawatan (memengaruhi pertumbuhan & kecenderungan elemen/branch)
 */
window.MONSTER_CARE_ITEMS = {
  feed: [
    { id: 'matcha',   label: 'Matcha',    icon: '🍵', hunger: 26, energy: 12, bond: 4, elementBias: 'flora' },
    { id: 'oreo',     label: 'Biskuit',   icon: '🍪', hunger: 32, energy: 8,  bond: 5, elementBias: 'ember' },
    { id: 'stardew',  label: 'Embun',     icon: '💧', hunger: 18, energy: 20, bond: 4, elementBias: 'ocean' },
    { id: 'choco',    label: 'Cokelat',   icon: '🍫', hunger: 28, energy: 16, bond: 6, elementBias: 'cloud' },
    { id: 'starfruit',label: 'Bintang',   icon: '✨', hunger: 22, energy: 22, bond: 6, elementBias: 'starlight' }
  ],
  play: [
    { id: 'bounce',   label: 'Lompat',        icon: '🎈', happiness: 20, energy: -6, bond: 6, elementBias: 'ember' },
    { id: 'bubble',   label: 'Gelembung',     icon: '🫧', happiness: 24, energy: -8, bond: 6, elementBias: 'ocean' },
    { id: 'stargaze', label: 'Lihat Bintang', icon: '🌙', happiness: 22, energy: -3, bond: 8, elementBias: 'starlight' }
  ]
};

/**
 * Helper Deterministik (PRNG berbasis gene_seed)
 */
window.MonsterGenes = {
  createSeed(prefix = 'VS') {
    const rand = Math.floor(Math.random() * 1e9).toString(36).toUpperCase();
    const ts = Date.now().toString(36).toUpperCase().slice(-5);
    return `${prefix}-${ts}-${rand}`;
  },

  hashString(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || 'VIRSAGI');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  },

  createRng(seedStr) {
    let a = this.hashString(seedStr) || 123456789;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  pick(arr, rng) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  },

  getStageInfo(stage) {
    const s = Math.max(0, Math.min(5, Number(stage) || 0));
    return window.MONSTER_STAGES[s];
  },

  stageFromWeek(week) {
    const w = Math.max(0, Math.min(window.MONSTER_CONFIG.MAX_WEEKS, Number(week) || 0));
    for (let i = window.MONSTER_STAGES.length - 1; i >= 0; i--) {
      if (w >= window.MONSTER_STAGES[i].minWeek) return window.MONSTER_STAGES[i].stage;
    }
    return 0;
  },

  /**
   * Menghasilkan profil visual lengkap dari gene_seed + elemen + tahap
   */
  resolveTraits(geneSeed, elementId) {
    const rng = this.createRng(geneSeed);
    const elKeys = Object.keys(window.MONSTER_ELEMENTS);
    const chosenEl = window.MONSTER_ELEMENTS[elementId]
      ? elementId
      : this.pick(elKeys, rng);

    const T = window.MONSTER_TRAITS;
    return {
      element: chosenEl,
      palette: window.MONSTER_ELEMENTS[chosenEl],
      body: this.pick(T.body, rng),
      ears: this.pick(T.ears, rng),
      eyes: this.pick(T.eyes, rng),
      tail: this.pick(T.tail, rng),
      marking: this.pick(T.marking, rng),
      accessory: this.pick(T.accessory, rng),
      patternSeed: Math.floor(rng() * 10000)
    };
  },

  /**
   * Membuat objek monster baru (masih Telur) sesuai skema Google Sheets
   */
  createNewEgg(customName = 'Telur Kosmik') {
    const now = Date.now();
    const seed = this.createSeed('EGG');
    const elKeys = Object.keys(window.MONSTER_ELEMENTS);
    const rng = this.createRng(seed);
    const element = this.pick(elKeys, rng);
    const palette = window.MONSTER_ELEMENTS[element];
    const traits = this.resolveTraits(seed, element);

    return {
      id: 'M-' + now + '-' + Math.floor(Math.random() * 900 + 100),
      name: customName,
      status: 'ACTIVE',
      gene_seed: seed,
      element: element,
      stage: 0,
      sub_tier: 0,
      branch_path: element,
      birth_ts: now,
      last_evolve_ts: now,
      last_care_ts: now,
      total_care_days: 1,
      hunger: 85,
      happiness: 85,
      energy: 90,
      bond: 10,
      care_stats_json: JSON.stringify({
        feeds: 0,
        plays: 0,
        pets: 0,
        element_points: { [element]: 1 }
      }),
      appearance_json: JSON.stringify(traits),
      pod_color: palette.pod,
      created_at: now,
      updated_at: now,
      notes: ''
    };
  }
};
