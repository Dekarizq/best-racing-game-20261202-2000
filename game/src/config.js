// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Length of one road segment, in world units. */
export const SEGMENT_LENGTH = 200;
/** How many segments the camera draws ahead. */
export const DRAW_DISTANCE = 180;
/** Road half-width, in world units. */
export const ROAD_WIDTH = 2100;
/** Lanes drawn on the road. */
export const LANES = 3;
/** Camera height above the road, in world units. */
export const CAMERA_HEIGHT = 1150;
/** Field of view, degrees. */
export const FOV = 100;
/** Laps in one race. */
export const TOTAL_LAPS = 3;
/** Racers on the grid, player included. */
export const RACERS = 8;

export const PLAYER = {
  /** Top speed, world units per second. */
  maxSpeed: SEGMENT_LENGTH * 60,
  /** Acceleration, world units per second squared. */
  accel: SEGMENT_LENGTH * 60 * 0.55,
  /** Braking deceleration. */
  braking: SEGMENT_LENGTH * 60 * 1.1,
  /** Natural drag when coasting. */
  decel: SEGMENT_LENGTH * 60 * 0.28,
  /** Off-road drag. */
  offRoadDecel: SEGMENT_LENGTH * 60 * 0.9,
  /** Off-road speed cap. */
  offRoadLimit: SEGMENT_LENGTH * 60 * 0.32,
  /** Steering speed across the road, road-widths per second. */
  steer: 2.6,
  /** How strongly a curve shoves the car outward. */
  centrifugal: 0.32,
  /** Nitro boost: extra top speed while active, and its duration in seconds. */
  nitroBoost: SEGMENT_LENGTH * 60 * 0.38,
  nitroSeconds: 4,
  /** Nitro pads recharge this much of the meter. */
  nitroPadCharge: 0.5,
};

export const OPPONENT = {
  /** Opponents run between these fractions of the player's top speed. */
  minSpeed: 0.82,
  maxSpeed: 0.97,
  /** How quickly they change speed. */
  accel: SEGMENT_LENGTH * 60 * 0.4,
};

/** Seconds of countdown before the lights go out. */
export const COUNTDOWN = 3;

export const PALETTE = {
  skyTop: '#241040',
  skyMid: '#7b2d8b',
  skyLow: '#ff7e5f',
  sun: '#ffd76a',
  sunGlow: 'rgba(255, 190, 90, 0.45)',
  mountainFar: '#5b2a6e',
  mountainNear: '#3c1c50',
  grassLight: '#7a9a3d',
  grassDark: '#6b8a34',
  roadLight: '#41454f',
  roadDark: '#3a3e48',
  lane: '#e8e8e8',
  rumbleLight: '#e8e4da',
  rumbleDark: '#c33b3b',
  fog: '#e8907a',
  playerCar: '#ffcf3f',
  playerCarDark: '#e8a90c',
  hudPanel: 'rgba(16, 10, 32, 0.72)',
  text: '#ffffff',
  muted: '#d8c8e8',
  accent: '#ffd76a',
  nitro: '#39d5ff',
  finishLight: '#ffffff',
  finishDark: '#151515',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best lap is kept between visits (this browser only). */
export const BEST_KEY = 'sunset-ridge-gp.best-lap';
