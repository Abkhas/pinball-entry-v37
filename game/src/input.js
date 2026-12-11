// Keyboard and mouse. Keys that stay down (flippers, plunger) live in `held`;
// one-shot keys (accuse, restart) are queued in `taps` and drained each frame.
const NORMALIZE = {
  ' ': 'space',
  Spacebar: 'space',
  '/': 'slash',
  '?': 'slash',
  ArrowLeft: 'arrowleft',
  ArrowRight: 'arrowright',
  ArrowUp: 'arrowup',
  ArrowDown: 'arrowdown',
};

function normalize(event) {
  const raw = NORMALIZE[event.key] ?? event.key;
  return raw.length === 1 ? raw.toLowerCase() : raw.toLowerCase();
}

export function createInput(target = window) {
  const held = new Set();
  const taps = [];

  const down = (event) => {
    const key = normalize(event);
    if (['space', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'slash'].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) taps.push(key);
    held.add(key);
  };
  const up = (event) => {
    const key = normalize(event);
    held.delete(key);
  };
  const blur = () => held.clear();
  const mouseDown = (event) => {
    const key = event.button === 2 ? 'slash' : 'z';
    taps.push(key === 'z' ? 'z' : 'slash');
    held.add(key);
  };
  const mouseUp = (event) => {
    held.delete(event.button === 2 ? 'slash' : 'z');
  };
  const contextMenu = (event) => event.preventDefault();

  target.addEventListener('keydown', down);
  target.addEventListener('keyup', up);
  target.addEventListener('blur', blur);
  target.addEventListener('mousedown', mouseDown);
  target.addEventListener('mouseup', mouseUp);
  target.addEventListener('contextmenu', contextMenu);

  return {
    held,
    takeTaps() {
      const out = taps.slice();
      taps.length = 0;
      return out;
    },
    press(key) {
      held.add(key);
      taps.push(key);
    },
    release(key) {
      held.delete(key);
    },
    clear() {
      held.clear();
      taps.length = 0;
    },
  };
}
