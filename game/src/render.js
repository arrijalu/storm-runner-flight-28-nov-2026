// Main rendering coordinator in exact painter's order: sky, sun band, far ridges, mid ridges,
// cloud towers, runway, rings, near ridge, aircraft, rain, and HUD.
import { FIELD, PALETTE } from './config.js';
import { createSkyRenderer } from './render-sky.js';
import { createWorldRenderer } from './render-world.js';
import { createAircraftRenderer } from './render-aircraft.js';
import { SCREEN_TITLE, createHudRenderer } from './render-hud.js';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  const skyRenderer = createSkyRenderer();
  const worldRenderer = createWorldRenderer();
  const aircraftRenderer = createAircraftRenderer();
  const hudRenderer = createHudRenderer();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function draw(state, camera, screen, best, dt) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.skyTop;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    // 1. Sky & Sun Band & Storm Towers & Rain
    skyRenderer.draw(context, camera, state, dt);

    // 2. World (Ridges, Runway, Rings)
    worldRenderer.draw(context, camera, state);

    // 3. Aircraft sprite (only when playing or paused)
    if (screen !== SCREEN_TITLE) {
      aircraftRenderer.draw(context, state, dt);
    }

    // 4. HUD & Screens
    hudRenderer.draw(context, screen, state, best, camera);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
