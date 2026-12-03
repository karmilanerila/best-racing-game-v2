// Tide Runner — game loop and race state. The title screen states the
// premise, the countdown starts the race, and the tide does the rest.

import { WORLD, CARS, RACE, TRACK, RIVALS } from './config.js';
import { TRACK_LENGTH } from './track.js';
import { makeCar, gridSlot, stepCar, collideCars, hitBuoy } from './cars.js';
import { makeRival, rivalInput } from './rivals.js';
import { buoyPositions, floodedFraction } from './tide.js';
import { drawWorld } from './render.js';
import { makeInput } from './input.js';
import { shotFromUrl, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
// Size the canvas before anything draws: resizing later wipes the frame.
canvas.width = WORLD.width;
canvas.height = WORLD.height;
const hud = {
  lap: document.getElementById('hud-lap'),
  speed: document.getElementById('hud-speed'),
  pos: document.getElementById('hud-pos'),
  time: document.getElementById('hud-time'),
  tide: document.getElementById('hud-tide'),
};
const titleEl = document.getElementById('title');
const pickEl = document.getElementById('car-pick');

const input = makeInput();

// The four cars on the grid: the player first, then three rivals.
const CAR_KEYS = ['buggy', 'jeep', 'rail', 'buggy'];
const cars = [];
const rivals = [];
let playerKey = 'buggy';

function buildGrid() {
  cars.length = 0;
  rivals.length = 0;
  const keys = [playerKey, 'jeep', 'rail', 'buggy'];
  keys.forEach((key, i) => {
    const g = gridSlot(i);
    const car = makeCar(key, g.x, g.y, g.angle);
    car.along = TRACK_LENGTH - 34 - Math.floor(i / 2) * 52;
    car.lapStartMs = 0;
    // Rivals keep their own colour and name: Rosa's buggy is purple, not a
    // second orange Mara. Copy the def so the shared table stays untouched.
    if (i > 0) {
      const r = RIVALS[i - 1];
      car.def = { ...car.def, color: r.color, driver: r.name };
    }
    cars.push(car);
    if (i > 0) rivals.push(makeRival(car, [-16, 18, -22][i - 1], [0.97, 0.94, 0.9][i - 1]));
  });
}

const state = {
  phase: 'title',        // title | countdown | racing | finished | shot
  frozen: false,
  countdown: 3,
  raceLap: 1,
  startMs: 0,
  nowMs: 0,
  marks: [],
  smoke: [],
  resultTitle: '',
  resultLine: '',
  resultTime: '',
  playerProgress: 0,
};

function raceProgress(car) {
  return (car.lap - 1) * TRACK_LENGTH + car.along;
}

function racePosition() {
  const ordered = [...cars].sort((a, b) => raceProgress(b) - raceProgress(a));
  return ordered.indexOf(cars[0]) + 1;
}

function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  const tenths = Math.floor((ms % 1000) / 100);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.${tenths}`;
}

function updateHud() {
  const player = cars[0];
  hud.lap.textContent = `LAP ${Math.min(player.lap, TRACK.laps)}/${TRACK.laps}`;
  hud.speed.textContent = `${Math.round(Math.abs(player.speed) * 0.42)} km/h`;
  hud.pos.textContent = `${racePosition()} / 4`;
  hud.time.textContent = fmtTime(Math.max(0, state.nowMs - state.startMs));
  hud.tide.textContent = `TIDE +${Math.round(floodedFraction(state.raceLap) * 100)}%`;
}

function startRace() {
  buildGrid();
  state.marks = [];
  state.smoke = [];
  state.raceLap = 1;
  state.phase = 'countdown';
  state.countdown = 3;
  state.startMs = performance.now() + RACE.countdownMs;
  titleEl.classList.add('hidden');
}

function finishRace() {
  const player = cars[0];
  const pos = racePosition();
  state.phase = 'finished';
  state.resultTitle = pos === 1 ? 'YOU WIN — 1st' : `FINISH — ${pos}th`;
  state.resultLine = pos === 1
    ? 'The tide took the straight. You took the win.'
    : 'Mara says the tide helped you. Race it again.';
  state.resultTime = `3 laps · ${fmtTime(player.finishMs - state.startMs)} · best lap ${player.bestLapMs ? fmtTime(player.bestLapMs) : '—'}`;
}

let lastT = performance.now();

function frame(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000);
  lastT = t;
  state.nowMs = t;

  if (state.phase === 'title') {
    // Car select on the title screen: 1 buggy, 2 jeep, 3 rail.
    if (input.pressed('Digit1')) { playerKey = 'buggy'; pickEl.textContent = 'Dune Buggy — Mara'; }
    if (input.pressed('Digit2')) { playerKey = 'jeep'; pickEl.textContent = 'Lifeguard Jeep — Baywatch'; }
    if (input.pressed('Digit3')) { playerKey = 'rail'; pickEl.textContent = 'Sand Rail — Crab'; }
    if (input.pressed('Enter')) startRace();
    buildGridOnce();
  } else if (state.phase === 'countdown') {
    const remain = state.startMs - t;
    state.countdown = remain > 2000 ? 3 : remain > 1000 ? 2 : remain > 0 ? 1 : 'GO';
    if (remain <= 0) {
      state.phase = 'racing';
      cars.forEach((c) => { c.lapStartMs = t; });
    }
  } else if (state.phase === 'racing') {
    stepPlayer(dt, t);
    stepRivals(dt, t);
    stepCollisions();
    state.raceLap = cars[0].lap;
    if (cars[0].finished) finishRace();
  }

  if (input.pressed('KeyR') && (state.phase === 'finished' || state.phase === 'racing')) {
    titleEl.classList.remove('hidden');
    state.phase = 'title';
  }

  updateHud();
  drawWorld(ctx, {
    ...state,
    cars,
    timeMs: t,
    playerProgress: raceProgress(cars[0]) / (TRACK.laps * TRACK_LENGTH),
  });
  if (!state.frozen) requestAnimationFrame(frame);
}

let gridBuilt = false;
function buildGridOnce() {
  if (!gridBuilt) {
    buildGrid();
    gridBuilt = true;
  }
}

function stepPlayer(dt, t) {
  const player = cars[0];
  const before = { x: player.x, y: player.y };
  stepCar(player, input.state, dt, state.raceLap, t);
  leaveMarks(player, before);
}

function stepRivals(dt, t) {
  for (const rival of rivals) {
    const inp = rivalInput(rival, cars[0].along, dt);
    const before = { x: rival.car.x, y: rival.car.y };
    stepCar(rival.car, inp, dt, rival.car.lap, t);
    leaveMarks(rival.car, before);
  }
}

function leaveMarks(car, before) {
  if (car.drifting) {
    state.marks.push({
      x1: before.x, y1: before.y, x2: car.x, y2: car.y, life: 0.9,
    });
    if (Math.random() < 0.5) {
      state.smoke.push({ x: car.x, y: car.y, r: 8 + Math.random() * 8, life: 0.8 });
    }
  }
  for (const m of state.marks) m.life -= 0.004;
  state.marks = state.marks.filter((m) => m.life > 0);
  for (const s of state.smoke) { s.life -= 0.02; s.r += 0.4; }
  state.smoke = state.smoke.filter((s) => s.life > 0);
}

function stepCollisions() {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) collideCars(cars[i], cars[j]);
  }
  for (const b of buoyPositions(state.raceLap, state.nowMs)) {
    for (const car of cars) hitBuoy(car, b);
  }
}

// Screenshot mode: freeze the race in a fixed state and render one frame.
const shot = shotFromUrl();
if (shot) {
  titleEl.classList.add('hidden'); // the title overlay would hide the world
  buildGrid();
  applyShot(state, shot.shot, cars);
  drawWorld(ctx, {
    ...state,
    cars,
    timeMs: state.nowMs,
    playerProgress: raceProgress(cars[0]) / (TRACK.laps * TRACK_LENGTH),
  });
  updateHud();
} else {
  requestAnimationFrame(frame);
}
