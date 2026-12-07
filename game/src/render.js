// Striker Showdown — render.js
// Everything the eye sees: the stands and crowd, the marked pitch, the goals, the kits,
// the ball with its shadow and shot arc, and the scoreboard, clock and banners.
// It draws the match state it is given and keeps no state of its own.

import { BALL, CANVAS_HEIGHT, CANVAS_WIDTH, CROWD, PITCH, PLAYER, TEAMS } from './config.js';
import { PHASE, matchClockText, matchResultText } from './match.js';

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

// The crowd: dots in the stands that bob when the excitement is high, with a few
// scarves waving after a goal.
function drawCrowd(ctx, excitement, time) {
  const colours = CROWD.colours;
  let seed = 7;
  const pseudoRandom = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const dot = (x, y, index) => {
    const bounce = excitement > 0.5 ? Math.abs(Math.sin(time * 6 + index)) * 7 * excitement : 0;
    const colour = colours[Math.floor(pseudoRandom() * colours.length)];
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y - bounce, 3.4, 0, Math.PI * 2);
    ctx.fill();
    if (excitement > 0.6 && pseudoRandom() < 0.12) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x - 1, y - bounce - 9, 2, 7);
    }
  };
  let index = 0;
  for (let row = 0; row < CROWD.rowsTop; row++) {
    for (let x = 20; x < CANVAS_WIDTH - 20; x += CROWD.dotGap) {
      dot(x, 26 + row * 16, index++);
    }
  }
  for (let row = 0; row < CROWD.rowsBottom; row++) {
    for (let x = 20; x < CANVAS_WIDTH - 20; x += CROWD.dotGap) {
      dot(x, CANVAS_HEIGHT - 18 - row * 16, index++);
    }
  }
  for (let row = 0; row < CROWD.rowsLeft; row++) {
    for (let y = PITCH.y + 30; y < PITCH.y + PITCH.height - 20; y += CROWD.dotGap) {
      dot(28 + row * 16, y, index++);
    }
  }
  for (let row = 0; row < CROWD.rowsRight; row++) {
    for (let y = PITCH.y + 30; y < PITCH.y + PITCH.height - 20; y += CROWD.dotGap) {
      dot(CANVAS_WIDTH - 28 - row * 16, y, index++);
    }
  }
}

function drawPitch(ctx) {
  ctx.fillStyle = '#15803d';
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  for (let i = 0; i < PITCH.width / PITCH.stripeWidth; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(PITCH.x + i * PITCH.stripeWidth, PITCH.y, PITCH.stripeWidth, PITCH.height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  const centreX = PITCH.x + PITCH.width / 2;
  const centreY = PITCH.y + PITCH.height / 2;
  ctx.beginPath();
  ctx.moveTo(centreX, PITCH.y);
  ctx.lineTo(centreX, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centreX, centreY, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(centreX, centreY, 5, 0, Math.PI * 2);
  ctx.fill();
  const boxDepth = 130;
  const boxHeight = 300;
  const sixYardDepth = 52;
  const sixYardHeight = 170;
  for (const side of [0, 1]) {
    const boxX = side === 0 ? PITCH.x : PITCH.x + PITCH.width - boxDepth;
    ctx.strokeRect(boxX, centreY - boxHeight / 2, boxDepth, boxHeight);
    const sixX = side === 0 ? PITCH.x : PITCH.x + PITCH.width - sixYardDepth;
    ctx.strokeRect(sixX, centreY - sixYardHeight / 2, sixYardDepth, sixYardHeight);
    const arcX = side === 0 ? PITCH.x + boxDepth : PITCH.x + PITCH.width - boxDepth;
    ctx.beginPath();
    ctx.arc(arcX, centreY, 62, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, start] of [
    [PITCH.x, PITCH.y, 0],
    [PITCH.x + PITCH.width, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.width, PITCH.y + PITCH.height, Math.PI],
    [PITCH.x, PITCH.y + PITCH.height, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const centreY = PITCH.y + PITCH.height / 2;
  const top = centreY - PITCH.goalMouth / 2;
  const bottom = centreY + PITCH.goalMouth / 2;
  for (const side of [0, 1]) {
    const outerX = side === 0 ? PITCH.x - PITCH.goalDepth : PITCH.x + PITCH.width;
    const innerX = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    ctx.fillStyle = 'rgba(248,250,252,0.25)';
    ctx.fillRect(Math.min(outerX, innerX), top, PITCH.goalDepth, PITCH.goalMouth);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.strokeRect(Math.min(outerX, innerX), top, PITCH.goalDepth, PITCH.goalMouth);
    ctx.strokeStyle = 'rgba(248,250,252,0.55)';
    ctx.lineWidth = 1;
    for (let x = Math.min(outerX, innerX) + 8; x < Math.max(outerX, innerX); x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.stroke();
    }
    for (let y = top + 10; y < bottom; y += 11) {
      ctx.beginPath();
      ctx.moveTo(Math.min(outerX, innerX), y);
      ctx.lineTo(Math.max(outerX, innerX), y);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(innerX - 3, top - 4, 6, 8);
    ctx.fillRect(innerX - 3, bottom - 4, 6, 8);
  }
}

function drawPlayer(ctx, player, controlled, time) {
  const isControlled = player === controlled;
  if (isControlled) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - PLAYER.radius - 16);
    ctx.lineTo(player.x - 6, player.y - PLAYER.radius - 26);
    ctx.lineTo(player.x + 6, player.y - PLAYER.radius - 26);
    ctx.closePath();
    ctx.fill();
  }
  // Shadow, then the kit: a shirt circle, shorts, a head, and the shirt number.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + PLAYER.radius - 2, PLAYER.radius, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = player.team.shirtDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = player.team.shorts;
  ctx.beginPath();
  ctx.arc(player.x, player.y + PLAYER.radius - 4, 7, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(player.x + Math.cos(player.facing) * 4, player.y + Math.sin(player.facing) * 4 - 2, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.team.number;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1);
  if (player.hasBall) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Stamina bar under the controlled player only.
  if (isControlled) {
    const barWidth = 44;
    const barX = player.x - barWidth / 2;
    const barY = player.y + PLAYER.radius + 8;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundedRect(ctx, barX - 1, barY - 1, barWidth + 2, 8, 3);
    ctx.fill();
    ctx.fillStyle = player.stamina > 30 ? '#4ade80' : '#f97316';
    roundedRect(ctx, barX, barY, barWidth * (player.stamina / 100), 6, 3);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  const shadowScale = Math.max(0.4, 1 - ball.height / 90);
  ctx.fillStyle = `rgba(0,0,0,${0.3 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL.radius * shadowScale + 2, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const drawY = ball.y - ball.height;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 6, drawY - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 6, drawY - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x, drawY + 6, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, match) {
  const width = 430;
  const height = 52;
  const x = CANVAS_WIDTH / 2 - width / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(2,6,23,0.88)';
  roundedRect(ctx, x, y, width, height, 10);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  roundedRect(ctx, x, y, width, height, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillRect(x + 14, y + 12, 18, 18);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillRect(x + width - 32, y + 12, 18, 18);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText(`${TEAMS.home.short}  ${match.score.home} — ${match.score.away}  ${TEAMS.away.short}`, CANVAS_WIDTH / 2, y + 19);
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillStyle = '#facc15';
  ctx.fillText(matchClockText(match), CANVAS_WIDTH / 2, y + 41);
}

function drawBanner(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(2,6,23,0.82)';
  roundedRect(ctx, CANVAS_WIDTH / 2 - 330, 250, 660, 120, 16);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  roundedRect(ctx, CANVAS_WIDTH / 2 - 330, 250, 660, 120, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 52px Arial, sans-serif';
  ctx.fillText(title, CANVAS_WIDTH / 2, 300);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText(subtitle, CANVAS_WIDTH / 2, 340);
}

function drawControlsHint(ctx) {
  const text = 'Move: WASD / Arrows    •    Shoot: SPACE    •    Pass: X or click    •    Sprint: SHIFT    •    Pause: P    •    Mute: M';
  ctx.font = 'bold 15px Arial, sans-serif';
  const width = ctx.measureText(text).width + 24;
  ctx.fillStyle = 'rgba(2,6,23,0.75)';
  roundedRect(ctx, CANVAS_WIDTH / 2 - width / 2, CANVAS_HEIGHT - 26, width, 22, 8);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(248,250,252,0.95)';
  ctx.fillText(text, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 10);
}

function drawTitleScreen(ctx, match, time) {
  ctx.fillStyle = 'rgba(2,6,23,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.fillText('STRIKER SHOWDOWN', CANVAS_WIDTH / 2, 250);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText(`${TEAMS.home.name}  vs  ${TEAMS.away.name}`, CANVAS_WIDTH / 2, 300);
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('A two-minute five-a-side match. Outscore the Crimson Rovers before the clock runs out.', CANVAS_WIDTH / 2, 336);
  const pulse = 0.65 + Math.sin(time * 3) * 0.35;
  ctx.fillStyle = `rgba(250,204,21,${pulse})`;
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', CANVAS_WIDTH / 2, 400);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '17px Arial, sans-serif';
  ctx.fillText('WASD / Arrows to move  •  SPACE to shoot  •  X or click to pass  •  SHIFT to sprint (watch stamina)', CANVAS_WIDTH / 2, 440);
}

function drawFullTimeScreen(ctx, match) {
  ctx.fillStyle = 'rgba(2,6,23,0.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 56px Arial, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_WIDTH / 2, 220);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillText(`${TEAMS.home.short}  ${match.score.home} — ${match.score.away}  ${TEAMS.away.short}`, CANVAS_WIDTH / 2, 290);
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText(matchResultText(match), CANVAS_WIDTH / 2, 340);
  ctx.font = '20px Arial, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`Shots: ${TEAMS.home.short} ${match.shots.home} — ${match.shots.away} ${TEAMS.away.short}      Passes: ${TEAMS.home.short} ${match.passes.home} — ${match.passes.away} ${TEAMS.away.short}`, CANVAS_WIDTH / 2, 390);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('Press R to play again', CANVAS_WIDTH / 2, 440);
}

export function renderFrame(ctx, match, time) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawCrowd(ctx, match.crowdExcitement, time);
  drawPitch(ctx);
  drawGoals(ctx);
  // The ball draws under the players so a dribbler reads as carrying it.
  drawBall(ctx, match.ball);
  const sorted = [...match.teams.all].sort((a, b) => a.y - b.y);
  for (const player of sorted) {
    drawPlayer(ctx, player, match.controlled, time);
  }
  drawScoreboard(ctx, match);
  drawControlsHint(ctx);
  if (match.phase === PHASE.TITLE) {
    drawTitleScreen(ctx, match, time);
  } else if (match.phase === PHASE.GOAL) {
    drawBanner(ctx, 'GOAL!', match.goalMessage);
  } else if (match.phase === PHASE.FULLTIME) {
    drawFullTimeScreen(ctx, match);
  }
}
