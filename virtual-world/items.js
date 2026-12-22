// ==========================================
// KATALOG MAKANAN, MINUMAN & PAKAIAN BARU
// ==========================================
const FOOD_DRINK_ITEMS = [
  // Makanan Favorit Irfan & Desy
  { id: "oreo", name: "Oreo", icon: "🍪", type: "food", msg: "Ngemil Oreo manis berdua! 🍪✨" },
  { id: "yupi", name: "Permen Yupi", icon: "🍬", type: "food", msg: "Makan permen Yupi kenyal-kenyal 🍬😋" },
  { id: "martabak", name: "Martabak Cokelat Keju", icon: "🥞", type: "food", msg: "Ngemil martabak hangat lumer! 🥞❤️" },
  { id: "nasgor", name: "Nasi Goreng Spesial", icon: "🍛", type: "food", msg: "Makan nasi goreng hangat berdua 🍛🔥" },
  { id: "cilok", name: "Cilok Bumbu Kacang", icon: "🍢", type: "food", msg: "Jajan cilok pinggir jalan nih! 🍢😋" },
  { id: "cimol", name: "Cimol Pedas Gurih", icon: "🥡", type: "food", msg: "Ngemil cimol hangat bareng-bareng 🥡✨" },
  { id: "gorengan", name: "Tahu Bulat & Gorengan", icon: "🥟", type: "food", msg: "Gorengan hangat memang paling pas! 🥟" },
  { id: "jagung", name: "Jagung Bakar Manis", icon: "🌽", type: "food", msg: "Makan jagung bakar hangat 🌽🔥" },

  // Minuman Favorit Irfan & Desy
  { id: "matcha", name: "Es Matcha Latte", icon: "🍵", type: "drink", msg: "Minum Es Matcha segar berdua 🍵💚" },
  { id: "coklat", name: "Es Cokelat Kental", icon: "🍫", type: "drink", msg: "Manisnya Es Cokelat kayak kamu 🍫✨" },
  { id: "esteh", name: "Es Teh Manis Jumbo", icon: "🧋", type: "drink", msg: "Segernya Es Teh Manis dingin! 🧋🧊" },
  { id: "cendol", name: "Es Cendol Dawet", icon: "🍧", type: "drink", msg: "Minum Es Cendol gula aren segar 🍧🌴" },
  { id: "air", name: "Air Mineral Dingin", icon: "💧", type: "drink", msg: "Jangan lupa minum air putih biar sehat 💧😊" },
  { id: "kopisusu", name: "Es Kopi Susu Gula Aren", icon: "☕", type: "drink", msg: "Ngopi santai berdua ☕✨" }
];

const EXTRA_WARDROBE = {
  outfitStyles: [
    { id: "casual", label: "👕 Kaos Santai" },
    { id: "hoodie", label: "🧥 Hoodie Hangat" },
    { id: "denim", label: "🧥 Jaket Denim" },
    { id: "sweater", label: "🧶 Sweater Rajut" },
    { id: "shirt", label: "👔 Kemeja Rapi" }
  ],
  extraShirts: ["#f8fafc", "#f59e0b", "#14b8a6", "#f43f5e", "#8b5cf6"],
  extraAccessories: [
    { id: "cat_ears", label: "🐱 Bando Kucing" },
    { id: "sunglasses", label: "🕶️ Kacamata Hitam" },
    { id: "flower_crown", label: "🌸 Mahkota Bunga" },
    { id: "headset", label: "🎧 Headset" }
  ]
};
// Tambahan katalog masakan untuk VirSagiLand Cooking Suite
window.COOKING_INGREDIENTS = {
  nasi:     { id: "nasi",     name: "Nasi",      icon: "🍚" },
  telur:    { id: "telur",    name: "Telur",     icon: "🥚" },
  kecap:    { id: "kecap",    name: "Kecap",     icon: "🫙" },
  tepung:   { id: "tepung",   name: "Tepung",    icon: "🌾" },
  cokelat:  { id: "cokelat",  name: "Cokelat",   icon: "🍫" },
  teh:      { id: "teh",      name: "Teh",       icon: "🫖" },
  es:       { id: "es",       name: "Es Batu",   icon: "🧊" },
  gula:     { id: "gula",     name: "Gula",      icon: "🍬" },
  matcha:   { id: "matcha",   name: "Matcha",    icon: "🍵" },
  susu:     { id: "susu",     name: "Susu",      icon: "🥛" },
  cendol:   { id: "cendol",   name: "Cendol",    icon: "🟢" },
  ikan:     { id: "ikan",     name: "Ikan",      icon: "🐟" },
  oreo:     { id: "oreo",     name: "Oreo",      icon: "🍪" }
};

window.COOKED_ITEMS = {
  es_teh:        { id: "es_teh",        name: "Es Teh Manis",      icon: "🧋", price: 15, mood: 10, combo: ["teh", "es", "gula"], canPlaceOnTable: true },
  nasi_goreng:   { id: "nasi_goreng",   name: "Nasi Goreng",       icon: "🍳", price: 25, mood: 18, combo: ["nasi", "telur", "kecap"], canPlaceOnTable: true },
  martabak_cok:  { id: "martabak_cok",  name: "Martabak Cokelat",  icon: "🥞", price: 30, mood: 22, combo: ["tepung", "telur", "cokelat"], canPlaceOnTable: true },
  matcha_latte:  { id: "matcha_latte",  name: "Matcha Latte",      icon: "🍵", price: 28, mood: 20, combo: ["matcha", "susu", "es"], canPlaceOnTable: true },
  es_cendol:     { id: "es_cendol",     name: "Es Cendol",         icon: "🥤", price: 22, mood: 16, combo: ["cendol", "susu", "gula"], canPlaceOnTable: true },
  es_cokelat:    { id: "es_cokelat",    name: "Es Cokelat Oreo",   icon: "🍫", price: 26, mood: 20, combo: ["cokelat", "susu", "oreo"], canPlaceOnTable: true },
  bento_special: { id: "bento_special", name: "Bento Piknik",      icon: "🍱", price: 35, mood: 25, combo: [], canPlaceOnTable: true },
  cupcake_ultah: { id: "cupcake_ultah", name: "Cupcake Spesial",   icon: "🧁", price: 32, mood: 24, combo: [], canPlaceOnTable: true },
  sate_bbq:      { id: "sate_bbq",      name: "Sate BBQ Pantai",   icon: "🍢", price: 28, mood: 18, combo: [], canPlaceOnTable: true },
  snack_kucing:  { id: "snack_kucing",  name: "Camilan Ikan",      icon: "🐟", price: 20, mood: 25, combo: ["ikan", "tepung"], canPlaceOnTable: false }
};
