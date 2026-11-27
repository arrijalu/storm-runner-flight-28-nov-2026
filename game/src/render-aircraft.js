// The chase-view aircraft sprite drawn with paths at the lower centre.
import { FIELD, PALETTE } from './config.js';

export function createAircraftRenderer() {
  function draw(context, worldState, dt) {
    const aircraft = worldState.aircraft;
    const cx = FIELD.width * 0.5 + aircraft.roll * 60;
    const cy = FIELD.height * 0.70 + Math.sin(worldState.elapsed * 4) * 3;

    context.save();
    context.translate(cx, cy);
    context.scale(1.3, 1.3);

    // Soft shadow ellipse under the aircraft on the air mass (0.18 alpha) + 2 px dark core ('#000', 0.28)
    context.fillStyle = 'rgba(0, 0, 0, 0.18)';
    context.beginPath();
    context.ellipse(0, 78, 50, 16, 0, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(0, 78, 50, 16, 0, 0, Math.PI * 2);
    context.stroke();

    context.rotate(aircraft.roll);

    // 1. Exhaust glow / engine back
    context.fillStyle = PALETTE.warning;
    context.globalAlpha = 0.5 + Math.sin(worldState.elapsed * 12) * 0.2;
    context.beginPath();
    context.arc(0, 48, 5, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1.0;

    // 2. Tapered fuselage (96 px long, from y = -48 to +48, 26 px wide at cabin narrowing to 10 px at tail)
    context.fillStyle = PALETTE.aircraft;
    context.beginPath();
    context.moveTo(0, -48);
    context.lineTo(13, 10);
    context.lineTo(5, 48);
    context.lineTo(-5, 48);
    context.lineTo(-13, 10);
    context.closePath();
    context.fill();

    // Rust trim stripe along the fuselage
    context.fillStyle = PALETTE.aircraftTrim;
    context.beginPath();
    context.rect(-3, -30, 6, 75);
    context.fill();

    // Cabin roof/canopy in slightly darker cream with two side windows
    context.fillStyle = '#d0c8b6';
    context.beginPath();
    context.ellipse(0, -10, 10, 22, 0, 0, Math.PI * 2);
    context.fill();
    // Side windows
    context.fillStyle = '#2b3a4a';
    context.fillRect(-9, -18, 3, 10);
    context.fillRect(6, -18, 3, 10);

    // Engine cowl (22 px wide at nose, y from -48 to -36)
    context.fillStyle = '#d8d2c4';
    context.beginPath();
    context.rect(-11, -48, 22, 12);
    context.fill();

    // 3. High wing spanning 210 px (x from -105 to +105) with 6 px leading edge, tapered tips and visible aileron lines
    context.fillStyle = PALETTE.aircraft;
    context.beginPath();
    context.moveTo(-105, -12);
    context.lineTo(105, -12);
    context.lineTo(95, -6);
    context.lineTo(-95, -6);
    context.closePath();
    context.fill();
    // Aileron lines
    context.strokeStyle = PALETTE.aircraftTrim;
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(-100, -9);
    context.lineTo(-60, -9);
    context.moveTo(60, -9);
    context.lineTo(100, -9);
    context.stroke();

    // Two wing struts from lower fuselage to mid-wing
    context.strokeStyle = PALETTE.ridgeFar;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-60, -8);
    context.lineTo(-12, 15);
    context.moveTo(60, -8);
    context.lineTo(12, 15);
    context.stroke();

    // 4. Horizontal stabiliser 74 px wide at tail (x from -37 to +37 at y = 42)
    context.fillStyle = PALETTE.aircraft;
    context.beginPath();
    context.moveTo(-37, 42);
    context.lineTo(37, 42);
    context.lineTo(32, 48);
    context.lineTo(-32, 48);
    context.closePath();
    context.fill();

    // 5. Vertical fin 26 px tall with a rust stripe (y from 25 to 51)
    context.fillStyle = PALETTE.aircraft;
    context.beginPath();
    context.moveTo(0, 22);
    context.lineTo(5, 51);
    context.lineTo(-5, 51);
    context.closePath();
    context.fill();
    // Rust stripe on fin
    context.fillStyle = PALETTE.aircraftTrim;
    context.beginPath();
    context.rect(-1, 30, 2, 18);
    context.fill();

    // Silhouette outlines in #141c24 at 2 px and 0.55 alpha
    context.strokeStyle = '#141c24';
    context.lineWidth = 2;
    context.globalAlpha = 0.55;

    // Fuselage outline
    context.beginPath();
    context.moveTo(0, -48);
    context.lineTo(13, 10);
    context.lineTo(5, 48);
    context.lineTo(-5, 48);
    context.lineTo(-13, 10);
    context.closePath();
    context.stroke();

    // Wing outline
    context.beginPath();
    context.moveTo(-105, -12);
    context.lineTo(105, -12);
    context.lineTo(95, -6);
    context.lineTo(-95, -6);
    context.closePath();
    context.stroke();

    // Tail outlines (horizontal stabiliser and vertical fin)
    context.beginPath();
    context.moveTo(-37, 42);
    context.lineTo(37, 42);
    context.lineTo(32, 48);
    context.lineTo(-32, 48);
    context.closePath();
    context.stroke();

    context.beginPath();
    context.moveTo(0, 22);
    context.lineTo(5, 51);
    context.lineTo(-5, 51);
    context.closePath();
    context.stroke();

    // Wing leading edge highlight: 1 px '#fff3d8' at 0.5 alpha
    context.strokeStyle = '#fff3d8';
    context.lineWidth = 1;
    context.globalAlpha = 0.5;
    context.beginPath();
    context.moveTo(-105, -12);
    context.lineTo(105, -12);
    context.stroke();

    context.globalAlpha = 1.0;

    // 6. Nav lights (red left, green right, 3 px with 6 px glow)
    for (const [side, color] of [[-105, '#ff4444'], [105, '#44ff44']]) {
      context.fillStyle = color;
      context.globalAlpha = 0.4;
      context.beginPath();
      context.arc(side, -9, 6, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1.0;
      context.beginPath();
      context.arc(side, -9, 3, 0, Math.PI * 2);
      context.fill();
    }

    // 7. Propeller disc at nose: two translucent 28 px radius arcs whose phase advances with throttle and elapsed time
    const propPhase = worldState.elapsed * 40 * (aircraft.throttle / 100 + 0.2);
    context.fillStyle = PALETTE.propBlur;
    context.globalAlpha = 0.5;
    for (const sign of [-1, 1]) {
      context.beginPath();
      context.arc(0, -48, 28, propPhase, propPhase + Math.PI);
      context.fill();
    }
    context.globalAlpha = 1.0;

    // Rim light: stroke wing leading edge and fuselage outline in PALETTE.hudAmber at 2 px and 0.35 alpha
    context.strokeStyle = PALETTE.hudAmber;
    context.lineWidth = 2;
    context.globalAlpha = 0.35;
    context.beginPath();
    context.moveTo(-105, -12);
    context.lineTo(105, -12);
    context.stroke();

    context.beginPath();
    context.moveTo(0, -48);
    context.lineTo(13, 10);
    context.lineTo(5, 48);
    context.lineTo(-5, 48);
    context.lineTo(-13, 10);
    context.closePath();
    context.stroke();
    context.globalAlpha = 1.0;

    context.restore();
  }

  return { draw };
}
