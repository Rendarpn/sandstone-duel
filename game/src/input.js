// input.js — keyboard + mouse input for two players on one keyboard.
// P1: A/D move, W jump, S block, F jab, G heavy, H special.
// P2: arrows move/jump/block, K jab, L heavy, ; (Semicolon) special.
// Attacks go through a 100 ms input buffer so a press a hair early still fires.

import { FEEL } from './config.js';

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'KeyK', heavy: 'KeyL', special: 'Semicolon',
};

export class Input {
  constructor() {
    this.down = new Set();
    // Buffered attack presses: { player, action, at } — consumed by the fighter.
    this.buffer = [];
    this.mouse = { x: 0, y: 0, clicked: false };
    this.onKey = null; // set by main.js for menu keys (Enter / Space)
    this._keydown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.down.add(e.code);
        const p1 = Object.values(P1_KEYS).includes(e.code);
        const p2 = Object.values(P2_KEYS).includes(e.code);
        if (p1 || p2) {
          const map = p1 ? P1_KEYS : P2_KEYS;
          const action = Object.keys(map).find((k) => map[k] === e.code);
          if (action === 'jab' || action === 'heavy' || action === 'special') {
            this.buffer.push({ player: p1 ? 0 : 1, action, at: performance.now() });
          }
        }
        if (this.onKey) this.onKey(e.code);
      }
    };
    this._keyup = (e) => this.down.delete(e.code);
    this._mousemove = (e) => {
      const r = e.target.getBoundingClientRect ? e.target.getBoundingClientRect() : null;
      if (r) {
        this.mouse.x = (e.clientX - r.left) * (1280 / r.width);
        this.mouse.y = (e.clientY - r.top) * (800 / r.height);
      }
    };
    this._mousedown = () => { this.mouse.clicked = true; };
    window.addEventListener('keydown', this._keydown);
    window.addEventListener('keyup', this._keyup);
    window.addEventListener('mousemove', this._mousemove);
    window.addEventListener('mousedown', this._mousedown);
  }

  held(player, action) {
    const map = player === 0 ? P1_KEYS : P2_KEYS;
    return this.down.has(map[action]);
  }

  // Take the oldest buffered attack for this player that is still fresh.
  takeBuffered(player, now) {
    this.buffer = this.buffer.filter((b) => now - b.at <= FEEL.inputBufferMs);
    const i = this.buffer.findIndex((b) => b.player === player);
    if (i === -1) return null;
    return this.buffer.splice(i, 1)[0].action;
  }

  consumeClick() {
    const c = this.mouse.clicked;
    this.mouse.clicked = false;
    return c;
  }
}
