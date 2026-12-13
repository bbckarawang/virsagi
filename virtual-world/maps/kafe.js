WORLD_MAPS["kafe"] = {
  name: "Kafe Senja Bogor",
  bgColor: "#2b1d19",
  spawn: { x: 180, y: 320 },
  zones: [
    {
      id: "meja_kopi",
      label: "🍰 Makan Kue & Kopi",
      x: 120, y: 150, width: 120, height: 75,
      color: "#d97706",
      actionType: "eat",
      message: "Nyam! Matcha & Cheesecake berdua 😋"
    },
    {
      id: "pintu_pulang",
      label: "🚉 Kembali ke Stasiun",
      x: 120, y: 380, width: 120, height: 45,
      color: "#3b82f6",
      actionType: "open_travel"
    }
  ],
  onRender: function(ctx, w, h, time) {
    // Dekorasi lantai kayu hangat
    ctx.strokeStyle = "rgba(255, 200, 150, 0.06)";
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 30) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  }
};
