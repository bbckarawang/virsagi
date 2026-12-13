WORLD_MAPS["stasiun"] = {
  name: "Stasiun Pusat VirSagi",
  bgColor: "#1e2436",
  spawn: { x: 160, y: 260 },
  zones: [
    {
      id: "tiket_kereta",
      label: "🚆 Naik Kereta Wisata",
      x: 110, y: 70, width: 140, height: 65,
      color: "#3b82f6",
      actionType: "open_travel"
    },
    {
      id: "bangku_tunggu",
      label: "🪑 Duduk Berdua",
      x: 40, y: 330, width: 110, height: 50,
      color: "#8b5cf6",
      actionType: "sit",
      message: "Menunggu kereta sambil pegangan tangan ✨"
    }
  ],
  onRender: function(ctx, w, h, time) {
    // Gambar rel kereta di bagian atas
    ctx.fillStyle = "#111522";
    ctx.fillRect(0, 20, w, 45);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 32); ctx.lineTo(w, 32);
    ctx.moveTo(0, 52); ctx.lineTo(w, 52);
    ctx.stroke();
  }
};
