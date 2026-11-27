// HUD tapes, heading indicator, reticle, bracket, status bars, warnings, and screen overlays.
import { FIELD, FONT, PALETTE } from './config.js';
import { createAircraftRenderer } from './render-aircraft.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export function createHudRenderer() {
  const fonts = new Map();
  const aircraftRenderer = createAircraftRenderer();

  function text(context, value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillText(value, x, y);
  }

  function drawAltTape(context, altFt) {
    context.fillStyle = 'rgba(27, 37, 48, 0.85)';
    context.fillRect(20, 100, 90, 480);
    context.strokeStyle = PALETTE.hudAmber;
    context.lineWidth = 2;
    context.strokeRect(20, 100, 90, 480);

    context.textAlign = 'right';
    context.font = `15px ${FONT}`;

    const centerAlt = Math.round(altFt);
    for (let alt = Math.floor((centerAlt - 300) / 200) * 200; alt <= centerAlt + 300; alt += 200) {
      const y = 340 - (alt - centerAlt) * 1.2;
      if (y >= 120 && y <= 560) {
        context.fillStyle = PALETTE.hudDim;
        context.fillText(String(alt), 92, y);
        context.fillRect(96, y - 1, 8, 2);
      }
    }

    // Boxed current altitude numeral (3 px amber box, numeral at 22 px in hudBright)
    context.fillStyle = PALETTE.hudAmber;
    context.fillRect(24, 316, 82, 48);
    context.strokeStyle = PALETTE.hudBright;
    context.lineWidth = 3;
    context.strokeRect(24, 316, 82, 48);

    text(context, `${Math.round(altFt)}`, 65, 340, 22, PALETTE.hudBright, 'center');
    text(context, 'ALT FT', 65, 84, 16, PALETTE.hudDim, 'center');
  }

  function drawIasTape(context, iasKt) {
    context.fillStyle = 'rgba(27, 37, 48, 0.85)';
    context.fillRect(FIELD.width - 110, 100, 90, 480);
    context.strokeStyle = PALETTE.hudAmber;
    context.lineWidth = 2;
    context.strokeRect(FIELD.width - 110, 100, 90, 480);

    context.textAlign = 'left';
    context.font = `15px ${FONT}`;

    const centerIas = Math.round(iasKt);
    for (let ias = Math.floor((centerIas - 40) / 20) * 20; ias <= centerIas + 40; ias += 20) {
      const y = 340 - (ias - centerIas) * 2.0;
      if (y >= 120 && y <= 560) {
        context.fillStyle = PALETTE.hudDim;
        context.fillText(String(ias), FIELD.width - 92, y);
        context.fillRect(FIELD.width - 104, y - 1, 8, 2);
      }
    }

    // Boxed current IAS numeral (3 px amber box, numeral at 22 px in hudBright)
    context.fillStyle = PALETTE.hudAmber;
    context.fillRect(FIELD.width - 106, 316, 82, 48);
    context.strokeStyle = PALETTE.hudBright;
    context.lineWidth = 3;
    context.strokeRect(FIELD.width - 106, 316, 82, 48);

    text(context, `${Math.round(iasKt)}`, FIELD.width - 65, 340, 22, PALETTE.hudBright, 'center');
    text(context, 'IAS KT', FIELD.width - 65, 84, 16, PALETTE.hudDim, 'center');
  }

  function drawHeadingTape(context, headingDeg, state) {
    context.fillStyle = 'rgba(27, 37, 48, 0.85)';
    context.fillRect(FIELD.width / 2 - 200, 30, 400, 44);
    context.strokeStyle = PALETTE.hudAmber;
    context.lineWidth = 2;
    context.strokeRect(FIELD.width / 2 - 200, 30, 400, 44);

    context.save();
    context.beginPath();
    context.rect(FIELD.width / 2 - 195, 32, 390, 40);
    context.clip();

    context.fillStyle = PALETTE.hudBright;
    context.font = `14px ${FONT}`;
    context.textAlign = 'center';

    const normalizedHdg = (headingDeg % 360 + 360) % 360;
    for (let h = 0; h < 360; h += 15) {
      const offset = (h - normalizedHdg) * 4;
      const x = FIELD.width / 2 + offset;
      if (x >= FIELD.width / 2 - 180 && x <= FIELD.width / 2 + 180) {
        let label = String(h).padStart(3, '0');
        if (h === 0) label = 'N';
        else if (h === 90) label = 'E';
        else if (h === 180) label = 'S';
        else if (h === 270) label = 'W';
        context.fillText(label, x, 52);
      }
    }
    context.restore();

    // Caret
    context.fillStyle = PALETTE.hudAmber;
    context.beginPath();
    context.moveTo(FIELD.width / 2, 28);
    context.lineTo(FIELD.width / 2 - 6, 20);
    context.lineTo(FIELD.width / 2 + 6, 20);
    context.closePath();
    context.fill();

    // Progress strip under heading tape with 6 small ticks that fill as rings are hit
    const pw = 200;
    const px = FIELD.width / 2 - pw / 2;
    const py = 80;
    context.fillStyle = 'rgba(27, 37, 48, 0.8)';
    context.fillRect(px, py, pw, 12);
    context.strokeStyle = PALETTE.hudDim;
    context.strokeRect(px, py, pw, 12);

    const hitCount = state.aircraft.ringsHit;
    for (let i = 0; i < 6; i++) {
      const tx = px + (i + 0.5) * (pw / 6);
      context.fillStyle = i < hitCount ? PALETTE.good : PALETTE.hudDim;
      context.fillRect(tx - 4, py + 2, 8, 8);
    }
  }

  function drawReticleAndBrackets(context, state, camera) {
    const cx = FIELD.width / 2;
    const cy = FIELD.height / 2;

    const nextRing = state.course.rings.find(r => !r.passed);
    const proj = nextRing ? camera.project(nextRing.x, nextRing.y, nextRing.z) : null;
    const drawReticle = !nextRing || (proj?.forward ?? 9999) > 600;

    if (drawReticle) {
      context.save();
      context.strokeStyle = PALETTE.hudAmber;

      // Brackets: 12 px at 1.5 px in hudAmber at 0.55 alpha
      context.lineWidth = 1.5;
      context.globalAlpha = 0.55;
      context.beginPath();
      context.moveTo(cx - 12, cy - 6);
      context.lineTo(cx - 8, cy - 6);
      context.lineTo(cx - 8, cy + 6);
      context.lineTo(cx - 12, cy + 6);

      context.moveTo(cx + 12, cy - 6);
      context.lineTo(cx + 8, cy - 6);
      context.lineTo(cx + 8, cy + 6);
      context.lineTo(cx + 12, cy + 6);
      context.stroke();

      // Cross: 10 px at 1 px
      context.lineWidth = 1;
      context.globalAlpha = 1.0;
      context.beginPath();
      context.moveTo(cx - 5, cy);
      context.lineTo(cx + 5, cy);
      context.moveTo(cx, cy - 5);
      context.lineTo(cx, cy + 5);
      context.stroke();

      context.restore();
    }

    // Next-ring bracket that grows from 26 px to 90 px as the ring closes
    if (nextRing) {
      if (proj && proj.forward > 0 && proj.forward < 2000) {
        const closeness = Math.max(0, Math.min(1, 1 - proj.forward / 2000));
        const bracketSize = 26 + closeness * 64;
        context.strokeStyle = PALETTE.hudBright;
        context.lineWidth = 2;
        context.strokeRect(proj.x - bracketSize / 2, proj.y - bracketSize / 2, bracketSize, bracketSize);
      }
    }
  }

  function drawBarsAndStatus(context, aircraft, worldState) {
    const bx = 30;
    let by = FIELD.height - 130;

    const bars = [
      { label: 'THROTTLE', value: aircraft.throttle, max: 100, color: PALETTE.hudAmber },
      { label: 'FUEL', value: aircraft.fuel, max: 100, color: aircraft.fuel < 20 ? PALETTE.warning : PALETTE.good },
      { label: 'DAMAGE', value: aircraft.damage, max: 100, color: PALETTE.warning },
    ];

    for (const b of bars) {
      context.fillStyle = 'rgba(27, 37, 48, 0.85)';
      context.fillRect(bx, by, 220, 24);
      context.strokeStyle = PALETTE.hudDim;
      context.strokeRect(bx, by, 220, 24);

      context.fillStyle = b.color;
      context.fillRect(bx + 2, by + 2, (216 * Math.min(b.value, b.max)) / b.max, 20);

      text(context, `${b.label}: ${Math.round(b.value)}%`, bx + 110, by + 12, 13, PALETTE.hudBright, 'center');
      by += 32;
    }

    // GUST warning on bottom-left panel under the three bars
    if (worldState.warnings.gust) {
      context.fillStyle = 'rgba(27, 37, 48, 0.85)';
      context.fillRect(bx, FIELD.height - 34, 220, 26);
      context.strokeStyle = PALETTE.warning;
      context.lineWidth = 1;
      context.strokeRect(bx, FIELD.height - 34, 220, 26);
      text(context, 'GUST 14KT', bx + 110, FIELD.height - 21, 14, PALETTE.warning, 'center');
    }

    const nextRing = worldState.course.rings.find(r => !r.passed);
    const gateText = nextRing ? `GATE ${nextRing.id} / 6` : 'FINAL APPROACH';
    const rangeText = nextRing ? `${Math.max(0.1, (nextRing.z - aircraft.az) / 1000).toFixed(1)} KM` : 'STRIP 0.3 KM';

    context.fillStyle = 'rgba(27, 37, 48, 0.9)';
    context.fillRect(FIELD.width / 2 - 220, FIELD.height - 80, 440, 60);
    context.strokeStyle = PALETTE.hudAmber;
    context.lineWidth = 2;
    context.strokeRect(FIELD.width / 2 - 220, FIELD.height - 80, 440, 60);

    text(context, `${gateText}  —  RANGE: ${rangeText}`, FIELD.width / 2, FIELD.height - 50, 22, PALETTE.hudBright, 'center');

    // Warning lamps: start at y 150 and never over the tapes
    let wy = 150;
    for (const [key, active] of Object.entries(worldState.warnings)) {
      if (key === 'gust') continue; // Handled at bottom left
      if (active) {
        context.fillStyle = PALETTE.warning;
        context.fillRect(FIELD.width - 150, wy, 120, 30);
        context.strokeStyle = PALETTE.hudBright;
        context.lineWidth = 1;
        context.strokeRect(FIELD.width - 150, wy, 120, 30);

        const label = key.toUpperCase();
        text(context, label, FIELD.width - 90, wy + 15, 14, '#1b2530', 'center');
        wy += 38;
      }
    }
  }

  function drawPanels(context, screen, state, best) {
    if (screen === SCREEN_PLAY) return;

    const cx = FIELD.width / 2;
    const cy = FIELD.height / 2;

    if (screen === SCREEN_TITLE) {
      // Title panel: x 56 to 536 (width 480, centre 296), y 150 to 560
      const tx = 56;
      const ty = 150;
      const tw = 480;
      const th = 410;
      const tcx = 296;

      // Scrim behind panel only
      context.fillStyle = 'rgba(15, 22, 29, 0.72)';
      context.fillRect(tx, ty, tw, th);

      // Aircraft preview on title screen only with +150 px x offset at about x 790
      context.save();
      context.translate(790, ty + 65);
      context.scale(0.5, 0.5);
      const titleState = { aircraft: { roll: 0, throttle: 65 }, elapsed: state.elapsed };
      aircraftRenderer.draw(context, titleState, 0.016);
      context.restore();

      context.fillStyle = '#1b2530';
      context.fillRect(tx, ty, tw, th);
      context.strokeStyle = PALETTE.hudAmber;
      context.lineWidth = 3;
      context.strokeRect(tx, ty, tw, th);

      text(context, 'STORM RUNNER', tcx, ty + 120, 58, PALETTE.hudAmber, 'center');

      context.fillStyle = PALETTE.hudAmber;
      context.fillRect(tcx - 150, ty + 155, 300, 3);

      text(context, 'A squall-line medevac run', tcx, ty + 185, 20, PALETTE.hudDim, 'center');

      if (!fonts.has(15)) fonts.set(15, `bold 15px ${FONT}`);
      context.font = fonts.get(15);
      context.textBaseline = 'middle';

      context.textAlign = 'right';
      context.fillStyle = PALETTE.haze;
      context.fillText('PITCH:', tcx - 15, ty + 225);
      context.fillText('BANK:', tcx - 15, ty + 248);
      context.fillText('THROTTLE:', tcx - 15, ty + 271);

      context.textAlign = 'left';
      context.fillStyle = PALETTE.hudBright;
      context.fillText('W / S', tcx - 5, ty + 225);
      context.fillText('A / D', tcx - 5, ty + 248);
      context.fillText('SHIFT / CTRL', tcx - 5, ty + 271);

      context.textAlign = 'right';
      context.fillStyle = PALETTE.haze;
      context.fillText('PAUSE:', tcx + 120, ty + 225);
      context.fillText('RESTART:', tcx + 120, ty + 248);

      context.textAlign = 'left';
      context.fillStyle = PALETTE.hudBright;
      context.fillText('P', tcx + 130, ty + 225);
      context.fillText('R', tcx + 130, ty + 248);

      text(context, `BEST SCORE: ${best}`, tcx, ty + 325, 20, PALETTE.good, 'center');
      text(context, 'PRESS SPACE OR CLICK TO FLY', tcx, ty + 370, 24, PALETTE.hudBright, 'center');
    } else {
      context.save();
      context.shadowColor = 'rgba(15, 22, 29, 0.55)';
      context.shadowBlur = 40;
      context.fillStyle = 'rgba(15, 22, 29, 0.55)';
      context.fillRect(cx - 350, cy - 220, 700, 440);
      context.restore();

      context.fillStyle = '#1b2530';
      context.fillRect(cx - 350, cy - 220, 700, 440);
      context.strokeStyle = PALETTE.hudAmber;
      context.lineWidth = 3;
      context.strokeRect(cx - 350, cy - 220, 700, 440);

      if (screen === SCREEN_PAUSED) {
        text(context, 'PAUSED', cx, cy - 40, 48, PALETTE.hudAmber, 'center');
        text(context, 'Press P to resume', cx, cy + 30, 24, PALETTE.hudBright, 'center');
      } else if (screen === SCREEN_OVER) {
        const cause = state.aircraft.cause || 'CRASHED';
        text(context, cause, cx, cy - 120, 44, PALETTE.warning, 'center');
        text(context, `RINGS HIT: ${state.aircraft.ringsHit} / 6`, cx, cy - 50, 24, PALETTE.hudBright, 'center');
        text(context, `SCORE: ${state.score}   |   BEST: ${best}`, cx, cy + 10, 22, PALETTE.good, 'center');
        text(context, 'PRESS R TO FLY AGAIN', cx, cy + 100, 26, PALETTE.hudAmber, 'center');
      } else if (screen === SCREEN_WIN) {
        text(context, 'LANDED -- RIDGEWAY STRIP', cx, cy - 120, 44, PALETTE.good, 'center');
        text(context, `RINGS HIT: ${state.aircraft.ringsHit} / 6`, cx, cy - 50, 24, PALETTE.hudBright, 'center');
        text(context, `FINAL SCORE: ${state.score}   |   BEST: ${best}`, cx, cy + 10, 22, PALETTE.hudBright, 'center');
        text(context, 'PRESS R TO FLY AGAIN', cx, cy + 100, 26, PALETTE.hudAmber, 'center');
      }
    }
  }

  function draw(context, screen, state, best, camera) {
    state.screen = screen;
    if (screen === SCREEN_PLAY) {
      const altFt = state.aircraft.ay * 3.28084;
      const iasKt = state.aircraft.speed;
      const headingDeg = (state.aircraft.heading * 180 / Math.PI + 360) % 360;

      drawAltTape(context, altFt);
      drawIasTape(context, iasKt);
      drawHeadingTape(context, headingDeg, state);
      if (camera) drawReticleAndBrackets(context, state, camera);
      drawBarsAndStatus(context, state.aircraft, state);
    } else {
      drawPanels(context, screen, state, best);
    }
  }

  return { draw };
}
