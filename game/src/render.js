// Everything the eye sees: the night sky, the HUD, the basket, the falling
// fruit and stones, and the title, pause and game-over screens. All art is
// drawn with canvas paths, so the game ships no image files at all.

import { WIDTH, HEIGHT, MAX_LIVES } from './game.js';
import { FRUIT_KINDS, STONE } from './entities.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(game) {
    const ctx = this.ctx;
    ctx.save();
    if (game.shake > 0) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }
    this.drawSky(ctx, game);
    this.drawFalling(ctx, game);
    this.drawBasket(ctx, game);
    this.drawParticles(ctx, game);
    this.drawPopups(ctx, game);
    this.drawHud(ctx, game);
    if (game.state === 'title') this.drawTitle(ctx, game);
    if (game.state === 'paused') this.drawPaused(ctx);
    if (game.state === 'over') this.drawGameOver(ctx, game);
    if (game.flash > 0) {
      ctx.fillStyle = `rgba(255, 93, 143, ${game.flash * 0.18})`;
      ctx.fillRect(-20, -20, WIDTH + 40, HEIGHT + 40);
    }
    ctx.restore();
  }

  drawSky(ctx, game) {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, '#0b1026');
    sky.addColorStop(0.55, '#16224f');
    sky.addColorStop(1, '#2a1a4d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // A low moon the fruit fall past, and a horizon glow over the orchard.
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.arc(830, 90, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0d9b8';
    ctx.beginPath();
    ctx.arc(818, 82, 8, 0, Math.PI * 2);
    ctx.arc(842, 98, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const horizon = ctx.createLinearGradient(0, HEIGHT - 120, 0, HEIGHT);
    horizon.addColorStop(0, 'rgba(120, 80, 200, 0)');
    horizon.addColorStop(1, 'rgba(120, 80, 200, 0.28)');
    ctx.fillStyle = horizon;
    ctx.fillRect(0, HEIGHT - 120, WIDTH, 120);

    for (const star of game.stars) {
      const alpha = 0.35 + 0.45 * Math.abs(Math.sin(game.time * 1.6 + star.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#dfe6ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Two shooting stars streaking across the sky, so the night feels alive.
    for (const [sx, sy, len] of [[180, 120, 70], [620, 70, 90]]) {
      const slide = (game.time * 24) % 240;
      const grad = ctx.createLinearGradient(sx + slide, sy, sx + slide - len, sy + len * 0.32);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx + slide, sy);
      ctx.lineTo(sx + slide - len, sy + len * 0.32);
      ctx.stroke();
    }
    ctx.fillStyle = '#0a0e20';
    ctx.fillRect(0, HEIGHT - 14, WIDTH, 14);
    ctx.fillStyle = '#1d2b52';
    ctx.fillRect(0, HEIGHT - 14, WIDTH, 2);
  }

  drawFalling(ctx, game) {
    for (const item of game.falling) {
      if (item.kind === 'stone' || item.kind === 'comet') this.drawStone(ctx, item);
      else this.drawFruit(ctx, item);
    }
  }

  drawFruit(ctx, item) {
    const kind = FRUIT_KINDS[item.kind];
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.shadowColor = kind.glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = kind.color;
    if (item.kind === 'starfruit') {
      // A five-point star: the staple reads as a star at a glance.
      this.starPath(ctx, 0, 0, kind.radius + 3, kind.radius - 6);
      ctx.fill();
    } else if (item.kind === 'moonmelon') {
      // A crescent moon: outer circle minus an offset inner circle, one
      // even-odd path so the sky behind it stays untouched.
      ctx.beginPath();
      ctx.arc(0, 0, kind.radius, 0, Math.PI * 2);
      ctx.arc(7, -4, kind.radius - 2, 0, Math.PI * 2);
      ctx.fill('evenodd');
      ctx.shadowBlur = 0;
    } else if (item.kind === 'nova') {
      // A radiant orb: rays around the core so it screams "grab me".
      ctx.beginPath();
      ctx.arc(0, 0, kind.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = kind.color;
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + item.spin * 0.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (kind.radius + 3), Math.sin(a) * (kind.radius + 3));
        ctx.lineTo(Math.cos(a) * (kind.radius + 11), Math.sin(a) * (kind.radius + 11));
        ctx.stroke();
      }
    } else if (item.kind === 'goldfruit') {
      // A faceted diamond: the rare 250-point prize, unmistakable.
      ctx.beginPath();
      ctx.moveTo(0, -kind.radius - 4);
      ctx.lineTo(kind.radius, 0);
      ctx.lineTo(0, kind.radius + 4);
      ctx.lineTo(-kind.radius, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      this.starPath(ctx, 0, 1, 7, 3.2);
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.shadowBlur = 0;
    if (item.kind === 'starfruit') {
      // A five-point star cut into the starfruit's face, and a leaf on top.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      this.starPath(ctx, 0, 1, 7, 3.2);
      ctx.fill();
      ctx.strokeStyle = '#2f9e44';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -kind.radius);
      ctx.quadraticCurveTo(6, -kind.radius - 8, 12, -kind.radius - 6);
      ctx.stroke();
    } else if (item.kind === 'nova') {
      // A bright core dot so the orb reads at a glance.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  starPath(ctx, cx, cy, outer, inner) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  drawStone(ctx, item) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.spin * 0.4);
    ctx.shadowColor = STONE.glow;
    ctx.shadowBlur = 10;
    ctx.fillStyle = STONE.color;
    ctx.beginPath();
    ctx.moveTo(-16, -8);
    ctx.lineTo(-6, -16);
    ctx.lineTo(10, -14);
    ctx.lineTo(17, -2);
    ctx.lineTo(12, 12);
    ctx.lineTo(-2, 16);
    ctx.lineTo(-15, 8);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ef233c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4, 10);
    ctx.stroke();
    ctx.fillStyle = '#ef233c';
    ctx.beginPath();
    ctx.arc(-6, -6, 2.4, 0, Math.PI * 2);
    ctx.arc(7, 4, 2.4, 0, Math.PI * 2);
    ctx.fill();
    if (item.kind === 'comet') {
      ctx.rotate(-item.spin * 0.4);
      ctx.strokeStyle = 'rgba(239, 35, 60, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-item.vx * 0.12, 0);
      ctx.lineTo(-16, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBasket(ctx, game) {
    const b = game.basket;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.tilt);
    ctx.shadowColor = '#f4a261';
    ctx.shadowBlur = 14;
    // Woven basket: a trapezoid body with rim and weave lines.
    ctx.fillStyle = '#b5651d';
    ctx.beginPath();
    ctx.moveTo(-b.w / 2, -b.h / 2);
    ctx.lineTo(b.w / 2, -b.h / 2);
    ctx.lineTo(b.w / 2 - 14, b.h / 2);
    ctx.lineTo(-b.w / 2 + 14, b.h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(60, 30, 5, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-b.w / 2 + 10, -4);
    ctx.lineTo(b.w / 2 - 10, -4);
    ctx.moveTo(-b.w / 2 + 16, 8);
    ctx.lineTo(b.w / 2 - 16, 8);
    ctx.stroke();
    ctx.fillStyle = '#e76f51';
    ctx.beginPath();
    ctx.roundRect(-b.w / 2 - 4, -b.h / 2 - 6, b.w + 8, 10, 5);
    ctx.fill();
    ctx.restore();
  }

  drawParticles(ctx, game) {
    for (const p of game.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, game) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    for (const p of game.popups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.45));
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }

  drawHud(ctx, game) {
    ctx.save();
    ctx.textBaseline = 'top';
    // Lives: hearts in the top-left corner.
    for (let i = 0; i < MAX_LIVES; i++) {
      const x = 34 + i * 34;
      const y = 30;
      ctx.fillStyle = i < game.lives ? '#ff5d8f' : 'rgba(255, 255, 255, 0.18)';
      this.heartPath(ctx, x, y, 11);
      ctx.fill();
    }
    // Score: big, top-centre.
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(255, 209, 102, 0.8)';
    ctx.shadowBlur = 12;
    ctx.fillText(String(game.score).padStart(6, '0'), WIDTH / 2, 14);
    ctx.shadowBlur = 0;
    // Wave: top-right corner.
    ctx.textAlign = 'right';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`WAVE ${game.wave}`, WIDTH - 28, 20);
    // Combo: under the score while a streak is alive.
    if (game.combo >= 2) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#4ecdc4';
      ctx.fillText(`COMBO x${game.comboMultiplier}`, WIDTH / 2, 64);
    }
    // Fever: a nova catch doubles points for 5 seconds — shout it.
    if (game.fever > 0) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ff5d8f';
      ctx.shadowColor = 'rgba(255, 46, 99, 0.8)';
      ctx.shadowBlur = 10;
      ctx.fillText(`FEVER x2  ${game.fever.toFixed(1)}s`, WIDTH / 2, game.combo >= 2 ? 94 : 64);
      ctx.shadowBlur = 0;
    }
    // Mute state, bottom-right.
    ctx.textAlign = 'right';
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#5f6f9e';
    ctx.fillText(game.sounds.muted ? 'MUTED (M)' : 'SOUND ON (M)', WIDTH - 16, HEIGHT - 34);
    ctx.restore();
  }

  heartPath(ctx, cx, cy, size) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + size * 0.9);
    ctx.bezierCurveTo(cx - size * 1.3, cy, cx - size * 0.7, cy - size, cx, cy - size * 0.25);
    ctx.bezierCurveTo(cx + size * 0.7, cy - size, cx + size * 1.3, cy, cx, cy + size * 0.9);
    ctx.closePath();
  }

  overlay(ctx) {
    ctx.fillStyle = 'rgba(5, 7, 15, 0.72)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  panel(ctx, y, height) {
    ctx.fillStyle = 'rgba(11, 16, 38, 0.92)';
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(WIDTH / 2 - 300, y, 600, height, 16);
    ctx.fill();
    ctx.stroke();
  }

  drawTitle(ctx, game) {
    this.overlay(ctx);
    this.panel(ctx, 100, 420);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.shadowColor = 'rgba(255, 159, 28, 0.9)';
    ctx.shadowBlur = 22;
    ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('STARFALL', WIDTH / 2, 150);
    ctx.fillText('HARVEST', WIDTH / 2, 218);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#dfe6ff';
    ctx.font = '21px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Catch the falling fruit. Dodge the stones.', WIDTH / 2, 308);
    ctx.fillText('A streak builds your combo — a nova is worth 100.', WIDTH / 2, 338);
    ctx.fillStyle = '#ffe066';
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Golden fruit pays 250. A nova starts 5s of FEVER x2 points.', WIDTH / 2, 368);
    ctx.fillStyle = '#4ecdc4';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', WIDTH / 2, 400);
    ctx.fillStyle = '#5f6f9e';
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Mouse or ← → moves the basket  ·  3 lives  ·  P pauses', WIDTH / 2, 462);
    ctx.restore();
  }

  drawPaused(ctx) {
    this.overlay(ctx);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PAUSED', WIDTH / 2, 280);
    ctx.fillStyle = '#5f6f9e';
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Press P to keep playing', WIDTH / 2, 350);
    ctx.restore();
  }

  drawGameOver(ctx, game) {
    this.overlay(ctx);
    this.panel(ctx, 150, 380);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5d8f';
    ctx.shadowColor = 'rgba(255, 46, 99, 0.8)';
    ctx.shadowBlur = 18;
    ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('GAME OVER', WIDTH / 2, 195);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`FINAL SCORE  ${game.score}`, WIDTH / 2, 275);
    ctx.fillStyle = '#dfe6ff';
    ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`Wave reached: ${game.wave}      Best combo: x${game.bestCombo}`, WIDTH / 2, 335);
    ctx.fillText(`Fruit caught: ${game.catches}`, WIDTH / 2, 367);
    ctx.fillStyle = '#4ecdc4';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', WIDTH / 2, 445);
    ctx.restore();
  }
}
