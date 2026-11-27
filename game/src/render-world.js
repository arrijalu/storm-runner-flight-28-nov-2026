// Ridgeline layers, ground plane, runway and approach lights, and 3D marker rings.
import { FIELD, FONT, PALETTE } from './config.js';
import { SCREEN_TITLE } from './render-hud.js';

export function createWorldRenderer() {
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function drawRidges(context, camera, worldState) {
    const course = worldState.course;
    const horizonY = FIELD.height * 0.38;

    // Low storm wall: solid band of PALETTE.stormCore from horizon line down 26 px, with a 2 px PALETTE.stormEdge top edge at 0.35 alpha, drawn before the far ridge.
    context.fillStyle = PALETTE.stormCore;
    context.fillRect(0, horizonY, FIELD.width, 26);
    context.strokeStyle = PALETTE.stormEdge;
    context.globalAlpha = 0.35;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, horizonY);
    context.lineTo(FIELD.width, horizonY);
    context.stroke();
    context.globalAlpha = 1.0;

    // Render layers from far to near: 0 (far), 1 (mid), 2 (near)
    const layers = [
      { zBand: 3200, color: '#5f7488', layerIndex: 0 },
      { zBand: 1800, color: '#465b6d', layerIndex: 1 },
      { zBand: 800, color: '#26343f', layerIndex: 2, rim: true, ground: true },
    ];

    for (const layer of layers) {
      const points = [];
      const stepX = 60;

      for (let wx = -3000; wx <= 3000; wx += stepX) {
        const wz = camera.pos.z + layer.zBand;
        const wy = course.getRidgeHeight(wx, wz, layer.layerIndex);
        const proj = camera.project(wx, wy, wz);
        if (proj) points.push({ wx, wz, ...proj });
      }

      if (points.length < 2) continue;

      // Ground plane under the near ridge down to bottom of field with vertical gradient from '#3b4f61' at ridge line to '#16212b' at bottom
      if (layer.ground) {
        const minY = Math.min(...points.map(p => p.y));
        const groundGrad = context.createLinearGradient(0, minY, 0, FIELD.height);
        groundGrad.addColorStop(0, '#3b4f61');
        groundGrad.addColorStop(1, '#16212b');
        context.fillStyle = groundGrad;
        context.beginPath();
        context.moveTo(points[0].x, FIELD.height);
        context.lineTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          context.lineTo(points[i].x, points[i].y);
        }
        context.lineTo(points[points.length - 1].x, FIELD.height);
        context.closePath();
        context.fill();

        // 40 px darker band ('#1a2733', 0.5) directly under the ridge line
        context.fillStyle = '#1a2733';
        context.globalAlpha = 0.5;
        context.beginPath();
        context.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          context.lineTo(points[i].x, points[i].y);
        }
        for (let i = points.length - 1; i >= 0; i--) {
          context.lineTo(points[i].x, points[i].y + 40);
        }
        context.closePath();
        context.fill();
        context.globalAlpha = 1.0;

        // Nine hatch lines in '#33485b' at 0.7 alpha
        context.strokeStyle = '#33485b';
        context.globalAlpha = 0.7;
        context.lineWidth = 1;
        for (let dz = 80; dz <= 720; dz += 80) {
          context.beginPath();
          let started = false;
          const wz = camera.pos.z + dz;
          for (let wx = -1400; wx <= 1400; wx += 60) {
            const wy = course.getRidgeHeight(wx, wz, layer.layerIndex);
            const proj = camera.project(wx, wy - 2, wz);
            if (!proj) continue;
            if (!started) {
              context.moveTo(proj.x, proj.y);
              started = true;
            } else {
              context.lineTo(proj.x, proj.y);
            }
          }
          context.stroke();
        }
        context.globalAlpha = 1.0;
      }

      // Ridges fill
      context.fillStyle = layer.color;
      context.beginPath();
      context.moveTo(points[0].x, FIELD.height);
      context.lineTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        context.lineTo(points[i].x, points[i].y);
      }
      context.lineTo(points[points.length - 1].x, FIELD.height);
      context.closePath();
      context.fill();

      // After the far and mid ridges, draw a flat haze veil over them (PALETTE.haze, 0.28 and 0.16)
      if (layer.layerIndex === 0) {
        context.fillStyle = PALETTE.haze;
        context.globalAlpha = 0.28;
        context.fill();
        context.globalAlpha = 1.0;
      } else if (layer.layerIndex === 1) {
        context.fillStyle = PALETTE.haze;
        context.globalAlpha = 0.16;
        context.fill();
        context.globalAlpha = 1.0;
      }

      // Near-ridge haze band (4 px, PALETTE.haze, 0.35) along near ridge top, and warm 2 px rim
      if (layer.rim) {
        context.strokeStyle = PALETTE.haze;
        context.globalAlpha = 0.35;
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(points[0].x, points[0].y + 2);
        for (let i = 1; i < points.length; i++) {
          context.lineTo(points[i].x, points[i].y + 2);
        }
        context.stroke();
        context.globalAlpha = 1.0;

        context.strokeStyle = PALETTE.horizonWarm;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          context.lineTo(points[i].x, points[i].y);
        }
        context.stroke();
      }
    }
  }

  function drawRunway(context, camera, worldState) {
    const runway = worldState.course.runway;

    const p1 = camera.project(-runway.width / 2, runway.y, runway.zStart);
    const p2 = camera.project(runway.width / 2, runway.y, runway.zStart);
    const p3 = camera.project(runway.width / 2, runway.y, runway.zEnd);
    const p4 = camera.project(-runway.width / 2, runway.y, runway.zEnd);

    const sl1 = camera.project(-runway.width / 2 - 6, runway.y, runway.zStart);
    const sl2 = camera.project(-runway.width / 2, runway.y, runway.zStart);
    const sl3 = camera.project(-runway.width / 2, runway.y, runway.zEnd);
    const sl4 = camera.project(-runway.width / 2 - 6, runway.y, runway.zEnd);

    const sr1 = camera.project(runway.width / 2, runway.y, runway.zStart);
    const sr2 = camera.project(runway.width / 2 + 6, runway.y, runway.zStart);
    const sr3 = camera.project(runway.width / 2 + 6, runway.y, runway.zEnd);
    const sr4 = camera.project(runway.width / 2, runway.y, runway.zEnd);

    if (p1 && p2) {
      if (p3 && p4 && p1.forward < 3500) {
        // Shoulder strips in '#2a3742'
        if (sl1 && sl2 && sl3 && sl4) {
          context.fillStyle = '#2a3742';
          context.beginPath();
          context.moveTo(sl1.x, sl1.y);
          context.lineTo(sl2.x, sl2.y);
          context.lineTo(sl3.x, sl3.y);
          context.lineTo(sl4.x, sl4.y);
          context.closePath();
          context.fill();
        }
        if (sr1 && sr2 && sr3 && sr4) {
          context.fillStyle = '#2a3742';
          context.beginPath();
          context.moveTo(sr1.x, sr1.y);
          context.lineTo(sr2.x, sr2.y);
          context.lineTo(sr3.x, sr3.y);
          context.lineTo(sr4.x, sr4.y);
          context.closePath();
          context.fill();
        }

        // Fill strip in '#41505e'
        context.fillStyle = '#41505e';
        context.beginPath();
        context.moveTo(p1.x, p1.y);
        context.lineTo(p2.x, p2.y);
        context.lineTo(p3.x, p3.y);
        context.lineTo(p4.x, p4.y);
        context.closePath();
        context.fill();

        // 2 px PALETTE.hudBright line along both long edges at 0.5
        context.strokeStyle = PALETTE.hudBright;
        context.globalAlpha = 0.5;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(p1.x, p1.y);
        context.lineTo(p4.x, p4.y);
        context.moveTo(p2.x, p2.y);
        context.lineTo(p3.x, p3.y);
        context.stroke();
        context.globalAlpha = 1.0;

        // Faint 1 px PALETTE.haze outline around the whole quad
        context.strokeStyle = PALETTE.haze;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(p1.x, p1.y);
        context.lineTo(p2.x, p2.y);
        context.lineTo(p3.x, p3.y);
        context.lineTo(p4.x, p4.y);
        context.closePath();
        context.stroke();
      }

      // Threshold bar across near end (height clamp(3, 10*scale, 10))
      context.strokeStyle = PALETTE.hudBright;
      context.lineWidth = clamp(3, 10 * p1.scale, 10);
      context.beginPath();
      context.moveTo(p1.x, p1.y);
      context.lineTo(p2.x, p2.y);
      context.stroke();

      // 10 centreline dashes (width clamp(1, 4*scale, 4))
      context.strokeStyle = PALETTE.hudBright;
      context.globalAlpha = 0.85;
      context.lineWidth = clamp(1, 4 * p1.scale, 4);
      const totalLen = runway.zEnd - runway.zStart;
      const dashStep = totalLen / 10;
      const dashLen = dashStep * 0.5;
      for (let i = 0; i < 10; i++) {
        const z = runway.zStart + i * dashStep + dashStep * 0.25;
        const pa = camera.project(0, runway.y, z);
        const pb = camera.project(0, runway.y, z + dashLen);
        if (pa && pb && pa.forward >= 8) {
          context.beginPath();
          context.moveTo(pa.x, pa.y);
          context.lineTo(pb.x, pb.y);
          context.stroke();
        }
      }
      context.globalAlpha = 1.0;

      // Edge lamps every 45 m
      for (let z = runway.zStart; z <= runway.zEnd; z += 45) {
        for (const side of [-1, 1]) {
          const pl = camera.project(side * (runway.width / 2 + 4), runway.y, z);
          if (pl && pl.forward >= 8) {
            const edgeCoreR = clamp(1.2 + 1.2 * pl.scale, 1.2, 4);
            const edgeGlowR = clamp(2 + 2.5 * pl.scale, 2, 9);

            context.fillStyle = PALETTE.runwayLight;
            context.globalAlpha = 0.35;
            context.beginPath();
            context.arc(pl.x, pl.y, edgeGlowR, 0, Math.PI * 2);
            context.fill();

            context.globalAlpha = 1.0;
            context.beginPath();
            context.arc(pl.x, pl.y, edgeCoreR, 0, Math.PI * 2);
            context.fill();
          }
        }
      }

      // Approach lamps
      for (let i = 0; i < 6; i++) {
        const z = runway.zStart - (6 - i) * 45;
        const offset = 50 - (i / 5) * (50 - 14);
        const isNearest = (i === 5);

        for (const side of [-1, 1]) {
          const pl = camera.project(side * offset, runway.y, z);
          if (pl && pl.forward >= 8) {
            const appCoreR = isNearest ? 6 : clamp(1.5 + 1.5 * pl.scale, 1.5, 5);
            const appGlowR = clamp(3 + 3 * pl.scale, 3, 11);

            context.fillStyle = PALETTE.runwayLight;
            context.globalAlpha = 0.35;
            context.beginPath();
            context.arc(pl.x, pl.y, appGlowR, 0, Math.PI * 2);
            context.fill();

            context.globalAlpha = 1.0;
            context.fillStyle = PALETTE.runwayLight;
            context.beginPath();
            context.arc(pl.x, pl.y, appCoreR, 0, Math.PI * 2);
            context.fill();
          }
        }
      }
    }
  }

  function drawRings(context, camera, worldState) {
    const isTitle = worldState.screen === SCREEN_TITLE || worldState.screen === 'title' || (!worldState.screen && worldState.aircraft.az < 200);
    const rings = [...worldState.course.rings];
    rings.sort((a, b) => {
      const projA = camera.project(a.x, a.y, a.z);
      const projB = camera.project(b.x, b.y, b.z);
      return (projB?.forward ?? 0) - (projA?.forward ?? 0);
    });

    for (const ring of rings) {
      const projCenter = camera.project(ring.x, ring.y, ring.z);
      if (!projCenter || projCenter.forward > 3200) continue;
      if (isTitle && projCenter.forward <= 900) continue;

      const dist = projCenter.forward;
      const r = ring.radius;

      const points = [];
      for (let i = 0; i < 32; i++) {
        const angle = (i / 32) * Math.PI * 2;
        const wx = ring.x + Math.cos(angle) * r;
        const wy = ring.y + Math.sin(angle) * r;
        const p = camera.project(wx, wy, ring.z);
        if (p) points.push(p);
      }

      if (points.length < 10) continue;

      context.save();
      if (ring.passed) {
        context.strokeStyle = PALETTE.hudDim;
        context.globalAlpha = 0.22;
        context.lineWidth = Math.max(1, 2 * projCenter.scale);
        context.beginPath();
        context.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) context.lineTo(points[i].x, points[i].y);
        context.closePath();
        context.stroke();
      } else {
        // Unpassed ring:
        // 14 px stroke in PALETTE.hudDim at 0.45 alpha
        context.strokeStyle = PALETTE.hudDim;
        context.globalAlpha = 0.45;
        context.lineWidth = Math.max(2, 14 * projCenter.scale);
        context.beginPath();
        context.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) context.lineTo(points[i].x, points[i].y);
        context.closePath();
        context.stroke();

        // under 6 px stroke in PALETTE.hudAmber
        context.strokeStyle = PALETTE.hudAmber;
        context.globalAlpha = 1.0;
        context.lineWidth = Math.max(2, 6 * projCenter.scale);
        context.beginPath();
        context.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) context.lineTo(points[i].x, points[i].y);
        context.closePath();
        context.stroke();

        // then 2 px stroke in PALETTE.hudBright at 0.55 alpha
        context.strokeStyle = PALETTE.hudBright;
        context.globalAlpha = 0.55;
        context.lineWidth = Math.max(1, 2 * projCenter.scale);
        context.beginPath();
        context.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) context.lineTo(points[i].x, points[i].y);
        context.closePath();
        context.stroke();
        context.globalAlpha = 1.0;

        // Dashed inner circle at 0.35 alpha
        const innerPoints = [];
        for (let i = 0; i < 32; i++) {
          const angle = (i / 32) * Math.PI * 2;
          const wx = ring.x + Math.cos(angle) * (r * 0.7);
          const wy = ring.y + Math.sin(angle) * (r * 0.7);
          const p = camera.project(wx, wy, ring.z);
          if (p) innerPoints.push(p);
        }
        if (innerPoints.length >= 10) {
          context.strokeStyle = PALETTE.hudBright;
          context.globalAlpha = 0.35;
          context.lineWidth = Math.max(1, 2 * projCenter.scale);
          context.setLineDash([6, 6]);
          context.beginPath();
          context.moveTo(innerPoints[0].x, innerPoints[0].y);
          for (let i = 1; i < innerPoints.length; i++) context.lineTo(innerPoints[i].x, innerPoints[i].y);
          context.closePath();
          context.stroke();
          context.setLineDash([]);
          context.globalAlpha = 1.0;
        }

        // Four chevrons at quadrants (top, bottom, left, right) drawn as 22 px V shapes pointing forward, 4 px, hudBright
        context.strokeStyle = PALETTE.hudBright;
        context.lineWidth = Math.max(1, 4 * projCenter.scale);

        const quadOffsets = [
          { wx: ring.x, wy: ring.y + r, type: 'top' },
          { wx: ring.x, wy: ring.y - r, type: 'bottom' },
          { wx: ring.x - r, wy: ring.y, type: 'left' },
          { wx: ring.x + r, wy: ring.y, type: 'right' },
        ];

        for (const q of quadOffsets) {
          let cp1, cp2, cp3;
          if (q.type === 'top') {
            cp1 = camera.project(q.wx - 11, q.wy, ring.z - 11);
            cp2 = camera.project(q.wx, q.wy, ring.z + 11);
            cp3 = camera.project(q.wx + 11, q.wy, ring.z - 11);
          } else if (q.type === 'bottom') {
            cp1 = camera.project(q.wx - 11, q.wy, ring.z - 11);
            cp2 = camera.project(q.wx, q.wy, ring.z + 11);
            cp3 = camera.project(q.wx + 11, q.wy, ring.z - 11);
          } else if (q.type === 'left') {
            cp1 = camera.project(q.wx, q.wy - 11, ring.z - 11);
            cp2 = camera.project(q.wx, q.wy, ring.z + 11);
            cp3 = camera.project(q.wx, q.wy + 11, ring.z - 11);
          } else {
            cp1 = camera.project(q.wx, q.wy - 11, ring.z - 11);
            cp2 = camera.project(q.wx, q.wy, ring.z + 11);
            cp3 = camera.project(q.wx, q.wy + 11, ring.z - 11);
          }
          if (cp1 && cp2 && cp3) {
            context.beginPath();
            context.moveTo(cp1.x, cp1.y);
            context.lineTo(cp2.x, cp2.y);
            context.lineTo(cp3.x, cp3.y);
            context.stroke();
          }
        }

        if (dist <= 700) {
          context.fillStyle = PALETTE.hudBright;
          context.font = `bold 18px ${FONT}`;
          context.globalAlpha = 0.85;
          context.textAlign = 'center';
          context.textBaseline = 'bottom';
          context.fillText(`GATE ${ring.id} (${Math.round(dist)}M)`, projCenter.x, projCenter.y - (r * projCenter.scale) - 10);
          context.globalAlpha = 1.0;
        }
      }

      context.restore();
    }
  }

  function draw(context, camera, worldState) {
    drawRidges(context, camera, worldState);
    drawRunway(context, camera, worldState);
    drawRings(context, camera, worldState);

    const horizonY = FIELD.height * 0.38;
    context.fillStyle = PALETTE.haze;
    context.globalAlpha = 0.10;
    context.fillRect(0, horizonY + 20, FIELD.width, 80);
    context.globalAlpha = 0.16;
    context.fillRect(0, horizonY + 100, FIELD.width, 120);
    context.globalAlpha = 1.0;
  }

  return { draw };
}
