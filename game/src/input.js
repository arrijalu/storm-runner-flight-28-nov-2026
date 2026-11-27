// Keyboard and pointer input. Held keys give steering/throttle direction; one-shot presses
// (confirm/start, pause, restart) are queued as bit flags and taken once per frame.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const PITCH_UP = new Set(['ArrowUp', 'KeyW']);
const PITCH_DOWN = new Set(['ArrowDown', 'KeyS']);
const BANK_LEFT = new Set(['ArrowLeft', 'KeyA']);
const BANK_RIGHT = new Set(['ArrowRight', 'KeyD']);
const THROTTLE_UP = new Set(['ShiftLeft', 'ShiftRight', 'KeyZ']);
const THROTTLE_DOWN = new Set(['ControlLeft', 'ControlRight', 'KeyX']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const RESTART = new Set(['KeyR']);

export function createInput(target) {
  let pitchDir = 0; // -1 down, 1 up
  let bankDir = 0;  // -1 left, 1 right
  let throttleChange = 0; // -1 down, 1 up
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (PITCH_UP.has(event.code)) pitchDir = 1;
    else if (PITCH_DOWN.has(event.code)) pitchDir = -1;
    else if (BANK_LEFT.has(event.code)) bankDir = -1;
    else if (BANK_RIGHT.has(event.code)) bankDir = 1;
    else if (THROTTLE_UP.has(event.code)) throttleChange = 1;
    else if (THROTTLE_DOWN.has(event.code)) throttleChange = -1;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else return;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (PITCH_UP.has(event.code) && pitchDir === 1) pitchDir = 0;
    else if (PITCH_DOWN.has(event.code) && pitchDir === -1) pitchDir = 0;
    if (BANK_LEFT.has(event.code) && bankDir === -1) bankDir = 0;
    else if (BANK_RIGHT.has(event.code) && bankDir === 1) bankDir = 0;
    if (THROTTLE_UP.has(event.code) && throttleChange === 1) throttleChange = 0;
    else if (THROTTLE_DOWN.has(event.code) && throttleChange === -1) throttleChange = 0;
  });

  window.addEventListener('blur', () => {
    pitchDir = 0;
    bankDir = 0;
    throttleChange = 0;
  });

  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    pitch() { return pitchDir; },
    bank() { return bankDir; },
    throttleDelta() { return throttleChange; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
