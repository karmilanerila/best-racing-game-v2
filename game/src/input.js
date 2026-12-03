// Keyboard input: arrows or WASD to drive, Space to drift, R to restart,
// 1/2/3 to pick a car on the title screen. One object, read by the loop.

export function makeInput() {
  const keys = new Set();
  const input = { up: false, down: false, left: false, right: false, drift: false };

  function refresh() {
    input.up = keys.has('ArrowUp') || keys.has('KeyW');
    input.down = keys.has('ArrowDown') || keys.has('KeyS');
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
    input.drift = keys.has('Space');
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
    refresh();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    refresh();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    refresh();
  });

  return {
    state: input,
    // one-shot key presses (restart, car select) — consumed by the loop
    pressed: (code) => {
      if (keys.has(code)) {
        keys.delete(code);
        return true;
      }
      return false;
    },
  };
}
