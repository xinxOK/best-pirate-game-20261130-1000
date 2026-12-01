// Keyboard and mouse, kept in one place so the game loop and the autopilot
// speak the same language: { rudder, sail, aimX, aimY, fire, keys }.
// Rudder: -1 port, 0 amidships, +1 starboard. Sail: -1 shorten, +1 full sail.
export function createInput() {
  return {
    keys: new Set(),
    rudder: 0,
    sail: 0,
    aimX: 640,
    aimY: 200,
    fire: false,
    mouseDown: false,
  };
}

/** Recompute rudder/sail from the keys currently held. */
export function pollKeys(input) {
  const k = input.keys;
  const left = k.has('ArrowLeft') || k.has('KeyA');
  const right = k.has('ArrowRight') || k.has('KeyD');
  input.rudder = (right ? 1 : 0) - (left ? 1 : 0);
  const up = k.has('ArrowUp') || k.has('KeyW');
  const down = k.has('ArrowDown') || k.has('KeyS');
  input.sail = (up ? 1 : 0) - (down ? 1 : 0);
}

/** Wire a canvas element's listeners into `input`. Coordinates are canvas pixels. */
export function attachInput(canvas, input, onAction) {
  const key = (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.type === 'keydown') {
      if (!event.repeat) onAction(event.code);
      input.keys.add(event.code);
    } else {
      input.keys.delete(event.code);
    }
    pollKeys(input);
  };
  window.addEventListener('keydown', key);
  window.addEventListener('keyup', key);
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.aimX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.aimY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    input.mouseDown = true;
    input.fire = true;
    const rect = canvas.getBoundingClientRect();
    input.aimX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.aimY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
}
