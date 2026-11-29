// moves.js — the move list for both fighters. Every move names its reach,
// its damage, how long it takes to come out (startup), how long it stays
// dangerous (active) and how long the fighter is stuck afterwards (recovery).
// That is the whole depth of the game: jab is fast and short, heavy is slow,
// long and huge, special costs meter and changes the fight.

export const MOVES = {
  bram: {
    jab: {
      name: 'Stone Jab', kind: 'jab', damage: 6, range: 118, height: 150,
      startup: 6, active: 4, recovery: 10, knockback: 3, hitstopMs: 60,
      meterGain: 7, chip: 1,
    },
    heavy: {
      name: 'Quarry Hammer', kind: 'heavy', damage: 15, range: 168, height: 190,
      startup: 16, active: 5, recovery: 24, knockback: 9, hitstopMs: 110,
      meterGain: 12, chip: 3,
    },
    special: {
      name: 'Bedrock Slam', kind: 'special', damage: 24, range: 260, height: 200,
      startup: 20, active: 8, recovery: 30, knockback: 14, hitstopMs: 140,
      meterCost: 50, meterGain: 0, chip: 5, groundWave: true,
    },
  },
  kite: {
    jab: {
      name: 'Ribbon Flick', kind: 'jab', damage: 5, range: 132, height: 130,
      startup: 5, active: 4, recovery: 8, knockback: 2, hitstopMs: 60,
      meterGain: 8, chip: 1,
    },
    heavy: {
      name: 'Gale Kick', kind: 'heavy', damage: 12, range: 185, height: 160,
      startup: 13, active: 5, recovery: 20, knockback: 8, hitstopMs: 110,
      meterGain: 12, chip: 3,
    },
    special: {
      name: 'Cyclone Ribbon', kind: 'special', damage: 8, range: 300, height: 210,
      startup: 14, active: 14, recovery: 24, knockback: 11, hitstopMs: 140,
      meterCost: 50, meterGain: 0, chip: 4, multiHit: true, maxHits: 3,
    },
  },
};

// How long each fighter is stunned after being hit, by the move that hit them.
export const HITSTUN = { jab: 14, heavy: 22, special: 30 };
// How long a blocked hit locks the defender in place.
export const BLOCKSTUN = { jab: 8, heavy: 14, special: 18 };
// Meter gained by the defender when they block a hit.
export const BLOCK_METER = 5;
// Chip damage is a fraction of the move's damage, already stored per move.
export function chipDamage(move) {
  return move.chip;
}
