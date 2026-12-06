// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between three screens: title, play and win.
//
// ?seed=N fixes the stars, gulls and waves. ?shot=start|play|dialogue|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, SFX_BELL, SFX_CLICK, SFX_DOOR, SFX_FANFARE, SFX_GLASS, SFX_HORN, SFX_LOCKED, SFX_PAGE, SFX_PICKUP } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function playSfx(name) {
  if (name === SFX_PICKUP) audio.pickup();
  else if (name === SFX_LOCKED) audio.locked();
  else if (name === SFX_DOOR) audio.door();
  else if (name === SFX_PAGE) audio.page();
  else if (name === SFX_FANFARE) audio.fanfare();
  else if (name === SFX_BELL) {
    audio.bell();
    // The toll scatters the gulls: a startled cry over the water.
    audio.gull();
  }
  else if (name === SFX_HORN) audio.horn();
  else if (name === SFX_GLASS) audio.glass();
  else if (name === SFX_CLICK) audio.click();
}

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    audio.unlock();
    audio.startAmbient();
    world.start();
    screen = SCREEN_PLAY;
    announce('Playing. Find the key, read the note, fit the lens, ring the bell true, light the lamp.');
  }

  function handleInput() {
    const taken = input.take();
    if (taken.hoverChanged) audio.hover();
    if (taken.actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (taken.actions & ACTION_RESTART) {
      world.reset();
      screen = SCREEN_TITLE;
      announce('The Lantern Keeper. Click to begin.');
      return;
    }
    if (!(taken.actions & ACTION_CONFIRM)) return;
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_WIN) {
      world.reset();
      screen = SCREEN_TITLE;
      return;
    }
    if (!taken.clicked) {
      // A click on empty water or sky: the keeper offers a hint about
      // the next step, and the game carries on.
      const hint = world.hint();
      if (hint) playSfx(hint.sfx);
      announce(`${world.state.speaker}: ${world.state.dialogue}`);
      return;
    }
    const result = world.clickHotspot(taken.clicked);
    if (result) playSfx(result.sfx);
    if (result && result.won) {
      screen = SCREEN_WIN;
      announce('The light is back! The bay is safe tonight.');
    } else {
      announce(`${world.state.speaker}: ${world.state.dialogue}`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleInput();
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(world, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.stopAmbient();
    else if (world.state.started && screen === SCREEN_PLAY) audio.startAmbient();
  });

  announce('The Lantern Keeper. Click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
