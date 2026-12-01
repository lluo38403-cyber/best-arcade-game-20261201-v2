// NEON VOID — the simulation. One clear job: waves, enemies, bullets,
// collisions, combo scoring, power-ups and the boss, with no drawing.
import {
  BOSS,
  COMBO_WINDOW,
  DROP_CHANCE,
  ENEMY_TYPES,
  MAX_MULTIPLIER,
  PLAY_BOTTOM,
  PLAY_TOP,
  PLAYER,
  POWERUPS,
  VICTORY_WAVE,
  VIEW_H,
  VIEW_W,
} from './config.js';
import { makeLiveSeed, makeSeeded } from './random.js';

const ENEMY_ORDER = ['drone', 'weaver', 'rusher', 'gunner'];

function waveComposition(wave, rng) {
  // Boss waves still open with a few escorts; other waves scale up.
  const count = wave % 5 === 0 ? 4 + wave : 6 + wave * 2;
  const list = [];
  for (let i = 0; i < count; i += 1) {
    const roll = rng.rand();
    let type = 'drone';
    if (wave >= 2 && roll > 0.72) type = 'weaver';
    if (wave >= 3 && roll > 0.86) type = 'rusher';
    if (wave >= 4 && roll > 0.94) type = 'gunner';
    list.push(type);
  }
  return list;
}

export class World {
  constructor(onEvent) {
    this.onEvent = onEvent || (() => {});
    this.rng = makeSeeded(makeLiveSeed());
    this.reset();
  }

  reset(seed) {
    this.rng = makeSeeded(seed === undefined ? makeLiveSeed() : seed);
    this.state = {
      score: 0,
      kills: 0,
      shotsFired: 0,
      shotsHit: 0,
      wave: 0,
      lives: PLAYER.startLives,
      combo: 0,
      comboTimer: 0,
      multiplier: 1,
      phase: 'build',
      spawnLeft: 0,
      spawnQueue: [],
      spawnTimer: 0,
      clearTimer: 0,
      bossTimer: 0,
      boss: null,
      bossGone: false,
      endless: false,
      enemies: [],
      bullets: [],
      enemyBullets: [],
      powerups: [],
      particles: [],
      popups: [],
      player: {
        x: VIEW_W / 2,
        y: VIEW_H - 90,
        radius: PLAYER.radius,
        invuln: 0,
        shield: 0,
        rapid: 0,
        spread: 0,
        alive: true,
      },
    };
    this.firing = false;
    this.fireTimer = 0;
    this.stars = [];
    for (let i = 0; i < 110; i += 1) {
      this.stars.push({
        x: this.rng.range(0, VIEW_W),
        y: this.rng.range(0, VIEW_H),
        z: this.rng.range(0.25, 1),
        tw: this.rng.range(0, Math.PI * 2),
      });
    }
  }

  newGame(seed) {
    this.reset(seed);
    this.startWave(1);
  }

  isBossWave(wave) {
    return wave > 0 && wave % 5 === 0;
  }

  startWave(n) {
    const s = this.state;
    s.wave = n;
    s.phase = 'build';
    s.spawnQueue = waveComposition(n, this.rng);
    s.spawnLeft = s.spawnQueue.length;
    s.spawnTimer = 0.6;
    s.boss = null;
    s.bossGone = false;
    s.bossTimer = 1.4;
    s.clearTimer = 0;
    if (this.isBossWave(n)) this.onEvent('bossWarn');
  }

  spawnEnemy(type, x, y) {
    const def = ENEMY_TYPES[type] || ENEMY_TYPES.drone;
    const s = this.state;
    const enemy = {
      type,
      x: x === undefined ? this.rng.range(40, VIEW_W - 40) : x,
      y: y === undefined ? -30 : y,
      vx: 0,
      vy: 0,
      hp: def.hp,
      radius: def.radius,
      score: def.score,
      color: def.color,
      glow: def.glow,
      t: 0,
      baseX: x === undefined ? this.rng.range(40, VIEW_W - 40) : x,
      speed: def.speed * (1 + (s.wave - 1) * 0.04),
      shootTimer: this.rng.range(1.2, 2.2),
      entered: false,
    };
    enemy.x = enemy.baseX;
    if (y !== undefined) enemy.y = y;
    s.enemies.push(enemy);
    return enemy;
  }

  spawnBoss() {
    const s = this.state;
    const hp = BOSS.baseHp + (s.wave - 5) * 12;
    s.boss = {
      name: BOSS.name,
      x: VIEW_W / 2,
      y: -BOSS.radius - 10,
      vx: 0,
      vy: BOSS.enterSpeed,
      hp,
      maxHp: hp,
      radius: BOSS.radius,
      color: BOSS.color,
      glow: BOSS.glow,
      t: 0,
      shootTimer: 1.6,
      burstTimer: 3.5,
      entered: false,
    };
    s.phase = 'boss';
    this.onEvent('boss');
  }

  dropPowerup(x, y) {
    const s = this.state;
    const entries = Object.entries(POWERUPS).map(([value, def]) => ({
      value,
      weight: value === 'life' && s.lives >= PLAYER.maxLives ? 0.2 : def.weight,
    }));
    let total = 0;
    for (const e of entries) total += e.weight;
    let roll = this.rng.rand() * total;
    let kind = 'shield';
    for (const e of entries) {
      roll -= e.weight;
      if (roll <= 0) {
        kind = e.value;
        break;
      }
    }
    s.powerups.push({ kind, x, y, vy: 70, radius: 13, t: 0, label: POWERUPS[kind].label, color: POWERUPS[kind].color });
  }

  fireBullet() {
    const s = this.state;
    const p = s.player;
    const spread = p.spread > 0;
    const shots = spread ? [-0.16, 0, 0.16] : [0];
    for (const angle of shots) {
      s.bullets.push({
        x: p.x,
        y: p.y - 18,
        vx: Math.sin(angle) * PLAYER.bulletSpeed,
        vy: -Math.cos(angle) * PLAYER.bulletSpeed,
        radius: 6,
        friendly: true,
      });
    }
    s.shotsFired += shots.length;
    this.onEvent('shoot');
  }

  addScore(base, x, y) {
    const s = this.state;
    s.combo += 1;
    s.comboTimer = COMBO_WINDOW;
    s.multiplier = Math.min(MAX_MULTIPLIER, 1 + Math.floor(s.combo / 2));
    const gained = base * s.multiplier;
    s.score += gained;
    s.kills += 1;
    s.popups.push({ x, y, text: `+${gained}`, t: 0, color: s.multiplier > 1 ? '#ffe14d' : '#eaf6ff' });
  }

  explode(x, y, color, count) {
    const s = this.state;
    for (let i = 0; i < count; i += 1) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(40, 260);
      s.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        t: 0,
        life: this.rng.range(0.35, 0.8),
        radius: this.rng.range(2, 5),
        color,
      });
    }
  }

  killEnemy(enemy, award) {
    const s = this.state;
    enemy.hp = 0;
    this.explode(enemy.x, enemy.y, enemy.color, 18);
    this.onEvent('explode');
    if (award !== false) {
      this.addScore(enemy.score, enemy.x, enemy.y);
      if (this.rng.rand() < DROP_CHANCE) this.dropPowerup(enemy.x, enemy.y);
    }
  }

  killBoss() {
    const s = this.state;
    const boss = s.boss;
    if (!boss) return;
    this.explode(boss.x, boss.y, boss.color, 60);
    this.explode(boss.x, boss.y, '#ffffff', 30);
    this.addScore(BOSS.score, boss.x, boss.y);
    s.boss = null;
    s.bossGone = true;
    this.onEvent('bossDown');
    if (s.wave === VICTORY_WAVE && !s.endless) {
      s.phase = 'won';
      this.onEvent('win');
    } else {
      s.phase = 'clear';
      s.clearTimer = 2.2;
    }
  }

  hurtPlayer() {
    const s = this.state;
    const p = s.player;
    if (p.invuln > 0 || !p.alive) return;
    if (p.shield > 0) {
      p.shield = 0;
      p.invuln = 1.2;
      this.explode(p.x, p.y, '#35e0ff', 16);
      this.onEvent('shieldBreak');
      return;
    }
    s.lives -= 1;
    s.combo = 0;
    s.multiplier = 1;
    s.comboTimer = 0;
    this.explode(p.x, p.y, '#35f0ff', 26);
    this.onEvent('hurt');
    if (s.lives <= 0) {
      p.alive = false;
      s.phase = 'dead';
      this.onEvent('over');
    } else {
      p.invuln = PLAYER.invulnAfterHit;
      p.x = VIEW_W / 2;
      p.y = VIEW_H - 90;
    }
  }

  collectPowerup(pw) {
    const s = this.state;
    const p = s.player;
    const def = POWERUPS[pw.kind];
    if (pw.kind === 'life') {
      s.lives = Math.min(PLAYER.maxLives, s.lives + 1);
    } else if (pw.kind === 'shield') {
      p.shield = def.seconds;
    } else if (pw.kind === 'rapid') {
      p.rapid = def.seconds;
    } else if (pw.kind === 'spread') {
      p.spread = def.seconds;
    }
    s.popups.push({ x: pw.x, y: pw.y - 10, text: pw.kind === 'life' ? '+1 LIFE' : pw.kind.toUpperCase(), t: 0, color: pw.color });
    this.onEvent('powerup');
  }

  update(dt, input) {
    const s = this.state;
    // Starfield always drifts, even between waves.
    for (const star of this.stars) {
      star.y += star.z * 26 * dt;
      star.tw += dt * 2;
      if (star.y > VIEW_H) {
        star.y = -2;
        star.x = this.rng.range(0, VIEW_W);
      }
    }
    for (const pt of s.particles) {
      pt.t += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    s.particles = s.particles.filter((pt) => pt.t < pt.life);
    for (const pop of s.popups) {
      pop.t += dt;
      pop.y -= 34 * dt;
    }
    s.popups = s.popups.filter((pop) => pop.t < 0.9);

    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) {
        s.combo = 0;
        s.multiplier = 1;
      }
    }

    const p = s.player;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.shield > 0) p.shield -= dt;
    if (p.rapid > 0) p.rapid -= dt;
    if (p.spread > 0) p.spread -= dt;

    // ---- player movement: keyboard, then mouse steering ----
    if (p.alive) {
      let mx = 0;
      let my = 0;
      if (input.held('KeyA', 'ArrowLeft')) mx -= 1;
      if (input.held('KeyD', 'ArrowRight')) mx += 1;
      if (input.held('KeyW', 'ArrowUp')) my -= 1;
      if (input.held('KeyS', 'ArrowDown')) my += 1;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my) || 1;
        p.x += (mx / len) * PLAYER.speed * dt;
        p.y += (my / len) * PLAYER.speed * dt;
      } else if (input.mouse.moved) {
        const dx = input.mouse.x - p.x;
        const dy = input.mouse.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const step = Math.min(dist, PLAYER.speed * 1.15 * dt);
          p.x += (dx / dist) * step;
          p.y += (dy / dist) * step;
        }
      }
      p.x = Math.max(20, Math.min(VIEW_W - 20, p.x));
      p.y = Math.max(PLAY_TOP + 20, Math.min(PLAY_BOTTOM - 10, p.y));

      // ---- firing ----
      this.firing = input.held('Space') || input.mouse.down;
      this.fireTimer -= dt;
      if (this.firing && this.fireTimer <= 0) {
        this.fireBullet();
        this.fireTimer = p.rapid > 0 ? PLAYER.rapidCooldown : PLAYER.fireCooldown;
      }
    }

    // ---- spawning ----
    if (s.spawnLeft > 0) {
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        const type = s.spawnQueue.shift();
        this.spawnEnemy(type);
        s.spawnLeft -= 1;
        s.spawnTimer = Math.max(0.3, 0.85 - s.wave * 0.06);
      }
    } else if (this.isBossWave(s.wave) && !s.boss && !s.bossGone && s.phase !== 'won') {
      s.bossTimer -= dt;
      if (s.bossTimer <= 0) this.spawnBoss();
    }

    // ---- enemies ----
    for (const e of s.enemies) {
      e.t += dt;
      if (e.type === 'drone') {
        e.y += e.speed * dt;
        // Drift lazily toward the player's column, so the bullet stream
        // and the drones meet instead of passing each other by.
        e.baseX += Math.max(-26, Math.min(26, p.x - e.baseX)) * 0.25 * dt;
        e.x = e.baseX + Math.sin(e.t * 1.6) * 26;
      } else if (e.type === 'weaver') {
        e.y += e.speed * 0.8 * dt;
        e.x = e.baseX + Math.sin(e.t * 3.2) * 110;
      } else if (e.type === 'rusher') {
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        e.x += (dx / d) * e.speed * dt;
        e.y += (dy / d) * e.speed * dt * 0.9 + 40 * dt;
      } else if (e.type === 'gunner') {
        if (e.y < 150) {
          e.y += e.speed * dt;
        } else {
          e.x = e.baseX + Math.sin(e.t * 1.1) * 70;
          e.shootTimer -= dt;
          if (e.shootTimer <= 0 && p.alive) {
            e.shootTimer = this.rng.range(1.5, 2.3);
            const dx = p.x - e.x;
            const dy = p.y - e.y;
            const d = Math.hypot(dx, dy) || 1;
            s.enemyBullets.push({
              x: e.x, y: e.y + 14,
              vx: (dx / d) * 230, vy: (dy / d) * 230,
              radius: 5, friendly: false,
            });
            this.onEvent('enemyShoot');
          }
        }
      }
      if (e.y > -20) e.entered = true;
    }

    // ---- boss ----
    const boss = s.boss;
    if (boss) {
      boss.t += dt;
      if (!boss.entered) {
        boss.y += boss.vy * dt;
        if (boss.y >= 110) {
          boss.y = 110;
          boss.entered = true;
        }
      } else {
        boss.x = VIEW_W / 2 + Math.sin(boss.t * 0.7) * 380;
        boss.y = 110 + Math.sin(boss.t * 1.3) * 26;
        boss.shootTimer -= dt;
        if (boss.shootTimer <= 0 && p.alive) {
          boss.shootTimer = 1.15;
          const dx = p.x - boss.x;
          const dy = p.y - boss.y;
          const d = Math.hypot(dx, dy) || 1;
          s.enemyBullets.push({
            x: boss.x, y: boss.y + 30,
            vx: (dx / d) * 250, vy: (dy / d) * 250,
            radius: 6, friendly: false,
          });
        }
        boss.burstTimer -= dt;
        if (boss.burstTimer <= 0) {
          boss.burstTimer = 3.2;
          for (let i = 0; i < 10; i += 1) {
            const a = (i / 10) * Math.PI * 2 + boss.t;
            s.enemyBullets.push({
              x: boss.x, y: boss.y,
              vx: Math.cos(a) * 170, vy: Math.sin(a) * 170,
              radius: 5, friendly: false,
            });
          }
          this.onEvent('enemyShoot');
        }
      }
    }

    // ---- player bullets ----
    for (const b of s.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    s.bullets = s.bullets.filter((b) => b.y > -30 && b.y < VIEW_H + 30 && b.x > -30 && b.x < VIEW_W + 30);

    // ---- enemy bullets ----
    for (const b of s.enemyBullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    s.enemyBullets = s.enemyBullets.filter((b) => b.y > -30 && b.y < VIEW_H + 30 && b.x > -30 && b.x < VIEW_W + 30);

    // ---- power-ups ----
    for (const pw of s.powerups) {
      pw.t += dt;
      pw.y += pw.vy * dt;
    }
    s.powerups = s.powerups.filter((pw) => pw.y < VIEW_H + 20);

    // ---- collisions: player bullets vs enemies ----
    for (const b of s.bullets) {
      if (b.friendly === false) continue;
      for (const e of s.enemies) {
        if (e.hp <= 0) continue;
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const rr = b.radius + e.radius + 4;
        if (dx * dx + dy * dy < rr * rr) {
          b.y = -9999;
          s.shotsHit += 1;
          e.hp -= 1;
          this.onEvent('hit');
          if (e.hp <= 0) this.killEnemy(e);
          break;
        }
      }
      if (b.y === -9999) continue;
      if (s.boss && s.boss.hp > 0) {
        const dx = b.x - s.boss.x;
        const dy = b.y - s.boss.y;
        const rr = b.radius + s.boss.radius + 4;
        if (dx * dx + dy * dy < rr * rr) {
          b.y = -9999;
          s.shotsHit += 1;
          s.boss.hp -= 1;
          this.onEvent('hit');
          this.explode(b.x, b.y, '#ffffff', 4);
          if (s.boss.hp <= 0) this.killBoss();
        }
      }
    }
    s.bullets = s.bullets.filter((b) => b.y > -9000);
    s.enemies = s.enemies.filter((e) => e.hp > 0 && e.y < VIEW_H + 60);

    // ---- collisions: enemies vs player ----
    if (p.alive && p.invuln <= 0) {
      for (const e of s.enemies) {
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const rr = e.radius + p.radius - 3;
        if (dx * dx + dy * dy < rr * rr) {
          this.killEnemy(e, false);
          this.hurtPlayer();
          break;
        }
      }
    }
    if (p.alive && p.invuln <= 0 && s.boss && s.boss.entered) {
      const dx = s.boss.x - p.x;
      const dy = s.boss.y - p.y;
      const rr = s.boss.radius + p.radius - 6;
      if (dx * dx + dy * dy < rr * rr) this.hurtPlayer();
    }

    // ---- collisions: enemy bullets vs player ----
    if (p.alive && p.invuln <= 0) {
      for (const b of s.enemyBullets) {
        const dx = b.x - p.x;
        const dy = b.y - p.y;
        const rr = b.radius + p.radius - 2;
        if (dx * dx + dy * dy < rr * rr) {
          b.y = VIEW_H + 999;
          this.hurtPlayer();
          break;
        }
      }
      s.enemyBullets = s.enemyBullets.filter((b) => b.y < VIEW_H + 500);
    }

    // ---- collisions: power-ups vs player ----
    if (p.alive) {
      for (const pw of s.powerups) {
        const dx = pw.x - p.x;
        const dy = pw.y - p.y;
        const rr = pw.radius + p.radius + 4;
        if (dx * dx + dy * dy < rr * rr) {
          pw.y = VIEW_H + 999;
          this.collectPowerup(pw);
        }
      }
      s.powerups = s.powerups.filter((pw) => pw.y < VIEW_H + 500);
    }

    // ---- wave clear ----
    if (
      s.phase === 'build' &&
      s.spawnLeft === 0 &&
      s.enemies.length === 0 &&
      !s.boss &&
      !this.isBossWave(s.wave)
    ) {
      s.phase = 'clear';
      s.clearTimer = 2.0;
    }
    if (s.phase === 'clear') {
      s.clearTimer -= dt;
      if (s.clearTimer <= 0) this.startWave(s.wave + 1);
    }
  }
}
