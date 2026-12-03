// The tide: the sea climbs the beach straight one zone per lap, and the
// surface under a car decides its speed. The fastest line is the wet sand
// right at the water's edge — the part the sea is eating.

import { TIDE, SURFACE, TRACK } from './config.js';
import { nearestOnTrack } from './track.js';

const BEACH = TIDE.beachStraight;

// Is this point on the beach straight (the only part of the track that floods)?
export function onBeachStraight(x, y) {
  return x >= BEACH.x0 && x <= BEACH.x1 && y >= BEACH.yTop - 60 && y <= BEACH.yBottom + 60;
}

// Waterline y for a given lap: water covers the straight below this y.
export function waterlineForLap(lap) {
  const l = Math.max(1, Math.min(TRACK.laps, lap));
  return TIDE.waterlineByLap[l];
}

// Surface under a car: 'wetSand' | 'drySand' | 'water' | 'offTrack'.
// The car is on the track ribbon when it is close to the centreline; the
// beach straight's waterline then decides wet vs dry vs water.
export function surfaceAt(x, y, lap) {
  const near = nearestOnTrack(x, y);
  if (near.dist > TRACK.halfWidth) return 'offTrack';
  if (!onBeachStraight(x, y)) return 'drySand';
  const wl = waterlineForLap(lap);
  if (y > wl) return 'water';
  if (y > wl - TIDE.wetBand) return 'wetSand';
  return 'drySand';
}

export function gripFor(surface) {
  return SURFACE[surface] ?? 1.0;
}

// Buoys: they drift in with the tide and bob on the water. Each buoy has a
// fixed anchor on the straight plus a slow sine drift, so the field of
// obstacles is the same every race but never sits still.
export function buoyPositions(lap, timeMs) {
  const wl = waterlineForLap(lap);
  const out = [];
  for (let i = 0; i < TIDE.buoys; i++) {
    const fx = (i + 0.5) / TIDE.buoys;
    const ax = BEACH.x0 + fx * (BEACH.x1 - BEACH.x0);
    const ay = wl + 14 + 26 * Math.sin(i * 2.399 + 0.7);
    out.push({
      x: ax + 10 * Math.sin(timeMs / 1400 + i * 1.7),
      y: ay + 5 * Math.cos(timeMs / 1100 + i * 2.1),
      r: 11,
    });
  }
  return out;
}

// How much of the beach straight is underwater, as a fraction (for the HUD).
export function floodedFraction(lap) {
  const wl = waterlineForLap(lap);
  const span = BEACH.yBottom - BEACH.yTop;
  return Math.max(0, Math.min(1, (BEACH.yBottom - wl) / span));
}
