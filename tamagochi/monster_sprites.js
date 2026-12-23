/**
 * VirSagi Monster Lab — monster_sprites.js
 * Mesin Ilustrasi Vektor HTML5 Canvas (Halus, High-DPI, Modular)
 */

window.MonsterRenderer = {
  /**
   * Gambar latar habitat kosmik penuh (full-bleed)
   */
  drawHabitat(ctx, w, h, palette, timeSec, layer = 'habitat') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, palette.bgTop);
    grad.addColorStop(1, palette.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Bintang latar berkelip lembut
    const starCount = layer === 'orbit' ? 52 : 34;
    for (let i = 0; i < starCount; i++) {
      const sx = ((i * 197.3) % 1000) / 1000 * w;
      const sy = ((i * 353.7) % 1000) / 1000 * (layer === 'orbit' ? h : h * 0.72);
      const r = 1 + (i % 3) * 0.75;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * (0.8 + (i % 5) * 0.25) + i));
      ctx.globalAlpha = twinkle * 0.85;
      ctx.fillStyle = i % 7 === 0 ? palette.accent : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Cahaya nebula lembut di belakang monster
    const cx = w * 0.5;
    const cy = h * (layer === 'cell' ? 0.44 : 0.48);
    const neb = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(w, h) * 0.46);
    neb.addColorStop(0, palette.glow);
    neb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, w, h);

    if (layer === 'habitat') {
      // Bukit habitat melengkung di bawah
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.ellipse(w * 0.2, h * 0.84, w * 0.58, h * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(w * 0.55, h * 0.87, w * 0.72, h * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pijakan bercahaya tipis tepat di bawah monster
      const floorY = cy + Math.min(w, h) * 0.21;
      const shd = ctx.createRadialGradient(cx, floorY, 6, cx, floorY, 72);
      shd.addColorStop(0, 'rgba(0,0,0,0.42)');
      shd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shd;
      ctx.beginPath();
      ctx.ellipse(cx, floorY, 72, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (layer === 'cell') {
      // Cincin radar bio/energi untuk Layer Inti (Cell)
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.5;
      for (let k = 1; k <= 3; k++) {
        ctx.beginPath();
        ctx.arc(cx, cy, k * Math.min(w, h) * 0.12 + Math.sin(timeSec + k) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  },

  /**
   * Fungsi utama menggambar monster pada posisi (cx, cy)
   */
  drawMonster(ctx, monster, cx, cy, baseSize, timeSec, mood = 'normal') {
    if (!monster) return;
    const stage = Number(monster.stage) || 0;
    const subTier = Number(monster.sub_tier) || 0;
    const traits = this._getTraits(monster);
    const pal = traits.palette;
    const stageInfo = window.MonsterGenes.getStageInfo(stage);

    const breathe = Math.sin(timeSec * (mood === 'excited' ? 5.2 : 2.3));
    const bobY = mood === 'pod' ? Math.sin(timeSec * 1.4) * 5 : breathe * 5;
    const squashX = 1 + breathe * 0.025;
    const squashY = 1 - breathe * 0.025;
    const size = baseSize * stageInfo.scale;

    ctx.save();
    ctx.translate(cx, cy + bobY);

    // Aura evolusi mingguan (muncul mulai sub_tier 2 ke atas)
    if (stage >= 1 && subTier >= 2) {
      this._drawWeeklyAura(ctx, size, pal, traits.accessory, subTier, timeSec);
    }

    ctx.scale(squashX, squashY);

    if (stage === 0) {
      this._drawEgg(ctx, size, pal, timeSec, mood);
    } else {
      // 1. Ekor (di belakang tubuh)
      if (stage >= 2 && traits.tail !== 'none') {
        this._drawTail(ctx, traits.tail, size, pal, timeSec);
      }

      // 2. Sayap (untuk stage 4–5 atau accessory wings)
      if ((stage >= 4 && traits.accessory === 'wings') || stage === 5) {
        this._drawWings(ctx, size, pal, timeSec, stage === 5);
      }

      // 3. Telinga / Tanduk (mulai stage 2+)
      if (stage >= 2 && traits.ears !== 'none') {
        this._drawEars(ctx, traits.ears, size, pal);
      } else if (stage === 1) {
        this._drawSprout(ctx, size, pal, timeSec);
      }

      // 4. Tubuh utama
      this._drawBody(ctx, traits.body, size, pal);

      // 5. Kaki kecil (mulai stage 2+)
      if (stage >= 2) {
        this._drawFeet(ctx, size, pal);
      }

      // 6. Tanda/Pipi (blush/markings)
      this._drawMarking(ctx, traits.marking, size, pal);

      // 7. Wajah (Mata & Mulut)
      const blink = Math.sin(timeSec * 0.9 + 1.5) > 0.975 && mood !== 'sleepy' && mood !== 'pod';
      this._drawFace(ctx, traits.eyes, size, pal, blink ? 'sleepy' : mood);

      // 8. Mahkota / Halo (evolusi lanjut)
      if (stage >= 3 && (traits.accessory === 'halo' || traits.accessory === 'crown' || stage >= 5)) {
        this._drawHeadpiece(ctx, stage >= 5 ? 'crown' : traits.accessory, size, pal, timeSec);
      }
    }

    ctx.restore();
  },

  /**
   * Gambar kapsul stasis (Stasis Pod) untuk Layer Orbit / Koleksi
   */
  drawStasisPod(ctx, monster, cx, cy, radius, timeSec) {
    const traits = this._getTraits(monster);
    const pal = traits.palette;

    ctx.save();
    // Pendaran luar pod
    const glow = ctx.createRadialGradient(cx, cy, radius * 0.6, cx, cy, radius * 1.25);
    glow.addColorStop(0, pal.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Isi monster (tidur di dalam pod)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.92, 0, Math.PI * 2);
    ctx.clip();
    this.drawMonster(ctx, monster, cx, cy + radius * 0.08, radius * 0.68, timeSec, 'pod');
    ctx.restore();

    // Lapisan kaca kapsul
    const glass = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, radius * 0.1, cx, cy, radius);
    glass.addColorStop(0, 'rgba(255,255,255,0.34)');
    glass.addColorStop(0.65, 'rgba(255,255,255,0.06)');
    glass.addColorStop(1, 'rgba(255,255,255,0.22)');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Kilau kaca
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.78, Math.PI * 1.15, Math.PI * 1.48);
    ctx.stroke();

    ctx.restore();
  },

  /**
   * Gambar partikel interaksi (hati, bintang, gelembung)
   */
  drawParticles(ctx, particles) {
    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.scale(p.scale, p.scale);
      ctx.fillStyle = p.color;

      if (p.type === 'heart') {
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.bezierCurveTo(-10, -4, -10, -14, 0, -8);
        ctx.bezierCurveTo(10, -14, 10, -4, 0, 4);
        ctx.fill();
      } else if (p.type === 'star') {
        this._starPath(ctx, 0, 0, 5, 9, 4);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  },

  /* ==================== HELPER INTERNAL ==================== */

  _getTraits(monster) {
    try {
      if (monster.appearance_json) {
        const parsed = typeof monster.appearance_json === 'string'
          ? JSON.parse(monster.appearance_json)
          : monster.appearance_json;
        if (parsed && parsed.palette) return parsed;
      }
    } catch (_) {}
    return window.MonsterGenes.resolveTraits(monster.gene_seed, monster.element);
  },

  _drawEgg(ctx, size, pal, timeSec, mood) {
    const wobble = Math.sin(timeSec * (mood === 'excited' ? 12 : 2.8)) * (mood === 'excited' ? 0.14 : 0.04);
    ctx.save();
    ctx.rotate(wobble);

    // Bayangan glow
    const eggGrad = ctx.createRadialGradient(-size * 0.2, -size * 0.3, size * 0.08, 0, 0, size * 0.9);
    eggGrad.addColorStop(0, pal.secondary);
    eggGrad.addColorStop(0.55, pal.primary);
    eggGrad.addColorStop(1, pal.dark);

    ctx.fillStyle = eggGrad;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.85);
    ctx.bezierCurveTo(size * 0.62, -size * 0.78, size * 0.78, size * 0.25, size * 0.56, size * 0.64);
    ctx.bezierCurveTo(size * 0.34, size * 0.9, -size * 0.34, size * 0.9, -size * 0.56, size * 0.64);
    ctx.bezierCurveTo(-size * 0.78, size * 0.25, -size * 0.62, -size * 0.78, 0, -size * 0.85);
    ctx.closePath();
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.stroke();

    // Pola bintang/kosmik di cangkang
    ctx.fillStyle = pal.accent;
    this._starPath(ctx, -size * 0.22, -size * 0.08, 5, size * 0.15, size * 0.07);
    ctx.fill();

    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(size * 0.26, size * 0.22, size * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Kilau atas
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.22, -size * 0.44, size * 0.14, size * 0.22, -0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  },

  _drawBody(ctx, bodyType, size, pal) {
    const grad = ctx.createRadialGradient(-size * 0.25, -size * 0.32, size * 0.1, 0, 0, size * 0.95);
    grad.addColorStop(0, pal.secondary);
    grad.addColorStop(0.6, pal.primary);
    grad.addColorStop(1, pal.dark);

    ctx.fillStyle = grad;
    ctx.beginPath();

    if (bodyType === 'pear') {
      ctx.moveTo(0, -size * 0.76);
      ctx.bezierCurveTo(size * 0.55, -size * 0.72, size * 0.85, size * 0.1, size * 0.68, size * 0.55);
      ctx.bezierCurveTo(size * 0.45, size * 0.85, -size * 0.45, size * 0.85, -size * 0.68, size * 0.55);
      ctx.bezierCurveTo(-size * 0.85, size * 0.1, -size * 0.55, -size * 0.72, 0, -size * 0.76);
    } else if (bodyType === 'cloudlet') {
      const bumps = 8;
      for (let i = 0; i < bumps; i++) {
        const ang = (i / bumps) * Math.PI * 2;
        const bx = Math.cos(ang) * size * 0.5;
        const by = Math.sin(ang) * size * 0.42;
        ctx.moveTo(bx + size * 0.34, by);
        ctx.arc(bx, by, size * 0.34, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.56, size * 0.48, 0, 0, Math.PI * 2);
    } else if (bodyType === 'fluffy') {
      ctx.ellipse(0, 0, size * 0.74, size * 0.62, 0, 0, Math.PI * 2);
    } else if (bodyType === 'bean') {
      ctx.ellipse(0, 0, size * 0.64, size * 0.72, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(0, 0, size * 0.68, 0, Math.PI * 2);
    }

    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.stroke();

    // Perut terang lembut
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.24, size * 0.4, size * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  },

  _drawSprout(ctx, size, pal, timeSec) {
    const sway = Math.sin(timeSec * 3.2) * 0.1;
    ctx.save();
    ctx.translate(0, -size * 0.66);
    ctx.rotate(sway);
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.ellipse(-size * 0.14, -size * 0.12, size * 0.16, size * 0.08, -0.5, 0, Math.PI * 2);
    ctx.ellipse(size * 0.14, -size * 0.12, size * 0.16, size * 0.08, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  _drawEars(ctx, type, size, pal) {
    ctx.fillStyle = pal.primary;
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;

    if (type === 'cat') {
      [-1, 1].forEach(dir => {
        ctx.beginPath();
        ctx.moveTo(dir * size * 0.22, -size * 0.52);
        ctx.lineTo(dir * size * 0.56, -size * 0.96);
        ctx.lineTo(dir * size * 0.62, -size * 0.36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (type === 'bunny') {
      [-1, 1].forEach(dir => {
        ctx.beginPath();
        ctx.ellipse(dir * size * 0.3, -size * 0.88, size * 0.18, size * 0.42, dir * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (type === 'horn') {
      ctx.fillStyle = pal.accent;
      [-1, 1].forEach(dir => {
        ctx.beginPath();
        ctx.moveTo(dir * size * 0.2, -size * 0.56);
        ctx.quadraticCurveTo(dir * size * 0.55, -size * 1.0, dir * size * 0.32, -size * 1.05);
        ctx.quadraticCurveTo(dir * size * 0.3, -size * 0.8, dir * size * 0.44, -size * 0.5);
        ctx.closePath();
        ctx.fill();
      });
    } else if (type === 'fin' || type === 'leaf') {
      ctx.fillStyle = pal.accent;
      [-1, 1].forEach(dir => {
        ctx.beginPath();
        ctx.ellipse(dir * size * 0.68, -size * 0.2, size * 0.26, size * 0.12, dir * -0.45, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  },

  _drawTail(ctx, type, size, pal, timeSec) {
    const wag = Math.sin(timeSec * 3.8) * 0.16;
    ctx.save();
    ctx.translate(size * 0.45, size * 0.28);
    ctx.rotate(wag);
    ctx.fillStyle = type === 'comet' ? pal.accent : pal.primary;

    if (type === 'puff') {
      ctx.beginPath();
      ctx.arc(size * 0.24, 0, size * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'comet') {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(size * 0.45, -size * 0.35, size * 0.72, -size * 0.1);
      ctx.quadraticCurveTo(size * 0.4, size * 0.15, 0, size * 0.14);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(size * 0.3, -size * 0.08, size * 0.32, size * 0.15, -0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  _drawWings(ctx, size, pal, timeSec, isUltimate) {
    const flap = Math.sin(timeSec * (isUltimate ? 4.5 : 3.2)) * 0.18;
    [-1, 1].forEach(dir => {
      ctx.save();
      ctx.translate(dir * size * 0.56, -size * 0.12);
      ctx.rotate(dir * (-0.35 + flap));
      ctx.fillStyle = isUltimate ? pal.accent : pal.secondary;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * size * 0.65, -size * 0.55, dir * size * 0.75, size * 0.08);
      ctx.quadraticCurveTo(dir * size * 0.38, size * 0.28, 0, size * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  },

  _drawFeet(ctx, size, pal) {
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(-size * 0.26, size * 0.62, size * 0.16, size * 0.1, 0, 0, Math.PI * 2);
    ctx.ellipse(size * 0.26, size * 0.62, size * 0.16, size * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  },

  _drawMarking(ctx, marking, size, pal) {
    if (marking === 'blush' || marking === 'freckles') {
      ctx.fillStyle = 'rgba(255, 130, 160, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-size * 0.34, size * 0.08, size * 0.12, size * 0.07, 0, 0, Math.PI * 2);
      ctx.ellipse(size * 0.34, size * 0.08, size * 0.12, size * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (marking === 'star') {
      ctx.fillStyle = pal.accent;
      this._starPath(ctx, 0, -size * 0.36, 5, size * 0.11, size * 0.05);
      ctx.fill();
    } else if (marking === 'moon') {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(0, -size * 0.36, size * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.primary;
      ctx.beginPath();
      ctx.arc(size * 0.04, -size * 0.39, size * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  _drawFace(ctx, eyeType, size, pal, mood) {
    const ex = size * 0.24;
    const ey = -size * 0.08;

    ctx.strokeStyle = pal.dark;
    ctx.fillStyle = pal.dark;
    ctx.lineWidth = Math.max(2.2, size * 0.05);
    ctx.lineCap = 'round';

    if (mood === 'sleepy' || mood === 'pod') {
      [-1, 1].forEach(dir => {
        ctx.beginPath();
        ctx.arc(dir * ex, ey + 2, size * 0.09, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      });
    } else if (mood === 'happy' || mood === 'excited' || eyeType === 'happy') {
      [-1, 1].forEach(dir => {
        ctx.beginPath();
        ctx.arc(dir * ex, ey + 4, size * 0.09, 1.15 * Math.PI, 1.85 * Math.PI);
        ctx.stroke();
      });
    } else {
      [-1, 1].forEach(dir => {
        ctx.beginPath();
        ctx.arc(dir * ex, ey, size * 0.1, 0, Math.PI * 2);
        ctx.fill();

        // Kilau mata
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(dir * ex - size * 0.03, ey - size * 0.035, size * 0.038, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.dark;
      });
    }

    // Mulut
    ctx.beginPath();
    if (mood === 'hungry') {
      ctx.arc(0, size * 0.14, size * 0.06, 0, Math.PI * 2);
      ctx.fill();
    } else if (mood === 'pod' || mood === 'sleepy') {
      ctx.moveTo(-size * 0.05, size * 0.12);
      ctx.lineTo(size * 0.05, size * 0.12);
      ctx.stroke();
    } else {
      ctx.arc(0, size * 0.08, size * 0.09, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
  },

  _drawHeadpiece(ctx, type, size, pal, timeSec) {
    const floatY = -size * 0.94 + Math.sin(timeSec * 3) * 3;
    ctx.save();
    ctx.strokeStyle = pal.accent;
    ctx.fillStyle = pal.accent;
    ctx.lineWidth = 3;

    if (type === 'halo') {
      ctx.beginPath();
      ctx.ellipse(0, floatY, size * 0.34, size * 0.1, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-size * 0.26, floatY + size * 0.14);
      ctx.lineTo(-size * 0.3, floatY - size * 0.08);
      ctx.lineTo(-size * 0.1, floatY + size * 0.04);
      ctx.lineTo(0, floatY - size * 0.16);
      ctx.lineTo(size * 0.1, floatY + size * 0.04);
      ctx.lineTo(size * 0.3, floatY - size * 0.08);
      ctx.lineTo(size * 0.26, floatY + size * 0.14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },

  _drawWeeklyAura(ctx, size, pal, accessory, subTier, timeSec) {
    // Cincin orbit tipis yang makin kaya tiap minggu
    ctx.save();
    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = 0.26 + Math.min(0.35, subTier * 0.03);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, size * 0.1, size * 1.08, size * 0.36, Math.sin(timeSec * 0.6) * 0.08, 0, Math.PI * 2);
    ctx.stroke();

    // Satelit bintang mini mengelilingi monster (maks 4 satelit)
    const count = Math.min(4, Math.floor(subTier / 3) + 1);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = pal.accent;
    for (let i = 0; i < count; i++) {
      const ang = timeSec * 0.9 + (i * Math.PI * 2) / count;
      const sx = Math.cos(ang) * size * 1.08;
      const sy = size * 0.1 + Math.sin(ang) * size * 0.36;
      this._starPath(ctx, sx, sy, 5, 7, 3);
      ctx.fill();
    }
    ctx.restore();
  },

  _starPath(ctx, cx, cy, spikes, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerR);
    ctx.closePath();
  }
};
