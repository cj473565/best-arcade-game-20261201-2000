// Bootstrap and frame loop for Starfall Harvest. A `?shot=` query stages
// one frozen frame for a screenshot (start, play, wave, end); without it the
// game runs live. `?seed=` fixes the random sky for repeatable shots.

import { Game, WIDTH, HEIGHT } from './game.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { mulberry32 } from './random.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261201);
const rng = mulberry32(seed);

const sounds = new SoundBank();
const game = new Game(rng, sounds);
const renderer = new Renderer(canvas);
const input = new Input(canvas);

const shot = params.get('shot');
if (shot === 'start') game.stageTitle();
else if (shot === 'play') game.stagePlay();
else if (shot === 'wave') game.stageWave();
else if (shot === 'end') game.stageOver();

if (shot) {
  // A staged frame: draw once, frozen, so the screenshot is the same
  // every time it is taken.
  renderer.draw(game);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handleKeys();
    game.update(dt, input);
    renderer.draw(game);
    requestAnimationFrame(frame);
  }

  function handleKeys() {
    if (input.take('enter') || input.take(' ')) {
      sounds.unlock();
      if (game.state === 'title' || game.state === 'over') game.start();
    }
    if (input.takeClick()) {
      sounds.unlock();
      if (game.state === 'title' || game.state === 'over') game.start();
    }
    if (input.take('p') || input.take('escape')) {
      if (game.state === 'playing' || game.state === 'paused') game.togglePause();
    }
    if (input.take('m')) sounds.toggleMute();
    if (input.take('r') && game.state === 'over') game.start();
  }

  requestAnimationFrame(frame);
}

// Keep the logical size honest if the page is ever embedded elsewhere.
if (canvas.width !== WIDTH || canvas.height !== HEIGHT) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
}
