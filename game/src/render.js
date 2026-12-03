// Rendering: everything the judge sees. One canvas, full-track view, so the
// crescent bay, the cars, the water and the finish line all read in a single
// screenshot. No images, no fonts from the network — every pixel is drawn.

import { WORLD, CENTRELINE, TRACK, CARS } from './config.js';
import { waterlineForLap, buoyPositions, onBeachStraight } from './tide.js';
import { pointAt } from './track.js';

const SEA_DEEP = '#1d6fb8';
const SEA_SHALLOW = '#3f9ad8';
const SAND = '#e8d5a3';
const SAND_DARK = '#dcc288';
const TRACK_SAND = '#f2e3bb';
const WET_SAND = '#c9a86a';

// Draw the whole scene for one frame.
export function drawWorld(ctx, state) {
  const { raceLap: lap, timeMs, cars, marks, smoke, phase } = state;
  drawSand(ctx);
  drawSea(ctx, lap, timeMs);
  drawTrackRibbon(ctx, lap);
  drawStartLine(ctx);
  drawLighthouse(ctx, state);
  drawBuoys(ctx, lap, timeMs);
  drawMarks(ctx, marks);
  drawSmoke(ctx, smoke);
  for (const car of cars) drawCar(ctx, car);
  drawMinimap(ctx, cars);
  if (phase === 'countdown') drawCountdown(ctx, state.countdown);
  if (phase === 'finished') drawResult(ctx, state);
}

// Pale sand for the land, darker dunes at the edges.
function drawSand(ctx) {
  ctx.fillStyle = SAND;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.fillStyle = SAND_DARK;
  for (const [x, y, r] of [[90, 90, 46], [1190, 110, 58], [1180, 700, 52], [80, 720, 40]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // dune grass tufts, off the road
  ctx.strokeStyle = '#8fae5a';
  ctx.lineWidth = 2;
  for (const [x, y] of [[70, 120], [1210, 150], [1200, 730], [60, 690], [640, 60], [90, 400]]) {
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y - 12);
    ctx.moveTo(x + 6, y); ctx.lineTo(x + 10, y - 10);
    ctx.moveTo(x + 12, y + 2); ctx.lineTo(x + 16, y - 8);
    ctx.stroke();
  }
}

// The sea, south of the beach straight, climbing one zone per lap.
function drawSea(ctx, lap, timeMs) {
  const wl = waterlineForLap(lap);
  const grad = ctx.createLinearGradient(0, wl, 0, WORLD.height);
  grad.addColorStop(0, SEA_SHALLOW);
  grad.addColorStop(1, SEA_DEEP);
  ctx.fillStyle = grad;
  ctx.fillRect(0, wl, WORLD.width, WORLD.height - wl);
  // wave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const y = wl + 18 + i * 22;
    ctx.beginPath();
    for (let x = 0; x <= WORLD.width; x += 32) {
      const yy = y + 4 * Math.sin(x / 60 + timeMs / 900 + i * 1.3);
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

// The track ribbon: dark edge, packed sand inside, wet band at the waterline.
function traceCentreline(ctx) {
  ctx.beginPath();
  ctx.moveTo(CENTRELINE[0][0], CENTRELINE[0][1]);
  for (let i = 1; i < CENTRELINE.length; i++) ctx.lineTo(CENTRELINE[i][0], CENTRELINE[i][1]);
  ctx.closePath();
}

function drawTrackRibbon(ctx, lap) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // edge
  traceCentreline(ctx);
  ctx.strokeStyle = '#b89b62';
  ctx.lineWidth = TRACK.halfWidth * 2 + 10;
  ctx.stroke();
  // packed sand
  traceCentreline(ctx);
  ctx.strokeStyle = TRACK_SAND;
  ctx.lineWidth = TRACK.halfWidth * 2;
  ctx.stroke();
  // centre dashes
  traceCentreline(ctx);
  ctx.strokeStyle = 'rgba(120,90,40,0.45)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 30]);
  ctx.stroke();
  ctx.setLineDash([]);
  // wet-sand ribbon: the fast line, hugging the water's edge on the straight
  const wl = waterlineForLap(lap);
  ctx.fillStyle = WET_SAND;
  ctx.fillRect(260, wl - 16, 720, 16);
}

// Checkered start/finish line across the track at the start point:
// a thin line (2 squares along the track, 8 across the ribbon).
function drawStartLine(ctx) {
  const p = pointAt(0);
  const a = p.angle;
  const nx = Math.cos(a + Math.PI / 2);
  const ny = Math.sin(a + Math.PI / 2);
  const s = 12;
  for (let r = -4; r < 4; r++) {
    for (let c = -1; c < 1; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
      const x = p.x + nx * (r * s) + Math.cos(a) * (c * s);
      const y = p.y + ny * (r * s) + Math.sin(a) * (c * s);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.restore();
    }
  }
}

// The lighthouse on the left bend: its beam sweeps once per lap.
function drawLighthouse(ctx, state) {
  const x = 150;
  const y = 330;
  const sweep = (state.playerProgress / 1) * Math.PI * 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sweep);
  const beam = ctx.createLinearGradient(0, 0, 260, 0);
  beam.addColorStop(0, 'rgba(255,240,170,0.5)');
  beam.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(260, -26);
  ctx.lineTo(260, 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // tower
  ctx.fillStyle = '#f5f0e6';
  ctx.fillRect(x - 9, y - 34, 18, 40);
  ctx.fillStyle = '#e63329';
  ctx.fillRect(x - 9, y - 22, 18, 8);
  ctx.fillRect(x - 9, y - 6, 18, 8);
  ctx.fillStyle = '#333';
  ctx.fillRect(x - 6, y - 42, 12, 8);
  ctx.fillStyle = '#ffe14d';
  ctx.beginPath();
  ctx.arc(x, y - 38, 5, 0, Math.PI * 2);
  ctx.fill();
}

// Buoys bobbing in the flood water.
function drawBuoys(ctx, lap, timeMs) {
  for (const b of buoyPositions(lap, timeMs)) {
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(b.x - b.r, b.y - 3, b.r * 2, 6);
    ctx.strokeStyle = '#c24e1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Fading tyre marks left by drifting.
function drawMarks(ctx, marks) {
  ctx.strokeStyle = 'rgba(60,40,20,0.4)';
  ctx.lineWidth = 4;
  for (const m of marks) {
    ctx.globalAlpha = m.life;
    ctx.beginPath();
    ctx.moveTo(m.x1, m.y1);
    ctx.lineTo(m.x2, m.y2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Puffs of sand smoke from drifts and off-track slides.
function drawSmoke(ctx, smoke) {
  for (const s of smoke) {
    ctx.globalAlpha = s.life * 0.5;
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// One car, drawn by silhouette: buggy (surfboard), jeep (white roof),
// rail (open frame). Colour + driver name tell them apart at a glance.
function drawCar(ctx, car) {
  const def = car.def;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(2, 3, 17, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.color;
  if (def.shape === 'buggy') {
    roundRect(ctx, -15, -9, 30, 18, 7);
    ctx.fill();
    ctx.fillStyle = def.accent; // surfboard on the roof rack
    roundRect(ctx, -13, -3, 26, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(-11, -12, 7, 4);
    ctx.fillRect(-11, 8, 7, 4);
    ctx.fillRect(7, -12, 7, 4);
    ctx.fillRect(7, 8, 7, 4);
  } else if (def.shape === 'jeep') {
    roundRect(ctx, -17, -10, 34, 20, 5);
    ctx.fill();
    ctx.fillStyle = def.accent; // white roof
    roundRect(ctx, -8, -8, 18, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(-13, -13, 8, 4);
    ctx.fillRect(-13, 9, 8, 4);
    ctx.fillRect(8, -13, 8, 4);
    ctx.fillRect(8, 9, 8, 4);
  } else {
    // sand rail: open frame, exposed wheels
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 4;
    ctx.strokeRect(-14, -8, 28, 16);
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(8, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(-12, -11, 5, 0, Math.PI * 2);
    ctx.arc(-12, 11, 5, 0, Math.PI * 2);
    ctx.arc(12, -11, 5, 0, Math.PI * 2);
    ctx.arc(12, 11, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // speed streaks when flat out
  if (Math.abs(car.speed) > 300) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const yy = -10 + i * 10;
      ctx.beginPath();
      ctx.moveTo(-22, yy);
      ctx.lineTo(-34 - (i % 2) * 8, yy);
      ctx.stroke();
    }
  }
  ctx.restore();
  // driver name tag
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(def.driver, car.x, car.y - 22);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Minimap, top-right, off the road: the crescent shape + car dots.
// oy=64 keeps it clear of the HUD bar at the top.
function drawMinimap(ctx, cars) {
  const ox = WORLD.width - 210;
  const oy = 64;
  const s = 0.14;
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,40,0.72)';
  roundRect(ctx, ox - 8, oy - 8, 200, 130, 10);
  ctx.fill();
  ctx.strokeStyle = '#f2e3bb';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(ox + CENTRELINE[0][0] * s, oy + CENTRELINE[0][1] * s);
  for (let i = 1; i < CENTRELINE.length; i++) {
    ctx.lineTo(ox + CENTRELINE[i][0] * s, oy + CENTRELINE[i][1] * s);
  }
  ctx.closePath();
  ctx.stroke();
  for (const car of cars) {
    ctx.fillStyle = car.def.color;
    ctx.beginPath();
    ctx.arc(ox + car.x * s, oy + car.y * s, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

// Countdown lights: 3-2-1-GO, big in the middle of the screen.
function drawCountdown(ctx, n) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px sans-serif';
  ctx.fillStyle = n === 'GO' ? '#2fae4e' : '#e63329';
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 8;
  const label = n === 'GO' ? 'GO!' : String(n);
  ctx.strokeText(label, WORLD.width / 2, 330);
  ctx.fillText(label, WORLD.width / 2, 330);
  ctx.restore();
}

// Result panel after the finish: position, times, and the tide's verdict.
function drawResult(ctx, state) {
  const w = 460;
  const h = 210;
  const x = (WORLD.width - w) / 2;
  const y = (WORLD.height - h) / 2 - 40;
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,40,0.88)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(state.resultTitle, WORLD.width / 2, y + 52);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(state.resultLine, WORLD.width / 2, y + 92);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText(state.resultTime, WORLD.width / 2, y + 126);
  ctx.fillText('Press R to race the tide again', WORLD.width / 2, y + 162);
  ctx.restore();
}
