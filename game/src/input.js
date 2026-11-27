// Keyboard and pointer input for a runner. Jump is edge-triggered (one press = one jump,
// queued so a press between frames is never lost); duck is held. Start/restart and pause
// are one-shot action flags taken once by the loop.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let duck = false;
  let jumpQueued = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      if (!event.repeat) jumpQueued = true;
      event.preventDefault();
    } else if (DUCK.has(event.code)) {
      duck = true;
      event.preventDefault();
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (DUCK.has(event.code)) duck = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    duck = false;
  });
  target.addEventListener('pointerdown', () => {
    jumpQueued = true;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. Kept for compatibility; unused. */
    direction() {
      return 0;
    },
    /** True once per jump press, consumed on read. */
    takeJump() {
      const taken = jumpQueued;
      jumpQueued = false;
      return taken;
    },
    /** True while the duck key is held. */
    duckHeld() {
      return duck;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
