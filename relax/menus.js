// relax/menus.js
// Tambah menu baru cukup tambahkan satu objek di dalam array SERENITY_MENUS.
// category: "alam" atau "festival"

window.SERENITY_CATEGORIES = [
  { id: "alam", label: "Alam & Tenang" },
  { id: "festival", label: "Festival Cahaya" }
];

window.SERENITY_MENUS = [
  // ========================
  // KATEGORI: ALAM & TENANG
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

  // =========================
  // KATEGORI: FESTIVAL CAHAYA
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
    url: "https://bbckarawang.github.io/virsagi/relax/chiang_mai.html",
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
    url: "https://bbckarawang.github.io/virsagi/relax/loy_krathong.html",
    category: "festival",
    colors: ["#f9a8d4", "#f472b6", "#831843"],
    iconColor: "#fdf2f8",
    iconSvg: `
      <path d="M12 5.5c1.1 1.3 1.7 2.4 1.7 3.3a1.7 1.7 0 0 1-3.4 0c0-.9.6-2 1.7-3.3z"/>
      <path d="M5.5 14c1.8-2.2 4.2-3 6.5-3s4.7.8 6.5 3c-1.5 1.8-3.8 2.8-6.5 2.8S7 15.8 5.5 14z"/>
      <path d="M4.5 19.2c1.8-.9 3.6-.9 5.4 0s3.6.9 5.4 0 2.7-.9 4.2-.2"/>
    `
  }
];
