// Keyboard and mouse input, read as named actions: held state plus presses since the last step.

const KEY_ACTIONS = {
  Space: 'jump', KeyW: 'jump', ArrowUp: 'jump',
  KeyS: 'duck', ArrowDown: 'duck',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  KeyE: 'hide', KeyF: 'hide',
  KeyP: 'pause', Escape: 'back',
  KeyM: 'mute',
  Enter: 'confirm', NumpadEnter: 'confirm',
  KeyR: 'restart',
};

export function createInput(canvas, toCanvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  const pointer = { x: 0, y: 0, inside: false };

  const press = (action) => {
    if (!held.has(action)) pressed.add(action);
    held.add(action);
  };
  const release = (action) => held.delete(action);

  window.addEventListener('keydown', (event) => {
    const action = KEY_ACTIONS[event.code];
    if (!action) return;
    event.preventDefault();
    if (event.repeat) return;
    press(action);
    if (action === 'jump') pressed.add('confirmKey');
  });
  window.addEventListener('keyup', (event) => {
    const action = KEY_ACTIONS[event.code];
    if (action) release(action);
  });
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', (event) => {
    const point = toCanvas(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toCanvas(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
    if (event.button === 2) {
      press('hide');
    } else {
      press('jump');
      clicks.push({ x: point.x, y: point.y });
    }
  });
  canvas.addEventListener('pointerup', (event) => release(event.button === 2 ? 'hide' : 'jump'));

  return {
    pointer,
    isHeld: (action) => held.has(action),
    wasPressed: (action) => pressed.has(action),
    takeClick: () => clicks.shift() ?? null,
    /** Clear the presses of one step; call once each simulation step after reading them. */
    endStep() {
      pressed.clear();
    },
    clearClicks() {
      clicks.length = 0;
    },
  };
}
