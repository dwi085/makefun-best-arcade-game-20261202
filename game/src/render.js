/* Emberfall render — everything the player sees, drawn on one canvas.
   The HUD is part of the canvas so a screenshot always shows the score at
   the top, the lives in a corner and the wave number. */

import { CONFIG } from './config.js';

const { width, height, groundY } = CONFIG;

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
    this.shake = 0;
  }

  addShake(amount) {
    this.shake = Math.min(14, this.shake + amount);
  }

  /** Night sky, twinkling stars, distant hills and the ground line. */
  drawBackground(world, now) {
    const ctx = this.ctx;
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, CONFIG.colors.skyTop);
    sky.addColorStop(1, CONFIG.colors.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    for (const star of world.stars) {
      const alpha = 0.35 + 0.45 * Math.abs(Math.sin(now / 900 + star.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#cfd6ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Distant hills, two silhouettes.
    ctx.fillStyle = '#171233';
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.quadraticCurveTo(180, groundY - 90, 420, groundY - 20);
    ctx.quadraticCurveTo(640, groundY - 70, 960, groundY - 8);
    ctx.lineTo(960, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#100c26';
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.quadraticCurveTo(260, groundY - 46, 540, groundY - 10);
    ctx.quadraticCurveTo(760, groundY - 40, 960, groundY - 4);
    ctx.lineTo(960, groundY);
    ctx.closePath();
    ctx.fill();

    // Ground: a warm ember-lit strip.
    const ground = ctx.createLinearGradient(0, groundY, 0, height);
    ground.addColorStop(0, '#2a1a3a');
    ground.addColorStop(1, '#120a20');
    ctx.fillStyle = ground;
    ctx.fillRect(0, groundY, width, height - groundY);
    ctx.fillStyle = 'rgba(255, 140, 40, 0.35)';
    ctx.fillRect(0, groundY, width, 2);
  }

  /** A glowing orb: soft halo plus bright core. */
  glowOrb(ctx, x, y, r, core, glow) {
    const halo = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.6);
    halo.addColorStop(0, glow);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  /** A jagged void shard, spinning as it falls. */
  drawShard(ctx, item) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.spin);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, item.radius * 2.4);
    glow.addColorStop(0, 'rgba(182,120,255,0.5)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CONFIG.colors.shardCore;
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -item.radius * 1.5);
    ctx.lineTo(item.radius * 0.85, -item.radius * 0.2);
    ctx.lineTo(item.radius * 0.5, item.radius * 1.3);
    ctx.lineTo(-item.radius * 0.6, item.radius * 1.1);
    ctx.lineTo(-item.radius * 0.9, -item.radius * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2a0a4d';
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** A power-up: a rune circle with its letter. */
  drawPowerup(ctx, item) {
    const label = { aegis: 'A', slow: 'S', magnet: 'M' }[item.kind];
    const color = { aegis: '#5ee6ff', slow: '#8dff9e', magnet: '#ffb84d' }[item.kind];
    ctx.save();
    ctx.translate(item.x, item.y);
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, item.radius * 2.4);
    halo.addColorStop(0, color);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b0e24';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  }

  /** The Wisp-Keeper: a hooded lantern-keeper with a glowing lantern. */
  drawKeeper(ctx, keeper, now) {
    const { x, y } = keeper;
    const bob = Math.sin(now / 240) * 2.5;

    // Lantern glow under the keeper.
    const halo = ctx.createRadialGradient(x, y - 6, 4, x, y - 6, 86);
    halo.addColorStop(0, 'rgba(255, 190, 90, 0.4)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y - 6, 86, 0, Math.PI * 2);
    ctx.fill();

    // Aegis shield ring.
    if (keeper.shield) {
      ctx.strokeStyle = 'rgba(94, 230, 255, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - 6 + bob, keeper.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(94, 230, 255, 0.25)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(x, y - 6 + bob, keeper.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cloak: a deep violet hood shape.
    ctx.fillStyle = '#3b2d7a';
    ctx.beginPath();
    ctx.moveTo(x, y - 34 + bob);
    ctx.quadraticCurveTo(x + 24, y - 26 + bob, x + 20, y + 6 + bob);
    ctx.quadraticCurveTo(x + 10, y + 16 + bob, x, y + 16 + bob);
    ctx.quadraticCurveTo(x - 10, y + 16 + bob, x - 20, y + 6 + bob);
    ctx.quadraticCurveTo(x - 24, y - 26 + bob, x, y - 34 + bob);
    ctx.fill();
    ctx.strokeStyle = '#8f7bff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Face: two warm eyes in the hood's shadow.
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(x - 7, y - 14 + bob, 3.2, 0, Math.PI * 2);
    ctx.arc(x + 7, y - 14 + bob, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // The lantern, swinging at the keeper's side.
    const swing = Math.sin(now / 300) * 4;
    ctx.strokeStyle = '#c9a35a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 16, y - 2 + bob);
    ctx.lineTo(x + 24 + swing, y + 8 + bob);
    ctx.stroke();
    this.glowOrb(ctx, x + 24 + swing, y + 12 + bob, 7, '#ffe9a8', 'rgba(255, 180, 60, 0.8)');

    // Magnet shimmer when the magnet is active.
    if (keeper.magnetized) {
      ctx.strokeStyle = 'rgba(255, 184, 77, 0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(x, y - 6 + bob, keeper.radius + 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  /** Score at the top, lives in a corner, wave number, active effects. */
  drawHud(game) {
    const ctx = this.ctx;
    ctx.textBaseline = 'alphabetic';

    // Top bar.
    ctx.fillStyle = 'rgba(7, 8, 18, 0.55)';
    ctx.fillRect(0, 0, width, 52);

    // Score, centred at the top.
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCORE  ${game.score}`, width / 2, 35);
    if (game.combo > 1) {
      ctx.fillStyle = '#ffb84d';
      ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`COMBO x${game.combo}`, width / 2, 52 - 4);
    }

    // Lives, top-left corner, as little lantern flames.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfc8f5';
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('LIVES', 18, 22);
    for (let i = 0; i < game.lives; i++) {
      this.glowOrb(ctx, 30 + i * 30, 40, 6, '#ffd76a', 'rgba(255, 140, 40, 0.7)');
    }
    for (let i = game.lives; i < CONFIG.lives; i++) {
      ctx.fillStyle = 'rgba(120, 110, 160, 0.4)';
      ctx.beginPath();
      ctx.arc(30 + i * 30, 40, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wave, top-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#cfc8f5';
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('WAVE', width - 18, 22);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(game.wave), width - 18, 46);

    // Best score under the wave.
    ctx.fillStyle = '#8d86b8';
    ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST ${game.best}`, width - 18, 66);

    // Active power-up timers, under the lives.
    let ty = 78;
    const now = performance.now() / 1000;
    const effects = [];
    if (game.world.keeper.shield) effects.push(['AEGIS — shield up', '#5ee6ff']);
    if (now < game.world.keeper.slowUntil) effects.push([`SLOW — ${Math.ceil(game.world.keeper.slowUntil - now)}s`, '#8dff9e']);
    if (now < game.world.keeper.magnetUntil) effects.push([`MAGNET — ${Math.ceil(game.world.keeper.magnetUntil - now)}s`, '#ffb84d']);
    ctx.textAlign = 'left';
    for (const [text, color] of effects) {
      ctx.fillStyle = color;
      ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(text, 18, ty);
      ty += 18;
    }
  }

  drawTitle(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(7, 8, 18, 0.62)';
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('— A  ONE-SCREEN  ARCADE  GAME —', width / 2, 132);

    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 72px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('EMBERFALL', width / 2, 208);

    ctx.fillStyle = '#b7aef0';
    ctx.font = 'italic 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Keeper of the Last Light', width / 2, 244);

    ctx.fillStyle = '#e8e4ff';
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Catch the falling embers in your lantern. Dodge the void shards.', width / 2, 300);
    ctx.fillText('Every 12 embers the night deepens: faster falls, more shards.', width / 2, 326);

    ctx.fillStyle = '#8dff9e';
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('A  Aegis shield      S  Slow time      M  Magnet', width / 2, 372);

    ctx.fillStyle = '#cfc8f5';
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Move with  ←  →  or  A / D  —  or steer with the mouse', width / 2, 414);
    ctx.fillText('3 lives. A shard costs one life. An ember on the ground breaks your combo.', width / 2, 438);

    const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 280);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffb84d';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS  ENTER  OR  CLICK  TO  PLAY', width / 2, 500);
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#8d86b8';
    ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('P pause   ·   M mute   ·   R restart', width / 2, 540);
    if (game.best > 0) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`BEST SCORE  ${game.best}`, width / 2, 566);
    }
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(7, 8, 18, 0.6)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PAUSED', width / 2, height / 2 - 8);
    ctx.fillStyle = '#cfc8f5';
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Press P to keep playing', width / 2, height / 2 + 28);
  }

  drawGameOver(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(7, 8, 18, 0.72)';
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff7a7a';
    ctx.font = 'bold 54px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('THE LIGHT FADES', width / 2, 190);

    ctx.fillStyle = '#e8e4ff';
    ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('The last ember slipped through the dark.', width / 2, 232);

    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`FINAL SCORE  ${game.score}`, width / 2, 300);

    ctx.fillStyle = '#cfc8f5';
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`Wave reached: ${game.wave}    ·    Embers caught: ${game.embersCaught}    ·    Best: ${game.best}`, width / 2, 336);

    if (game.score >= game.best && game.score > 0) {
      ctx.fillStyle = '#8dff9e';
      ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('★ NEW BEST SCORE ★', width / 2, 376);
    }

    const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 280);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffb84d';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS  R  OR  CLICK  TO  PLAY  AGAIN', width / 2, 440);
    ctx.globalAlpha = 1;
  }

  /** One full frame for the given game state. */
  render(game, now) {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.88;
    } else {
      this.shake = 0;
    }

    this.drawBackground(game.world, now);

    for (const item of game.world.falling) {
      if (item.kind === 'ember') {
        this.glowOrb(ctx, item.x, item.y, item.radius, CONFIG.colors.emberCore, CONFIG.colors.emberGlow);
      } else if (item.kind === 'shard') {
        this.drawShard(ctx, item);
      } else {
        this.drawPowerup(ctx, item);
      }
    }

    for (const p of game.world.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.drawKeeper(ctx, game.world.keeper, now);

    for (const popup of game.world.popups) {
      ctx.globalAlpha = Math.max(0, 1 - popup.age / popup.life);
      ctx.fillStyle = popup.color;
      ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(popup.text, popup.x, popup.y);
    }
    ctx.globalAlpha = 1;

    this.drawHud(game);

    if (game.state === 'title') this.drawTitle(game);
    else if (game.state === 'paused') this.drawPaused();
    else if (game.state === 'over') this.drawGameOver(game);

    ctx.restore();
  }
}
