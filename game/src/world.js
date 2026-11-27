// The game's physics, fuel, damage, ring checkpoints, and landing test. step() advances
// one fixed step and returns event bit flags. No drawing here.
import { FLIGHT, STEP } from './config.js';
import { createCourse } from './course.js';

export const EVENT_RING = 1;
export const EVENT_HIT = 2;
export const EVENT_STALL = 4;
export const EVENT_CRASH = 8;
export const EVENT_LANDED = 16;
export const EVENT_OVER = 32;

export function createWorld(rng) {
  const course = createCourse(rng);

  function generateLightning() {
    let lx = 1280 * 0.4 + rng() * 200;
    let ly = 100;
    const pts = [{ x: lx, y: ly }];
    while (ly < 720 * 0.7) {
      lx += (rng() - 0.5) * 60;
      ly += 40 + rng() * 50;
      pts.push({ x: lx, y: ly });
    }
    return pts;
  }

  const aircraft = {
    ax: 0,
    ay: 400,          // starting altitude meters
    az: 0,            // starting forward meters
    speed: 130,       // knots
    heading: 0,       // radians (0 = +z north)
    pitch: 0,         // radians
    roll: 0,          // radians
    throttle: 65,     // percent 0..100
    fuel: 100,        // percent 100..0
    damage: 0,        // percent 0..100
    ringsHit: 0,
    crashed: false,
    landed: false,
    cause: '',
  };

  const state = {
    aircraft,
    course,
    elapsed: 0,
    distanceFlown: 0,
    score: 0,
    lightningTimer: 2.0,
    lightningActive: false,
    lightningBolt: [],
    gustOffset: 0,
    warnings: { stall: false, terrain: false, lightning: false, gust: false },
  };

  function reset() {
    aircraft.ax = 0;
    aircraft.ay = 450;
    aircraft.az = -200;
    aircraft.speed = FLIGHT.cruiseSpeed;
    aircraft.heading = 0;
    aircraft.pitch = 0;
    aircraft.roll = 0;
    aircraft.throttle = 65;
    aircraft.fuel = FLIGHT.fuelCapacity;
    aircraft.damage = 0;
    aircraft.ringsHit = 0;
    aircraft.crashed = false;
    aircraft.landed = false;
    aircraft.cause = '';
    state.elapsed = 0;
    state.distanceFlown = 0;
    state.score = 0;
    state.lightningTimer = 2.0;
    state.lightningActive = false;
    state.lightningBolt = generateLightning();
  }

  function step(dt, controls, autopilotMode = false) {
    if (aircraft.crashed || aircraft.landed) return EVENT_OVER;

    let events = 0;
    state.elapsed += dt;

    // Item 5: Clear all warnings at the start of every step
    state.warnings = { stall: false, terrain: false, lightning: false, gust: false };

    // Controls interpretation (pitch, bank, throttle)
    const targetPitchChange = controls.pitch * 1.5 * dt;
    aircraft.pitch += (targetPitchChange - aircraft.pitch) * Math.min(1, dt * 8);
    aircraft.pitch = Math.max(-0.7, Math.min(0.5, aircraft.pitch));

    const targetBank = controls.bank * 0.6; // max bank ~35 deg
    aircraft.roll += (targetBank - aircraft.roll) * Math.min(1, dt * 6);

    // Item 7: Gentle roll-induced altitude loss in hard banks (|roll| > 0.45 rad)
    if (Math.abs(aircraft.roll) > 0.45) {
      aircraft.ay -= (Math.abs(aircraft.roll) - 0.45) * 15 * dt;
    }

    if (controls.pitch < 0) {
      aircraft.ay += controls.pitch * 120 * dt;
    }

    // Turn rate proportional to bank and speed
    const turnRate = (aircraft.roll * 0.9 * aircraft.speed) / FLIGHT.cruiseSpeed;
    aircraft.heading += turnRate * dt;

    // Throttle change
    if (controls.throttleDelta !== 0) {
      aircraft.throttle = Math.max(0, Math.min(100, aircraft.throttle + controls.throttleDelta * 30 * dt));
    }

    // Speed chasing throttle and pitch
    const targetSpeed = 60 + (aircraft.throttle / 100) * 120 + aircraft.pitch * 50;
    aircraft.speed += (targetSpeed - aircraft.speed) * Math.min(1, dt * 2);

    // Item 7: Stall check (below 72 kt nose drops and aircraft loses altitude faster)
    const isStalled = aircraft.speed < FLIGHT.stallSpeed;
    state.warnings.stall = isStalled;
    if (isStalled) {
      aircraft.pitch -= 0.3 * dt;
      aircraft.ay -= 3.0 * dt;
      events |= EVENT_STALL;
    }

    // Item 3: Fuel burn rate (100% throttle burns 0.9%/s, 65% burns 0.585%/s)
    aircraft.fuel = Math.max(0, aircraft.fuel - (aircraft.throttle / 100) * FLIGHT.fuelBurnRate * dt);
    if (aircraft.fuel <= 0) {
      aircraft.throttle = 0;
    }

    // Motion in 3D world space
    const forwardSpeedMps = aircraft.speed * 0.514444; // knots to m/s
    state.distanceFlown += forwardSpeedMps * dt;

    const vx = Math.sin(aircraft.heading) * forwardSpeedMps;
    const vz = Math.cos(aircraft.heading) * forwardSpeedMps;
    const vy = Math.sin(aircraft.pitch) * forwardSpeedMps;

    const lastAz = aircraft.az;

    aircraft.ax += vx * dt;
    aircraft.ay += vy * dt;
    aircraft.az += vz * dt;

    // Squall line crosswind & turbulence push
    const windPush = Math.sin(state.elapsed * 1.5) * 4 * dt;
    aircraft.ax += windPush;
    state.gustOffset = windPush;
    state.warnings.gust = Math.abs(windPush) > 0.05;

    // Terrain collision check & landing test (Item 4)
    const groundHeight = course.getRidgeHeight(aircraft.ax, aircraft.az, 2);

    // Stall crash check (Item 7): if below 60 kt within 120 m of terrain, cause is STALL
    if (aircraft.speed < 60 && (aircraft.ay - groundHeight) < 120) {
      aircraft.crashed = true;
      aircraft.cause = 'STALL';
      events |= EVENT_CRASH | EVENT_OVER;
      return events;
    }

    if (aircraft.ay <= groundHeight + 4) {
      const onRunway = Math.abs(aircraft.ax) < course.runway.width / 2 &&
                       aircraft.az >= course.runway.zStart &&
                       aircraft.az <= course.runway.zEnd;

      // Landing test: speed < 160 kt, and vertical speed between -0.4 and -2.2 m/s (descent), inside strip footprint
      if (onRunway && aircraft.speed < 160 && vy >= -2.2 && vy <= -0.4 && (aircraft.ay - groundHeight) <= 4) {
        aircraft.landed = true;
        events |= EVENT_LANDED | EVENT_OVER;
        return events;
      } else {
        aircraft.crashed = true;
        aircraft.cause = 'TERRAIN IMPACT';
        events |= EVENT_CRASH | EVENT_OVER;
        return events;
      }
    }

    // Terrain warning
    state.warnings.terrain = (aircraft.ay - groundHeight) < 80;

    // Cloud core collision check
    for (const tower of course.cloudTowers) {
      const distXZ = Math.hypot(aircraft.ax - tower.x, aircraft.az - tower.z);
      if (distXZ < tower.baseRadius && aircraft.ay < tower.height) {
        aircraft.damage += 15 * dt;
        aircraft.ax += (aircraft.ax > tower.x ? 1 : -1) * 10 * dt;
        state.warnings.lightning = true;
        if (aircraft.damage >= FLIGHT.maxDamage) {
          aircraft.crashed = true;
          aircraft.cause = 'CLOUD CORE';
          events |= EVENT_CRASH | EVENT_OVER;
          return events;
        }
      }
    }

    // Item 6: Ring pass test must be a crossing test (lastAz < ring.z <= az), score 500 inside ring, 250 within 1.6 radius, 0 if miss outside 1.6 radius
    for (const ring of course.rings) {
      if (!ring.passed && lastAz < ring.z && aircraft.az >= ring.z) {
        const distToRing = Math.hypot(aircraft.ax - ring.x, aircraft.ay - ring.y);
        ring.passed = true;
        aircraft.ringsHit += 1;
        if (distToRing < ring.radius) {
          state.score += 500;
        } else if (distToRing < ring.radius * 1.6) {
          state.score += 250;
        } else {
          state.score += 0;
        }
        events |= EVENT_RING;
      }
    }

    // Lightning scheduler
    state.lightningTimer -= dt;
    if (state.lightningTimer <= 0) {
      state.lightningActive = true;
      state.lightningBolt = generateLightning();
      state.lightningTimer = 3 + rng() * 5;
    } else if (state.lightningTimer < 2.8) {
      state.lightningActive = false;
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
