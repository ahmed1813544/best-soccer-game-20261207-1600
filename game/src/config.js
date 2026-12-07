// Striker Showdown — config.js
// Every tunable number for the match lives here: pitch, teams, physics and clock.
// Nothing in this file touches the canvas or the DOM, so the rules can be read at a glance.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// The pitch sits inside the stands; the crowd rings it on all four sides.
export const PITCH = {
  x: 96,
  y: 84,
  width: 1088,
  height: 552,
  goalDepth: 34,
  goalMouth: 150,
  stripeWidth: 68,
};

export const MATCH = {
  // A full match lasts two real minutes; the clock on the scoreboard counts it down.
  durationSeconds: 120,
  teamSize: 5,
  goalCelebrationSeconds: 2.6,
  kickoffPauseSeconds: 1.2,
};

export const BALL = {
  radius: 9,
  friction: 0.985,
  maxSpeed: 13,
  dribbleDistance: 26,
  // A shot leaves the boot fast and lifts; the render layer reads shotHeight to draw the arc.
  shotSpeed: 11.5,
  passSpeed: 8.5,
  softTouchSpeed: 3.2,
};

export const PLAYER = {
  radius: 15,
  baseSpeed: 3.4,
  sprintSpeed: 4.9,
  sprintDrainPerSecond: 34,
  staminaRegenPerSecond: 16,
  tackleRadius: 30,
  // A shot only counts as a real chance inside this range; the AI uses the same number.
  shootingRange: 380,
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Azure Strikers',
    short: 'AZR',
    shirt: '#2563eb',
    shirtDark: '#1e40af',
    shorts: '#f8fafc',
    number: '#ffffff',
    attackDirection: 1, // home attacks the right-hand goal
  },
  away: {
    key: 'away',
    name: 'Crimson Rovers',
    short: 'CRV',
    shirt: '#dc2626',
    shirtDark: '#991b1b',
    shorts: '#111827',
    number: '#ffffff',
    attackDirection: -1, // away attacks the left-hand goal
  },
};

// Home starts on the left in a 1-2-1 shape; away mirrors it on the right.
// Coordinates are fractions of the pitch, so the formation survives a resize.
export const FORMATIONS = {
  home: [
    { role: 'goalkeeper', x: 0.06, y: 0.5 },
    { role: 'defender', x: 0.24, y: 0.28 },
    { role: 'defender', x: 0.24, y: 0.72 },
    { role: 'midfielder', x: 0.44, y: 0.5 },
    { role: 'forward', x: 0.6, y: 0.5 },
  ],
  away: [
    { role: 'goalkeeper', x: 0.94, y: 0.5 },
    { role: 'defender', x: 0.76, y: 0.28 },
    { role: 'defender', x: 0.76, y: 0.72 },
    { role: 'midfielder', x: 0.56, y: 0.5 },
    { role: 'forward', x: 0.4, y: 0.5 },
  ],
};

export const CROWD = {
  rowsTop: 3,
  rowsBottom: 3,
  rowsLeft: 2,
  rowsRight: 2,
  dotGap: 13,
  // Shirt colours the crowd wears; a goal swaps a slice of them to waving scarves.
  colours: ['#f59e0b', '#f8fafc', '#38bdf8', '#f472b6', '#a3e635', '#f97316', '#e879f9'],
};

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  shoot: ['Space'],
  pass: ['KeyX', 'KeyF'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  restart: ['KeyR'],
  pause: ['KeyP'],
  mute: ['KeyM'],
};
