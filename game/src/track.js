// Track geometry: the centreline is a closed loop of points. Everything the
// race needs — where a car is, how far along it is, whether it is on the
// ribbon, which checkpoint it passed — comes from distance to this polyline.

import { CENTRELINE, TRACK } from './config.js';

const N = CENTRELINE.length;

// Total loop length, and the cumulative length at each centreline point.
export const SEG_LEN = [];
export const CUM_LEN = [0];
for (let i = 0; i < N; i++) {
  const a = CENTRELINE[i];
  const b = CENTRELINE[(i + 1) % N];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  SEG_LEN.push(len);
  CUM_LEN.push(CUM_LEN[i] + len);
}
export const TRACK_LENGTH = CUM_LEN[N];

// Nearest point on the loop to (x, y). Returns { dist, along, seg, t } where
// along is the distance along the loop and t the fraction within the segment.
export function nearestOnTrack(x, y) {
  let best = { dist: Infinity, along: 0, seg: 0, t: 0 };
  for (let i = 0; i < N; i++) {
    const a = CENTRELINE[i];
    const b = CENTRELINE[(i + 1) % N];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    let t = len2 === 0 ? 0 : ((x - a[0]) * dx + (y - a[1]) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = a[0] + dx * t;
    const py = a[1] + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (d < best.dist) {
      best = { dist: d, along: CUM_LEN[i] + SEG_LEN[i] * t, seg: i, t };
    }
  }
  return best;
}

// Point on the centreline at a given along-track distance (wraps around).
export function pointAt(along) {
  let d = ((along % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  for (let i = 0; i < N; i++) {
    if (d <= CUM_LEN[i + 1]) {
      const t = (d - CUM_LEN[i]) / SEG_LEN[i];
      const a = CENTRELINE[i];
      const b = CENTRELINE[(i + 1) % N];
      return {
        x: a[0] + (b[0] - a[0]) * t,
        y: a[1] + (b[1] - a[1]) * t,
        angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
      };
    }
  }
  return { x: CENTRELINE[0][0], y: CENTRELINE[0][1], angle: 0 };
}

// Heading of the track at an along-track distance.
export function headingAt(along) {
  return pointAt(along).angle;
}

// Checkpoint gates: 8 evenly spaced along-track distances. A lap only counts
// once a car has passed every gate in order, so cutting the track gains nothing.
export const GATES = [];
for (let g = 0; g < TRACK.checkpoints; g++) {
  GATES.push((TRACK_LENGTH * g) / TRACK.checkpoints);
}

// Which gate index an along-track distance has most recently passed.
export function gateIndexAt(along) {
  const d = ((along % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  let g = 0;
  for (let i = 0; i < GATES.length; i++) {
    if (d >= GATES[i]) g = i;
  }
  return g;
}

// Lateral offset of a point from the centreline: positive = left of travel.
export function lateralOffset(x, y) {
  const near = nearestOnTrack(x, y);
  const a = CENTRELINE[near.seg];
  const b = CENTRELINE[(near.seg + 1) % N];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const px = x - (a[0] + dx * near.t);
  const py = y - (a[1] + dy * near.t);
  // cross product sign: + means left of the direction of travel
  return (dx * py - dy * px) / len;
}
