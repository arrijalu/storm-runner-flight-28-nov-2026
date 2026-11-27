// Camera management and 3D-to-2D perspective projection functions.
import { FIELD } from './config.js';

export const CAM_BACK = 26; // meters behind aircraft
export const CAM_UP = 7;    // meters above aircraft
export const FOV = 62 * (Math.PI / 180);
export const TAN_TILT = Math.tan(5 * Math.PI / 180); // downward tilt
export const F = (FIELD.width / 2) / Math.tan(FOV / 2);

export function createCamera() {
  let camX = 0;
  let camY = 150;
  let camZ = 0;
  let camHeading = 0;

  function update(ax, ay, az, aHeading, dt) {
    // Target camera position behind and above the aircraft
    const targetX = ax - Math.sin(aHeading) * CAM_BACK;
    const targetY = ay + CAM_UP;
    const targetZ = az - Math.cos(aHeading) * CAM_BACK;

    // Smooth lag toward target (~0.12s lag factor)
    const lag = Math.min(1, dt * 8);
    camX += (targetX - camX) * lag;
    camY += (targetY - camY) * lag;
    camZ += (targetZ - camZ) * lag;

    // Smooth heading lag using atan2 angle difference to avoid wrap-around jumps
    let diff = Math.atan2(Math.sin(aHeading - camHeading), Math.cos(aHeading - camHeading));
    camHeading += diff * Math.min(1, dt * 10);
  }

  function project(px, py, pz) {
    const dx = px - camX;
    const dy = py - camY;
    const dz = pz - camZ;

    const cosH = Math.cos(camHeading);
    const sinH = Math.sin(camHeading);

    // Rotate into camera space (right = x, forward = z, up = y)
    const right = dx * cosH - dz * sinH;
    const forward = dx * sinH + dz * cosH;
    const up = dy;

    if (forward < 6) return null; // behind or too close to clip plane

    const screenX = FIELD.width / 2 + (right * F) / forward;
    const screenY = FIELD.height / 2 - ((up + forward * TAN_TILT) * F) / forward;

    return {
      x: screenX,
      y: screenY,
      scale: F / forward,
      forward,
    };
  }

  function snap(ax, ay, az, aHeading) {
    camX = ax - Math.sin(aHeading) * CAM_BACK;
    camY = ay + CAM_UP;
    camZ = az - Math.cos(aHeading) * CAM_BACK;
    camHeading = aHeading;
  }

  return {
    update,
    snap,
    project,
    get pos() { return { x: camX, y: camY, z: camZ }; },
    get heading() { return camHeading; },
  };
}
