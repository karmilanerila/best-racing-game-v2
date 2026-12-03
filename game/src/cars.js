// Car physics: one model for the player and the rivals. A car has a heading,
// a speed, and a surface under it; the surface scales its top speed, so the
// tide is not scenery — it is the racing line.

import { CARS, TRACK } from './config.js';
import { nearestOnTrack, pointAt, TRACK_LENGTH } from './track.js';
import { surfaceAt, gripFor } from './tide.js';

export function makeCar(key, x, y, angle) {
  const def = CARS[key];
  return {
    key, def,
    x, y, angle,
    speed: 0,
    lap: 1,
    along: 0,
    nextGate: 1,          // gate 0 is the start line; lap counts after gate 7
    finished: false,
    finishMs: null,
    bestLapMs: null,
    lapStartMs: 0,
    drifting: false,
    surface: 'drySand',
    spin: 0,              // spin timer after hitting a buoy
  };
}

// Place a car on the grid: staggered rows just behind the start line,
// spaced wide enough that four cars never overlap on the grid.
export function gridSlot(index) {
  const start = pointAt(0);
  const back = 34 + Math.floor(index / 2) * 52;
  const side = index % 2 === 0 ? -26 : 26;
  const a = start.angle;
  const nx = Math.cos(a + Math.PI / 2);
  const ny = Math.sin(a + Math.PI / 2);
  return {
    x: start.x - Math.cos(a) * back + nx * side,
    y: start.y - Math.sin(a) * back + ny * side,
    angle: a,
  };
}

// One physics step. input: { up, down, left, right, drift }.
// dt is seconds. Returns nothing; mutates the car.
export function stepCar(car, input, dt, lap, nowMs) {
  if (car.finished) {
    car.speed = Math.max(0, car.speed - 300 * dt);
  } else if (input.up) {
    car.speed += car.def.accel * dt;
  } else if (input.down) {
    car.speed -= car.def.brake * dt;
  } else {
    car.speed -= 60 * dt; // coast-down
  }

  const surface = surfaceAt(car.x, car.y, lap);
  car.surface = surface;
  const top = car.def.topSpeed * gripFor(surface);
  car.speed = Math.max(-60, Math.min(top, car.speed));

  // Steering only bites while moving; handbrake (drift) turns harder and
  // bleeds speed, leaving tyre marks behind.
  const steerAuthority = Math.min(1, Math.abs(car.speed) / 120);
  const turnRate = car.def.turn * steerAuthority * (input.drift ? 1.55 : 1);
  if (input.left) car.angle -= turnRate * dt * Math.sign(car.speed || 1);
  if (input.right) car.angle += turnRate * dt * Math.sign(car.speed || 1);
  car.drifting = !!input.drift && Math.abs(car.speed) > 140;

  if (car.spin > 0) {
    car.spin -= dt;
    car.angle += 9 * dt;
    car.speed *= 1 - 1.6 * dt;
  }

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  // Lap / checkpoint bookkeeping from the along-track distance.
  const near = nearestOnTrack(car.x, car.y);
  const prevAlong = car.along;
  car.along = near.along;
  const crossed = car.along - prevAlong;
  // Wrapped past the start line: along jumps from ~length to ~0.
  if (crossed < -TRACK_LENGTH / 2) {
    // completed a loop only if every gate was passed in order
    if (car.nextGate >= 8) {
      const lapMs = nowMs - car.lapStartMs;
      if (car.bestLapMs === null || lapMs < car.bestLapMs) car.bestLapMs = lapMs;
      car.lap += 1;
      car.lapStartMs = nowMs;
      car.nextGate = 1;
      if (car.lap > TRACK.laps) {
        car.finished = true;
        car.finishMs = nowMs;
        car.lap = TRACK.laps;
      }
    }
  }
  // Gate passing: gates are 8ths of the loop; nextGate advances in order.
  const gate = Math.floor((car.along / TRACK_LENGTH) * 8) % 8;
  if (gate === car.nextGate % 8 && car.nextGate < 8) car.nextGate += 1;
}

// Circle collision between two cars: push apart and trade a little speed.
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = 30;
  if (d > 0 && d < min) {
    const push = (min - d) / 2;
    const nx = dx / d;
    const ny = dy / d;
    a.x -= nx * push; a.y -= ny * push;
    b.x += nx * push; b.y += ny * push;
    const avg = (a.speed + b.speed) / 2;
    a.speed = avg * 0.92; b.speed = avg * 0.92;
  }
}

// Buoy hit: a bump, a spin, and a speed penalty — the tide's debris bites.
export function hitBuoy(car, buoy) {
  const d = Math.hypot(car.x - buoy.x, car.y - buoy.y);
  if (d < buoy.r + 14 && car.spin <= 0) {
    car.spin = 0.55;
    car.speed *= 0.55;
    return true;
  }
  return false;
}
