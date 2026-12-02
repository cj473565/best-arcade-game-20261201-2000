// The things that fall: fruit to catch, stones to dodge, and the rare nova.
// Each kind carries its own points, colour and glow so the eye sorts friend
// from threat in a glance.

import { pick, range } from './random.js';

export const FRUIT_KINDS = {
  starfruit: { points: 10, radius: 15, color: '#ffd166', glow: '#ff9f1c', weight: 55 },
  moonmelon: { points: 30, radius: 17, color: '#4ecdc4', glow: '#2a9d8f', weight: 28 },
  nova: { points: 100, radius: 19, color: '#ff5d8f', glow: '#ff2e63', weight: 5 },
  // Golden fruit: rare, slow, worth 250 — the greedy catch that makes you
  // cross the whole basket for one fruit while stones rain down.
  goldfruit: { points: 250, radius: 16, color: '#ffe066', glow: '#ffd60a', weight: 3 },
};

export const STONE = { radius: 17, color: '#8d99ae', glow: '#ef233c' };

export class Falling {
  constructor(kind, x, y, speed, sway) {
    this.kind = kind; // 'starfruit' | 'moonmelon' | 'nova' | 'stone' | 'comet'
    this.x = x;
    this.y = y;
    this.speed = speed;
    this.sway = sway;
    this.phase = Math.random() * Math.PI * 2;
    this.spin = 0;
    this.vx = 0;
    this.caught = false;
    this.missed = false;
  }

  get radius() {
    return this.kind === 'stone' || this.kind === 'comet' ? STONE.radius : FRUIT_KINDS[this.kind].radius;
  }

  get points() {
    return this.kind === 'stone' || this.kind === 'comet' ? 0 : FRUIT_KINDS[this.kind].points;
  }

  update(dt) {
    this.y += this.speed * dt;
    this.spin += dt * 2;
    if (this.kind === 'comet') {
      this.x += this.vx * dt;
    } else {
      this.x += Math.sin(this.phase + this.y * 0.012) * this.sway * dt;
    }
  }
}

export class Basket {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.w = 116;
    this.h = 30;
    this.x = width / 2;
    this.y = height - 56;
    this.speed = 560;
    this.tilt = 0;
  }

  get mouth() {
    return { left: this.x - this.w / 2, right: this.x + this.w / 2, top: this.y - this.h / 2 };
  }

  move(dir, dt) {
    this.x += dir * this.speed * dt;
    this.tilt = dir * 0.12;
    this.clamp();
  }

  follow(targetX, dt) {
    const dx = targetX - this.x;
    const step = Math.max(-this.speed * dt, Math.min(this.speed * dt, dx));
    this.x += step;
    this.tilt = Math.max(-0.14, Math.min(0.14, dx * 0.0012));
    this.clamp();
  }

  clamp() {
    this.x = Math.max(this.w / 2 + 6, Math.min(this.width - this.w / 2 - 6, this.x));
  }
}

export class Particle {
  constructor(x, y, vx, vy, color, life) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 260 * dt;
    this.life -= dt;
  }
}

export class Popup {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 0.9;
  }

  update(dt) {
    this.y -= 46 * dt;
    this.life -= dt;
  }
}

// Decides what falls next: fruit is the staple, stones get likelier as the
// waves climb, and a nova is scheduled every so often as the risk-reward
// moment of the round.
export class Spawner {
  constructor(rng, width) {
    this.rng = rng;
    this.width = width;
    this.timer = 0.6;
    this.novaTimer = 14;
  }

  intervalFor(wave) {
    return Math.max(0.42, 0.95 - wave * 0.07);
  }

  stoneChanceFor(wave) {
    return Math.min(0.34, 0.1 + wave * 0.025);
  }

  speedFor(wave) {
    return range(this.rng, 130, 210) * (1 + (wave - 1) * 0.09);
  }

  next(dt, wave) {
    this.timer -= dt;
    this.novaTimer -= dt;
    const spawned = [];
    if (this.timer <= 0) {
      this.timer = this.intervalFor(wave);
      const x = range(this.rng, 40, this.width - 40);
      if (this.novaTimer <= 0) {
        this.novaTimer = range(this.rng, 13, 18);
        spawned.push(new Falling('nova', x, -24, this.speedFor(wave) * 1.35, 26));
      } else if (this.rng() < this.stoneChanceFor(wave)) {
        const stone = new Falling('stone', x, -24, this.speedFor(wave) * 1.05, 12);
        spawned.push(stone);
      } else {
        const roll = this.rng() * 100;
        const kind =
          roll < FRUIT_KINDS.goldfruit.weight
            ? 'goldfruit'
            : roll < FRUIT_KINDS.goldfruit.weight + FRUIT_KINDS.starfruit.weight
              ? 'starfruit'
              : 'moonmelon';
        const golden = kind === 'goldfruit';
        spawned.push(new Falling(kind, x, -24, this.speedFor(wave) * (golden ? 0.7 : 1), 34));
      }
    }
    // A comet streaks across from a random side every wave from wave 3 on.
    if (wave >= 3 && this.rng() < dt * 0.06 * (wave - 2)) {
      const fromLeft = this.rng() < 0.5;
      const comet = new Falling('comet', fromLeft ? -30 : this.width + 30, range(this.rng, 90, 300), range(this.rng, 240, 320), 0);
      comet.vx = fromLeft ? range(this.rng, 260, 380) : -range(this.rng, 260, 380);
      spawned.push(comet);
    }
    return spawned;
  }
}

export function burst(particles, x, y, color, count, rng) {
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const speed = range(rng, 60, 260);
    particles.push(new Particle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 60, color, range(rng, 0.4, 0.8)));
  }
}
