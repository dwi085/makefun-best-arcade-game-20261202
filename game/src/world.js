/* Emberfall world — the falling things, the keeper's lantern, and the rules
   that move them. No drawing here; render.js owns the canvas. */

import { CONFIG, fallSpeed, shardChance, spawnInterval } from './config.js';

/** Tiny seeded random generator, so a screenshot scene can be reproduced. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const POWERUP_KINDS = ['aegis', 'slow', 'magnet'];

/** A falling ember, shard or power-up. */
export class Falling {
  constructor(kind, x, speed, rng) {
    this.kind = kind; // 'ember' | 'shard' | 'aegis' | 'slow' | 'magnet'
    this.x = x;
    this.y = -24;
    this.speed = speed;
    this.swayPhase = rng() * Math.PI * 2;
    this.swayAmp = kind === 'ember' ? CONFIG.ember.sway : 8;
    this.spin = rng() * Math.PI * 2;
    this.spinSpeed = (rng() - 0.5) * 2.4;
    this.baseX = x;
    this.radius =
      kind === 'ember'
        ? CONFIG.ember.radius
        : kind === 'shard'
          ? CONFIG.shard.radius
          : CONFIG.powerup.radius;
  }

  update(dt, timeScale) {
    this.y += this.speed * timeScale * dt;
    this.swayPhase += dt * 2.2;
    this.x = this.baseX + Math.sin(this.swayPhase) * this.swayAmp;
    this.spin += this.spinSpeed * dt;
  }

  get isPowerup() {
    return this.kind === 'aegis' || this.kind === 'slow' || this.kind === 'magnet';
  }
}

/** A spark burst when an ember is caught or a shard shatters. */
export class Particle {
  constructor(x, y, color, rng) {
    const angle = rng() * Math.PI * 2;
    const speed = 40 + rng() * 160;
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed - 60;
    this.life = 0.45 + rng() * 0.35;
    this.age = 0;
    this.color = color;
    this.size = 2 + rng() * 3.5;
  }

  update(dt) {
    this.age += dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 320 * dt;
  }

  get alive() {
    return this.age < this.life;
  }
}

/** A floating "+20" score popup. */
export class Popup {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.age = 0;
    this.life = 0.9;
  }

  update(dt) {
    this.age += dt;
    this.y -= 42 * dt;
  }

  get alive() {
    return this.age < this.life;
  }
}

/** The keeper: position, velocity and the power-ups it currently carries. */
export class Keeper {
  constructor() {
    this.x = CONFIG.width / 2;
    this.vx = 0;
    this.shield = false;
    this.slowUntil = 0;
    this.magnetUntil = 0;
  }

  get radius() {
    return CONFIG.keeper.radius;
  }

  get y() {
    return CONFIG.keeper.y;
  }

  get slowed() {
    return performance.now() / 1000 < this.slowUntil;
  }

  get magnetized() {
    return performance.now() / 1000 < this.magnetUntil;
  }
}

/**
 * The world owns every entity and the spawn clock. The game owns score,
 * lives, wave and state; the world only tells it what happened each frame.
 */
export class World {
  constructor(seed = 20261202) {
    this.rng = mulberry32(seed);
    this.falling = [];
    this.particles = [];
    this.popups = [];
    this.keeper = new Keeper();
    this.spawnTimer = 0.4;
    this.time = 0;
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: this.rng() * CONFIG.width,
        y: this.rng() * CONFIG.height * 0.55,
        r: 0.5 + this.rng() * 1.6,
        twinkle: this.rng() * Math.PI * 2,
      });
    }
  }

  reset(seed = 20261202) {
    this.rng = mulberry32(seed);
    this.falling = [];
    this.particles = [];
    this.popups = [];
    this.keeper = new Keeper();
    this.spawnTimer = 0.4;
    this.time = 0;
  }

  /** Spawn one falling thing: usually an ember, sometimes a shard or power-up. */
  spawn(wave) {
    const roll = this.rng();
    const x = 30 + this.rng() * (CONFIG.width - 60);
    if (roll < CONFIG.spawn.powerupChance) {
      const kind = POWERUP_KINDS[Math.floor(this.rng() * POWERUP_KINDS.length)];
      this.falling.push(new Falling(kind, x, CONFIG.powerup.speed, this.rng));
    } else if (roll < CONFIG.spawn.powerupChance + shardChance(wave)) {
      const speed = fallSpeed(CONFIG.shard.baseSpeed, CONFIG.shard.speedPerWave, CONFIG.shard.maxSpeed, wave);
      this.falling.push(new Falling('shard', x, speed, this.rng));
    } else {
      const speed = fallSpeed(CONFIG.ember.baseSpeed, CONFIG.ember.speedPerWave, CONFIG.ember.maxSpeed, wave);
      this.falling.push(new Falling('ember', x, speed, this.rng));
    }
  }

  burst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) this.particles.push(new Particle(x, y, color, this.rng));
  }

  popup(x, y, text, color) {
    this.popups.push(new Popup(x, y, text, color));
  }

  /**
   * Advance the world one frame. Returns the events the game must score:
   * caught embers, missed embers, shard hits and power-up pickups.
   */
  update(dt, wave, playing) {
    this.time += dt;
    const events = { caught: [], missed: 0, shards: [], powerups: [] };

    if (playing) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawn(wave);
        this.spawnTimer = spawnInterval(wave) * (0.75 + this.rng() * 0.5);
      }
    }

    const slow = this.keeper.slowed ? 0.55 : 1;
    const magnet = this.keeper.magnetized;
    const keeper = this.keeper;

    for (const item of this.falling) {
      if (magnet && item.kind === 'ember') {
        const dx = keeper.x - item.x;
        item.baseX += dx * Math.min(1, 3.2 * dt);
      }
      item.update(dt, slow);
    }

    const kept = [];
    for (const item of this.falling) {
      const dx = item.x - keeper.x;
      const dy = item.y - keeper.y;
      const catchR = keeper.radius + item.radius + 6;
      if (playing && dx * dx + dy * dy < catchR * catchR && item.y > keeper.y - 70) {
        if (item.kind === 'ember') events.caught.push(item);
        else if (item.kind === 'shard') events.shards.push(item);
        else events.powerups.push(item);
        continue;
      }
      if (item.y > CONFIG.groundY + 30) {
        if (item.kind === 'ember') events.missed += 1;
        continue;
      }
      kept.push(item);
    }
    this.falling = kept;

    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => p.alive);
    for (const p of this.popups) p.update(dt);
    this.popups = this.popups.filter((p) => p.alive);

    return events;
  }
}
