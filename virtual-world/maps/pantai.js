WORLD_MAPS["pantai"] = {
  name: "Pantai Sunset",
  bgColor: "#c2410c",
  bgImage: "assets/pantai.jpg",
  spawn: { x: 180, y: 380 },
  zones: [
    {
      id: "tikar_sunset",
      label: "🌅 Piknik di Pantai",
      x: 55, y: 225, width: 130, height: 65,
      color: "#fbbf24",
      actionType: "sit",
      message: "Menikmati suasana pantai di atas tikar piknik 🌅✨"
    },
    {
      id: "api_pantai",
      label: "🔥 Hangatkan Diri",
      x: 205, y: 185, width: 115, height: 55,
      color: "#f43f5e",
      actionType: "sit",
      message: "Duduk di tepi api unggun pantai ❤️"
    },
    {
      id: "transport_pantai",
      label: "🚆 Naik Kereta",
      x: 115, y: 450, width: 130, height: 42,
      color: "#3b82f6",
      actionType: "open_travel"
    }
  ]
};
