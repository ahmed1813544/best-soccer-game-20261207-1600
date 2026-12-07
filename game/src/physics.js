// Striker Showdown — physics.js
// The ball and the bodies: friction, bouncing off the pitch walls, dribbling, shooting
// and passing. It knows positions and velocities only — never teams, scores or the clock.

import { BALL, PITCH, PLAYER } from './config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.width / 2,
    y: PITCH.y + PITCH.height / 2,
    vx: 0,
    vy: 0,
    // shotHeight lifts the ball off the turf after a shot; it falls back under gravity.
    height: 0,
    heightVelocity: 0,
    owner: null, // the player dribbling it, or null while it travels free
    lastTouch: null,
  };
}

export function clampToPitch(entity, radius) {
  entity.x = Math.max(PITCH.x + radius, Math.min(PITCH.x + PITCH.width - radius, entity.x));
  entity.y = Math.max(PITCH.y + radius, Math.min(PITCH.y + PITCH.height - radius, entity.y));
}

// Move the ball one frame: friction, wall bounces, and the shot's arc rising and falling.
export function stepBall(ball) {
  if (ball.owner) {
    ball.vx = 0;
    ball.vy = 0;
    return;
  }
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= BALL.friction;
  ball.vy *= BALL.friction;
  if (Math.hypot(ball.vx, ball.vy) < 0.08) {
    ball.vx = 0;
    ball.vy = 0;
  }
  if (ball.height > 0 || ball.heightVelocity !== 0) {
    ball.height += ball.heightVelocity;
    ball.heightVelocity -= 0.55;
    if (ball.height <= 0) {
      ball.height = 0;
      ball.heightVelocity = 0;
    }
  }
  const top = PITCH.y + BALL.radius;
  const bottom = PITCH.y + PITCH.height - BALL.radius;
  const left = PITCH.x + BALL.radius;
  const right = PITCH.x + PITCH.width - BALL.radius;
  const inMouth = Math.abs(ball.y - (PITCH.y + PITCH.height / 2)) < PITCH.goalMouth / 2;
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * 0.72;
  }
  if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * 0.72;
  }
  // The side walls bounce the ball back, except inside a goal mouth, where it flies in.
  if (ball.x < left && !inMouth) {
    ball.x = left;
    ball.vx = Math.abs(ball.vx) * 0.72;
  }
  if (ball.x > right && !inMouth) {
    ball.x = right;
    ball.vx = -Math.abs(ball.vx) * 0.72;
  }
}

// A free ball rolls into a player's feet and becomes theirs to dribble.
export function tryTakePossession(ball, player) {
  if (ball.owner || ball.height > 14) return false;
  const distance = Math.hypot(ball.x - player.x, ball.y - player.y);
  if (distance < PLAYER.radius + BALL.radius + 6) {
    ball.owner = player;
    ball.lastTouch = player;
    return true;
  }
  return false;
}

// While dribbling, the ball sits a boot's length ahead of its owner in the direction faced.
export function carryBall(ball, player) {
  const ahead = BALL.dribbleDistance;
  ball.x = player.x + Math.cos(player.facing) * ahead;
  ball.y = player.y + Math.sin(player.facing) * ahead;
  ball.vx = 0;
  ball.vy = 0;
}

// A shot: fast, lifted, aimed at the far goal with a little spread so it can miss.
export function shootBall(ball, shooter, targetY) {
  const goalX = shooter.team.attackDirection > 0
    ? PITCH.x + PITCH.width + PITCH.goalDepth
    : PITCH.x - PITCH.goalDepth;
  const dx = goalX - ball.x;
  const dy = targetY - ball.y;
  const length = Math.hypot(dx, dy) || 1;
  const spread = (Math.random() - 0.5) * 0.16;
  const angle = Math.atan2(dy, dx) + spread;
  ball.owner = null;
  ball.vx = Math.cos(angle) * BALL.shotSpeed;
  ball.vy = Math.sin(angle) * BALL.shotSpeed;
  ball.heightVelocity = 5.5 + Math.random() * 2;
  ball.lastTouch = shooter;
  return { speed: BALL.shotSpeed };
}

// A pass: firm and flat, aimed at a teammate's feet or at a point on the grass.
export function passBall(ball, passer, targetX, targetY) {
  const dx = targetX - ball.x;
  const dy = targetY - ball.y;
  const length = Math.hypot(dx, dy);
  if (length < 8) return false;
  const speed = Math.min(BALL.passSpeed, 4.5 + length * 0.012);
  ball.owner = null;
  ball.vx = (dx / length) * speed;
  ball.vy = (dy / length) * speed;
  ball.heightVelocity = 0;
  ball.lastTouch = passer;
  return true;
}

// A soft nudge keeps the ball moving with its owner instead of stopping dead.
export function nudgeBall(ball, direction, speed) {
  ball.vx = Math.cos(direction) * speed;
  ball.vy = Math.sin(direction) * speed;
}

// Two players cannot occupy the same spot; push them apart along the line between them.
// The ball carrier holds their ground — the other player does the moving — so a defender
// glued to a dribbler cannot shove the carrier backwards out of the play.
export function separatePlayers(players, ballOwner) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      const minDistance = PLAYER.radius * 2 - 2;
      if (distance > 0 && distance < minDistance) {
        const push = Math.min(minDistance - distance, 3);
        const nx = dx / distance;
        const ny = dy / distance;
        if (a === ballOwner) {
          b.x += nx * push;
          b.y += ny * push;
        } else if (b === ballOwner) {
          a.x -= nx * push;
          a.y -= ny * push;
        } else {
          const half = push / 2;
          a.x -= nx * half;
          a.y -= ny * half;
          b.x += nx * half;
          b.y += ny * half;
        }
      }
    }
  }
}
