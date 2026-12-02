// Keyboard and mouse input: the basket follows the pointer, and the arrow
// keys (or A/D) steer it when the mouse is still. Every key the game cares
// about is exposed as a pressed edge the game loop consumes once.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.left = false;
    this.right = false;
    this.pointerX = null;
    this.pressed = new Set();
    this.clicked = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.key)) {
        event.preventDefault();
      }
      this.pressed.add(event.key.toLowerCase());
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') this.left = true;
      if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') this.right = true;
    });
    window.addEventListener('keyup', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') this.left = false;
      if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') this.right = false;
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    });
    canvas.addEventListener('pointerdown', () => {
      this.clicked = true;
    });
    window.addEventListener('blur', () => {
      this.left = false;
      this.right = false;
    });
  }

  // True once for the frame after the key went down.
  take(key) {
    const hit = this.pressed.has(key.toLowerCase());
    if (hit) this.pressed.delete(key.toLowerCase());
    return hit;
  }

  takeClick() {
    const hit = this.clicked;
    this.clicked = false;
    return hit;
  }

  // -1, 0 or 1: which way the keys steer this frame.
  steer() {
    return (this.right ? 1 : 0) - (this.left ? 1 : 0);
  }
}
