// Striker Showdown — match.js
// The match itself: its phases, its clock, its score, who the player controls, and what
// happens when the ball crosses the line. Physics and AI live elsewhere; this is the flow.

import { BALL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { createBall, passBall, shootBall, stepBall, tryTakePossession, carryBall, separatePlayers, clampToPitch } from './physics.js';
import { createTeams, resetPositions, stepAiMovement, stepGoalkeeper, thinkAi, updateStamina, currentSpeed, aiWantsSprint } from './teams.js';

export const PHASE = {
  TITLE: 'title',
  PLAYING: 'playing',
  GOAL: 'goal',
  FULLTIME: 'fulltime',
};

export function createMatch() {
  const teams = createTeams();
  const ball = createBall();
  return {
    teams,
    ball,
    phase: PHASE.TITLE,
    phaseTime: 0,
    clock: MATCH.durationSeconds,
    score: { home: 0, away: 0 },
    controlled: teams.home[4],
    lastScorer: null,
    goalMessage: '',
    crowdExcitement: 0.15,
    // How many goals each side has scored, for the end-of-match summary.
    shots: { home: 0, away: 0 },
    passes: { home: 0, away: 0 },
    // The player the human controls switches to whoever is closest to the ball.
    switchTimer: 0,
  };
}

export function startMatch(match) {
  resetPositions(match.teams);
  match.ball.x = PITCH.x + PITCH.width / 2;
  match.ball.y = PITCH.y + PITCH.height / 2;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.height = 0;
  match.ball.heightVelocity = 0;
  match.ball.owner = null;
  match.clock = MATCH.durationSeconds;
  match.score = { home: 0, away: 0 };
  match.shots = { home: 0, away: 0 };
  match.passes = { home: 0, away: 0 };
  match.phase = PHASE.PLAYING;
  match.phaseTime = 0;
  match.lastScorer = null;
  match.goalMessage = '';
  match.controlled = match.teams.home[4];
  match.crowdExcitement = 0.15;
}

// Returns the side that scored, or null: the left goal is home's to defend, so a ball
// crossing the left line is an away goal, and crossing the right line is a home goal.
function goalLineCrossed(match) {
  const ball = match.ball;
  const centreY = PITCH.y + PITCH.height / 2;
  const inMouth = Math.abs(ball.y - centreY) < PITCH.goalMouth / 2;
  if (!inMouth) return null;
  if (ball.x < PITCH.x - 4) return 'away';
  if (ball.x > PITCH.x + PITCH.width + 4) return 'home';
  return null;
}

function celebrateGoal(match, scoringSide) {
  const scorer = match.ball.lastTouch;
  match.score[scoringSide] += 1;
  match.lastScorer = scorer;
  match.goalMessage = scorer
    ? `GOAL! ${scorer.name} scores for ${TEAMS[scoringSide].name}`
    : `GOAL! ${TEAMS[scoringSide].name} score`;
  match.phase = PHASE.GOAL;
  match.phaseTime = 0;
  match.crowdExcitement = 1;
  match.ball.owner = null;
  match.ball.vx = 0;
  match.ball.vy = 0;
  return scoringSide;
}

function nearestHomePlayerToBall(match) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of match.teams.home) {
    if (player.role === 'goalkeeper') continue;
    const d = Math.hypot(match.ball.x - player.x, match.ball.y - player.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  return best || match.teams.home[4];
}

// The human always controls the outfield player best placed to play the ball; control
// passes to a new player when the ball changes hands or drifts far away.
function updateControlledPlayer(match, dt) {
  match.switchTimer -= dt;
  if (match.ball.owner && match.ball.owner.team.key === 'home') {
    match.controlled = match.ball.owner;
    return;
  }
  if (match.switchTimer > 0) return;
  const best = nearestHomePlayerToBall(match);
  if (best !== match.controlled) {
    match.controlled = best;
    match.switchTimer = 0.5;
  }
}

function playerShoot(match, player) {
  if (player.kickCooldown > 0) return;
  const goalY = PITCH.y + PITCH.height / 2 + (Math.random() - 0.5) * PITCH.goalMouth * 0.8;
  shootBall(match.ball, player, goalY);
  player.kickCooldown = 0.7;
  match.shots[player.team.key] += 1;
  match.audio.kick(1);
}

function playerPass(match, player, target) {
  if (player.passCooldown > 0) return;
  let targetX;
  let targetY;
  if (target) {
    targetX = target.x;
    targetY = target.y;
  } else {
    // No click: find the teammate furthest up the pitch in the direction faced.
    const mates = match.teams.home.filter((mate) => mate !== player);
    let best = null;
    let bestScore = -Infinity;
    for (const mate of mates) {
      const forward = (mate.x - player.x) * player.team.attackDirection;
      const distance = Math.hypot(mate.x - player.x, mate.y - player.y);
      if (distance < 30) continue;
      const score = forward - Math.abs(mate.y - player.y) * 0.5;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (!best) return;
    targetX = best.x;
    targetY = best.y;
  }
  if (passBall(match.ball, player, targetX, targetY)) {
    player.passCooldown = 0.6;
    match.passes[player.team.key] += 1;
    match.audio.pass();
  }
}

// One frame of the match while the ball is live. Returns 'goal' with the scoring side,
// 'fulltime' when the clock runs out, or null while play goes on.
export function updateMatch(match, input, audio, dt) {
  match.audio = audio;
  if (match.phase === PHASE.TITLE || match.phase === PHASE.FULLTIME) return null;
  match.phaseTime += dt;

  if (match.phase === PHASE.GOAL) {
    match.crowdExcitement = Math.max(0.15, match.crowdExcitement - dt * 0.25);
    if (match.phaseTime >= MATCH.goalCelebrationSeconds) {
      resetPositions(match.teams);
      match.ball.x = PITCH.x + PITCH.width / 2;
      match.ball.y = PITCH.y + PITCH.height / 2;
      match.ball.vx = 0;
      match.ball.vy = 0;
      match.ball.height = 0;
      match.ball.owner = null;
      match.phase = PHASE.PLAYING;
      match.phaseTime = 0;
      match.controlled = match.teams.home[4];
    }
    return null;
  }

  // The clock only runs while the ball is live.
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = PHASE.FULLTIME;
    match.phaseTime = 0;
    return 'fulltime';
  }

  const ball = match.ball;
  const controlled = match.controlled;
  updateControlledPlayer(match, dt);

  // The human's player: keyboard movement, sprint stamina, shoot and pass.
  const move = input.moveVector();
  const sprinting = input.isSprinting() && (move.x !== 0 || move.y !== 0);
  updateStamina(controlled, sprinting, dt);
  const speed = currentSpeed(controlled);
  controlled.x += move.x * speed;
  controlled.y += move.y * speed;
  if (move.x !== 0 || move.y !== 0) {
    controlled.facing = Math.atan2(move.y, move.x);
  }
  clampToPitch(controlled, PLAYER.radius);
  controlled.kickCooldown = Math.max(0, controlled.kickCooldown - dt);
  controlled.passCooldown = Math.max(0, controlled.passCooldown - dt);

  if (ball.owner === controlled) {
    if (input.shootPressed()) playerShoot(match, controlled);
    else if (input.passPressed()) playerPass(match, controlled, null);
    else {
      const click = input.takeClick();
      if (click) playerPass(match, controlled, click);
    }
  } else {
    input.takeClick();
  }

  // Everyone else thinks and moves: the away team and the home players off the ball.
  for (const player of match.teams.all) {
    if (player === controlled) continue;
    player.kickCooldown = Math.max(0, player.kickCooldown - dt);
    player.passCooldown = Math.max(0, player.passCooldown - dt);
    if (player.role === 'goalkeeper') {
      // Keepers think too: a keeper who catches the ball passes it out, or the match stalls.
      thinkAi(player, match.teams, ball, dt);
      stepGoalkeeper(player, ball, dt);
    } else {
      updateStamina(player, aiWantsSprint(player, match.teams, ball), dt);
      thinkAi(player, match.teams, ball, dt);
      stepAiMovement(player, dt);
    }
  }

  separatePlayers(match.teams.all, ball.owner);

  // Possession: a free ball at someone's feet becomes theirs.
  if (!ball.owner) {
    for (const player of match.teams.all) {
      if (player.kickCooldown > 0) continue;
      if (tryTakePossession(ball, player)) {
        player.hasBall = true;
        break;
      }
    }
  }
  for (const player of match.teams.all) {
    player.hasBall = ball.owner === player;
  }
  if (ball.owner) carryBall(ball, ball.owner);
  stepBall(ball);

  // A tackle: a defender closing on the carrier can knock the ball loose. The carrier
  // is the one locked out afterwards, so the tackler can collect the loose ball instead
  // of watching the carrier pick it straight back up.
  if (ball.owner) {
    for (const player of match.teams.all) {
      if (player === ball.owner || player.team.key === ball.owner.team.key) continue;
      if (player.kickCooldown > 0) continue;
      const d = Math.hypot(ball.x - player.x, ball.y - player.y);
      if (d < PLAYER.tackleRadius && Math.random() < 0.012) {
        const carrier = ball.owner;
        ball.owner = null;
        // Knock the ball loose away from the tackler so it rolls into space and someone
        // has to chase it, instead of sitting at the same spot for an instant retake.
        const knockAngle = Math.atan2(ball.y - player.y, ball.x - player.x) + (Math.random() - 0.5) * 1.2;
        ball.vx = Math.cos(knockAngle) * 4.5;
        ball.vy = Math.sin(knockAngle) * 4.5;
        carrier.kickCooldown = 0.8;
        break;
      }
    }
  }

  match.crowdExcitement = Math.max(0.15, match.crowdExcitement - dt * 0.05);
  const scoringSide = goalLineCrossed(match);
  if (scoringSide) {
    celebrateGoal(match, scoringSide);
    audio.whistle('goal');
    audio.crowdRoar();
    return 'goal';
  }
  return null;
}

export function matchClockText(match) {
  const total = Math.max(0, Math.ceil(match.clock));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function matchResultText(match) {
  if (match.score.home > match.score.away) return `${TEAMS.home.name} win it!`;
  if (match.score.away > match.score.home) return `${TEAMS.away.name} win it!`;
  return 'Honours even — a draw!';
}
