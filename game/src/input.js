// Striker Showdown — input.js
// Keyboard and mouse state, nothing else. The match reads this each frame and never
// touches a DOM event itself, so the controls are testable and swappable in one place.

import { KEYS } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  function codeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    held.add(codeOf(event));
    pressed.add(codeOf(event));
  });
  window.addEventListener('keyup', (event) => {
    held.delete(codeOf(event));
  });
  window.addEventListener('blur', () => {
    held.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    mouse.clicked = true;
  });

  function anyHeld(names) {
    return names.some((name) => held.has(name));
  }

  function anyPressed(names) {
    return names.some((name) => pressed.has(name));
  }

  return {
    // A unit movement vector from the keys held this frame, or (0, 0) at rest.
    moveVector() {
      let x = 0;
      let y = 0;
      if (anyHeld(KEYS.left)) x -= 1;
      if (anyHeld(KEYS.right)) x += 1;
      if (anyHeld(KEYS.up)) y -= 1;
      if (anyHeld(KEYS.down)) y += 1;
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const length = Math.hypot(x, y);
      return { x: x / length, y: y / length };
    },
    isSprinting() {
      return anyHeld(KEYS.sprint);
    },
    shootPressed() {
      return anyPressed(KEYS.shoot);
    },
    passPressed() {
      return anyPressed(KEYS.pass);
    },
    restartPressed() {
      return anyPressed(KEYS.restart);
    },
    pausePressed() {
      return anyPressed(KEYS.pause);
    },
    mutePressed() {
      return anyPressed(KEYS.mute);
    },
    // A click becomes a pass target exactly once; the match consumes it and it clears.
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    mousePosition() {
      return { x: mouse.x, y: mouse.y };
    },
    // Edge-triggered keys only live for one frame; the game loop calls this after each update.
    endFrame() {
      pressed.clear();
    },
  };
}
