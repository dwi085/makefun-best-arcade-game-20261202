/* Emberfall input — keyboard and mouse, kept in one place. The game reads
   this object's state every frame; it never listens to keys itself. */

export class Input {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    /** Mouse x in canvas pixels, or null when the mouse never moved. */
    this.mouseX = null;
    /** Keys pressed since the last poll, consumed by the game loop. */
    this.pressed = new Set();
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      const key = event.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') this.left = true;
      if (key === 'arrowright' || key === 'd') this.right = true;
      if (['arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
      this.pressed.add(key);
    });

    window.addEventListener('keyup', (event) => {
      const key = event.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') this.left = false;
      if (key === 'arrowright' || key === 'd') this.right = false;
    });

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    });

    canvas.addEventListener('mousedown', () => {
      this.pressed.add('click');
    });
  }

  /** Direction from keys: -1 left, +1 right, 0 still. */
  axis() {
    return (this.right ? 1 : 0) - (this.left ? 1 : 0);
  }

  /** True once if the key was pressed since the last call. */
  wasPressed(key) {
    const hit = this.pressed.has(key);
    if (hit) this.pressed.delete(key);
    return hit;
  }

  /** Clear one-shot presses (used when changing state so a stale key cannot skip a screen). */
  clearPressed() {
    this.pressed.clear();
  }
}
