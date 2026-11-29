// shots.js — deterministic screenshot setups. Each shot drives the REAL game
// state (real fighters, real HUD, real particles) into one chosen moment,
// then the game renders it. Nothing here is a composite or an edit: it is
// the game itself, frozen at a good moment.
//   ?shot=ko      — the cover: BRAM's heavy lands, KITE is KO'd, K.O. banner.
//   ?shot=fight   — mid-fight exchange, 3-hit combo, both bars alive.
//   ?shot=special — KITE's Cyclone Ribbon + crumbled edge tiles.
//   ?shot=result  — the match-end screen, BRAM wins 1–0.

export function applyShot(game, name) {
  const [p1, p2] = game.fighters;
  game.phase = 'fight';
  game.round = 1;
  game.timeLeft = 60;
  game.shake = 0;
  game.koZoom = 1;
  game.particles = [];
  game.floaters = [];
  game.banner = null;

  if (name === 'ko') {
    p1.x = 560; p1.y = 648; p1.facing = 1;
    p2.x = 760; p2.y = 648; p2.facing = -1;
    p1.state = 'attack';
    p1.attack = { move: { kind: 'heavy', startup: 16, active: 5, recovery: 24 }, kind: 'heavy', frame: 17, hasHit: true, hitsDone: 1 };
    p2.hp = 0;
    p2.state = 'ko';
    p2.stateT = 12;
    p2.x = 800;
    p1.hp = 82;
    p1.meter = 64;
    p2.meter = 30;
    game.timeLeft = 41;
    game.koZoom = 1.12;
    game.banner = { text: 'K.O.', sub: 'BRAM takes the round', colour: '#C1272D', size: 150, y: 330, at: game.now, ms: 60000 };
    game.spawnSparks(760, 480, 26, '#FFD34D');
    game.spawnSparks(760, 480, 12, '#FFF6E8');
    // A few big star shards so the impact reads even at thumbnail size.
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.4;
      game.particles.push({
        x: 750 + Math.cos(ang) * 55, y: 470 + Math.sin(ang) * 45,
        vx: 0, vy: 0, size: 11 + (i % 3) * 4, colour: i % 2 ? '#FFD34D' : '#FFF6E8',
        life: 9999, maxLife: 9999, shape: 'star', rot: ang,
      });
    }
    game.floaters.push({ text: '15', x: 800, y: 400, size: 56, colour: '#FFD34D', life: 9999, maxLife: 9999 });
    game.floaters.push({ text: 'QUARRY HAMMER', x: 640, y: 210, size: 30, colour: '#FFF6E8', life: 9999, maxLife: 9999 });
  } else if (name === 'fight') {
    p1.x = 520; p1.y = 648; p1.facing = 1;
    p2.x = 700; p2.y = 648; p2.facing = -1;
    p1.state = 'attack';
    p1.attack = { move: { kind: 'jab', startup: 6, active: 4, recovery: 10 }, kind: 'jab', frame: 7, hasHit: true, hitsDone: 1 };
    p2.state = 'hitstun';
    p2.stateT = 4;
    p2._lastKind = 'jab';
    p1.hp = 88; p2.hp = 71;
    p1.meter = 42; p2.meter = 55;
    p1.combo = 3; p1.comboTimer = 90;
    game.timeLeft = 47;
    game.spawnSparks(690, 520, 14, '#FFD34D');
    game.floaters.push({ text: '6', x: 700, y: 440, size: 40, colour: '#FFD34D', life: 9999, maxLife: 9999 });
  } else if (name === 'special') {
    p1.x = 430; p1.y = 648; p1.facing = 1;
    p2.x = 700; p2.y = 648; p2.facing = -1;
    p2.state = 'attack';
    p2.attack = { move: { kind: 'special', startup: 14, active: 14, recovery: 24, multiHit: true }, kind: 'special', frame: 18, hasHit: false, hitsDone: 0 };
    p1.state = 'block';
    p1.hp = 76; p2.hp = 64;
    p1.meter = 20; p2.meter = 12;
    game.timeLeft = 33;
    // The hazard has already eaten two edge tiles on each side.
    game.stage.fallen = [
      { side: 'left', t: 0 }, { side: 'right', t: 0 },
      { side: 'left', t: 0 }, { side: 'right', t: 0 },
    ];
    game.stage.left = 90 + 64 * 2;
    game.stage.right = 1190 - 64 * 2;
    game.stage.warnUntil = game.now + 60000;
    game.spawnSparks(700, 500, 18, '#E85D75');
    game.spawnSparks(700, 500, 10, '#FFD34D');
    game.floaters.push({ text: 'CYCLONE RIBBON', x: 640, y: 210, size: 30, colour: '#FFF6E8', life: 9999, maxLife: 9999 });
  } else if (name === 'result') {
    p1.x = 520; p1.y = 648; p1.facing = 1;
    p2.x = 820; p2.y = 648; p2.facing = -1;
    p2.state = 'ko';
    p2.hp = 0;
    p1.hp = 58;
    p1.roundsWon = 1;
    p2.roundsWon = 0;
    game.phase = 'matchEnd';
    game.winner = p1;
    game.timeLeft = 12;
    game.banner = null;
  }
}
