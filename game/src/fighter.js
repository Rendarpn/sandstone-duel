// fighter.js — one fighter: state, movement, attacks, damage, meter.
// A fighter is a small state machine: idle, walk, jump, attack, block,
// hitstun, blockstun, ko. Attacks are driven by the move table in moves.js.

import { MOVES, HITSTUN, BLOCKSTUN, BLOCK_METER, chipDamage } from './moves.js';
import { GRAVITY, GROUND_Y, MAX_HP, MAX_METER } from './config.js';

export class Fighter {
  constructor(def, side) {
    this.def = def;
    this.id = def.id;
    this.name = def.name;
    this.w = def.w;
    this.h = def.h;
    this.side = side; // 0 = left (P1), 1 = right (P2)
    this.x = side === 0 ? 460 : 820;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 0 ? 1 : -1;
    this.hp = MAX_HP;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null; // { move, kind, frame, hasHit, hitsDone }
    this.roundsWon = 0;
    this.combo = 0; // consecutive hits this fighter landed
    this.comboTimer = 0;
    this.invuln = 0; // frames of edge-fall protection
    this.walkPhase = 0;
    this.lastDamage = 0; // damage number shown by the last hit landed on me
    this.lastDamageAt = 0;
    this.blockedFlash = 0;
  }

  get grounded() { return this.y >= GROUND_Y; }
  get busy() { return this.state === 'attack' || this.state === 'hitstun' || this.state === 'blockstun' || this.state === 'ko'; }
  get alive() { return this.hp > 0; }

  resetRound(x) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0; this.vy = 0;
    this.hp = MAX_HP;
    this.meter = Math.min(this.meter, MAX_METER);
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null;
    this.combo = 0;
    this.invuln = 0;
  }

  startAttack(kind) {
    const move = MOVES[this.id][kind];
    if (!move) return false;
    if (kind === 'special') {
      if (this.meter < move.meterCost) return false;
      this.meter -= move.meterCost;
    }
    this.state = 'attack';
    this.stateT = 0;
    this.attack = { move, kind, frame: 0, hasHit: false, hitsDone: 0 };
    this.vx = 0;
    return true;
  }

  // Called when this fighter is hit. Returns { blocked, ko, damage }.
  takeHit(move, attacker) {
    if (this.state === 'ko' || this.invuln > 0) return null;
    this._lastKind = move.kind;
    const blocking = this.state === 'block';
    if (blocking) {
      const dmg = chipDamage(move);
      this.hp = Math.max(0, this.hp - dmg);
      this.meter = Math.min(MAX_METER, this.meter + BLOCK_METER);
      this.state = 'blockstun';
      this.stateT = 0;
      this.blockedFlash = 10;
      this.vx = (this.x < attacker.x ? -1 : 1) * 2;
      return { blocked: true, ko: this.hp <= 0, damage: dmg };
    }
    this.hp = Math.max(0, this.hp - move.damage);
    this.lastDamage = move.damage;
    this.lastDamageAt = performance.now();
    this.meter = Math.min(MAX_METER, this.meter + 4);
    this.attack = null;
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.vx = (this.x < attacker.x ? -1 : 1) * 6;
      this.vy = -6;
      return { blocked: false, ko: true, damage: move.damage };
    }
    this.state = 'hitstun';
    this.stateT = 0;
    this.vx = (this.x < attacker.x ? -1 : 1) * move.knockback * 0.7;
    return { blocked: false, ko: false, damage: move.damage };
  }

  update(input, foe, arena) {
    this.stateT++;
    if (this.invuln > 0) this.invuln--;
    if (this.blockedFlash > 0) this.blockedFlash--;
    if (this.comboTimer > 0) { this.comboTimer--; if (this.comboTimer === 0) this.combo = 0; }

    if (this.state === 'ko') {
      this.vy += GRAVITY;
      this.y += this.vy;
      this.x += this.vx;
      this.vx *= 0.92;
      if (this.y > GROUND_Y) { this.y = GROUND_Y; this.vy = 0; }
      return;
    }

    // Face the opponent, always.
    this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'hitstun') {
      if (this.stateT >= HITSTUN[this.attackKind() || 'jab']) { this.state = 'idle'; this.stateT = 0; }
    } else if (this.state === 'blockstun') {
      if (this.stateT >= BLOCKSTUN[this.attackKind() || 'jab']) { this.state = 'idle'; this.stateT = 0; }
    } else if (this.state === 'attack') {
      this.updateAttack(input);
    } else {
      // Free: walk, jump, block, or start an attack from the input buffer.
      const p = this.side;
      const left = input.held(p, 'left');
      const right = input.held(p, 'right');
      const dir = (right ? 1 : 0) - (left ? 1 : 0);
      const wantBlock = input.held(p, 'block') && this.grounded;
      if (wantBlock) {
        this.state = 'block';
        this.vx = 0;
      } else if (dir !== 0) {
        this.state = 'walk';
        this.vx = dir * this.def.walkSpeed;
        this.walkPhase += 0.25;
      } else {
        this.state = 'idle';
        this.vx = 0;
      }
      if (input.held(p, 'jump') && this.grounded && this.state !== 'block') {
        this.vy = this.def.jumpVel;
        this.state = 'jump';
      }
      const buffered = input.takeBuffered(p, performance.now());
      if (buffered && this.state !== 'block') {
        if (this.startAttack(buffered)) return;
      }
    }

    // Physics: gravity + ground + arena walls.
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= GROUND_Y) { this.y = GROUND_Y; this.vy = 0; if (this.state === 'jump') this.state = 'idle'; }
    const half = this.w / 2;
    if (this.x < arena.left + half) this.x = arena.left + half;
    if (this.x > arena.right - half) this.x = arena.right - half;
    // Fighters cannot walk through each other.
    const gap = (this.w + foe.w) / 2 - 14;
    if (Math.abs(this.x - foe.x) < gap && Math.abs(this.y - foe.y) < 120) {
      this.x = foe.x + (this.x < foe.x ? -gap : gap);
    }
  }

  attackKind() {
    return this._lastKind || 'jab';
  }

  updateAttack(input) {
    const a = this.attack;
    if (!a) { this.state = 'idle'; return; }
    a.frame++;
    const total = a.move.startup + a.move.active + a.move.recovery;
    if (a.frame >= total) {
      this.attack = null;
      // Chain a buffered attack straight out of recovery: a press made
      // during the last move must still come out (criterion 3).
      const next = input ? input.takeBuffered(this.side, performance.now()) : null;
      if (next && this.startAttack(next)) return;
      this.state = 'idle';
      this.stateT = 0;
    }
  }

  // The active hitbox of the current attack, or null when it cannot hit now.
  activeHitbox() {
    const a = this.attack;
    if (!a) return null;
    if (a.frame < a.move.startup || a.frame >= a.move.startup + a.move.active) return null;
    if (a.hasHit && !a.move.multiHit) return null;
    // A multi-hit special (KITE's ribbon) lands at most maxHits times, with
    // a gap between hits — never a one-touch kill.
    if (a.move.multiHit) {
      if (a.hitsDone >= (a.move.maxHits || 3)) return null;
      if (a.lastHitFrame !== undefined && a.frame - a.lastHitFrame < 8) return null;
    }
    const reach = a.move.range;
    const x0 = this.facing === 1 ? this.x + this.w * 0.2 : this.x - this.w * 0.2 - reach;
    return { x: x0, y: this.y - a.move.height, w: reach, h: a.move.height, move: a.move, kind: a.kind };
  }

  // My body box, for being hit.
  hurtbox() {
    return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h };
  }

  markHit(kind, multi) {
    this._lastKind = kind;
    if (this.attack) {
      this.attack.hasHit = true;
      this.attack.hitsDone++;
      if (multi) {
        this.attack.hasHit = false; // ribbon keeps hitting while active
        this.attack.lastHitFrame = this.attack.frame;
      }
    }
    this.combo++;
    this.comboTimer = 90;
  }
}
