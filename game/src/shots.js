// The screenshot scenes behind ?shot=start|play|battle|finish. Each one plays the real rules
// forward from a fresh world, steered by a simple autopilot (follow the road's bend, brake for
// hard curves, dodge rivals ahead, grab nitro pads), so the frame is what a real race looks
// like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { findSegment } from './track.js';
import { EVENT_FINISH } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 8;
const PLAY_SECONDS = 38;
const BATTLE_SECONDS = 85;
const FINISH_LIMIT_SECONDS = 600;

/** Steer toward where the road bends, away from a rival directly ahead. */
function autopilot(state) {
  const player = state.player;
  const ahead = findSegment(state.track, player.z + 200 * 5);
  let target = Math.max(-0.7, Math.min(0.7, -ahead.curve * 0.12));
  for (const car of state.opponents) {
    const dz = car.z - player.z;
    if (dz > 0 && dz < 200 * 4 && Math.abs(car.x - player.x) < 0.45) {
      target = car.x < player.x ? 0.7 : -0.7;
      break;
    }
  }
  const steer = target > player.x + 0.06 ? 1 : target < player.x - 0.06 ? -1 : 0;
  const speedRatio = player.speed / 12000;
  const segment = findSegment(state.track, player.z);
  const brake = Math.abs(segment.curve) > 4 && speedRatio > 0.72;
  const nitro = player.nitro > 0.95 && Math.abs(segment.curve) < 2 && speedRatio > 0.5;
  return { steer, accel: !brake, brake, nitro, confirm: false };
}

function runCountdown(world) {
  const input = { steer: 0, accel: false, brake: false, nitro: false, confirm: false };
  for (let index = 0; index < 4 / STEP; index += 1) {
    world.step(STEP, input);
    if (world.state.phase === 2) break;
  }
}

function raceFor(world, seconds) {
  runCountdown(world);
  let finished = false;
  for (let index = 0; index < seconds / STEP; index += 1) {
    const events = world.step(STEP, autopilot(world.state));
    if (events & EVENT_FINISH) {
      finished = true;
      break;
    }
  }
  return finished;
}

/**
 * Set `world` to the named scene (start, play, battle or finish; any other name is start) and
 * return the screen to draw over it and the best lap to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'battle' && name !== 'finish') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.demoStep(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.startRace();
  if (name === 'play') {
    raceFor(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY, best: world.state.bestLap };
  }
  if (name === 'battle') {
    raceFor(world, BATTLE_SECONDS);
    return { screen: SCREEN_PLAY, best: world.state.bestLap };
  }
  const finished = raceFor(world, FINISH_LIMIT_SECONDS);
  return { screen: finished ? SCREEN_OVER : SCREEN_PLAY, best: world.state.bestLap };
}
