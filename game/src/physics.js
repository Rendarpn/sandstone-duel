// physics.js — the tiny physics helpers the fight loop uses: overlap tests
// between an attack hitbox and a body hurtbox, and the edge-fall rule.

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// The courtyard floor is made of tiles. When the hazard eats an edge tile the
// arena wall moves in; a fighter caught outside the new wall takes a tumble:
// damage plus a respawn in the middle, with a short invulnerability window.
export function edgeFallCheck(fighter, arena) {
  const half = fighter.w / 2;
  if (fighter.x - half < arena.left || fighter.x + half > arena.right) {
    if (fighter.invuln > 0 || fighter.state === 'ko') return false;
    fighter.hp = Math.max(0, fighter.hp - 8);
    fighter.x = (arena.left + arena.right) / 2 + (fighter.side === 0 ? -80 : 80);
    fighter.y = 648;
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.invuln = 90;
    fighter.attack = null;
    if (fighter.hp <= 0) {
      fighter.state = 'ko';
      fighter.stateT = 0;
      return true;
    }
    fighter.state = 'hitstun';
    fighter.stateT = 0;
    fighter._lastKind = 'heavy';
    return true;
  }
  return false;
}
