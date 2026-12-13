WORLD_MAPS["dufan"] = {
  name: "Wahana Dufan",
  bgColor: "#1e1b4b",
  bgImage: "assets/dufan.jpg",
  spawn: { x: 180, y: 350 },
  zones: [
    {
      id: "bianglala",
      label: "🎡 Naik Bianglala Berdua",
      x: 105, y: 120, width: 150, height: 65,
      color: "#f43f5e",
      actionType: "ride",
      message: "Naik bianglala raksasa berdua! Pemandangannya indah banget 🎡✨"
    },
    {
      id: "arumanis",
      label: "🍿 Beli Popcorn & Gulali",
      x: 90, y: 280, width: 140, height: 50,
      color: "#ec4899",
      actionType: "eat",
      message: "Jajan popcorn & gulali manis berdua di Dufan 🍭😋"
    },
    {
      id: "transport_dufan",
      label: "🚆 Naik Kereta",
      x: 115, y: 455, width: 130, height: 42,
      color: "#3b82f6",
      actionType: "open_travel"
    }
  ]
};
