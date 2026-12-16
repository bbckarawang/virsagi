window.SUP_GAMES['mario'] = (() => {
  const G = 520, T = 16;
  const STAGES = [
    {
      sky: '#5c94fc', gTop: '#00a800', gFill: '#c84c0c', gDark: '#7c2400',
      map: [
        '                                                                                     ',
        '                                                                                     ',
        '                                                                                     ',
        '                                                                                     ',
        '                                                                                     ',
        '                    ?   B?B                     C C C                                ',
        '                                               BBBBBBB           ?                   ',
        '                                                                                     ',
        '             ?               TU                                         F            ',
        '                     TU      LR          TU                   SS        F            ',
        '                     LR      LR          LR                  SSS        F            ',
        '                     LR      LR          LR                 SSSS        F            ',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG'
      ],
      enemies: [[17, 11], [31, 11], [47, 11], [56, 11]]
    },
    {
      sky: '#0c1024', gTop: '#3cbcfc', gFill: '#1c3c88', gDark: '#0c1c48',
      map: [
        '                                                                                           ',
        '                                                                                           ',
        '                                                                                           ',
        '                                                                                           ',
        '                                        C C C                                              ',
        '                   B?B                 BBBBBBB               ?                             ',
        '                                                                      C C                  ',
        '            ?               TU                       TU              BBBBB          F      ',
        '                    TU      LR                       LR                             F      ',
        '                    LR      LR        BBBB           LR             SSSS            F      ',
        '                    LR      LR                       LR            SSSSS            F      ',
        '                    LR      LR                       LR           SSSSSS            F      ',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG   GGGGGGGGGGGG   GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG'
      ],
      enemies: [[15, 11], [24, 11], [39, 11], [59, 11], [65, 11]]
    }
  ];

  let stg = 0, grid = [], enemies = [], pops = [], camX = 0;
  let m = { x: 32, y: 160, w: 12, h: 16, vx: 0, vy: 0, ground: false, coy: 0, dir: 1, anim: 0 };
  let score = 0, coins = 0, lives = 3, over = false, win = false, paused = false;

  const isSolid = (c) => 'GB?ELRTUS'.includes(c);
  const tileAt = (tx, ty) => (grid[ty] && grid[ty][tx]) ? grid[ty][tx] : ' ';

  function loadStage(i) {
    const s = STAGES[i % STAGES.length];
    grid = s.map.map(r => r.split(''));
    enemies = s.enemies.map(([ex, ey]) => ({ x: ex * T, y: ey * T, w: 14, h: 14, vx: -36, vy: 0, alive: true, anim: 0 }));
    pops = []; camX = 0;
    Object.assign(m, { x: 32, y: 160, vx: 0, vy: 0, ground: false, coy: 0, dir: 1, anim: 0 });
  }

  function reset() {
    stg = 0; score = 0; coins = 0; lives = 3; over = false; win = false; paused = false;
    loadStage(0);
  }

  function collide(r) {
    const l = Math.floor(r.x / T), ri = Math.floor((r.x + r.w - 0.1) / T);
    const t = Math.floor(r.y / T), b = Math.floor((r.y + r.h - 0.1) / T);
    for (let ty = t; ty <= b; ty++) {
      for (let tx = l; tx <= ri; tx++) {
        const ch = tileAt(tx, ty);
        if (isSolid(ch)) return { tx, ty, ch };
      }
    }
    return null;
  }

  function die(ctrl) {
    lives--;
    ctrl.beep(160, 0.3, 'sawtooth');
    if (lives <= 0) over = true;
    else loadStage(stg);
  }

  function update(dt, ctrl) {
    if (over || win) {
      if (ctrl.justPressed('START') || ctrl.justPressed('A')) { ctrl.beep(660, 0.08); reset(); }
      return;
    }
    if (ctrl.justPressed('START')) { paused = !paused; ctrl.beep(500, 0.05); return; }
    if (paused) return;

    const spd = ctrl.isPressed('B') ? 140 : 100;
    if (ctrl.isPressed('LEFT')) { m.vx = -spd; m.dir = -1; m.anim += dt * 14; }
    else if (ctrl.isPressed('RIGHT')) { m.vx = spd; m.dir = 1; m.anim += dt * 14; }
    else { m.vx = 0; m.anim = 0; }

    m.coy = m.ground ? 0.09 : Math.max(0, m.coy - dt);
    if ((ctrl.justPressed('A') || ctrl.justPressed('UP')) && m.coy > 0) {
      m.vy = -315; m.ground = false; m.coy = 0; ctrl.beep(540, 0.09);
    }
    if (!ctrl.isPressed('A') && !ctrl.isPressed('UP') && m.vy < -130) m.vy = -130;

    m.x = Math.max(camX, m.x + m.vx * dt);
    let hx = collide(m);
    if (hx) m.x = m.vx > 0 ? hx.tx * T - m.w : (hx.tx + 1) * T;

    m.vy += G * dt;
    m.y += m.vy * dt;
    m.ground = false;
    let hy = collide(m);
    if (hy) {
      if (m.vy > 0) { m.y = hy.ty * T - m.h; m.vy = 0; m.ground = true; }
      else if (m.vy < 0) {
        m.y = (hy.ty + 1) * T; m.vy = 0;
        if (hy.ch === '?') {
          grid[hy.ty][hy.tx] = 'E'; coins++; score += 100;
          pops.push({ x: hy.tx * T + 5, y: hy.ty * T - 10, vy: -150, life: 0.45 });
          ctrl.beep(960, 0.09);
        } else if (hy.ch === 'B') ctrl.beep(240, 0.05);
      }
    }

    if (m.y > 245) return die(ctrl);

    const cx = Math.floor((m.x + m.w / 2) / T), cy = Math.floor((m.y + m.h / 2) / T);
    const mid = tileAt(cx, cy);
    if (mid === 'C') { grid[cy][cx] = ' '; coins++; score += 50; ctrl.beep(920, 0.07); }
    else if (mid === 'F') {
      score += 500; ctrl.beep(880, 0.15); stg++;
      if (stg >= STAGES.length) win = true; else loadStage(stg);
      return;
    }

    for (let i = pops.length - 1; i >= 0; i--) {
      pops[i].y += pops[i].vy * dt; pops[i].vy += 420 * dt; pops[i].life -= dt;
      if (pops[i].life <= 0) pops.splice(i, 1);
    }

    for (const e of enemies) {
      if (!e.alive || Math.abs(e.x - m.x) > 300) continue;
      e.anim += dt * 8;
      e.x += e.vx * dt;
      if (collide(e) || e.x <= 0) { e.vx *= -1; e.x += e.vx * dt; }
      e.vy += G * dt; e.y += e.vy * dt;
      const ehy = collide(e);
      if (ehy && e.vy > 0) { e.y = ehy.ty * T - e.h; e.vy = 0; }

      if (m.x + 2 < e.x + e.w && m.x + m.w - 2 > e.x && m.y < e.y + e.h && m.y + m.h > e.y) {
        if (m.vy > 0 && m.y + m.h - e.y < 10) {
          e.alive = false; m.vy = -195; score += 100; ctrl.beep(680, 0.08);
        } else return die(ctrl);
      }
    }

    camX = Math.max(camX, Math.min(grid[0].length * T - 320, m.x - 110));
  }

  function render(ctx) {
    const th = STAGES[stg % STAGES.length];
    ctx.fillStyle = th.sky; ctx.fillRect(0, 0, 320, 240);

    for (let i = 0; i < 8; i++) {
      const hx = ((i * 220 - camX * 0.45) % 1600 + 1600) % 1600 - 60;
      ctx.fillStyle = stg % 2 === 0 ? '#009000' : '#16285c';
      ctx.beginPath(); ctx.moveTo(hx, 192); ctx.lineTo(hx + 35, 152); ctx.lineTo(hx + 70, 192); ctx.fill();

      const clx = ((i * 165 - camX * 0.3) % 1300 + 1300) % 1300 - 40;
      const cly = 34 + (i % 3) * 18;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(clx + 4, cly - 4, 18, 5); ctx.fillRect(clx, cly, 26, 7);
    }

    ctx.save();
    ctx.translate(-Math.floor(camX), 0);
    const sc = Math.max(0, Math.floor(camX / T)), ec = Math.min(grid[0].length - 1, sc + 22);

    for (let ty = 0; ty < grid.length; ty++) {
      for (let tx = sc; tx <= ec; tx++) {
        const ch = grid[ty][tx], px = tx * T, py = ty * T;
        if (ch === 'G') {
          ctx.fillStyle = th.gFill; ctx.fillRect(px, py, T, T);
          ctx.fillStyle = th.gDark; ctx.fillRect(px, py + 7, T, 1); ctx.fillRect(px + 7, py, 1, 7);
          if (ty === 12) { ctx.fillStyle = th.gTop; ctx.fillRect(px, py, T, 4); ctx.fillStyle = '#000'; ctx.fillRect(px, py + 4, T, 1); }
        } else if (ch === 'B') {
          ctx.fillStyle = '#c84c0c'; ctx.fillRect(px, py, T, T);
          ctx.fillStyle = '#000'; ctx.fillRect(px, py + 7, T, 1); ctx.fillRect(px, py + 15, T, 1); ctx.fillRect(px + 7, py, 1, 7);
        } else if (ch === '?') {
          ctx.fillStyle = '#fc9838'; ctx.fillRect(px, py, T, T);
          ctx.strokeStyle = '#000'; ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
          ctx.fillStyle = '#fff'; ctx.font = '9px "Press Start 2P", monospace'; ctx.textAlign = 'center';
          ctx.fillText('?', px + 8, py + 13);
        } else if (ch === 'E' || ch === 'S') {
          ctx.fillStyle = ch === 'E' ? '#8c6239' : '#b84818'; ctx.fillRect(px, py, T, T);
          ctx.strokeStyle = '#000'; ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
        } else if (ch === 'T' || ch === 'U') {
          ctx.fillStyle = '#00a800'; ctx.fillRect(px, py, T, T);
          ctx.fillStyle = ch === 'T' ? '#80d010' : '#005800';
          ctx.fillRect(ch === 'T' ? px + 3 : px + 10, py + 1, 4, T - 2);
          ctx.strokeStyle = '#000'; ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
        } else if (ch === 'L' || ch === 'R') {
          ctx.fillStyle = '#00a800'; ctx.fillRect(ch === 'L' ? px + 2 : px, py, T - 2, T);
          ctx.fillStyle = ch === 'L' ? '#80d010' : '#005800';
          ctx.fillRect(ch === 'L' ? px + 4 : px + 9, py, 4, T);
        } else if (ch === 'C') {
          ctx.fillStyle = '#ffde00'; ctx.fillRect(px + 5, py + 2, 6, 12); ctx.fillRect(px + 4, py + 4, 8, 8);
        } else if (ch === 'F') {
          ctx.fillStyle = '#fff'; ctx.fillRect(px + 7, py, 2, T);
          if (ty === 8) { ctx.fillStyle = '#e62429'; ctx.fillRect(px - 8, py + 2, 15, 10); }
        }
      }
    }

    for (const p of pops) { ctx.fillStyle = '#ffde00'; ctx.fillRect(p.x, p.y, 6, 10); }

    for (const e of enemies) {
      if (!e.alive) continue;
      const st = Math.floor(e.anim) % 2;
      ctx.fillStyle = '#b83800'; ctx.fillRect(e.x, e.y + 2, e.w, 8); ctx.fillRect(e.x + 2, e.y, e.w - 4, 2);
      ctx.fillStyle = '#fff'; ctx.fillRect(e.x + 3, e.y + 4, 2, 3); ctx.fillRect(e.x + 9, e.y + 4, 2, 3);
      ctx.fillStyle = '#000'; ctx.fillRect(e.x + (st ? 3 : 1), e.y + 11, 4, 3); ctx.fillRect(e.x + (st ? 7 : 9), e.y + 11, 4, 3);
    }

    // Mario Sprite
    const mx = Math.floor(m.x), my = Math.floor(m.y);
    const st = Math.abs(m.vx) > 0 && m.ground ? Math.floor(m.anim) % 2 : 0;
    ctx.fillStyle = '#e62429'; ctx.fillRect(mx + 2, my, 8, 2); ctx.fillRect(m.dir === 1 ? mx + 2 : mx, my + 2, 10, 2);
    ctx.fillStyle = '#ffcc99'; ctx.fillRect(mx + 2, my + 4, 8, 4);
    ctx.fillStyle = '#000'; ctx.fillRect(m.dir === 1 ? mx + 7 : mx + 3, my + 4, 1, 2);
    ctx.fillStyle = '#e62429'; ctx.fillRect(mx + 1, my + 8, 10, 4);
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(mx + 3, my + 8, 6, 5);
    ctx.fillStyle = '#6b3300';
    ctx.fillRect(mx + (st ? 1 : 2), my + 13, 3, 3); ctx.fillRect(mx + (st ? 8 : 7), my + 13, 3, 3);

    ctx.restore();

    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, 320, 20);
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(`MARIO:${score}`, 8, 13);
    ctx.fillStyle = '#ffde00'; ctx.textAlign = 'center'; ctx.fillText(`COIN:${coins}`, 168, 13);
    ctx.fillStyle = '#ff6666'; ctx.textAlign = 'right'; ctx.fillText(`♥x${lives}`, 312, 13);

    if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(90, 105, 140, 30);
      ctx.fillStyle = '#ffde00'; ctx.textAlign = 'center'; ctx.fillText('PAUSED', 160, 124);
    }
    if (over || win) {
      ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(35, 80, 250, 75);
      ctx.strokeStyle = win ? '#00e640' : '#ff3333'; ctx.strokeRect(35, 80, 250, 75);
      ctx.textAlign = 'center'; ctx.fillStyle = win ? '#00e640' : '#ff4444';
      ctx.font = '11px "Press Start 2P", monospace'; ctx.fillText(win ? 'COURSE CLEAR!' : 'GAME OVER', 160, 108);
      ctx.fillStyle = '#fff'; ctx.font = '7px "Press Start 2P", monospace'; ctx.fillText('PRESS START / A', 160, 134);
    }
  }

  return { init: reset, update, render };
})();
