// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 610 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PALETTE = {
  skyTop: '#2b3a4a',
  skyMid: '#4d6478',
  horizonWarm: '#c98a52',
  horizonHot: '#f0b46a',
  stormCore: '#1b2530',
  stormEdge: '#8fa7b8',
  cloudShadow: '#2f3d49',
  ridgeFar: '#43566a',
  ridgeMid: '#33455a',
  ridgeNear: '#1d2a36',
  ground: '#16212b',
  runway: '#2b3742',
  runwayLight: '#ffc770',
  hudAmber: '#ffbf5e',
  hudDim: '#c98a52',
  hudBright: '#ffe6b8',
  warning: '#ff6b4a',
  good: '#8fd6a8',
  haze: '#7d94a6',
  aircraft: '#e8e2d4',
  aircraftTrim: '#c0563b',
  propBlur: '#d8d2c4',
  rain: '#a8c6dc',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'storm-runner.best';

export const FLIGHT = {
  stallSpeed: 72,      // knots
  maxSpeed: 220,       // knots
  cruiseSpeed: 130,    // knots
  maxThrottle: 100,    // percent
  fuelCapacity: 100,   // percent
  fuelBurnRate: 0.9,   // per second at 100% throttle
  maxDamage: 100,      // percent
  ringCount: 6,
  ringRadius: 45,      // meters
  corridorLength: 3600,// meters
};
