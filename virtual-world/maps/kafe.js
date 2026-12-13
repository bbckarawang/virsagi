WORLD_MAPS["kafe"] = {
  name: "Kafe Senja Bogor",
  bgColor: "#261915",
  bgImage: "assets/kafe.jpg", // Otomatis menampilkan ilustrasi top-down kafe tepi sungai!
  spawn: { x: 165, y: 390 },
  zones: [
    {
      id: "meja_kopi",
      label: "🍰 Kopi & Kue Berdua",
      x: 42, y: 65, width: 130, height: 65,
      color: "#f59e0b",
      actionType: "eat",
      message: "Nyam! Matcha & Cheesecake berdua di meja kafe 😋"
    },
    {
      id: "teras_sungai",
      label: "🌊 Santai di Teras Sungai",
      x: 225, y: 165, width: 110, height: 75,
      color: "#38bdf8",
      actionType: "sit",
      message: "Duduk santai dengar suara aliran sungai ✨"
    },
    {
      id: "pintu_pulang",
      label: "🚉 Naik Kereta / Pindah",
      x: 95, y: 445, width: 160, height: 42,
      color: "#3b82f6",
      actionType: "open_travel"
    }
  ],
  onRender: function(ctx, w, h, time) {
    // Cadangan jika gambar assets/kafe.jpg belum diunggah
    ctx.strokeStyle = "rgba(255, 200, 150, 0.06)";
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 30) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  }
};
