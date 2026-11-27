// Keyboard and mouse: held buttons, presses since the last step, and clicks on menu buttons.
//   Jump / flap: Space, W, Up, or left mouse button (hold for a higher jump)
//   Duck / hide: S, Down, or right mouse button
//   Dash: Shift or D            Brake: A or Left
//   Pause: P or Escape          Sound: M
const JUMP_KEYS = new Set(['Space', 'KeyW', 'ArrowUp']);
const DUCK_KEYS = new Set(['KeyS', 'ArrowDown']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyD', 'ArrowRight']);
const BRAKE_KEYS = new Set(['KeyA', 'ArrowLeft']);

export class Input {
  constructor(canvas, toCanvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.mouseJump = false;
    this.mouseDuck = false;
    this.clicks = [];
    this.pointer = { x: -1, y: -1 };
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => this.held.clear());
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    canvas.addEventListener('pointermove', (event) => {
      this.pointer = toCanvas(event.clientX, event.clientY);
    });
    canvas.addEventListener('pointerdown', (event) => {
      const at = toCanvas(event.clientX, event.clientY);
      this.pointer = at;
      this.clicks.push(at);
      if (event.button === 2) this.mouseDuck = true;
      else {
        this.mouseJump = true;
        this.pressed.add('MouseJump');
      }
    });
    window.addEventListener('pointerup', (event) => {
      if (event.button === 2) this.mouseDuck = false;
      else this.mouseJump = false;
    });
  }

  anyHeld(keys) {
    for (const key of keys) if (this.held.has(key)) return true;
    return false;
  }

  anyPressed(keys) {
    for (const key of keys) if (this.pressed.has(key)) return true;
    return false;
  }

  /** The world's controls for this step. */
  controls() {
    return {
      jumpHeld: this.anyHeld(JUMP_KEYS) || this.mouseJump,
      jumpPressed: this.anyPressed(JUMP_KEYS) || this.pressed.has('MouseJump'),
      duckHeld: this.anyHeld(DUCK_KEYS) || this.mouseDuck,
      dashPressed: this.anyPressed(DASH_KEYS),
      brakeHeld: this.anyHeld(BRAKE_KEYS),
    };
  }

  /** True once for a key pressed since the last endStep(). */
  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** Start / confirm: Enter, Space or a click anywhere. */
  confirmPressed() {
    return this.pressed.has('Enter') || this.pressed.has('Space') || this.pressed.has('MouseJump');
  }

  /** Takes the clicks made since the last call, in canvas pixels. */
  takeClicks() {
    const clicks = this.clicks;
    this.clicks = [];
    return clicks;
  }

  endStep() {
    this.pressed.clear();
  }
}
