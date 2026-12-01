// NEON VOID — boot, the frame loop and the screen state machine.
// One clear job: own the screens, feed the world, and expose the game
// to the page (window.__game) for tests and screenshots.
import { VIEW_H, VIEW_W } from './config.js';
import { Input } from './input.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { parseShot, stageShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.world = new World((event) => this.onWorldEvent(event));
    this.renderer = new Renderer(canvas);
    this.screen = 'title';
    this.last = performance.now();
    this.shotMode = false;
    window.__game = this;
    window.__shotReady = false;

    this.input.onAnyGesture = () => this.sounds.unlock();
    this.input.onKey = (code) => this.onKey(code);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyM') this.sounds.muted = !this.sounds.muted;
    });
  }

  setScreen(next) {
    this.screen = next;
  }

  startGame(seed) {
    this.world.newGame(seed);
    this.setScreen('play');
  }

  restart() {
    this.startGame();
  }

  enterEndless() {
    const s = this.world.state;
    s.endless = true;
    s.player.alive = true;
    s.player.x = VIEW_W / 2;
    s.player.y = VIEW_H - 90;
    s.player.invuln = 2;
    s.lives = Math.max(s.lives, 3);
    this.world.startWave(11);
    this.setScreen('play');
  }

  onWorldEvent(event) {
    if (event === 'shoot') this.sounds.shoot();
    else if (event === 'hit') this.sounds.hit();
    else if (event === 'explode') this.sounds.explode();
    else if (event === 'powerup') this.sounds.powerup();
    else if (event === 'hurt') this.sounds.hurt();
    else if (event === 'boss' || event === 'bossWarn') this.sounds.boss();
    else if (event === 'win') this.sounds.win();
  }

  onKey(code) {
    if (this.shotMode) return;
    if (code === 'KeyP') {
      if (this.screen === 'play') this.setScreen('paused');
      else if (this.screen === 'paused') this.setScreen('play');
      return;
    }
    if (code === 'Space') {
      if (this.screen === 'title' || this.screen === 'over') this.restart();
      else if (this.screen === 'win') this.restart();
      return;
    }
    if (code === 'Enter') {
      if (this.screen === 'win') this.enterEndless();
      else if (this.screen === 'title') this.restart();
    }
  }

  frame(now) {
    const dt = Math.min(0.033, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.screen === 'play') {
      this.world.update(dt, this.input);
      // The world reports terminal phases; the screen follows.
      if (this.world.state.phase === 'dead') this.setScreen('over');
      else if (this.world.state.phase === 'won') this.setScreen('win');
    } else if (this.screen === 'title') {
      // Idle drift behind the title: starfield only, never the simulation,
      // so nothing can be lost or won before the player launches.
      for (const star of this.world.stars) {
        star.y += star.z * 26 * dt;
        star.tw += dt * 2;
        if (star.y > VIEW_H) {
          star.y = -2;
          star.x = 640;
        }
      }
    }
    this.renderer.draw(this);
    this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  async boot() {
    const { shot, seed } = parseShot();
    if (shot) {
      this.shotMode = true;
      requestAnimationFrame((t) => this.frame(t));
      await stageShot(this, shot, seed);
      return;
    }
    requestAnimationFrame((t) => this.frame(t));
  }
}
