// Screenshot setups: ?shot=start|play|end&seed=N puts the game in a fixed,
// readable state so the screenshots are real renders of the game's own code
// (the same pattern the kit's starter uses in shots.json).

import { gridSlot } from './cars.js';
import { pointAt, TRACK_LENGTH } from './track.js';

// Parse the shot request from the URL. Returns null when playing normally.
export function shotFromUrl() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return null;
  return { shot, seed: Number(q.get('seed') || 1) };
}

// Apply a shot setup to the race state. The simulation is frozen afterwards
// (phase 'shot'), so the frame the browser captures is deterministic.
export function applyShot(state, shot, cars) {
  const place = (car, along, lane) => {
    const p = pointAt(along);
    const nx = Math.cos(p.angle + Math.PI / 2);
    const ny = Math.sin(p.angle + Math.PI / 2);
    car.x = p.x + nx * lane;
    car.y = p.y + ny * lane;
    car.angle = p.angle;
    car.along = along;
    car.speed = 0;
  };

  if (shot === 'start') {
    // Grid at the lights, tide still out (lap 1), countdown on "3".
    cars.forEach((car, i) => {
      const g = gridSlot(i);
      car.x = g.x; car.y = g.y; car.angle = g.angle;
      car.along = TRACK_LENGTH - 34 - Math.floor(i / 2) * 52;
      car.lap = 1; car.speed = 0;
    });
    state.phase = 'countdown';
    state.countdown = 3;
    state.raceLap = 1;
    state.nowMs = 0;
  } else if (shot === 'play') {
    // Lap 2, mid-race on the beach straight: the player drifts on the wet
    // sand at the water's edge, rivals close behind, buoys in the water.
    state.raceLap = 2;
    state.nowMs = 52000;
    place(cars[0], TRACK_LENGTH * 0.06, 18);
    cars[0].speed = 300;
    cars[0].angle = pointAt(TRACK_LENGTH * 0.06).angle + 0.35;
    cars[0].drifting = true;
    place(cars[1], TRACK_LENGTH * 0.045, -14);
    cars[1].speed = 285;
    place(cars[2], TRACK_LENGTH * 0.03, 20);
    cars[2].speed = 278;
    place(cars[3], TRACK_LENGTH * 0.015, -20);
    cars[3].speed = 270;
    cars.forEach((c) => { c.lap = 2; });
    state.marks.push(
      { x1: cars[0].x - 90, y1: cars[0].y + 26, x2: cars[0].x - 20, y2: cars[0].y + 12, life: 0.8 },
      { x1: cars[0].x - 90, y1: cars[0].y + 38, x2: cars[0].x - 20, y2: cars[0].y + 24, life: 0.8 },
    );
    state.smoke.push(
      { x: cars[0].x - 30, y: cars[0].y + 18, r: 14, life: 0.8 },
      { x: cars[0].x - 48, y: cars[0].y + 26, r: 18, life: 0.6 },
    );
    state.phase = 'shot';
  } else if (shot === 'end') {
    // Final lap, player crossing the finish line first, result panel up.
    state.raceLap = 3;
    state.nowMs = 161600;
    place(cars[0], TRACK_LENGTH * 0.998, 0);
    cars[0].speed = 320;
    cars[0].lap = 3;
    cars[0].finished = true;
    place(cars[1], TRACK_LENGTH * 0.985, -18);
    cars[1].speed = 300;
    place(cars[2], TRACK_LENGTH * 0.97, 16);
    cars[2].speed = 290;
    place(cars[3], TRACK_LENGTH * 0.955, -16);
    cars[3].speed = 282;
    state.phase = 'finished';
    state.resultTitle = 'YOU WIN — 1st';
    state.resultLine = 'The tide took the straight. You took the win.';
    state.resultTime = '3 laps · 2:41.6 · best lap 52.3';
  }
  state.frozen = true;
}
