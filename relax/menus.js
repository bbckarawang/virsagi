// relax/menus.js
// Tambah menu baru cukup tambahkan satu objek di dalam array SERENITY_MENUS.
// category: "alam" (Tenang), "festival" (Festival), atau "perpetual" (Perpetual)

window.SERENITY_CATEGORIES = [
  { id: "alam", label: "Tenang" },
  { id: "festival", label: "Festival" },
  { id: "perpetual", label: "Perpetual" }
];

window.SERENITY_MENUS = [
  // ========================
  // KATEGORI: TENANG (10)
  // ========================
  {
    id: "akuarium-raksasa",
    title: "Akuarium Raksasa",
    url: "https://bbckarawang.github.io/virsagi/relax/akuarium_raksasa.html",
    category: "alam",
    colors: ["#06b6d4", "#0284c7", "#1e3a8a"],
    iconColor: "#e0f2fe",
    iconSvg: `
      <path d="M4 12c2.5-3.5 6.5-5 10.5-3.5 2 .7 3.5 2 4.5 3.5-1 1.5-2.5 2.8-4.5 3.5C10.5 17 6.5 15.5 4 12z"/>
      <path d="M19 12l2.5-2.5v5L19 12z"/>
      <circle cx="8.5" cy="11.2" r="0.8" fill="currentColor" stroke="none"/>
      <path d="M5 18.5c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0"/>
    `
  },
  {
    id: "jeda-relaksasi",
    title: "Jeda Relaksasi",
    url: "https://bbckarawang.github.io/virsagi/relax/jeda_relaksasi.html",
    category: "alam",
    colors: ["#fde047", "#fb923c", "#e11d48"],
    iconColor: "#fff7ed",
    iconSvg: `
      <circle cx="12" cy="12" r="4"/>
      <path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>
    `
  },
  {
    id: "jendela-hujan-malam",
    title: "Jendela Hujan Malam",
    url: "https://bbckarawang.github.io/virsagi/relax/jendela_hujan_malam.html",
    category: "alam",
    colors: ["#c084fc", "#6366f1", "#312e81"],
    iconColor: "#f3e8ff",
    iconSvg: `
      <path d="M6.5 14a3.5 3.5 0 0 1-.4-6.97A5 5 0 0 1 15.8 8a3.2 3.2 0 0 1 .7 6.33H6.5z"/>
      <path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>
    `
  },
  {
    id: "kolam-koi-zen",
    title: "Kolam Koi Zen",
    url: "https://bbckarawang.github.io/virsagi/relax/kolam_koi_zen.html",
    category: "alam",
    colors: ["#34d399", "#10b981", "#065f46"],
    iconColor: "#ecfdf5",
    iconSvg: `
      <path d="M12 6c-3 2.5-4 6.5-1.5 9.5 1.5 1.8 4 2.5 6 2-1.5-2-1-4.5.5-6.5-1.5-.8-3.2-.2-4.2 1"/>
      <circle cx="9.5" cy="9.5" r="0.8" fill="currentColor" stroke="none"/>
      <path d="M4.5 15.5c1 2.8 3.8 4.5 7 4.5M15.5 4.8a7.5 7.5 0 0 1 3.7 4.2"/>
    `
  },
  {
    id: "ubur-ubur",
    title: "Ubur-Ubur",
    url: "https://bbckarawang.github.io/virsagi/relax/ubur_ubur.html",
    category: "alam",
    colors: ["#f472b6", "#ec4899", "#7e22ce"],
    iconColor: "#fdf2f8",
    iconSvg: `
      <path d="M6 11a6 6 0 0 1 12 0c0 1.2-.8 2-2 2H8c-1.2 0-2-.8-2-2z"/>
      <path d="M9 13v3.5c0 1-.8 1.8-.8 2.8M12 13v4c0 1 .6 1.8.6 2.8M15 13v3c0 1-.6 1.8-.6 2.8"/>
    `
  },
  {
    id: "api-unggun-hutan",
    title: "Api Unggun Hutan",
    url: "https://bbckarawang.github.io/virsagi/relax/api_unggun_hutan.html",
    category: "alam",
    colors: ["#fb923c", "#ea580c", "#7c2d12"],
    iconColor: "#ffedd5",
    iconSvg: `
      <path d="M12 3.5c2.2 2.4 4.5 5 4.5 8a4.5 4.5 0 0 1-9 0c0-1.6.8-3.1 2-4.4 0 1.4.8 2.2 1.8 2.4-.2-2 .1-4.1.7-6z"/>
      <path d="M5.5 19.5l13-2.5M5.5 17l13 2.5"/>
    `
  },
  {
    id: "lonceng-bambu",
    title: "Lonceng Bambu",
    url: "https://bbckarawang.github.io/virsagi/relax/lonceng_bambu.html",
    category: "alam",
    colors: ["#a3e635", "#22c55e", "#14532d"],
    iconColor: "#f0fdf4",
    iconSvg: `
      <path d="M6 5.5h12"/>
      <path d="M8.5 5.5v9M12 5.5v11.5M15.5 5.5v8"/>
      <path d="M12 17v3.5"/>
      <rect x="7.5" y="9" width="2" height="5.5" rx="0.8"/>
      <rect x="11" y="10" width="2" height="7" rx="0.8"/>
      <rect x="14.5" y="8.5" width="2" height="5" rx="0.8"/>
    `
  },
  {
    id: "kereta-malam",
    title: "Kereta Malam",
    url: "https://bbckarawang.github.io/virsagi/relax/kereta_malam.html",
    category: "alam",
    colors: ["#60a5fa", "#3b82f6", "#1e1b4b"],
    iconColor: "#eff6ff",
    iconSvg: `
      <rect x="6" y="4.5" width="12" height="11.5" rx="2.5"/>
      <path d="M6 10h12"/>
      <circle cx="9.2" cy="13.2" r="0.9" fill="currentColor" stroke="none"/>
      <circle cx="14.8" cy="13.2" r="0.9" fill="currentColor" stroke="none"/>
      <path d="M8.5 16l-2 3.5M15.5 16l2 3.5M8 18.5h8"/>
    `
  },
  {
    id: "shishi-odoshi",
    title: "Pancuran Bambu",
    url: "https://bbckarawang.github.io/virsagi/relax/shishi_odoshi.html",
    category: "alam",
    colors: ["#4ade80", "#0d9488", "#134e4a"],
    iconColor: "#f0fdfa",
    iconSvg: `
      <path d="M12 9v10M9 19h6"/>
      <path d="M4.5 11.5l14-4.5"/>
      <path d="M18.5 7v2.5"/>
      <path d="M5 14c0 1.2-.8 2-.8 2.8a.8.8 0 0 0 1.6 0c0-.8-.8-1.6-.8-2.8z"/>
    `
  },
  {
    id: "pasir-zen",
    title: "Pasir Zen",
    url: "https://bbckarawang.github.io/virsagi/relax/pasir_zen_interaktif.html",
    category: "alam",
    colors: ["#fde68a", "#d97706", "#78350f"],
    iconColor: "#fefce8",
    iconSvg: `
      <path d="M4 9.5c2.5-2 5.5-2 8 0s5.5 2 8 0"/>
      <path d="M4 13.5c2.5-2 5.5-2 8 0s5.5 2 8 0"/>
      <path d="M4 17.5c2.5-2 5.5-2 8 0s5.5 2 8 0"/>
      <circle cx="16" cy="6.2" r="1.4"/>
    `
  },

  // =========================
  // KATEGORI: FESTIVAL (5)
  // =========================
  {
    id: "festival-hanabi",
    title: "Festival Hanabi",
    url: "https://bbckarawang.github.io/virsagi/relax/festival_hanabi.html",
    category: "festival",
    colors: ["#f43f5e", "#a855f7", "#1e1b4b"],
    iconColor: "#ffe4e6",
    iconSvg: `
      <circle cx="12" cy="11" r="1.3" fill="currentColor" stroke="none"/>
      <path d="M12 3.5v3.5M12 15v3.5M4.5 11H8M16 11h3.5"/>
      <path d="M6.7 5.7l2.5 2.5M14.8 13.8l2.5 2.5M17.3 5.7l-2.5 2.5M9.2 13.8l-2.5 2.5"/>
      <path d="M12 18.5c0 1.2-.8 2-2 2"/>
    `
  },
  {
    id: "festival-chiang-mai",
    title: "Festival Chiang Mai",
    url: "https://bbckarawang.github.io/virsagi/relax/festival_chiang_mai.html",
    category: "festival",
    colors: ["#fde047", "#f59e0b", "#9a3412"],
    iconColor: "#fef9c3",
    iconSvg: `
      <path d="M8.5 5h7l1.5 5.5c.3 1.8-.3 3.8-1.5 5h-7c-1.2-1.2-1.8-3.2-1.5-5L8.5 5z"/>
      <path d="M9.5 15.5L8.8 19M14.5 15.5l.7 3.5M10 10.5h4"/>
      <circle cx="12" cy="12.5" r="0.9" fill="currentColor" stroke="none"/>
    `
  },
  {
    id: "festival-loy-krathong",
    title: "Festival Loy Krathong",
    url: "https://bbckarawang.github.io/virsagi/relax/festival_loy_krathong.html",
    category: "festival",
    colors: ["#f9a8d4", "#f472b6", "#831843"],
    iconColor: "#fdf2f8",
    iconSvg: `
      <path d="M12 5.5c1.1 1.3 1.7 2.4 1.7 3.3a1.7 1.7 0 0 1-3.4 0c0-.9.6-2 1.7-3.3z"/>
      <path d="M5.5 14c1.8-2.2 4.2-3 6.5-3s4.7.8 6.5 3c-1.5 1.8-3.8 2.8-6.5 2.8S7 15.8 5.5 14z"/>
      <path d="M4.5 19.2c1.8-.9 3.6-.9 5.4 0s3.6.9 5.4 0 2.7-.9 4.2-.2"/>
    `
  },
  {
    id: "festival-layang-layang",
    title: "Festival Layang-layang",
    url: "https://bbckarawang.github.io/virsagi/relax/festival_layang_layang.html",
    category: "festival",
    colors: ["#38bdf8", "#818cf8", "#312e81"],
    iconColor: "#e0f2fe",
    iconSvg: `
      <path d="M12 3.5l6 6.5-6 6.5-6-6.5 6-6.5z"/>
      <path d="M12 3.5v13M6 10h12"/>
      <path d="M12 16.5c-.8 1.5 1.2 2.2.4 3.5"/>
    `
  },
  {
    id: "festival-kunang-kunang",
    title: "Festival Kunang-kunang",
    url: "https://bbckarawang.github.io/virsagi/relax/festival_kunang_kunang.html",
    category: "festival",
    colors: ["#bef264", "#84cc16", "#365314"],
    iconColor: "#f7fee7",
    iconSvg: `
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>
      <circle cx="12" cy="12" r="4.8" stroke-dasharray="2 2"/>
      <circle cx="6.2" cy="7.5" r="0.9" fill="currentColor" stroke="none"/>
      <circle cx="18" cy="8.2" r="1.1" fill="currentColor" stroke="none"/>
      <circle cx="7.5" cy="17.2" r="1" fill="currentColor" stroke="none"/>
    `
  },

  // =========================
  // KATEGORI: PERPETUAL (10)
  // =========================
  {
    id: "ayunan-newton",
    title: "Ayunan Newton",
    url: "https://bbckarawang.github.io/virsagi/relax/perpetual/ayunan_newton.html",
    category: "perpetual",
    colors: ["#94a3b8", "#475569", "#0f172a"],
    iconColor: "#f1f5f9",
    iconSvg: `
      <path d="M4.5 6h15"/>
      <path d="M7.5 6v8.5M11.5 6v8.5M15.5 6l2.5 8"/>
      <circle cx="7.5" cy="16.2" r="1.8"/>
      <circle cx="11.5" cy="16.2" r="1.8"/>
      <circle cx="18.3" cy="15.5" r="1.8"/>
    `
  },
  {
    id: "cincin-konsentris",
    title: "Cincin Konsentris",
    url: "https://bbckarawang.github.io/virsagi/relax/perpetual/cincin_konsentris.html",
    category: "perpetual",
    colors: ["#22d3ee", "#0891b2", "#164e63"],
    iconColor: "#ecfeff",
    iconSvg: `
      <circle cx="12" cy="12" r="8"/>
      <circle cx="12" cy="12" r="5"/>
      <circle cx="12" cy="12" r="2"/>
    `
  },
  {
    id: "jam-pasir-kinetik",
    title: "Jam Pasir Kinetik",
    url: "https://bbckarawang.github.io/virsagi/relax/perpetual/jam_pasir_kinetik.html",
    category: "perpetual",
    colors: ["#fcd34d", "#b45309", "#451a03"],
    iconColor: "#fffbeb",
    iconSvg: `
      <path d="M6.5 4.5h11M6.5 19.5h11"/>
      <path d="M8 4.5c0 4 4 6 4 7.5s-4 3.5-4 7.5"/>
      <path d="M16 4.5c0 4-4 6-4 7.5s4 3.5 4 7.5"/>
      <path d="M9.8 18h4.4"/>
    `
  },
  {
    id: "lampu-lava",
    title: "Lampu Lava",
    url: "https://bbckarawang.github.io/virsagi/relax/perpetual/lampu_lava.html",
    category: "perpetual",
    colors: ["#fb7185", "#e11d48", "#4c0519"],
    iconColor: "#fff1f2",
    iconSvg: `
      <path d="M9.5 4h5l1.5 11.5H8L9.5 4z"/>
      <path d="M8 15.5h8l1 4H7l1-4z"/>
      <circle cx="12.2" cy="9.5" r="1.4" fill="currentColor" stroke="none"/>
      <circle cx="10.8" cy="13" r="1.1" fill="currentColor" stroke="none"/>
    `
  },
  {
    id: "liquid-motion-bubbler",
    title: "Liquid Motion Bubbler",
    url: "https://bbckarawang.github.io/virsagi/relax/perpetual/liquid_motion_bubbler.html",
    category: "perpetual",
    colors: ["#38bdf8", "#a855f7", "#3b0764"],
    iconColor: "#f5f3ff",
    iconSvg: `
      <rect x="7" y="4.5" width="10" height="15" rx="2"/>
      <circle cx="10.5" cy="9" r="1.2"/>
      <circle cx="13.5" cy="12.5" r="1.4"/>
      <circle cx="10.8" cy="16" r="1"/>
      <path d="M7 10.5c1.5-.8 3.2-.8 5 0s3.5.8 5 0"/>
    `
  },
  {
    id: "manekineko",
    title: "Manekineko",
    url: "https://bbckarawang.github.io/virsagi/relax/perpetual/manekineko.html",
    category: "perpetual",
    colors: ["#fda4af", "#f43f5e", "#881337"],
    iconColor: "#fff1f2",
    iconSvg: `
      <path d="M6.5 9.5L8 5.5l2.5 2.5h3L16 5.5l1.5 4v6.5a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3V9.5z"/>
      <circle cx="10" cy="12" r="0.8" fill="currentColor" stroke="none"/>
      <circle cx="14" cy="12" r="0.8" fill="currentColor" stroke="none"/>
      <path d="M10.5 14.8c.9.6 2.1.6 3 0"/>
    `
  },
  {
    id: "orbital-kinetik",
    title: "Orbital Kinetik",
    url: "https://bbckarawang.github.io/virsagi/relax/perpetual/orbital_kinetik.html",
    category: "perpetual",
    colors: ["#818cf8", "#4f46e5", "#1e1b4b"],
    iconColor: "#eef2ff",
    iconSvg: `
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>
      <ellipse cx="12" cy="12" rx="8.5" ry="3.8" transform="rotate(-28 12 12)"/>
      <ellipse cx="12" cy="12" rx="8.5" ry="3.8" transform="rotate(28 12 12)"/>
    `
  },
  {
    id: "pendulum-wave",
    title: "Pendulum Wave",
    url: "https://bbckarawang.github.io/virsagi/relax/perpetual/pendulum_wave.html",
    category: "perpetual",
    colors: ["#2dd4bf", "#0f766e", "#134e4a"],
    iconColor: "#f0fdfa",
    iconSvg: `
      <path d="M4.5 5.5h15"/>
      <path d="M6.5 5.5v4.5M10.2 5.5v8M13.8 5.5v6M17.5 5.5v10.5"/>
      <circle cx="6.5" cy="11.5" r="1.3"/>
      <circle cx="10.2" cy="15" r="1.3"/>
      <circle cx="13.8" cy="13" r="1.3"/>
      <circle cx="17.5" cy="17.5" r="1.3"/>
    `
  },
  {
    id: "roda-bhaskara",
    title: "Roda Bhaskara",
    url: "https://bbckarawang.github.io/virsagi/relax/perpetual/roda_bhaskara.html",
    category: "perpetual",
    colors: ["#f59e0b", "#d97706", "#451a03"],
    iconColor: "#fffbeb",
    iconSvg: `
      <circle cx="12" cy="12" r="7.5"/>
      <circle cx="12" cy="12" r="2"/>
      <path d="M12 4.5v5.5M12 14v5.5M4.5 12h5.5M14 12h5.5"/>
      <path d="M6.7 6.7l3.8 3.8M13.5 13.5l3.8 3.8"/>
    `
  },
  {
    id: "rolling-ball-sculpture",
    title: "Rolling Ball Sculpture",
    url: "https://bbckarawang.github.io/virsagi/relax/perpetual/rolling_ball_sculpture.html",
    category: "perpetual",
    colors: ["#c084fc", "#7e22ce", "#3b0764"],
    iconColor: "#faf5ff",
    iconSvg: `
      <path d="M4.5 8.5c3 0 4 4 7.5 4s4.5-4 7.5-4"/>
      <path d="M4.5 16c3.5 0 4.5-3.5 8-3.5s4 3.5 7 3.5"/>
      <circle cx="8.2" cy="7.2" r="1.4" fill="currentColor" stroke="none"/>
      <circle cx="16.2" cy="14.2" r="1.4" fill="currentColor" stroke="none"/>
    `
  }
];
