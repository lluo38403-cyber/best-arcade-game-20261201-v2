// NEON VOID — shared tuning constants. One clear job: every number the
// world and the renderer agree on lives here, so a balance tweak is one edit.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PLAY_TOP = 84;
export const PLAY_BOTTOM = 700;

export const PLAYER = {
  radius: 13,
  speed: 420,
  fireCooldown: 0.12,
  rapidCooldown: 0.07,
  bulletSpeed: 640,
  invulnAfterHit: 2.5,
  startLives: 3,
  maxLives: 5,
};

export const ENEMY_TYPES = {
  drone: { hp: 1, radius: 17, score: 100, speed: 66, color: '#ff2e88', glow: '#ff7ab8' },
  weaver: { hp: 1, radius: 17, score: 150, speed: 88, color: '#ffb02e', glow: '#ffd47a' },
  rusher: { hp: 1, radius: 16, score: 200, speed: 250, color: '#7cff2e', glow: '#b6ff7a' },
  gunner: { hp: 2, radius: 20, score: 250, speed: 54, color: '#b44dff', glow: '#d194ff' },
};

export const BOSS = {
  name: 'Void Maw',
  radius: 48,
  baseHp: 60,
  score: 5000,
  enterSpeed: 90,
  strafeSpeed: 130,
  color: '#ff2e88',
  glow: '#ff5c8a',
};

export const POWERUPS = {
  shield: { label: 'S', color: '#35e0ff', seconds: 9, weight: 3 },
  rapid: { label: 'R', color: '#ffe14d', seconds: 8, weight: 3 },
  spread: { label: 'W', color: '#7cff2e', seconds: 10, weight: 3 },
  life: { label: '+', color: '#ff5c7a', seconds: 0, weight: 1 },
};

export const COMBO_WINDOW = 2.5;
export const MAX_MULTIPLIER = 8;
export const DROP_CHANCE = 0.12;
export const VICTORY_WAVE = 10;

export const COLORS = {
  bg0: '#04041a',
  bg1: '#0a0630',
  grid: '#14104a',
  player: '#35f0ff',
  playerGlow: '#8ff7ff',
  bullet: '#aef6ff',
  enemyBullet: '#ff5c7a',
  text: '#eaf6ff',
  dim: '#8fa3c8',
  gold: '#ffe14d',
};
