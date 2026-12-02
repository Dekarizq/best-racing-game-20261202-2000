// The Sunset Ridge circuit: a loop of road segments with curves, hills, roadside props and
// nitro pads. Built once from the seed, then read-only. A segment is one slice of road;
// `curve` bends it, `y` lifts it, and the renderer projects each slice to the screen.
import { ROAD_WIDTH, SEGMENT_LENGTH } from './config.js';

export const SPRITE_TREE = 0;
export const SPRITE_SIGN = 1;
export const SPRITE_GRANDSTAND = 2;
export const SPRITE_GANTRY = 3;
export const SPRITE_ROCK = 4;

const EASY = 2;
const MEDIUM = 4;
const HARD = 6;

/** One bend or hill, described as enter/hold/leave lengths in segments. */
function addSection(segments, random, enter, hold, leave, curve, dy) {
  const startY = segments.length === 0 ? 0 : segments[segments.length - 1].y;
  const endY = startY + dy * SEGMENT_LENGTH;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n += 1) addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n += 1) addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n += 1) addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

function easeIn(a, b, t) {
  return a + (b - a) * t * t;
}

function easeInOut(a, b, t) {
  return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
}

function addSegment(segments, curve, y) {
  const index = segments.length;
  segments.push({
    index,
    curve,
    y,
    // World x of the road centre at this slice; filled in by a second pass.
    x: 0,
    // Sprites standing beside the road: { kind, offset (-1 left, 1 right, in road widths), scale }.
    sprites: [],
    // Opponent cars currently on this slice (filled per frame by the world).
    cars: [],
    // A nitro pad painted on the road here: -1 none, else the lane offset in road widths.
    nitro: -1,
    fog: 0,
    clip: 0,
  });
}

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].y;
}

function addRoad(segments, random, enter, hold, leave, curve, dy) {
  addSection(segments, random, enter, hold, leave, curve, dy);
}

function addStraight(segments, random, length) {
  addRoad(segments, random, length, length, length, 0, 0);
}

function addCurve(segments, random, length, curve, dy) {
  addRoad(segments, random, length, length, length, curve, dy || 0);
}

function addHill(segments, random, length, dy) {
  addRoad(segments, random, length, length, length, 0, dy);
}

function addSCurves(segments, random) {
  addRoad(segments, random, 50, 50, 50, -EASY, 0);
  addRoad(segments, random, 50, 50, 50, MEDIUM, 20);
  addRoad(segments, random, 50, 50, 50, EASY, -20);
  addRoad(segments, random, 50, 50, 50, -EASY, 20);
  addRoad(segments, random, 50, 50, 50, -MEDIUM, -20);
}

function decorate(segments, random) {
  // Trees and rocks scattered beside the road; signs before the big bends; a grandstand and a
  // gantry at the start/finish straight.
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    if (index % 7 === 0 && index > 10) {
      const side = random() < 0.5 ? -1 : 1;
      segment.sprites.push({ kind: random() < 0.75 ? SPRITE_TREE : SPRITE_ROCK, offset: side * (1.6 + random() * 2.4), scale: 0.8 + random() * 0.9 });
    }
    if (index % 11 === 0 && index > 10) {
      const side = random() < 0.5 ? -1 : 1;
      segment.sprites.push({ kind: SPRITE_TREE, offset: side * (1.6 + random() * 2.4), scale: 0.8 + random() * 0.9 });
    }
    if (index % 53 === 0 && index > 20) {
      segment.sprites.push({ kind: SPRITE_SIGN, offset: (random() < 0.5 ? -1 : 1) * 1.35, scale: 1 });
    }
  }
  // Start/finish straight: gantry over the line, grandstands on both sides.
  segments[0].sprites.push({ kind: SPRITE_GANTRY, offset: 0, scale: 1 });
  for (let index = 0; index < 8; index += 1) {
    segments[index].sprites.push({ kind: SPRITE_GRANDSTAND, offset: -2.6, scale: 1 });
    segments[index].sprites.push({ kind: SPRITE_GRANDSTAND, offset: 2.6, scale: 1 });
  }
  // Nitro pads: glowing chevrons on the road, a few per lap, never on the first straight.
  const padSpots = [90, 170, 260, 340, 430, 520, 610, 700, 790, 880, 960, 1040];
  for (const spot of padSpots) {
    if (spot < segments.length) segments[spot].nitro = (random() < 0.5 ? -0.45 : 0.45);
  }
}

export function buildTrack(random) {
  const segments = [];
  addStraight(segments, random, 40);
  addHill(segments, random, 30, 18);
  addCurve(segments, random, 60, -EASY, 0);
  addStraight(segments, random, 30);
  addSCurves(segments, random);
  addHill(segments, random, 40, -25);
  addCurve(segments, random, 70, MEDIUM, 10);
  addStraight(segments, random, 40);
  addCurve(segments, random, 60, HARD, 0);
  addHill(segments, random, 30, 22);
  addCurve(segments, random, 60, -MEDIUM, -15);
  addStraight(segments, random, 30);
  addSCurves(segments, random);
  addCurve(segments, random, 50, -HARD, 0);
  addHill(segments, random, 40, -20);
  addStraight(segments, random, 60);
  addCurve(segments, random, 50, EASY, 12);
  addStraight(segments, random, 40);

  // The road's bend is applied by the renderer as it walks the slices (an accumulated x/dx
  // offset from the camera's slice), so every slice's own world x stays 0: storing an absolute
  // drift here would bend the road twice and push it off screen down the lap.
  for (let index = 0; index < segments.length; index += 1) {
    segments[index].x = 0;
  }
  decorate(segments, random);
  return { segments, length: segments.length * SEGMENT_LENGTH, roadWidth: ROAD_WIDTH };
}

/** The slice holding world position `z`, wrapping around the loop. */
export function findSegment(track, z) {
  const wrapped = ((z % track.length) + track.length) % track.length;
  return track.segments[Math.floor(wrapped / SEGMENT_LENGTH) % track.segments.length];
}
