// Tide Runner — game configuration: track, cars, tide schedule, race rules.
// Every number here is a design decision, not a magic constant: the track is a
// crescent bay, the tide rises one zone per lap, and the three cars play differently.

export const WORLD = { width: 1280, height: 800 };

// Track centreline, clockwise, starting on the beach straight at the start line.
// The loop is a crescent hugging the bay: beach straight (bottom, floods),
// pier chicane (right), cliff hairpin (top-right), lighthouse bend (left).
export const CENTRELINE = [
  [230, 668], [420, 692], [620, 696], [820, 688], [1010, 664],
  [1122, 592], [1064, 498], [1140, 402], [1086, 296], [1002, 208],
  [862, 158], [660, 142], [470, 152], [330, 198], [238, 292],
  [196, 408], [188, 520], [198, 612],
];

export const TRACK = {
  halfWidth: 46,          // drivable ribbon half-width in px
  startIndex: 0,          // centreline point of the start/finish line
  laps: 3,
  checkpoints: 8,         // gates a car must pass in order before a lap counts
};

// Tide schedule: how far the sea climbs the beach straight, per lap.
// Lap 1 the straight is dry sand. Lap 2 the sea takes the outer half.
// Lap 3 only a narrow wet-sand ribbon survives at the water's edge —
// and that ribbon is the fastest surface in the game.
export const TIDE = {
  beachStraight: { x0: 230, x1: 1010, yTop: 640, yBottom: 730 },
  // waterline y per lap (water covers everything below this y on the straight)
  waterlineByLap: { 1: 740, 2: 688, 3: 660 },
  wetBand: 16,            // px above the waterline that counts as wet sand
  buoys: 12,              // floating buoys that drift in with the tide
};

// Grip: speed multiplier per surface. Wet sand is fastest on purpose —
// the optimal line hugs the rising water, and the water is eating it.
export const SURFACE = {
  wetSand: 1.08,
  drySand: 1.0,
  water: 0.35,
  offTrack: 0.45,
};

// Three cars, three silhouettes, three ways to drive the same track.
export const CARS = {
  buggy: {
    name: 'Dune Buggy', driver: 'Mara', color: '#ff7a1a', accent: '#ffd23f',
    topSpeed: 342, accel: 218, brake: 420, grip: 1.0, turn: 3.15,
    shape: 'buggy', detail: 'surfboard on the roof rack',
  },
  jeep: {
    name: 'Lifeguard Jeep', driver: 'Baywatch', color: '#e63329', accent: '#ffffff',
    topSpeed: 366, accel: 178, brake: 380, grip: 1.12, turn: 2.75,
    shape: 'jeep', detail: 'heavy 4x4, best grip in the water',
  },
  rail: {
    name: 'Sand Rail', driver: 'Crab', color: '#2fb3ff', accent: '#ffe14d',
    topSpeed: 330, accel: 262, brake: 460, grip: 0.88, turn: 3.5,
    shape: 'rail', detail: 'light frame, slides on dry sand',
  },
};

export const RIVALS = [
  { car: 'jeep', name: 'Baywatch', color: '#e63329' },
  { car: 'rail', name: 'Crab', color: '#2fb3ff' },
  { car: 'buggy', name: 'Rosa', color: '#8a5cff' },
];

export const RACE = {
  countdownMs: 3000,      // 3-2-1-GO
  lowTideClock: '19:47',   // the tide turned at 19:47 — the premise of the race
  bayName: 'Crescent Bay',
};
