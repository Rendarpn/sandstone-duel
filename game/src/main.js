// main.js — SANDSTONE DUEL: the game loop, the match state machine, hit
// resolution, hitstop, shake, KO slow-mo and the crumbling-floor hazard.
// Phases: menu → intro → fight → roundEnd → (next round | matchEnd) → menu.

import { VIEW_W, VIEW_H, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, FEEL, FIGHTER_DEFS } from './config.js';
import { Input } from './input.js';
import { Fighter } from './fighter.js';
import { Stage } from './stage.js';
import { Renderer } from './render.js';
import { AudioEngine } from './audio.js';
import { boxesOverlap, edgeFallCheck } from './physics.js';
import { applyShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.input = new Input();
    this.stage = new Stage();
    this.renderer = new Renderer(canvas);
    this.audio = new AudioEngine();
    this.fighters = [new Fighter(FIGHTER_DEFS.bram, 0), new Fighter(FIGHTER_DEFS.kite, 1)];
    this.particles = [];
    this.floaters = [];
    this.phase = 'menu';
    this.round = 1;
    this.timeLeft = ROUND_TIME;
    this.banner = null;
    this.winner = null;
    this.roundEndInfo = null;
    this.now = 0;
    this.shake = 0;
    this.koZoom = 1;
    this.hitstopUntil = 0;
    this.slowmoUntil = 0;
    this._lastTs = 0;
    this._roundStartAt = 0;
    this._phaseAt = 0;
    this._hazardFallen = 0;
    this.shotMode = null;
    this._raf = 0;
    this._destroyed = false;

    this.input.onKey = (code) => {
      if (code === 'Enter' || code === 'Space') {
        this.audio.ensure();
        if (this.phase === 'menu' || this.phase === 'matchEnd') this.startMatch();
      }
      if (code === 'KeyM') this.audio.musicOn = !this.audio.musicOn;
    };
  }

  start() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (shot) {
      this.shotMode = shot;
      applyShot(this, shot);
      this._lastTs = performance.now();
      const loop = () => {
        if (this._destroyed) return;
        this.now = performance.now();
        this.renderer.draw(this);
        this._raf = requestAnimationFrame(loop);
      };
      loop();
      return;
    }
    this._lastTs = performance.now();
    const loop = (ts) => {
      if (this._destroyed) return;
      this._raf = requestAnimationFrame(loop);
      this.tick(ts);
    };
    this._raf = requestAnimationFrame(loop);
  }

  destroy() {
    this._destroyed = true;
    cancelAnimationFrame(this._raf);
  }

  startMatch() {
    this.audio.ensure();
    this.audio.ui();
    this.fighters[0].roundsWon = 0;
    this.fighters[1].roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.stage.reset();
    this._hazardFallen = 0;
    this.fighters[0].resetRound(460);
    this.fighters[1].resetRound(820);
    this.fighters[0].facing = 1;
    this.fighters[1].facing = -1;
    this.particles = [];
    this.floaters = [];
    this.timeLeft = ROUND_TIME;
    this.winner = null;
    this.roundEndInfo = null;
    this.koZoom = 1;
    this.shake = 0;
    this.phase = 'intro';
    this._phaseAt = this.now;
    this.banner = { text: `ROUND ${this.round}`, sub: 'BRAM  vs  KITE', colour: '#FFF6E8', size: 84, y: 330, at: this.now, ms: 1400 };
    this._roundStartAt = this.now + 1500;
  }

  endRound(winner, reason) {
    this.phase = 'roundEnd';
    this._phaseAt = this.now;
    winner.roundsWon++;
    this.roundEndInfo = reason === 'ko'
      ? `${winner.name} wins the round by K.O.!`
      : `${winner.name} wins the round — more health when time ran out.`;
    this.banner = {
      text: reason === 'ko' ? 'K.O.' : 'TIME UP',
      sub: `${winner.name} takes Round ${this.round}`,
      colour: '#C1272D', size: 120, y: 330, at: this.now, ms: 2200,
    };
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      this.phase = 'matchEnd';
      this.winner = winner;
      winner.state = 'win'; // V2: victory pose (visual only)
      this.banner = null;
    }
  }

  tick(ts) {
    const dt = Math.min(50, ts - this._lastTs);
    this._lastTs = ts;
    this.now = ts;

    if (this.phase === 'menu') {
      if (this.input.consumeClick()) this.startMatch();
      this.renderer.draw(this);
      return;
    }
    if (this.phase === 'matchEnd') {
      if (this.input.consumeClick()) this.startMatch();
      this.updateParticles(dt);
      this.renderer.draw(this);
      return;
    }
    if (this.phase === 'intro') {
      if (this.now >= this._roundStartAt) {
        this.phase = 'fight';
        this.banner = { text: 'FIGHT!', sub: '', colour: '#F2B705', size: 96, y: 330, at: this.now, ms: 700 };
        this.audio.roundStart();
      }
      this.renderer.draw(this);
      return;
    }
    if (this.phase === 'roundEnd') {
      this.updateParticles(dt);
      if (this.now - this._phaseAt > 2400) {
        if (this.fighters[0].roundsWon >= ROUNDS_TO_WIN || this.fighters[1].roundsWon >= ROUNDS_TO_WIN) {
          this.phase = 'matchEnd';
          this.winner = this.fighters[0].roundsWon > this.fighters[1].roundsWon ? this.fighters[0] : this.fighters[1];
        } else {
          this.round++;
          this.startRound();
        }
      }
      this.renderer.draw(this);
      return;
    }

    // phase === 'fight'
    // Hitstop freezes everything except the clock that ends it.
    if (this.now < this.hitstopUntil) {
      this.renderer.draw(this);
      return;
    }
    const timeScale = this.now < this.slowmoUntil ? 0.3 : 1;
    const step = dt * timeScale;

    // Timer.
    this.timeLeft -= step / 1000;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      const [a, b] = this.fighters;
      const winner = a.hp === b.hp ? (a.roundsWon >= b.roundsWon ? a : b) : a.hp > b.hp ? a : b;
      this.endRound(winner, 'time');
      this.renderer.draw(this);
      return;
    }

    // Hazard: the floor crumbles on schedule.
    const matchMs = (ROUND_TIME - this.timeLeft) * 1000;
    const fallenBefore = this.stage.fallen.length;
    this.stage.update(this.now, matchMs);
    if (this.stage.fallen.length > fallenBefore) {
      this.audio.crumble();
      this._hazardFallen = this.stage.fallen.length;
    }

    // Fighters.
    const arena = this.stage.bounds;
    for (const f of this.fighters) f.update(this.input, this.other(f), arena);
    this.resolveHits();
    for (const f of this.fighters) {
      if (edgeFallCheck(f, arena)) {
        this.spawnSparks(f.x, f.y - 60, 10, '#C89B62');
        this.floaters.push({ text: '-8  EDGE!', x: f.x, y: f.y - f.h - 20, size: 26, colour: '#FFF6E8', life: 60, maxLife: 60 });
        if (f.hp <= 0) this.endRound(this.other(f), 'ko');
      }
    }

    // KO check.
    for (const f of this.fighters) {
      if (f.hp <= 0 && f.state === 'ko' && this.phase === 'fight') {
        const winner = this.other(f);
        this.slowmoUntil = this.now + FEEL.koSlowmoMs;
        this.koZoom = 1.1;
        this.shake = FEEL.shakeKo;
        this.audio.ko();
        this.banner = { text: 'K.O.', sub: `${winner.name} takes the round`, colour: '#C1272D', size: 150, y: 330, at: this.now, ms: 2200 };
        this.endRound(winner, 'ko');
        break;
      }
    }

    // Decay shake and zoom.
    this.shake *= 0.88;
    if (this.phase !== 'fight' || this.now > this.slowmoUntil) this.koZoom += (1 - this.koZoom) * 0.1;

    this.updateParticles(dt);
    this.renderer.draw(this);
  }

  other(f) {
    return this.fighters[f.side === 0 ? 1 : 0];
  }

  resolveHits() {
    for (const attacker of this.fighters) {
      const hb = attacker.activeHitbox();
      if (!hb) continue;
      const defender = this.other(attacker);
      if (!defender.alive || defender.state === 'ko') continue;
      if (!boxesOverlap(hb, defender.hurtbox())) continue;
      const result = defender.takeHit(hb.move, attacker);
      if (!result) continue;
      attacker.markHit(hb.kind, hb.move.multiHit);
      attacker.meter = Math.min(100, attacker.meter + hb.move.meterGain);
      const hx = defender.x - defender.facing * defender.w * 0.4;
      const hy = defender.y - defender.h * 0.6;
      if (result.blocked) {
        this.audio.block();
        this.spawnSparks(hx, hy, 8, '#FFF3C4');
        this.floaters.push({ text: 'BLOCKED', x: hx, y: hy - 30, size: 22, colour: '#FFF3C4', life: 45, maxLife: 45 });
      } else {
        this.audio.hit(hb.kind);
        this.hitstopUntil = this.now + hb.move.hitstopMs;
        this.shake = Math.max(this.shake, hb.kind === 'heavy' || hb.kind === 'special' ? FEEL.shakeHeavy : FEEL.shakeJab);
        this.spawnSparks(hx, hy, hb.kind === 'jab' ? 10 : 22, '#FFD34D');
        this.spawnSparks(hx, hy, 6, '#FFF6E8');
        if (hb.move.groundWave) this.spawnRing(attacker.x + attacker.facing * 120, GROUND_Y, '#F2B705');
        this.floaters.push({ text: String(result.damage), x: hx, y: hy - 34, size: hb.kind === 'special' ? 52 : 38, colour: '#FFD34D', life: 50, maxLife: 50 });
      }
    }
  }

  spawnSparks(x, y, n, colour) {
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 6;
      this.particles.push({
        x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1,
        size: 2 + Math.random() * 5, colour, life: 22 + Math.random() * 14,
        maxLife: 36, shape: Math.random() < 0.25 ? 'star' : 'dot', rot: Math.random() * 3,
      });
    }
  }

  spawnRing(x, y, colour) {
    this.particles.push({ x, y, vx: 0, vy: 0, size: 30, colour, life: 26, maxLife: 26, shape: 'ring', rot: 0 });
  }

  updateParticles(dt) {
    const step = dt / 16.7;
    for (const p of this.particles) {
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.vy += 0.12 * step;
      p.life -= step;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const fl of this.floaters) {
      fl.y -= 0.9 * step;
      fl.life -= step;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }
}

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const game = new Game(canvas);
window.__sandstoneDuel = game;
game.start();
