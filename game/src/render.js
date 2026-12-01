// NEON VOID — canvas drawing. One clear job: turn the world state into
// the neon picture, including the HUD and every screen overlay.
import { BOSS, COLORS, PLAY_TOP, VIEW_H, VIEW_W } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(game) {
    const ctx = this.ctx;
    const w = game.world;
    const s = w.state;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    // ---- backdrop: vertical gradient + faint grid + starfield ----
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, COLORS.bg1);
    grad.addColorStop(1, COLORS.bg0);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.35;
    for (let x = 80; x < VIEW_W; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VIEW_H);
      ctx.stroke();
    }
    for (let y = 80; y < VIEW_H; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW_W, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const star of w.stars) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(star.tw));
      ctx.globalAlpha = a * star.z;
      ctx.fillStyle = '#cfe4ff';
      ctx.fillRect(star.x, star.y, star.z > 0.7 ? 2 : 1, star.z > 0.7 ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    this.drawPowerups(ctx, s);
    this.drawEnemies(ctx, s);
    this.drawBoss(ctx, s);
    this.drawBullets(ctx, s);
    if (s.player.alive) this.drawPlayer(ctx, s);
    this.drawParticles(ctx, s);
    this.drawPopups(ctx, s);
    this.drawHud(ctx, game, s);

    if (game.screen === 'title') this.drawTitle(ctx, s);
    if (game.screen === 'paused') this.drawPaused(ctx, s);
    if (game.screen === 'over') this.drawGameOver(ctx, s);
    if (game.screen === 'win') this.drawWin(ctx, s);
  }

  drawPlayer(ctx, s) {
    const p = s.player;
    const blink = p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0;
    if (blink) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.shadowColor = '#35f0ff';
    ctx.shadowBlur = 18;
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(13, 12);
    ctx.lineTo(5, 7);
    ctx.lineTo(0, 12);
    ctx.lineTo(-5, 7);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    // Engine flame.
    ctx.fillStyle = '#ffb02e';
    const flame = 8 + Math.sin(Date.now() / 60) * 4;
    ctx.beginPath();
    ctx.moveTo(-4, 12);
    ctx.lineTo(0, 12 + flame);
    ctx.lineTo(4, 12);
    ctx.closePath();
    ctx.fill();
    if (p.shield > 0) {
      ctx.strokeStyle = '#35e0ff';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.6 + 0.3 * Math.sin(Date.now() / 120);
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  drawEnemies(ctx, s) {
    for (const e of s.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.shadowColor = e.glow;
      ctx.shadowBlur = 14;
      ctx.fillStyle = e.color;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 2;
      if (e.type === 'drone') {
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.lineTo(14, -8);
        ctx.lineTo(0, -14);
        ctx.lineTo(-14, -8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'weaver') {
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(12, 0);
        ctx.lineTo(0, 15);
        ctx.lineTo(-12, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
      } else if (e.type === 'rusher') {
        ctx.beginPath();
        ctx.moveTo(0, 16);
        ctx.lineTo(11, -12);
        ctx.lineTo(0, -6);
        ctx.lineTo(-11, -12);
        ctx.closePath();
        ctx.fill();
      } else if (e.type === 'gunner') {
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a0530';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        if (e.hp > 1) {
          ctx.fillStyle = e.color;
          ctx.fillRect(-14, -26, 28, 4);
        }
      }
      ctx.restore();
    }
  }

  drawBoss(ctx, s) {
    const b = s.boss;
    if (!b) return;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.shadowColor = b.glow;
    ctx.shadowBlur = 26;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(0, 44);
    ctx.lineTo(44, 10);
    ctx.lineTo(30, -30);
    ctx.lineTo(0, -18);
    ctx.lineTo(-30, -30);
    ctx.lineTo(-44, 10);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    // The maw: a glowing mouth that opens as it takes damage.
    const open = 6 + (1 - b.hp / b.maxHp) * 16;
    ctx.fillStyle = '#0a0014';
    ctx.beginPath();
    ctx.ellipse(0, 8, 20, open, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-20, -8, 4, 0, Math.PI * 2);
    ctx.arc(20, -8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBullets(ctx, s) {
    ctx.save();
    ctx.shadowColor = COLORS.bullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.bullet;
    for (const b of s.bullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowColor = COLORS.enemyBullet;
    ctx.fillStyle = COLORS.enemyBullet;
    for (const b of s.enemyBullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawPowerups(ctx, s) {
    for (const pw of s.powerups) {
      ctx.save();
      ctx.translate(pw.x, pw.y);
      ctx.shadowColor = pw.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#0a0630';
      ctx.strokeStyle = pw.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = pw.color;
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pw.label, 0, 1);
      ctx.restore();
    }
  }

  drawParticles(ctx, s) {
    ctx.save();
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawPopups(ctx, s) {
    ctx.save();
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const pop of s.popups) {
      ctx.globalAlpha = Math.max(0, 1 - pop.t / 0.9);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
  }

  drawHud(ctx, game, s) {
    ctx.save();
    // Top bar.
    ctx.fillStyle = 'rgba(4, 4, 26, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, 64);
    ctx.strokeStyle = '#1c2a55';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.lineTo(VIEW_W, 64);
    ctx.stroke();

    // Lives, top-left corner, as little ships.
    ctx.fillStyle = COLORS.dim;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVES', 20, 20);
    for (let i = 0; i < Math.max(0, s.lives); i += 1) {
      const x = 24 + i * 26;
      ctx.save();
      ctx.translate(x, 44);
      ctx.fillStyle = COLORS.player;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (s.player.shield > 0) {
      ctx.fillStyle = '#35e0ff';
      ctx.fillText(`SHIELD ${Math.ceil(s.player.shield)}s`, 20, 62 - 6);
    }

    // Score, top-center.
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 26px monospace';
    ctx.fillText(`SCORE ${String(s.score).padStart(6, '0')}`, VIEW_W / 2, 22);
    if (s.multiplier > 1) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 15px monospace';
      ctx.fillText(`COMBO x${s.multiplier}`, VIEW_W / 2, 48);
    } else if (game.screen === 'play' && s.wave === 1 && s.kills < 3) {
      ctx.fillStyle = COLORS.dim;
      ctx.font = '13px monospace';
      ctx.fillText('WASD / MOUSE — MOVE · SPACE — FIRE · P — PAUSE', VIEW_W / 2, 48);
    }

    // Wave, top-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`WAVE ${String(Math.max(1, s.wave)).padStart(2, '0')}${s.endless ? ' ∞' : ''}`, VIEW_W - 20, 22);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '13px monospace';
    ctx.fillText(`KILLS ${s.kills}`, VIEW_W - 20, 46);

    // Boss health bar under the top bar.
    if (s.boss) {
      const bw = 420;
      const bx = (VIEW_W - bw) / 2;
      const by = 74;
      ctx.fillStyle = 'rgba(4, 4, 26, 0.8)';
      roundRect(ctx, bx - 8, by - 8, bw + 16, 30, 6);
      ctx.fill();
      ctx.fillStyle = COLORS.dim;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(BOSS.name.toUpperCase(), bx, by + 13);
      ctx.fillStyle = '#3a0a1e';
      ctx.fillRect(bx + 110, by + 4, bw - 110, 12);
      ctx.fillStyle = BOSS.color;
      ctx.fillRect(bx + 110, by + 4, (bw - 110) * Math.max(0, s.boss.hp / s.boss.maxHp), 12);
    }

    // Active power-up timers, bottom-left.
    const timers = [];
    if (s.player.rapid > 0) timers.push(`RAPID ${Math.ceil(s.player.rapid)}s`);
    if (s.player.spread > 0) timers.push(`SPREAD ${Math.ceil(s.player.spread)}s`);
    if (timers.length > 0) {
      ctx.textAlign = 'left';
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 13px monospace';
      ctx.fillText(timers.join('   '), 20, VIEW_H - 18);
    }
    ctx.restore();
  }

  dimScreen(ctx) {
    ctx.fillStyle = 'rgba(3, 3, 18, 0.66)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  drawTitle(ctx, s) {
    this.dimScreen(ctx);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff2e88';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ff5c8a';
    ctx.font = 'bold 92px monospace';
    ctx.fillText('NEON VOID', VIEW_W / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 22px monospace';
    ctx.fillText('— 星 渊 霓 虹 射 击 —', VIEW_W / 2, 300);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '16px monospace';
    ctx.fillText('WASD / ARROWS / MOUSE — MOVE      SPACE / CLICK — FIRE      P — PAUSE', VIEW_W / 2, 360);
    ctx.fillText('Chain kills for a combo multiplier. Grab S / R / W drops. A boss stalks every 5th wave.', VIEW_W / 2, 392);
    ctx.fillText('Slay the Void Maw on wave 10 to win — then keep flying in endless mode.', VIEW_W / 2, 420);
    ctx.fillStyle = '#35f0ff';
    ctx.font = 'bold 24px monospace';
    const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 300);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS SPACE TO LAUNCH', VIEW_W / 2, 490);
    ctx.restore();
  }

  drawPaused(ctx, s) {
    this.dimScreen(ctx);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 56px monospace';
    ctx.fillText('PAUSED', VIEW_W / 2, 330);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '18px monospace';
    ctx.fillText('PRESS P TO RESUME', VIEW_W / 2, 380);
    ctx.restore();
  }

  drawGameOver(ctx, s) {
    this.dimScreen(ctx);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff2e4d';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ff5c7a';
    ctx.font = 'bold 72px monospace';
    ctx.fillText('GAME OVER', VIEW_W / 2, 300);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 30px monospace';
    ctx.fillText(`FINAL SCORE  ${s.score}`, VIEW_W / 2, 370);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '18px monospace';
    ctx.fillText(`WAVE ${Math.max(1, s.wave)}   ·   KILLS ${s.kills}   ·   ACCURACY ${s.shotsFired > 0 ? Math.round((100 * s.shotsHit) / s.shotsFired) : 0}%`, VIEW_W / 2, 412);
    ctx.fillStyle = '#35f0ff';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('PRESS SPACE TO FLY AGAIN', VIEW_W / 2, 480);
    ctx.restore();
  }

  drawWin(ctx, s) {
    this.dimScreen(ctx);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ffe14d';
    ctx.shadowBlur = 26;
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 64px monospace';
    ctx.fillText('SECTOR CLEARED!', VIEW_W / 2, 290);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 28px monospace';
    ctx.fillText(`THE VOID MAW IS DOWN  ·  SCORE ${s.score}`, VIEW_W / 2, 360);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '18px monospace';
    ctx.fillText(`WAVE 10   ·   KILLS ${s.kills}`, VIEW_W / 2, 400);
    ctx.fillStyle = '#35f0ff';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('ENTER — ENDLESS MODE      SPACE — PLAY AGAIN', VIEW_W / 2, 470);
    ctx.restore();
  }
}
