// Striker Showdown — teams.js
// The squads: who each player is, where their formation puts them, and how the players
// nobody controls think — chasing, supporting, keeping goal, and picking a shot or a pass.

import { FORMATIONS, PITCH, PLAYER, TEAMS } from './config.js';
import { clampToPitch, passBall, shootBall } from './physics.js';

const FIRST_NAMES = ['Kai', 'Leo', 'Max', 'Noah', 'Finn', 'Eli', 'Omar', 'Ravi', 'Tom', 'Sam'];
const LAST_NAMES = ['Striker', 'Vega', 'Costa', 'Diallo', 'Marsh', 'Okafor', 'Lind', 'Reyes', 'Kaur', 'Beck'];

export function createPlayer(team, index, formationSpot) {
  return {
    id: `${team.key}-${index}`,
    team,
    number: index + 1,
    name: `${FIRST_NAMES[(index * 3 + (team.key === 'away' ? 5 : 0)) % FIRST_NAMES.length]} ${LAST_NAMES[(index * 7 + (team.key === 'away' ? 2 : 0)) % LAST_NAMES.length]}`,
    role: formationSpot.role,
    homeX: PITCH.x + PITCH.width * formationSpot.x,
    homeY: PITCH.y + PITCH.height * formationSpot.y,
    x: PITCH.x + PITCH.width * formationSpot.x,
    y: PITCH.y + PITCH.height * formationSpot.y,
    vx: 0,
    vy: 0,
    facing: team.attackDirection > 0 ? 0 : Math.PI,
    stamina: 100,
    sprinting: false,
    // A short pause after a kick keeps one player from instantly re-taking the ball.
    kickCooldown: 0,
    passCooldown: 0,
    thinkTimer: Math.random() * 0.3,
    hasBall: false,
  };
}

export function createTeams() {
  const home = FORMATIONS.home.map((spot, i) => createPlayer(TEAMS.home, i, spot));
  const away = FORMATIONS.away.map((spot, i) => createPlayer(TEAMS.away, i, spot));
  return { home, away, all: [...home, ...away] };
}

// Put everyone back on their formation spot for a kickoff.
export function resetPositions(teams) {
  for (const player of teams.all) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.facing = player.team.attackDirection > 0 ? 0 : Math.PI;
    player.kickCooldown = 0;
  }
}

function distanceToBall(player, ball) {
  return Math.hypot(ball.x - player.x, ball.y - player.y);
}

function moveToward(player, targetX, targetY, speed, dt) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 2) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const step = Math.min(speed, distance / Math.max(dt, 0.001) / 60);
  player.vx = (dx / distance) * step;
  player.vy = (dy / distance) * step;
  player.facing = Math.atan2(dy, dx);
}

// Sprinting drains stamina; walking it back restores it. Out of breath, no sprint.
export function updateStamina(player, sprinting, dt) {
  player.sprinting = sprinting && player.stamina > 1;
  if (player.sprinting) {
    player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrainPerSecond * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + PLAYER.staminaRegenPerSecond * dt);
  }
}

export function currentSpeed(player) {
  return player.sprinting ? PLAYER.sprintSpeed : PLAYER.baseSpeed;
}

// A carrier with no opponent within a stride sprints into the space; a marked carrier
// stays at base speed so a defender can stay with them.
export function aiWantsSprint(player, teams, ball) {
  if (ball.owner !== player) return false;
  const foes = player.team.key === 'home' ? teams.away : teams.home;
  for (const foe of foes) {
    if (Math.hypot(foe.x - player.x, foe.y - player.y) < 90) return false;
  }
  return true;
}

function goalkeeperSpot(player, ball) {
  const goalX = player.team.attackDirection > 0
    ? PITCH.x + 26
    : PITCH.x + PITCH.width - 26;
  const targetY = PITCH.y + PITCH.height / 2 + (ball.y - (PITCH.y + PITCH.height / 2)) * 0.32;
  return { x: goalX, y: targetY };
}

// The nearest outfield player on a team hunts the ball; the rest hold a shifted formation.
function nearestChaser(teamPlayers, ball) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of teamPlayers) {
    if (player.role === 'goalkeeper') continue;
    const d = distanceToBall(player, ball);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  return best;
}

function pickPassTarget(player, teammates) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === player) continue;
    const forward = (mate.x - player.x) * player.team.attackDirection;
    const distance = Math.hypot(mate.x - player.x, mate.y - player.y);
    if (distance < 40 || distance > 420) continue;
    const score = forward * 1.4 - Math.abs(mate.y - player.y) * 0.4 + Math.random() * 40;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function distanceToGoal(player) {
  const goalX = player.team.attackDirection > 0
    ? PITCH.x + PITCH.width
    : PITCH.x;
  return Math.hypot(goalX - player.x, (PITCH.y + PITCH.height / 2) - player.y);
}

// One AI brain tick for a player nobody controls. It runs a few times a second, not every
// frame, so the computer players feel like they decide rather than track perfectly.
export function thinkAi(player, teams, ball, dt) {
  player.thinkTimer -= dt;
  if (player.thinkTimer > 0) return;
  player.thinkTimer = 0.18 + Math.random() * 0.12;

  const mates = player.team.key === 'home' ? teams.home : teams.away;
  const foes = player.team.key === 'home' ? teams.away : teams.home;
  const chaser = nearestChaser(mates, ball);
  const iAmChaser = chaser === player;

  if (player.role === 'goalkeeper') {
    if (ball.owner === player) {
      const target = pickPassTarget(player, mates);
      if (target) passBall(ball, player, target.x, target.y);
      player.passCooldown = 1;
    }
    return;
  }

  // With the ball: drive at goal, shoot in range, or slip a pass when crowded.
  if (ball.owner === player) {
    const goalX = player.team.attackDirection > 0
      ? PITCH.x + PITCH.width
      : PITCH.x;
    const goalY = PITCH.y + PITCH.height / 2;
    player.aiTarget = { x: goalX, y: goalY + (player.y - goalY) * 0.4 };
    const goalYAim = PITCH.y + PITCH.height / 2 + (Math.random() - 0.5) * PITCH.goalMouth * 0.7;
    const inRange = distanceToGoal(player) < PLAYER.shootingRange;
    const nearestFoe = Math.min(...foes.map((foe) => Math.hypot(foe.x - player.x, foe.y - player.y)));
    if (inRange && (Math.random() < 0.45 || nearestFoe < 60)) {
      shootBall(ball, player, goalYAim);
      player.kickCooldown = 0.8;
      return;
    }
    if (nearestFoe < 55 && Math.random() < 0.6) {
      const target = pickPassTarget(player, mates);
      if (target) {
        passBall(ball, player, target.x, target.y);
        player.passCooldown = 0.9;
        return;
      }
    }
    return;
  }

  // Without it: chase if I am the hunter, else drift to my shifted formation spot.
  if (iAmChaser && !ball.owner) {
    player.aiTarget = { x: ball.x, y: ball.y };
  } else if (iAmChaser && ball.owner && ball.owner.team.key !== player.team.key) {
    player.aiTarget = { x: ball.owner.x, y: ball.owner.y };
  } else {
    const shift = ball.owner
      ? (ball.x - (PITCH.x + PITCH.width / 2)) * 0.18
      : 0;
    player.aiTarget = {
      x: player.homeX + shift * player.team.attackDirection,
      y: player.homeY + (ball.y - (PITCH.y + PITCH.height / 2)) * 0.12,
    };
  }
}

// Move an AI player toward its current target for one frame.
// Goalkeepers never come here; stepGoalkeeper moves them along their line.
export function stepAiMovement(player, dt) {
  if (player.role === 'goalkeeper') return;
  const target = player.aiTarget || { x: player.homeX, y: player.homeY };
  const speed = currentSpeed(player);
  moveToward(player, target.x, target.y, speed, dt);
  player.x += player.vx;
  player.y += player.vy;
  clampToPitch(player, PLAYER.radius);
}

// The keeper tracks the ball along his line; called with the ball each frame.
export function stepGoalkeeper(player, ball, dt) {
  const spot = goalkeeperSpot(player, ball);
  const speed = PLAYER.baseSpeed * 1.15;
  moveToward(player, spot.x, spot.y, speed, dt);
  player.x += player.vx;
  player.y += player.vy;
  clampToPitch(player, PLAYER.radius);
}
