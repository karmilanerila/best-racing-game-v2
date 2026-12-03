// Rival drivers: they follow the racing line with their own lane, brake for
// the cliff hairpin, and rubber-band to the player so the field stays close
// for the whole race — a lonely lead is not a race.

import { pointAt, headingAt, TRACK_LENGTH } from './track.js';

// Each rival holds a racing line: a lookahead point on the centreline plus a
// lateral lane offset, and a corner sense that lifts off before tight turns.
export function makeRival(car, lane, skill) {
  return { car, lane, skill, targetSpeed: 0 };
}

// Steer + throttle for one rival, one step. Returns an input object shaped
// like the player's ({ up, down, left, right, drift }).
export function rivalInput(rival, playerAlong, dt) {
  const car = rival.car;
  const lookahead = 90 + Math.abs(car.speed) * 0.42;
  const ahead = pointAt(car.along + lookahead);
  const nx = Math.cos(ahead.angle + Math.PI / 2);
  const ny = Math.sin(ahead.angle + Math.PI / 2);
  const tx = ahead.x + nx * rival.lane;
  const ty = ahead.y + ny * rival.lane;

  // Desired heading toward the target point.
  const want = Math.atan2(ty - car.y, tx - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;

  // Corner sense: how sharply the track turns in the next stretch. A sharp
  // turn ahead means lift off — corners reward braking early.
  const turnAhead = Math.abs(headingAt(car.along + 150) - headingAt(car.along));
  const cornerSlow = turnAhead > 0.5 ? 0.72 : turnAhead > 0.25 ? 0.88 : 1.0;

  // Rubber-band: a rival far behind the player finds a little extra pace;
  // one far ahead eases off. The field stays close for the whole race.
  let gap = playerAlong - car.along;
  if (gap > TRACK_LENGTH / 2) gap -= TRACK_LENGTH;
  if (gap < -TRACK_LENGTH / 2) gap += TRACK_LENGTH;
  const band = gap > 260 ? 1.09 : gap < -260 ? 0.94 : 1.0;

  const target = car.def.topSpeed * cornerSlow * band * rival.skill;
  const up = car.speed < target;
  const down = car.speed > target + 40;

  return {
    up, down,
    left: diff < -0.06,
    right: diff > 0.06,
    drift: false,
  };
}
