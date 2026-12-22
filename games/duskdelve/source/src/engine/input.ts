export type Action = 'attack' | 'skill1' | 'skill2' | 'dodge' | 'potion' | 'use' | 'bag' | 'paths' | 'pause';

const KEYS: Record<string, Action> = {
  KeyJ: 'attack',
  KeyQ: 'skill1',
  KeyK: 'skill1',
  KeyE: 'skill2',
  KeyL: 'skill2',
  Space: 'dodge',
  ShiftLeft: 'dodge',
  KeyR: 'potion',
  KeyF: 'use',
  Enter: 'use',
  KeyI: 'bag',
  Tab: 'bag',
  KeyT: 'paths',
  Escape: 'pause',
};

/** Keyboard, mouse and touch folded into one move vector and a set of actions. */
export class Input {
  /** Screen-space move: x right, y up, length 0..1. */
  moveX = 0;
  moveY = 0;
  mouseX = 0;
  mouseY = 0;
  touch = false;
  /** True once keys drive the attack, so aim should pick a target by itself. */
  keyAim = false;
  private keys = new Set<string>();
  private held = new Set<Action>();
  private pressed = new Set<Action>();
  private stick: { id: number; x: number; y: number } | null = null;

  constructor(canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const a = KEYS[e.code];
      const onButton = e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement;
      if (onButton && (e.code === 'Enter' || e.code === 'Space')) return;
      if (a || e.code.startsWith('Arrow')) e.preventDefault();
      this.keys.add(e.code);
      if (a && !e.repeat) {
        this.press(a);
        if (a === 'attack') this.keyAim = true;
      }
      this.updateKeys();
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      const a = KEYS[e.code];
      if (a) this.held.delete(a);
      this.updateKeys();
    });
    addEventListener('blur', () => this.clear());
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) this.keyAim = false;
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
      this.touch = false;
      this.keyAim = false;
      this.press(e.button === 2 ? 'skill1' : 'attack');
    });
    addEventListener('pointerup', (e) => {
      if (e.pointerType === 'mouse') this.held.delete(e.button === 2 ? 'skill1' : 'attack');
    });
    addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindTouch(zone: HTMLElement, base: HTMLElement, knob: HTMLElement, buttons: Iterable<HTMLElement>) {
    const range = 52;
    zone.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || this.stick) return;
      this.touch = true;
      this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
      zone.setPointerCapture(e.pointerId);
      base.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:1`;
      knob.style.transform = '';
    });
    zone.addEventListener('pointermove', (e) => {
      if (this.stick?.id !== e.pointerId) return;
      let dx = e.clientX - this.stick.x;
      let dy = e.clientY - this.stick.y;
      const len = Math.hypot(dx, dy);
      if (len > range) {
        dx *= range / len;
        dy *= range / len;
      }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      const live = len > 8;
      this.moveX = live ? dx / range : 0;
      this.moveY = live ? -dy / range : 0;
    });
    const end = (e: PointerEvent) => {
      if (this.stick?.id !== e.pointerId) return;
      this.stick = null;
      this.moveX = this.moveY = 0;
      base.style.opacity = '';
      knob.style.transform = '';
      base.style.left = base.style.top = '';
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
    for (const b of buttons) {
      const a = b.dataset.action as Action;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (e.pointerType !== 'mouse') this.touch = true;
        this.press(a);
      });
      for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const)
        b.addEventListener(type, () => this.held.delete(a));
    }
  }

  press(a: Action) {
    this.held.add(a);
    this.pressed.add(a);
  }
  isHeld(a: Action): boolean {
    return this.held.has(a);
  }
  /** True once per press. */
  take(a: Action): boolean {
    return this.pressed.delete(a);
  }
  endFrame() {
    this.pressed.clear();
  }
  clear() {
    this.keys.clear();
    this.held.clear();
    this.pressed.clear();
    this.moveX = this.moveY = 0;
  }
  private updateKeys() {
    if (this.stick) return;
    const k = this.keys;
    const x = +(k.has('KeyD') || k.has('ArrowRight')) - +(k.has('KeyA') || k.has('ArrowLeft'));
    const y = +(k.has('KeyW') || k.has('ArrowUp')) - +(k.has('KeyS') || k.has('ArrowDown'));
    const len = Math.hypot(x, y) || 1;
    this.moveX = x / len;
    this.moveY = y / len;
  }
}
