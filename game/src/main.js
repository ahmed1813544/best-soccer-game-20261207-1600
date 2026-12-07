// Striker Showdown — main.js
// The wiring: the loop, the title screen, pause and restart, and the shot presets the
// maker uses to photograph the game (?shot=cover, goal or end). Everything the game does
// lives in the other modules; this file only starts them and steps them.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { PHASE, createMatch, startMatch, updateMatch } from './match.js';
import { renderFrame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const input = createInput(canvas);
const audio = createAudio();
const match = createMatch();

let paused = false;
let lastTime = performance.now();
let elapsed = 0;

// A screenshot preset stages the match the way the maker wants to photograph it:
// cover shows the kickoff shape, goal shows a celebration, end shows the full-time screen.
function applyShotPreset() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;
  startMatch(match);
  if (shot === 'cover') {
    // Kickoff, everyone in shape, ball in the middle: the whole game at a glance.
    match.clock = 108;
    match.score = { home: 1, away: 0 };
  } else if (shot === 'goal') {
    match.score = { home: 2, away: 1 };
    match.clock = 74;
    match.ball.owner = null;
    match.ball.x = 1200;
    match.ball.y = 360;
    match.ball.vx = 2;
    match.ball.vy = 0;
    match.lastScorer = match.teams.home[4];
    match.goalMessage = `GOAL! ${match.teams.home[4].name} scores for Azure Strikers`;
    match.phase = PHASE.GOAL;
    match.phaseTime = 0.6;
    match.crowdExcitement = 1;
  } else if (shot === 'end') {
    match.score = { home: 3, away: 2 };
    match.shots = { home: 9, away: 7 };
    match.passes = { home: 24, away: 19 };
    match.clock = 0;
    match.phase = PHASE.FULLTIME;
    match.phaseTime = 0;
  }
}

function startFromTitle() {
  audio.unlock();
  audio.whistle('kickoff');
  startMatch(match);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  if (input.pausePressed() && match.phase === PHASE.PLAYING) {
    paused = !paused;
  }
  if (input.mutePressed()) {
    audio.toggleMute();
  }

  if (!paused) {
    if (match.phase === PHASE.TITLE) {
      if (input.shootPressed() || input.passPressed() || input.takeClick()) {
        startFromTitle();
      }
    } else if (match.phase === PHASE.FULLTIME) {
      if (input.restartPressed() || input.shootPressed()) {
        startFromTitle();
      }
    } else {
      const event = updateMatch(match, input, audio, dt);
      if (event === 'fulltime') {
        audio.whistle('fulltime');
      }
    }
  }
  input.endFrame();

  renderFrame(ctx, match, elapsed);
  if (paused && match.phase === PHASE.PLAYING) {
    ctx.fillStyle = 'rgba(2,6,23,0.6)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 48px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
  }
  requestAnimationFrame(frame);
}

applyShotPreset();
requestAnimationFrame(frame);

// A handle for automated play-testing: the page's state, read-only, under window.__game.
window.__game = {
  match,
  phase: () => match.phase,
  score: () => ({ ...match.score }),
  clock: () => match.clock,
};
