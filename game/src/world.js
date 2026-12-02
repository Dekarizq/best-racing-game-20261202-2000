// The game's rules and state, with no drawing and no browser in it: the player's car, seven
// rival cars, laps, timing, nitro and collisions. step() advances one fixed step and returns
// what happened as bit flags, so the caller can react without the world knowing about screens
// or sound. Nothing here allocates after createWorld returns.
import { COUNTDOWN, OPPONENT, PLAYER, RACERS, SEGMENT_LENGTH, TOTAL_LAPS } from './config.js';
import { buildTrack, findSegment } from './track.js';

export const EVENT_LAP = 1;
export const EVENT_FINISH = 2;
export const EVENT_HIT = 4;
export const EVENT_NITRO = 8;
export const EVENT_COUNTDOWN = 16;

const OPPONENT_COLORS = ['#e84b4b', '#4b7de8', '#9b4be8', '#3ec98f', '#e87ab0', '#e88a2e', '#8ad4e8'];
const OPPONENT_NAMES = ['VEX', 'NOVA', 'ORCA', 'JUNO', 'PIKA', 'ONYX', 'LUMO'];
const GRID_SPACING = SEGMENT_LENGTH * 1.5;

function overlap(a, b, widthA, widthB) {
  return Math.abs(a - b) < (widthA + widthB) / 2;
}

export function createWorld(random) {
  const track = buildTrack(random);
  const player = {
    z: 0, x: 0, speed: 0, lap: 1, lapStart: 0,
    nitro: 0, nitroTime: 0, offRoad: false, hit: 0,
  };
  const opponents = [];
  for (let index = 0; index < RACERS - 1; index += 1) {
    opponents.push({
      name: OPPONENT_NAMES[index],
      color: OPPONENT_COLORS[index],
      z: 0, x: 0, speed: 0,
      topSpeed: PLAYER.maxSpeed * (OPPONENT.minSpeed + random() * (OPPONENT.maxSpeed - OPPONENT.minSpeed)),
      wobble: random() * Math.PI * 2,
      finished: false, finishTime: 0,
    });
  }
  const state = {
    track,
    player,
    opponents,
    // 0 = waiting on the grid, 1 = countdown, 2 = racing, 3 = finished.
    phase: 0,
    countdown: COUNTDOWN,
    countdownShown: COUNTDOWN + 1,
    raceTime: 0,
    lapTimes: [],
    bestLap: 0,
    position: RACERS,
    finished: false,
    finishTime: 0,
    message: '',
    messageTime: 0,
    elapsed: 0,
  };

  function reset() {
    player.z = 0;
    player.x = 0;
    player.speed = 0;
    player.lap = 1;
    player.lapStart = 0;
    player.nitro = 0.5;
    player.nitroTime = 0;
    player.offRoad = false;
    player.hit = 0;
    for (let index = 0; index < opponents.length; index += 1) {
      const car = opponents[index];
      // Grid: rivals ahead of the player, two per row, so the player starts last and fights up.
      // They sit just past the line (small positive z): a car placed just before the line would
      // count as nearly a lap ahead in the position maths.
      const row = Math.floor(index / 2);
      car.z = GRID_SPACING * (row + 1);
      car.x = index % 2 === 0 ? -0.45 : 0.45;
      car.speed = 0;
      car.totalLaps = 1;
      car.finished = false;
      car.finishTime = 0;
    }
    state.phase = 0;
    state.countdown = COUNTDOWN;
    state.countdownShown = COUNTDOWN + 1;
    state.raceTime = 0;
    state.lapTimes = [];
    state.bestLap = 0;
    state.position = RACERS;
    state.finished = false;
    state.finishTime = 0;
    state.message = '';
    state.messageTime = 0;
    state.elapsed = 0;
  }

  function startRace() {
    state.phase = 1;
    state.countdown = COUNTDOWN;
  }

  function updatePosition() {
    // Position by total distance covered: laps completed, then distance along the lap.
    let place = 1;
    const mine = (player.lap - 1) * track.length + player.z;
    for (const car of opponents) {
      const theirs = (car.totalLaps - 1) * track.length + car.z;
      if (theirs > mine) place += 1;
    }
    state.position = place;
  }

  function stepOpponent(car, dt) {
    if (car.finished) return;
    const segment = findSegment(track, car.z);
    // Rivals ease toward their top speed and drift gently across the road.
    car.speed += (car.topSpeed - car.speed) * Math.min(1, dt * 0.5);
    car.wobble += dt * 0.6;
    const targetX = Math.sin(car.wobble) * 0.5;
    car.x += (targetX - car.x) * Math.min(1, dt * 0.8);
    // Rivals slow a little through hard bends.
    if (Math.abs(segment.curve) > 4) car.speed = Math.min(car.speed, car.topSpeed * 0.82);
    car.z += car.speed * dt;
    if (car.z >= track.length) {
      car.z -= track.length;
      car.totalLaps = (car.totalLaps || 1) + 1;
      if (car.totalLaps > TOTAL_LAPS) {
        car.finished = true;
        car.finishTime = state.raceTime;
      }
    }
  }

  function step(dt, input) {
    // input: { steer (-1..1), accel (bool), brake (bool), nitro (bool), confirm (bool) }
    state.elapsed += dt;
    if (state.phase === 0) {
      if (input.confirm) startRace();
      return 0;
    }
    if (state.phase === 1) {
      state.countdown -= dt;
      const shown = Math.ceil(state.countdown);
      if (shown !== state.countdownShown) {
        state.countdownShown = shown;
        if (shown <= 0) {
          state.phase = 2;
          return EVENT_COUNTDOWN;
        }
        return EVENT_COUNTDOWN;
      }
      return 0;
    }
    if (state.phase === 3) return 0;

    let events = 0;
    state.raceTime += dt;
    if (player.hit > 0) player.hit = Math.max(0, player.hit - dt);
    if (state.messageTime > 0) state.messageTime = Math.max(0, state.messageTime - dt);

    const segment = findSegment(track, player.z);
    const speedRatio = player.speed / PLAYER.maxSpeed;
    const maxSpeed = PLAYER.maxSpeed + (player.nitroTime > 0 ? PLAYER.nitroBoost : 0);

    // Steering: faster cars turn less; curves shove the car outward.
    const steerAmount = input.steer * PLAYER.steer * (1 - speedRatio * 0.55) * (player.speed / PLAYER.maxSpeed);
    player.x += steerAmount * dt;
    player.x -= dt * speedRatio * segment.curve * PLAYER.centrifugal;

    if (input.accel) player.speed += PLAYER.accel * dt;
    else player.speed -= PLAYER.decel * dt;
    if (input.brake) player.speed -= PLAYER.braking * dt;

    player.offRoad = Math.abs(player.x) > 1;
    if (player.offRoad) {
      if (player.speed > PLAYER.offRoadLimit) player.speed -= PLAYER.offRoadDecel * dt;
    }
    player.speed = Math.max(0, Math.min(player.speed, maxSpeed));

    // Nitro: hold Shift (or N) with meter left to burn it.
    if (input.nitro && player.nitro > 0 && player.nitroTime <= 0) {
      player.nitroTime = PLAYER.nitroSeconds;
      player.nitro = 0;
      events |= EVENT_NITRO;
    }
    if (player.nitroTime > 0) player.nitroTime = Math.max(0, player.nitroTime - dt);

    // Nitro pads on the road recharge the meter.
    if (segment.nitro >= 0 && Math.abs(player.x - segment.nitro) < 0.25 && player.nitro < 1) {
      player.nitro = Math.min(1, player.nitro + PLAYER.nitroPadCharge);
      segment.nitro = -1;
      state.message = 'NITRO +50%';
      state.messageTime = 1.2;
    }

    player.z += player.speed * dt;

    // Collisions with rivals: a bump costs speed and shakes the car.
    for (const car of opponents) {
      if (car.finished) continue;
      const dz = car.z - player.z;
      if (Math.abs(dz) < SEGMENT_LENGTH * 0.9 && overlap(player.x, car.x, 0.55, 0.55) && player.hit === 0) {
        player.speed *= 0.55;
        player.hit = 0.7;
        player.x += player.x < car.x ? -0.18 : 0.18;
        events |= EVENT_HIT;
      }
    }

    // Lap line.
    if (player.z >= track.length) {
      player.z -= track.length;
      const lapTime = state.raceTime - player.lapStart;
      state.lapTimes.push(lapTime);
      if (state.bestLap === 0 || lapTime < state.bestLap) state.bestLap = lapTime;
      player.lap += 1;
      player.lapStart = state.raceTime;
      events |= EVENT_LAP;
      if (player.lap > TOTAL_LAPS) {
        state.phase = 3;
        state.finished = true;
        state.finishTime = state.raceTime;
        events |= EVENT_FINISH;
      }
    }

    for (const car of opponents) stepOpponent(car, dt);
    updatePosition();
    return events;
  }

  /** Attract mode behind the title screen: the player cruises the circuit on autopilot. */
  function demoStep(dt) {
    state.elapsed += dt;
    const segment = findSegment(track, player.z + SEGMENT_LENGTH * 4);
    const targetSpeed = PLAYER.maxSpeed * 0.55;
    player.speed += (targetSpeed - player.speed) * Math.min(1, dt);
    player.x += (-segment.curve * 0.06 - player.x) * Math.min(1, dt * 2);
    player.z += player.speed * dt;
    if (player.z >= track.length) player.z -= track.length;
    for (const car of opponents) {
      car.z += PLAYER.maxSpeed * 0.5 * dt;
      if (car.z >= track.length) car.z -= track.length;
    }
  }

  reset();
  return { state, reset, step, startRace, demoStep };
}
