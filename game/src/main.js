// Boot, fixed-step loop, screen state machine, shot mode, and window.__storm exposure.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CRASH, EVENT_LANDED, EVENT_OVER } from './world.js';
import { createCamera } from './project.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART } from './input.js';
import { createRenderer } from './render.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER, SCREEN_WIN } from './render-hud.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const rng = createRandom(seed);
const world = createWorld(rng);
const camera = createCamera();
const renderer = createRenderer(canvas);

let currentScreen = SCREEN_TITLE;

// Expose window.__storm for testing / proof run
let globalStateSnapshot = {
  screen: 'title',
  altFt: 0,
  iasKt: 0,
  headingDeg: 0,
  ringsHit: 0,
  fuelPct: 100,
  damagePct: 0,
  score: 0,
  crashed: false,
  landed: false,
};

window.__storm = {
  get screen() { return currentScreen; },
  get state() { return globalStateSnapshot; },
};

function updateSnapshot() {
  const ac = world.state.aircraft;
  globalStateSnapshot = {
    screen: currentScreen,
    altFt: Math.round(ac.ay * 3.28084),
    iasKt: Math.round(ac.speed),
    headingDeg: Math.round((ac.heading * 180 / Math.PI + 360) % 360),
    ringsHit: ac.ringsHit,
    fuelPct: Math.round(ac.fuel),
    damagePct: Math.round(ac.damage),
    score: world.state.score,
    crashed: ac.crashed,
    landed: ac.landed,
  };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage off fallback
  }
}

function runShot(name) {
  const scene = stageShot(name, world, camera);
  currentScreen = scene.screen;
  updateSnapshot();

  let painted = 0;
  function paint() {
    renderer.draw(world.state, camera, currentScreen, scene.best, STEP);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(msg) {
    status.textContent = msg;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    currentScreen = SCREEN_PLAY;
    announce('Storm Runner started. Thread the rings and land on the ridge strip.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (currentScreen === SCREEN_TITLE || currentScreen === SCREEN_OVER || currentScreen === SCREEN_WIN)) {
      startGame();
    } else if (actions & ACTION_RESTART) {
      startGame();
    } else if (actions & ACTION_PAUSE && currentScreen === SCREEN_PLAY) {
      currentScreen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && currentScreen === SCREEN_PAUSED) {
      currentScreen = SCREEN_PLAY;
      announce('Resumed.');
    }
  }

  function step() {
    const controls = {
      pitch: input.pitch(),
      bank: input.bank(),
      throttleDelta: input.throttleDelta(),
    };

    const events = world.step(STEP, controls);
    camera.update(
      world.state.aircraft.ax,
      world.state.aircraft.ay,
      world.state.aircraft.az,
      world.state.aircraft.heading,
      STEP
    );

    if (events & EVENT_OVER) {
      if (world.state.aircraft.landed) {
        currentScreen = SCREEN_WIN;
      } else {
        currentScreen = SCREEN_OVER;
      }
      if (world.state.score > best) {
        best = world.state.score;
        saveBest(best);
      }
    }
    updateSnapshot();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    handleActions();

    if (currentScreen === SCREEN_PLAY) {
      while (accumulator >= STEP && currentScreen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      if (currentScreen === SCREEN_TITLE) {
        // Subtle drift in title screen background
        world.step(STEP, { pitch: 0, bank: 0, throttleDelta: 0 }, true);
        camera.update(
          world.state.aircraft.ax,
          world.state.aircraft.ay,
          world.state.aircraft.az,
          world.state.aircraft.heading,
          STEP
        );
      }
    }

    renderer.draw(world.state, camera, currentScreen, best, STEP);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && currentScreen === SCREEN_PLAY) {
      currentScreen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Storm Runner. Press Space or click to fly.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
