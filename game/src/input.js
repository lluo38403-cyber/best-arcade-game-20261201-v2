// NEON VOID — keyboard and mouse state. One clear job: turn raw DOM
// events into the small set of facts the world reads every frame.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 640, y: 600, moved: false, down: false };
    this.pressed = new Set();
    this.onKey = null; // (code) => void, set by the game for screen keys
    this.onAnyGesture = null; // () => void, set by the game for audio unlock
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        this.pressed.add(e.code);
        if (this.onKey) this.onKey(e.code);
      }
      this.keys.add(e.code);
      if (this.onAnyGesture) this.onAnyGesture();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
    });
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / Math.max(1, rect.width);
      const scaleY = canvas.height / Math.max(1, rect.height);
      this.mouse.x = (e.clientX - rect.left) * scaleX;
      this.mouse.y = (e.clientY - rect.top) * scaleY;
      this.mouse.moved = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.mouse.down = true;
      if (this.onAnyGesture) this.onAnyGesture();
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  held(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  // True only on the frame the key went down (consumed by the caller).
  consumePressed(code) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
  }
}
