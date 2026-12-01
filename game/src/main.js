/* Emberfall main — the game loop, the state machine and the scoring.
   States: title -> playing -> paused -> playing -> over -> playing.
   The keeper catches embers, dodges void shards and grabs power-ups; every
   12 embers the wave climbs and the night gets faster. */

import { CONFIG } from './config.js';
import { SoundEngine } from './audio.js';
import { Input } from './input.js';
import { Falling, World } from './world.js';
import { Renderer } from './render.js';

const SHOT_PARAMS = new URLSearchParams(window.location.search);
const SHOT = SHOT_PARAMS.get('shot'); // title | play | powerup | over | null

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new Input(canvas);
    this.sound = new SoundEngine();
    this.world = new World();
    this.state = 'title';
    this.score = 0;
    this.best = 0;
    this.lives = CONFIG.lives;
    this.wave = 1;
    this.combo = 0;
    this.embersCaught = 0;
    this.lastTime = performance.now();
    this.muted = false;
    this.newBest = false;

    this.input.canvas.addEventListener('pointerdown', () => this.sound.ensure());
    window.addEventListener('keydown', () => this.sound.ensure(), { once: true });

    if (SHOT) this.applyShotScene(SHOT);
  }

  /** Screenshot scenes: deterministic set-ups driven by ?shot=, so the
      screenshots are real renders of this code in a known state. */
  applyShotScene(shot) {
    const world = this.world;
    if (shot === 'title') {
      this.state = 'title';
      world.reset(7);
      world.falling.push(...this.demoFalling(7));
    } else if (shot === 'play' || shot === 'powerup') {
      this.state = 'playing';
      this.score = shot === 'powerup' ? 1240 : 480;
      this.combo = shot === 'powerup' ? 6 : 4;
      this.wave = shot === 'powerup' ? 4 : 2;
      this.embersCaught = shot === 'powerup' ? 41 : 17;
      this.best = 1240;
      world.reset(shot === 'powerup' ? 99 : 42);
      world.falling.push(...this.demoFalling(shot === 'powerup' ? 99 : 42));
      if (shot === 'powerup') {
        world.keeper.shield = true;
        world.keeper.magnetUntil = performance.now() / 1000 + 6;
        world.keeper.slowUntil = performance.now() / 1000 + 5;
        world.keeper.x = CONFIG.width * 0.62;
      }
    } else if (shot === 'over') {
      this.state = 'over';
      this.score = 1870;
      this.best = 1870;
      this.wave = 5;
      this.embersCaught = 63;
      this.lives = 0;
      this.newBest = true;
      world.reset(13);
      world.falling.push(...this.demoFalling(13));
    }
  }

  /** A fixed sprinkle of embers and shards across the sky for a screenshot. */
  demoFalling(seed) {
    const rng = (() => {
      let a = seed >>> 0;
      return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    })();
    const items = [];
    const kinds = ['ember', 'ember', 'ember', 'shard', 'ember', 'ember', 'shard', 'ember', 'aegis', 'ember', 'ember', 'magnet', 'ember', 'shard'];
    for (let i = 0; i < kinds.length; i++) {
      const kind = kinds[i];
      const x = 60 + rng() * (CONFIG.width - 120);
      const y = 70 + rng() * 380;
      const speed = kind === 'ember' ? 120 + rng() * 60 : kind === 'shard' ? 170 + rng() * 60 : 95;
      const item = new Falling(kind, x, speed, rng);
      item.y = y;
      item.baseX = x;
      items.push(item);
    }
    return items;
  }

  startGame() {
    this.world.reset((Math.random() * 1e9) | 0);
    this.score = 0;
    this.lives = CONFIG.lives;
    this.wave = 1;
    this.combo = 0;
    this.embersCaught = 0;
    this.newBest = false;
    this.state = 'playing';
    this.input.clearPressed();
    this.sound.start();
  }

  endGame() {
    this.state = 'over';
    this.newBest = this.score > this.best;
    if (this.newBest) this.best = this.score;
    this.sound.gameOver();
    this.input.clearPressed();
  }

  /** Move the keeper: keyboard acceleration, or glide toward the mouse. */
  moveKeeper(dt) {
    const keeper = this.world.keeper;
    const axis = this.input.axis();
    if (axis !== 0) {
      keeper.vx += axis * CONFIG.keeper.accel * dt;
      this.input.mouseX = null;
    } else if (this.input.mouseX !== null) {
      const dx = this.input.mouseX - keeper.x;
      keeper.vx = Math.max(-CONFIG.keeper.speed, Math.min(CONFIG.keeper.speed, dx * 10));
      if (Math.abs(dx) < 4) keeper.vx = 0;
    } else {
      keeper.vx *= Math.pow(0.0001, dt);
      if (Math.abs(keeper.vx) < 4) keeper.vx = 0;
    }
    keeper.vx = Math.max(-CONFIG.keeper.speed, Math.min(CONFIG.keeper.speed, keeper.vx));
    keeper.x += keeper.vx * dt;
    keeper.x = Math.max(keeper.radius, Math.min(CONFIG.width - keeper.radius, keeper.x));
  }

  /** Score one caught ember: 10 points times the combo step. */
  catchEmber(item) {
    this.combo = Math.min(this.combo + 1, CONFIG.score.comboCap);
    const points = CONFIG.score.emberBase * this.combo;
    this.score += points;
    this.embersCaught += 1;
    this.world.burst(item.x, item.y, '#ffb84d');
    this.world.popup(item.x, item.y - 14, `+${points}`, '#ffd76a');
    this.sound.catch(this.combo);
    if (this.embersCaught % CONFIG.embersPerWave === 0) {
      this.wave += 1;
      this.score += CONFIG.score.waveClearBonus;
      this.world.popup(this.world.keeper.x, 200, `WAVE ${this.wave}  +${CONFIG.score.waveClearBonus}`, '#8dff9e');
      this.sound.waveUp();
    }
  }

  /** A shard reaches the keeper: the shield eats it, otherwise a life goes. */
  hitShard(item) {
    const keeper = this.world.keeper;
    if (keeper.shield) {
      keeper.shield = false;
      this.score += CONFIG.score.shardShatterBonus;
      this.world.burst(item.x, item.y, '#5ee6ff', 20);
      this.world.popup(item.x, item.y - 14, `SHATTERED +${CONFIG.score.shardShatterBonus}`, '#5ee6ff');
      this.sound.shatter();
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.renderer.addShake(12);
    this.world.burst(item.x, item.y, '#b678ff', 22);
    this.sound.hit();
    if (this.lives <= 0) this.endGame();
  }

  /** A power-up reaches the keeper: switch it on for its duration. */
  grabPowerup(item) {
    const keeper = this.world.keeper;
    const now = performance.now() / 1000;
    if (item.kind === 'aegis') {
      keeper.shield = true;
      this.world.popup(item.x, item.y - 14, 'AEGIS SHIELD', '#5ee6ff');
    } else if (item.kind === 'slow') {
      keeper.slowUntil = now + CONFIG.powerupDuration;
      this.world.popup(item.x, item.y - 14, 'SLOW TIME', '#8dff9e');
    } else if (item.kind === 'magnet') {
      keeper.magnetUntil = now + CONFIG.powerupDuration;
      this.world.popup(item.x, item.y - 14, 'EMBER MAGNET', '#ffb84d');
    }
    this.world.burst(item.x, item.y, '#ffffff', 12);
    this.sound.powerup();
  }

  /** Handle the one-shot keys for the current state. */
  handleKeys() {
    if (this.input.wasPressed('m')) {
      this.muted = this.sound.toggleMute();
    }
    if (this.state === 'title') {
      if (this.input.wasPressed('enter') || this.input.wasPressed(' ') || this.input.wasPressed('click')) {
        this.startGame();
      }
      return;
    }
    if (this.state === 'playing') {
      if (this.input.wasPressed('p') || this.input.wasPressed('escape')) {
        this.state = 'paused';
        this.input.clearPressed();
      }
      return;
    }
    if (this.state === 'paused') {
      if (this.input.wasPressed('p') || this.input.wasPressed('escape') || this.input.wasPressed('enter')) {
        this.state = 'playing';
        this.input.clearPressed();
      }
      return;
    }
    if (this.state === 'over') {
      if (this.input.wasPressed('r') || this.input.wasPressed('enter') || this.input.wasPressed(' ') || this.input.wasPressed('click')) {
        this.startGame();
      }
    }
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.handleKeys();

    if (this.state === 'playing') {
      this.moveKeeper(dt);
      const events = this.world.update(dt, this.wave, true);
      for (const item of events.caught) this.catchEmber(item);
      for (const item of events.shards) this.hitShard(item);
      for (const item of events.powerups) this.grabPowerup(item);
      if (events.missed > 0) this.combo = 0;
      if (this.state === 'playing') {
        // Keep the keeper's shield honest: it only ever blocks one shard.
      }
    } else if (this.state === 'title' || this.state === 'over') {
      // The sky stays alive behind the menus: embers drift, nothing scores.
      this.world.update(dt, 1, false);
    }

    this.renderer.render(this, now);
    requestAnimationFrame((t) => this.frame(t));
  }

  run() {
    requestAnimationFrame((t) => this.frame(t));
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
// Test and screenshot hooks: read-only state for automation, never gameplay.
window.__emberfall = {
  game,
  state: () => game.state,
  score: () => game.score,
  lives: () => game.lives,
  wave: () => game.wave,
  start: () => game.startGame(),
};
game.run();
