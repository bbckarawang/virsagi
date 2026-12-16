window.SUP_GAMES['pong'] = (() => {
  const WIN_SCORE = 7;
  let player = { x: 14, y: 98, w: 6, h: 44, speed: 185, score: 0 };
  let cpu = { x: 300, y: 98, w: 6, h: 44, speed: 148, score: 0 };
  let ball = { x: 160, y: 120, vx: 150, vy: 90, size: 6 };
  let gameOver = false;
  let winner = '';
  let paused = false;

  function resetBall(direction = 1) {
    ball.x = 160;
    ball.y = 120;
    const angle = (Math.random() * 0.7 - 0.35);
    const speed = 165;
    ball.vx = Math.cos(angle) * speed * direction;
    ball.vy = Math.sin(angle) * speed;
  }

  function resetGame() {
    player.y = 98;
    player.score = 0;
    cpu.y = 98;
    cpu.score = 0;
    gameOver = false;
    winner = '';
    paused = false;
    resetBall(1);
  }

  function init() {
    resetGame();
  }

  function update(dt, controls) {
    if (gameOver) {
      if (controls.justPressed('START') || controls.justPressed('A')) {
        controls.beep(660, 0.08);
        resetGame();
      }
      return;
    }

    if (controls.justPressed('START')) {
      paused = !paused;
      controls.beep(500, 0.05);
      return;
    }
    if (paused) return;

    // Kontrol Player
    if (controls.isPressed('UP')) player.y -= player.speed * dt;
    if (controls.isPressed('DOWN')) player.y += player.speed * dt;
    player.y = Math.max(8, Math.min(232 - player.h, player.y));

    // AI CPU
    const cpuCenter = cpu.y + cpu.h / 2;
    if (ball.vx > 0) {
      if (cpuCenter < ball.y - 6) cpu.y += cpu.speed * dt;
      else if (cpuCenter > ball.y + 6) cpu.y -= cpu.speed * dt;
    }
    cpu.y = Math.max(8, Math.min(232 - cpu.h, cpu.y));

    // Gerak Bola
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Pantulan Atas & Bawah
    if (ball.y <= 8) {
      ball.y = 8;
      ball.vy = Math.abs(ball.vy);
      controls.beep(420, 0.03);
    }
    if (ball.y + ball.size >= 232) {
      ball.y = 232 - ball.size;
      ball.vy = -Math.abs(ball.vy);
      controls.beep(420, 0.03);
    }

    // Pantulan Raket Player
    if (
      ball.vx < 0 &&
      ball.x <= player.x + player.w &&
      ball.x + ball.size >= player.x &&
      ball.y + ball.size >= player.y &&
      ball.y <= player.y + player.h
    ) {
      const hitPos = ((ball.y + ball.size / 2) - (player.y + player.h / 2)) / (player.h / 2);
      const speed = Math.min(290, Math.hypot(ball.vx, ball.vy) * 1.06);
      const angle = hitPos * (Math.PI / 3.5);
      ball.vx = Math.cos(angle) * speed;
      ball.vy = Math.sin(angle) * speed;
      ball.x = player.x + player.w;
      controls.beep(600, 0.05);
    }

    // Pantulan Raket CPU
    if (
      ball.vx > 0 &&
      ball.x + ball.size >= cpu.x &&
      ball.x <= cpu.x + cpu.w &&
      ball.y + ball.size >= cpu.y &&
      ball.y <= cpu.y + cpu.h
    ) {
      const hitPos = ((ball.y + ball.size / 2) - (cpu.y + cpu.h / 2)) / (cpu.h / 2);
      const speed = Math.min(290, Math.hypot(ball.vx, ball.vy) * 1.05);
      const angle = hitPos * (Math.PI / 3.5);
      ball.vx = -Math.cos(angle) * speed;
      ball.vy = Math.sin(angle) * speed;
      ball.x = cpu.x - ball.size;
      controls.beep(520, 0.05);
    }

    // Skor
    if (ball.x < 0) {
      cpu.score++;
      controls.beep(200, 0.2, 'sawtooth');
      if (cpu.score >= WIN_SCORE) {
        gameOver = true;
        winner = 'CPU WINS!';
      } else {
        resetBall(1);
      }
    } else if (ball.x > 320) {
      player.score++;
      controls.beep(880, 0.15);
      if (player.score >= WIN_SCORE) {
        gameOver = true;
        winner = 'YOU WIN!';
      } else {
        resetBall(-1);
      }
    }
  }

  function render(ctx) {
    ctx.fillStyle = '#05080d';
    ctx.fillRect(0, 0, 320, 240);

    // Garis Lapangan
    ctx.strokeStyle = '#1e2c42';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 6, 312, 228);

    // Net Tengah Putus-Putus
    ctx.fillStyle = '#2c3e5e';
    for (let y = 12; y < 228; y += 14) {
      ctx.fillRect(159, y, 2, 8);
    }

    // Skor Besar
    ctx.font = '20px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2a3d5c';
    ctx.fillText(String(player.score), 115, 46);
    ctx.fillText(String(cpu.score), 205, 46);

    // Raket & Bola
    ctx.fillStyle = '#4deeea';
    ctx.fillRect(player.x, player.y, player.w, player.h);

    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(cpu.x, cpu.y, cpu.w, cpu.h);

    ctx.fillStyle = '#ffde00';
    ctx.fillRect(ball.x, ball.y, ball.size, ball.size);

    if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(90, 105, 140, 30);
      ctx.fillStyle = '#ffde00';
      ctx.font = '9px "Press Start 2P", monospace';
      ctx.fillText('PAUSED', 160, 124);
    }

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillRect(40, 82, 240, 72);
      ctx.strokeStyle = '#4deeea';
      ctx.strokeRect(40, 82, 240, 72);
      ctx.fillStyle = winner === 'YOU WIN!' ? '#00e640' : '#ff4444';
      ctx.font = '12px "Press Start 2P", monospace';
      ctx.fillText(winner, 160, 110);
      ctx.fillStyle = '#ffffff';
      ctx.font = '7px "Press Start 2P", monospace';
      ctx.fillText('PRESS START / A', 160, 134);
    }
  }

  return { init, update, render };
})();
