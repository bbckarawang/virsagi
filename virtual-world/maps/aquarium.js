WORLD_MAPS["aquarium"] = {
  name: "Sea World Aquarium",
  bgColor: "#082032",
  bgImage: "assets/aquarium.jpg",
  spawn: { x: 180, y: 390 },
  zones: [
    {
      id: "terowongan_kaca",
      label: "🦈 Foto di Terowongan Hiu",
      x: 110, y: 95, width: 145, height: 65,
      color: "#06b6d4",
      actionType: "idle",
      message: "Berfoto di bawah terowongan hiu & ikan pari! 📸🦈"
    },
    {
      id: "bangku_ubur",
      label: "🪼 Lihat Ubur-Ubur",
      x: 65, y: 330, width: 120, height: 50,
      color: "#818cf8",
      actionType: "sit",
      message: "Tenang banget lihat cahaya ubur-ubur ✨"
    },
    {
      id: "transport_aqua",
      label: "🚆 Naik Kereta",
      x: 115, y: 455, width: 130, height: 42,
      color: "#3b82f6",
      actionType: "open_travel"
    }
  ]
};
