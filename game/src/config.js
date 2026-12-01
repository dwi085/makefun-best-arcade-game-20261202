/* Emberfall tuning — every number that shapes the game lives here, in one
   place, so the difficulty curve can be read at a glance. */

export const CONFIG = {
  width: 960,
  height: 600,
  groundY: 556,

  // The keeper glides along the ground line.
  keeper: {
    y: 512,
    radius: 26,
    speed: 460,
    accel: 2600,
  },

  // Falling things.
  ember: {
    radius: 11,
    baseSpeed: 105,
    speedPerWave: 16,
    maxSpeed: 340,
    sway: 26,
  },
  shard: {
    radius: 13,
    baseSpeed: 150,
    speedPerWave: 20,
    maxSpeed: 420,
  },
  powerup: {
    radius: 14,
    speed: 95,
  },

  // Spawning: one ember about every interval; shards and power-ups are rarer.
  spawn: {
    emberInterval: 0.62,
    intervalPerWave: 0.045,
    minInterval: 0.26,
    shardChance: 0.16,
    shardChancePerWave: 0.012,
    maxShardChance: 0.34,
    powerupChance: 0.055,
  },

  // Waves: catch this many embers to climb one wave.
  embersPerWave: 12,

  // Scoring: a catch pays 10 times the combo step. The combo climbs by one
  // per catch in a row (capped), and resets when an ember hits the ground.
  score: {
    emberBase: 10,
    comboCap: 8,
    shardShatterBonus: 25,
    waveClearBonus: 50,
  },

  lives: 3,
  powerupDuration: 8,

  // Colours of the night.
  colors: {
    skyTop: '#0b0e24',
    skyBottom: '#1c1440',
    emberCore: '#ffd76a',
    emberGlow: '#ff8c28',
    shardCore: '#b678ff',
    shardGlow: '#5b2ea6',
  },
};

/** Wave-scaled fall speed, capped so late waves stay fair. */
export function fallSpeed(base, perWave, max, wave) {
  return Math.min(max, base + perWave * (wave - 1));
}

/** Wave-scaled spawn interval between embers, floored so the screen never floods. */
export function spawnInterval(wave) {
  return Math.max(
    CONFIG.spawn.minInterval,
    CONFIG.spawn.emberInterval - CONFIG.spawn.intervalPerWave * (wave - 1),
  );
}

/** Chance that a spawn slot becomes a void shard instead of an ember. */
export function shardChance(wave) {
  return Math.min(
    CONFIG.spawn.maxShardChance,
    CONFIG.spawn.shardChance + CONFIG.spawn.shardChancePerWave * (wave - 1),
  );
}
