// NEON VOID — staged screenshot states. One clear job: given ?shot=,
// put the game into a photogenic, deterministic state and raise
// window.__shotReady once a frame of it has been drawn.
import { VIEW_W } from './config.js';

function settle(game, ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function ready(game) {
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  window.__shotReady = true;
}

export async function stageShot(game, shot, seed) {
  const world = game.world;
  // NOTE: startGame() replaces world.state with a fresh object, so the
  // live state must be re-read after every startGame call below.
  let s = world.state;
  window.__shotReady = false;

  if (shot === 'start') {
    game.setScreen('title');
    world.reset(seed);
    s = world.state;
    // A few drifters behind the title for depth.
    world.spawnEnemy('drone', 260, 480);
    world.spawnEnemy('weaver', 1020, 420);
    world.spawnEnemy('gunner', 640, 520);
    await settle(game, 500);
    await ready(game);
    return;
  }

  if (shot === 'play') {
    game.startGame(seed);
    s = world.state;
    s.score = 1250;
    s.kills = 14;
    s.combo = 4;
    s.multiplier = 3;
    s.comboTimer = 2.0;
    world.spawnEnemy('drone', 300, 220);
    world.spawnEnemy('weaver', 620, 160);
    world.spawnEnemy('rusher', 900, 260);
    world.spawnEnemy('gunner', 1080, 130);
    world.state.player.x = 640;
    world.state.player.y = 600;
    // Let a volley fly so the frame reads as mid-combat.
    world.fireBullet();
    await settle(game, 900);
    await ready(game);
    return;
  }

  if (shot === 'boss') {
    game.startGame(seed);
    s = world.state;
    s.score = 4800;
    s.kills = 41;
    world.startWave(5);
    world.state.spawnLeft = 0;
    world.state.spawnQueue = [];
    world.spawnBoss();
    const boss = world.state.boss;
    boss.y = 130;
    boss.entered = true;
    world.spawnEnemy('drone', 300, 300);
    world.spawnEnemy('weaver', 980, 340);
    world.state.player.x = 640;
    world.state.player.y = 600;
    await settle(game, 700);
    await ready(game);
    return;
  }

  if (shot === 'end') {
    game.startGame(seed);
    s = world.state;
    s.score = 7320;
    s.kills = 58;
    s.wave = 7;
    s.lives = 0;
    s.player.alive = false;
    s.phase = 'dead';
    game.setScreen('over');
    await settle(game, 400);
    await ready(game);
    return;
  }

  // Unknown shot name: just show the title.
  game.setScreen('title');
  await ready(game);
}

export function parseShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedRaw = params.get('seed');
  const seed = seedRaw === null ? undefined : Number.parseInt(seedRaw, 10) || 1;
  return { shot, seed };
}
