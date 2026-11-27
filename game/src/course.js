// Builds the deterministic course from a seed: rings, cloud towers, ridgelines, runway, rain drops, and wind schedule.
import { createNoise } from './random.js';

export function createCourse(rng) {
  const noise = createNoise(rng);

  // 6 marker rings along the storm corridor (item 3)
  const rings = [];
  for (let i = 0; i < 6; i++) {
    const z = 700 + i * 900;
    const x = (rng() - 0.5) * 90;
    const y = 350 + (rng() - 0.5) * 130;
    rings.push({ id: i + 1, x, y, z, radius: 45, passed: false, nearPassed: false });
  }

  // Runway at the end (item 3)
  const runway = {
    x: 0,
    y: 120,
    zStart: 5600,
    zEnd: 6350,
    width: 90,
  };

  // Cloud tower clusters along both sides of the corridor (item 3, item 9)
  const cloudTowers = [];
  for (let z = 400; z <= 5400; z += 200) {
    for (const side of [-1, 1]) {
      const baseRadius = 150 + rng() * 80;
      const x = (side * 470) + (rng() - 0.5) * 60;
      const y = 200 + rng() * 300;
      const towerZ = z + (rng() - 0.5) * 60;
      const height = 700 + rng() * 400;

      // 9-13 overlapping ellipses (lobes) built once from seeded rng (item 9)
      const lobeCount = 9 + Math.floor(rng() * 5);
      const lobes = [];
      for (let l = 0; l < lobeCount; l++) {
        lobes.push({
          dx: (rng() - 0.5) * baseRadius * 0.9,
          dy: (rng() - 0.5) * baseRadius * 0.6,
          rx: baseRadius * (0.5 + rng() * 0.5),
          ry: baseRadius * (0.3 + rng() * 0.4),
        });
      }

      cloudTowers.push({
        x,
        y,
        z: towerZ,
        baseRadius,
        height,
        lobes,
      });
    }
  }

  // Pre-generate static rain drops from seeded rng (item 2)
  const rainDrops = [];
  for (let i = 0; i < 220; i++) {
    rainDrops.push({
      x: rng() * 1280,
      y: rng() * 720,
      len: 15 + rng() * 25,
      speed: 600 + rng() * 400,
    });
  }

  // Ridgeline sampling function for three layers (far, mid, near) with runway flattening (item 4)
  function getRidgeHeight(x, z, layer) {
    const scale = layer === 0 ? 0.001 : layer === 1 ? 0.002 : 0.0035;
    const amp = layer === 0 ? 620 : layer === 1 ? 340 : 120;
    const base = layer === 0 ? 250 : layer === 1 ? 160 : 80;
    const naturalHeight = base + noise(x * scale + z * 0.0005 * layer) * amp;

    // Flatten terrain under the strip: getRidgeHeight must return runway.y inside the runway footprint
    // (z between zStart - 250 and zEnd + 250, |x| <= 260) with a smooth ramp over the 250 m outside it.
    const zBuffer = 250;
    const xBuffer = 260;
    const zStartFlat = runway.zStart - zBuffer;
    const zEndFlat = runway.zEnd + zBuffer;

    if (z >= zStartFlat && z <= zEndFlat && Math.abs(x) <= xBuffer) {
      const dz = Math.min(z - zStartFlat, zEndFlat - z);
      const dx = xBuffer - Math.abs(x);
      const distFromEdge = Math.min(dz, dx);
      if (distFromEdge < zBuffer) {
        const t = distFromEdge / zBuffer;
        const smoothT = t * t * (3 - 2 * t);
        return naturalHeight * (1 - smoothT) + runway.y * smoothT;
      }
      return runway.y;
    }

    return naturalHeight;
  }

  return {
    rings,
    runway,
    cloudTowers,
    rainDrops,
    getRidgeHeight,
  };
}
