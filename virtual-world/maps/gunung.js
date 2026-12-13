WORLD_MAPS["gunung"] = {
  name: "Puncak Gunung & Sawah",
  bgColor: "#14532d",
  bgImage: "assets/gunung.jpg",
  spawn: { x: 180, y: 410 },
  zones: [
    {
      id: "api_unggun",
      label: "🔥 Api Unggun & Gitar",
      x: 65, y: 285, width: 135, height: 60,
      color: "#f97316",
      actionType: "sit",
      message: "Duduk hangat di depan api unggun menghadap sawah terasering 🔥✨"
    },
    {
      id: "gubuk_sawah",
      label: "🏡 Santai di Saung Kayu",
      x: 195, y: 210, width: 125, height: 60,
      color: "#84cc16",
      actionType: "sit",
      message: "Angin sepoi-sepoi di saung kayu tepi sawah 🌾🍃"
    },
    {
      id: "transport_gunung",
      label: "🚆 Naik Kereta",
      x: 115, y: 455, width: 130, height: 42,
      color: "#3b82f6",
      actionType: "open_travel"
    }
  ]
};
