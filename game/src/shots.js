// Staged screenshot scenes for ?shot=start|cover|gate|approach|win.
import { STEP } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN } from './render-hud.js';

export function stageShot(name, world, camera) {
  world.reset();
  for (const ring of world.state.course.rings) {
    ring.passed = false;
  }
  const ac = world.state.aircraft;

  let screen = SCREEN_PLAY;
  let bestScore = 2500;

  let targetAx = 0;
  let targetAy = 420;
  let targetAz = 120;
  let targetSpeed = 130;
  let targetHeading = 0;
  let targetRoll = 0;
  let targetPitch = 0;
  let targetThrottle = 65;
  let targetFuel = 100;
  let targetDamage = 0;
  let targetRingsHit = 0;
  let targetScore = 0;
  let passedCount = 0;
  let isLanded = false;
  let lightning = false;
  let lightningBolt = [];
  let gustWarning = false;
  let gustMag = 0;

  if (name === 'start') {
    screen = SCREEN_TITLE;
    targetAx = 0;
    targetAy = 420;
    targetAz = 120;
    targetSpeed = 130;
    targetHeading = 0;
    targetRoll = 0;
    targetPitch = 0;
    targetThrottle = 65;
    targetFuel = 100;
    targetDamage = 0;
    targetRingsHit = 0;
    targetScore = 0;
    passedCount = 0;
  } else if (name === 'cover') {
    screen = SCREEN_PLAY;
    targetAx = -188.4;
    targetAy = 451.3;
    targetAz = 2237.9;
    targetSpeed = 142;
    targetHeading = 0.610865;
    targetRoll = 0.21;
    targetPitch = 0.03;
    targetThrottle = 72;
    targetFuel = 78;
    targetDamage = 4;
    targetRingsHit = 2;
    targetScore = 750;
    passedCount = 2;
    lightning = true;
    const boltPts = [{ x: 640 + 40, y: 120 }];
    let bx = 640 + 40;
    let by = 120;
    for (let k = 1; k < 14; k++) {
      bx += (Math.sin(k * 4.1) * 30);
      by += (380 - 120) / 13;
      boltPts.push({ x: bx, y: by });
    }
    lightningBolt = boltPts;
  } else if (name === 'gate') {
    screen = SCREEN_PLAY;
    targetAx = -193.0;
    targetAy = 314.1;
    targetAz = 3274.1;
    targetSpeed = 168;
    targetHeading = 0.890118;
    targetRoll = -0.16;
    targetPitch = 0.05;
    targetThrottle = 88;
    targetFuel = 61;
    targetDamage = 12;
    targetRingsHit = 3;
    targetScore = 1250;
    passedCount = 3;
    gustWarning = true;
    gustMag = 0.046; // 14 kt
  } else if (name === 'approach') {
    screen = SCREEN_PLAY;
    targetAx = -6;
    targetAy = 150;
    targetAz = 5200;
    targetSpeed = 128;
    targetHeading = 0;
    targetRoll = 0;
    targetPitch = -0.04;
    targetThrottle = 42;
    targetFuel = 38;
    targetDamage = 18;
    targetRingsHit = 6;
    targetScore = 2750;
    passedCount = 6;
  } else if (name === 'win') {
    screen = SCREEN_WIN;
    targetAx = -6;
    targetAy = 150;
    targetAz = 5200;
    targetSpeed = 128;
    targetHeading = 0;
    targetRoll = 0;
    targetPitch = -0.04;
    targetThrottle = 42;
    targetFuel = 38;
    targetDamage = 18;
    targetRingsHit = 6;
    isLanded = true;
    targetScore = 2750;
    bestScore = 2750;
    passedCount = 6;
  } else {
    screen = SCREEN_TITLE;
  }

  // Run 90 simulation steps FIRST
  for (let i = 0; i < 90; i++) {
    const controls = { pitch: 0, bank: 0, throttleDelta: 0 };
    world.step(STEP, controls, true);
    camera.update(ac.ax, ac.ay, ac.az, ac.heading, STEP);
  }

  // THEN assign exact pose and counters AFTER settle steps
  ac.ax = targetAx;
  ac.ay = targetAy;
  ac.az = targetAz;
  ac.speed = targetSpeed;
  ac.heading = targetHeading;
  ac.roll = targetRoll;
  ac.pitch = targetPitch;
  ac.throttle = targetThrottle;
  ac.fuel = targetFuel;
  ac.damage = targetDamage;
  ac.ringsHit = targetRingsHit;
  world.state.score = targetScore;

  for (let i = 0; i < world.state.course.rings.length; i++) {
    world.state.course.rings[i].passed = (i < passedCount);
  }

  ac.landed = isLanded;
  if (name === 'approach' || name === 'win') {
    ac.ay = 150;
    ac.crashed = false;
    if (name === 'win') ac.landed = true;
  }

  world.state.screen = screen;
  world.state.lightningActive = lightning;
  world.state.lightningBolt = lightningBolt;
  world.state.warnings = {
    stall: false,
    terrain: false,
    lightning: false,
    gust: gustWarning,
  };
  world.state.gustOffset = gustMag;

  camera.snap(ac.ax, ac.ay, ac.az, ac.heading);

  return { screen, best: bestScore };
}
