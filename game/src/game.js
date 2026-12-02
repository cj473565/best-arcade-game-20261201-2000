// The game itself: states, scoring, waves, collisions and the staged scenes
// the screenshots are taken from. One rule: catch the fruit, dodge the
// stones. The combo pays for streaks, the nova pays for risk.

import { Basket, Falling, Popup, Spawner, burst } from './entities.js';
import { FRUIT_KINDS } from './entities.js';

export const WIDTH = 960;
export const HEIGHT = 640;
export const CATCHES_PER_WAVE = 20;
export const MAX_LIVES = 3;

export class Game {
  constructor(rng, sounds) {
    this.rng = rng;
    this.sounds = sounds;
    this.state = 'title'; // title | playing | paused | over
    this.basket = new Basket(WIDTH, HEIGHT);
    this.spawner = new Spawner(rng, WIDTH);
    this.falling = [];
    this.particles = [];
    this.popups = [];
    this.score = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.catches = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.fever = 0; // seconds of double points left after a nova catch
    this.shake = 0;
    this.flash = 0;
    this.time = 0;
    this.stars = this.makeStars();
  }

  makeStars() {
    const stars = [];
    for (let i = 0; i < 110; i++) {
      stars.push({
        x: this.rng() * WIDTH,
        y: this.rng() * HEIGHT,
        r: 0.6 + this.rng() * 1.7,
        twinkle: this.rng() * Math.PI * 2,
        speed: 6 + this.rng() * 14,
      });
    }
    return stars;
  }

  reset() {
    this.state = 'playing';
    this.basket = new Basket(WIDTH, HEIGHT);
    this.spawner = new Spawner(this.rng, WIDTH);
    this.falling = [];
    this.particles = [];
    this.popups = [];
    this.score = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.catches = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.fever = 0;
    this.shake = 0;
    this.flash = 0;
  }

  start() {
    this.reset();
    this.sounds.unlock();
  }

  togglePause() {
    if (this.state === 'playing') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'playing';
  }

  update(dt, input) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
    for (const star of this.stars) {
      star.y += star.speed * dt;
      if (star.y > HEIGHT) {
        star.y = -2;
        star.x = this.rng() * WIDTH;
      }
    }
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.popups) p.update(dt);
    this.popups = this.popups.filter((p) => p.life > 0);
    if (this.state !== 'playing') return;

    if (this.fever > 0) this.fever = Math.max(0, this.fever - dt);
    const steer = input.steer();
    if (steer !== 0) this.basket.move(steer, dt);
    else if (input.pointerX !== null) this.basket.follow(input.pointerX, dt);

    for (const item of this.spawner.next(dt, this.wave)) {
      this.falling.push(item);
    }
    const mouth = this.basket.mouth;
    for (const item of this.falling) {
      item.update(dt);
      const inMouth =
        item.y + item.radius >= mouth.top &&
        item.y <= this.basket.y + 14 &&
        item.x >= mouth.left - 4 &&
        item.x <= mouth.right + 4;
      if (inMouth && !item.caught) {
        item.caught = true;
        this.onCatch(item);
      } else if (item.y - item.radius > HEIGHT && !item.caught) {
        item.missed = true;
        if (item.kind !== 'stone' && item.kind !== 'comet') {
          this.combo = 0; // a dropped fruit breaks the streak, not a life
        }
      } else if ((item.kind === 'comet' && (item.x < -60 || item.x > WIDTH + 60)) || item.y > HEIGHT + 80) {
        item.missed = true;
      }
    }
    this.falling = this.falling.filter((item) => !item.caught && !item.missed);

    if (this.catches >= CATCHES_PER_WAVE * this.wave) {
      this.wave += 1;
      this.popups.push(new Popup(WIDTH / 2, 200, `WAVE ${this.wave}`, '#ffd166'));
      this.sounds.wave();
    }
  }

  onCatch(item) {
    if (item.kind === 'stone' || item.kind === 'comet') {
      this.lives -= 1;
      this.combo = 0;
      this.shake = 12;
      burst(this.particles, item.x, item.y, '#ef233c', 22, this.rng);
      this.popups.push(new Popup(item.x, item.y - 20, 'OUCH!', '#ef233c'));
      this.sounds.hurt();
      if (this.lives <= 0) this.gameOver();
      return;
    }
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const multiplier = Math.min(this.combo, 5) * (this.fever > 0 ? 2 : 1);
    const gained = item.points * multiplier;
    this.score += gained;
    this.catches += 1;
    const color = FRUIT_KINDS[item.kind].color;
    burst(this.particles, item.x, item.y, color, item.kind === 'nova' ? 26 : 12, this.rng);
    this.popups.push(new Popup(item.x, item.y - 18, `+${gained}`, color));
    if (item.kind === 'nova') {
      this.flash = 0.9;
      this.fever = 5; // five seconds of double points — chase everything
      this.popups.push(new Popup(WIDTH / 2, 150, 'NOVA! FEVER x2', '#ff5d8f'));
      this.sounds.nova();
    } else {
      this.sounds.catch(this.combo);
    }
  }

  gameOver() {
    this.state = 'over';
    this.sounds.over();
  }

  get comboMultiplier() {
    return Math.min(Math.max(this.combo, 1), 5);
  }

  // ---- Staged scenes for the screenshots: fixed, readable frames ----
  // Each one builds the exact state a screenshot shows, so the cover and
  // the rest of the sheet are the game at its best, every time.

  stageTitle() {
    this.state = 'title';
    this.score = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.falling = [
      new Falling('starfruit', 300, 250, 0, 0),
      new Falling('moonmelon', 480, 180, 0, 0),
      new Falling('nova', 660, 300, 0, 0),
      new Falling('stone', 780, 200, 0, 0),
    ];
    this.basket.x = WIDTH / 2;
  }

  stagePlay() {
    this.state = 'playing';
    this.score = 2840;
    this.lives = 2;
    this.wave = 3;
    this.catches = 47;
    this.combo = 5;
    this.bestCombo = 5;
    this.fever = 3.2; // mid-fever: the badge shows, points are doubled
    this.falling = [
      new Falling('starfruit', 300, 210, 0, 0),
      new Falling('starfruit', 430, 330, 0, 0),
      new Falling('moonmelon', 560, 150, 0, 0),
      new Falling('nova', 700, 260, 0, 0),
      new Falling('goldfruit', 120, 180, 0, 0),
      new Falling('starfruit', 180, 420, 0, 0),
      new Falling('moonmelon', 820, 330, 0, 0),
      new Falling('starfruit', 880, 140, 0, 0),
      new Falling('stone', 640, 420, 0, 0),
      new Falling('stone', 250, 480, 0, 0),
    ];
    this.basket.x = 470;
    // A nova burst frozen mid-explosion around the nova.
    this.particles = [];
    burst(this.particles, 700, 260, '#ff5d8f', 18, this.rng);
    this.popups = [new Popup(430, 300, '+30', '#4ecdc4'), new Popup(700, 210, '+500', '#ff5d8f')];
  }

  stageWave() {
    this.state = 'playing';
    this.score = 3420;
    this.lives = 3;
    this.wave = 6;
    this.catches = 118;
    this.combo = 5;
    this.bestCombo = 5;
    const comet = new Falling('comet', 120, 180, 0, 0);
    comet.vx = 320;
    this.falling = [
      new Falling('starfruit', 250, 150, 0, 0),
      new Falling('moonmelon', 400, 260, 0, 0),
      new Falling('starfruit', 520, 120, 0, 0),
      new Falling('nova', 690, 320, 0, 0),
      new Falling('goldfruit', 760, 140, 0, 0),
      new Falling('moonmelon', 850, 420, 0, 0),
      new Falling('starfruit', 90, 340, 0, 0),
      new Falling('stone', 580, 440, 0, 0),
      new Falling('stone', 330, 380, 0, 0),
      comet,
    ];
    this.basket.x = 560;
    this.particles = [];
    burst(this.particles, 690, 320, '#ff5d8f', 14, this.rng);
    this.popups = [new Popup(690, 272, '+500', '#ff5d8f')];
  }

  stageOver() {
    this.state = 'over';
    this.score = 2840;
    this.lives = 0;
    this.wave = 7;
    this.catches = 132;
    this.combo = 0;
    this.bestCombo = 5;
    this.falling = [new Falling('starfruit', 300, 200, 0, 0), new Falling('stone', 660, 240, 0, 0)];
    this.basket.x = WIDTH / 2;
  }
}
