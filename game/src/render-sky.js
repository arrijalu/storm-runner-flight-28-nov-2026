// Sky, sun band, storm cloud towers, lightning flashes, and rain streaks.
import { FIELD, PALETTE } from './config.js';

export function createSkyRenderer() {
  function draw(context, camera, worldState, dt) {
    // 1. Sky background gradient (vertical gradient from skyTop through skyMid to haze)
    const horizonY = FIELD.height * 0.38;
    const grad = context.createLinearGradient(0, 0, 0, horizonY);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(0.85, '#7e93a4');
    grad.addColorStop(1, PALETTE.haze);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, horizonY);

    // Vertical gradient below horizon: '#3d4f5e' at horizon to PALETTE.ground at bottom
    const groundGrad = context.createLinearGradient(0, horizonY, 0, FIELD.height);
    groundGrad.addColorStop(0, '#3d4f5e');
    groundGrad.addColorStop(1, PALETTE.ground);
    context.fillStyle = groundGrad;
    context.fillRect(0, horizonY, FIELD.width, FIELD.height - horizonY);

    // 2. Soft radial glow at horizon on the sun side (x about 62% of width), radius 300, squashed to 0.42 height
    const sunX = FIELD.width * 0.62;
    const radialGlow = context.createRadialGradient(0, 0, 0, 0, 0, 300);
    radialGlow.addColorStop(0, 'rgba(240, 180, 106, 0.30)');
    radialGlow.addColorStop(0.45, 'rgba(201, 138, 82, 0.12)');
    radialGlow.addColorStop(1, 'transparent');
    context.save();
    context.translate(sunX, horizonY);
    context.scale(1, 0.42);
    context.fillStyle = radialGlow;
    context.beginPath();
    context.arc(0, 0, 300, 0, Math.PI * 2);
    context.fill();
    context.restore();

    // Horizon hot core: 2 px line only 380 px wide centred on the sun, rgba(240,180,106,0.45)
    context.fillStyle = 'rgba(240, 180, 106, 0.45)';
    context.fillRect(sunX - 190, horizonY - 1, 380, 2);

    // 3. Storm towers (far to near sorting) - item 6
    const towers = [...worldState.course.cloudTowers];
    towers.sort((a, b) => {
      const projA = camera.project(a.x, a.y, a.z);
      const projB = camera.project(b.x, b.y, b.z);
      return (projB?.forward ?? 0) - (projA?.forward ?? 0);
    });

    for (const tower of towers) {
      const proj = camera.project(tower.x, tower.y, tower.z);
      if (!proj) continue;

      const scale = proj.scale;
      const r = tower.baseRadius * scale;
      if (r < 3 || proj.x < -200 || proj.x > FIELD.width + 200 || proj.forward < 6) continue;

      context.save();
      context.translate(proj.x, proj.y);

      // Vertical development column (120 px tall unscaled, from base up to top)
      const colHeight = 120 * scale;
      const r_base = tower.baseRadius * scale;

      const ellipseDefs = [
        { dy: -colHeight * 0.25, rx: r_base * 1.2, ry: r_base * 0.5 },
        { dy: -colHeight * 0.60, rx: r_base * 0.9, ry: r_base * 0.4 },
        { dy: -colHeight * 0.90, rx: r_base * 0.6, ry: r_base * 0.3 },
      ];

      for (const ed of ellipseDefs) {
        context.fillStyle = PALETTE.cloudShadow;
        context.beginPath();
        context.ellipse(0, ed.dy, ed.rx, ed.ry, 0, 0, Math.PI * 2);
        context.fill();

        context.strokeStyle = PALETTE.stormEdge;
        context.lineWidth = 2;
        context.beginPath();
        context.ellipse(0, ed.dy, ed.rx, ed.ry, 0, Math.PI, Math.PI * 2);
        context.stroke();
      }

      // Anvil at the top: one wide flat ellipse 1.6x tower radius at the top in PALETTE.stormCore with a warm 2 px rim on its upper edge
      const anvilDy = -colHeight;
      const anvilRx = r_base * 1.6;
      const anvilRy = r_base * 0.3;

      context.fillStyle = PALETTE.stormCore;
      context.beginPath();
      context.ellipse(0, anvilDy, anvilRx, anvilRy, 0, 0, Math.PI * 2);
      context.fill();

      context.strokeStyle = PALETTE.horizonWarm;
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(0, anvilDy, anvilRx, anvilRy, 0, Math.PI, Math.PI * 2);
      context.stroke();

      // Draw each lobe of the cloud tower cluster
      if (tower.lobes && tower.lobes.length) {
        for (const lobe of tower.lobes) {
          const lx = lobe.dx * scale;
          const ly = lobe.dy * scale;
          const lrx = lobe.rx * scale;
          const lry = lobe.ry * scale;

          // Wide dark base (stormCore)
          context.fillStyle = PALETTE.stormCore;
          context.beginPath();
          context.ellipse(lx, ly + lry * 0.3, lrx, lry * 0.8, 0, 0, Math.PI * 2);
          context.fill();

          // Body of lobes in cloudShadow
          context.fillStyle = PALETTE.cloudShadow;
          context.beginPath();
          context.ellipse(lx, ly, lrx * 0.9, lry * 0.7, 0, 0, Math.PI * 2);
          context.fill();

          // Lit tops in stormEdge
          context.fillStyle = PALETTE.stormEdge;
          context.beginPath();
          context.ellipse(lx, ly - lry * 0.2, lrx * 0.8, lry * 0.5, 0, Math.PI, Math.PI * 2);
          context.fill();

          // 2 px warm rim on upper-left edge in horizonWarm
          context.strokeStyle = PALETTE.horizonWarm;
          context.lineWidth = 2;
          context.beginPath();
          context.ellipse(lx, ly - lry * 0.2, lrx * 0.8, lry * 0.5, 0, Math.PI * 1.5, Math.PI * 2);
          context.stroke();
        }
      }

      context.restore();
    }

    // 4. Lightning flash & bolt
    if (worldState.lightningActive) {
      context.fillStyle = 'rgba(255, 255, 255, 0.12)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);

      if (worldState.lightningBolt && worldState.lightningBolt.length > 1) {
        context.strokeStyle = '#ffffff';
        context.lineWidth = 2;
        context.globalAlpha = 0.85;
        context.beginPath();
        context.moveTo(worldState.lightningBolt[0].x, worldState.lightningBolt[0].y);
        for (let i = 1; i < worldState.lightningBolt.length; i++) {
          context.lineTo(worldState.lightningBolt[i].x, worldState.lightningBolt[i].y);
        }
        context.stroke();
        context.globalAlpha = 1.0;
      }
    }

    // 5. Rain streaks (deterministic positions from worldState.course.rainDrops)
    const rainDrops = worldState.course.rainDrops;
    const gust = worldState.gustOffset;
    const aircraft = worldState.aircraft || { speed: 130 };
    const half = Math.floor(rainDrops.length / 2);

    context.lineWidth = 1.5;
    for (let i = 0; i < rainDrops.length; i++) {
      const drop = rainDrops[i];
      const len = drop.len * (0.6 + aircraft.speed / 220);
      drop.y += drop.speed * dt;
      if (drop.y > FIELD.height) drop.y = -len;
      drop.x += (gust * 25);
      drop.x = ((drop.x % FIELD.width) + FIELD.width) % FIELD.width;

      const x = drop.x;
      const y = drop.y;
      const x2 = x - len * 0.42 - gust * 300;
      const y2 = y + len;

      const isNear = i >= half;
      context.strokeStyle = PALETTE.rain;
      context.globalAlpha = isNear ? 0.7 : 0.35;

      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x2, y2);
      context.stroke();

      if (i % 10 === 0) {
        context.fillStyle = '#ffffff';
        context.globalAlpha = 0.8;
        context.beginPath();
        context.arc(x2, y2, 1, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalAlpha = 1.0;
  }

  return { draw };
}
