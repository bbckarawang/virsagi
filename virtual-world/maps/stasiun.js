WORLD_MAPS["stasiun"] = {
  name: "Stasiun Pusat",
  bgColor: "#1a2033",
  bgImage: "assets/stasiun.jpg",
  spawn: { x: 180, y: 315 },
  zones: [
    {
      id: "tiket_kereta",
      label: "🚆 Naik Kereta Wisata",
      x: 110, y: 120, width: 140, height: 60,
      color: "#3b82f6",
      actionType: "open_travel"
    },
    {
      id: "bangku_tunggu",
      label: "🪑 Duduk di Peron",
      x: 45, y: 215, width: 110, height: 48,
      color: "#8b5cf6",
      actionType: "sit",
      message: "Menunggu kereta sambil pegangan tangan ✨"
    }
  ]
};
