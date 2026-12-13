WORLD_MAPS["kafe"] = {
  name: "Kafe Senja Bogor",
  bgColor: "#2b1d16",
  bgImage: "assets/kafe.jpg",
  spawn: { x: 185, y: 395 },
  zones: [
    {
      id: "meja_kafe",
      label: "☕ Ngopi Berdua",
      x: 55, y: 115, width: 125, height: 60,
      color: "#f59e0b",
      actionType: "eat",
      message: "Menikmati kopi hangat berdua di Kafe Senja ☕✨"
    },
    {
      id: "balkon_sungai",
      label: "🌿 Santai Tepi Sungai",
      x: 235, y: 210, width: 100, height: 65,
      color: "#10b981",
      actionType: "sit",
      message: "Dengerin suara gemericik sungai berdua 🌿💧"
    },
    {
      id: "transport_kafe",
      label: "🚆 Naik Kereta",
      x: 115, y: 455, width: 130, height: 42,
      color: "#3b82f6",
      actionType: "open_travel"
    }
  ]
};
