// Fliprock Isles - Freebuff build 2026-11-28
// Keyboard, mouse and pointer lock. Keys are tracked while held, the mouse reports its movement per
// frame, and the pick's two buttons are held states the game polls.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouseDX = 0;
  let mouseDY = 0;
  let mineHeld = false;
  let placeHeld = false;
  let locked = false;
  let slot = -1;

  window.addEventListener('keydown', (event) => {
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => {
    keys.clear();
    mineHeld = false;
    placeHeld = false;
  });

  document.addEventListener('mousemove', (event) => {
    if (!locked) return;
    mouseDX += event.movementX;
    mouseDY += event.movementY;
  });

  canvas.addEventListener('mousedown', (event) => {
    if (!locked) return;
    if (event.button === 0) mineHeld = true;
    if (event.button === 2) placeHeld = true;
    if (event.button === 1) event.preventDefault();
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) mineHeld = false;
    if (event.button === 2) placeHeld = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === canvas;
    if (!locked) {
      mineHeld = false;
      placeHeld = false;
    }
  });

  window.addEventListener('keydown', (event) => {
    const match = /^Digit([1-4])$/.exec(event.code);
    if (match) slot = Number(match[1]) - 1;
  });

  return {
    isDown: (code) => keys.has(code),
    pressed: (code) => pressed.has(code),
    takeSlot() {
      const taken = slot;
      slot = -1;
      return taken;
    },
    takeMouse() {
      const delta = { x: mouseDX, y: mouseDY };
      mouseDX = 0;
      mouseDY = 0;
      return delta;
    },
    get mine() {
      return mineHeld;
    },
    get place() {
      return placeHeld;
    },
    get locked() {
      return locked;
    },
    requestLock() {
      const result = canvas.requestPointerLock?.();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    },
    exitLock() {
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    },
    endFrame() {
      pressed.clear();
    },
  };
}
