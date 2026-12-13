WORLD_MAPS.danau_koi = {
  name: "Danau Ikan Koi",
  bgColor: "#14532d",
  spawn: { x: 68, y: 258 },
  zones: [
    {
      x: 18, y: 170, width: 82, height: 42,
      color: "#38bdf8",
      label: "🚆 Stasiun",
      actionType: "open_travel"
    },
    {
      x: 78, y: 224, width: 64, height: 68,
      color: "#facc15",
      label: "🍚 Tabur Pelet",
      actionType: "feed_koi"
    }
  ],
  onRender: (ctx, w, h, time) => {
    if (typeof renderKoiPondMap === "function") {
      renderKoiPondMap(ctx, w, h, time);
    }
  }
};
