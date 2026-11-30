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
    // V2: BRAM bigger via RENDER_SCALE (320px tall), KITE launched
    // diagonal in the air (koAir) instead of flat on the floor. No KO zoom
    // any more — the render scale does the job (koZoom 1 keeps BRAM at ~40%).
    p1.x = 450; p1.y = 648; p1.facing = 1;
    p2.x = 740; p2.y = 648; p2.facing = -1;
    p1.state = 'attack';
    p1.attack = { move: { kind: 'heavy', startup: 16, active: 5, recovery: 24 }, kind: 'heavy', frame: 17, hasHit: true, hitsDone: 1 };
    p2.hp = 0;
    p2.state = 'ko';
    p2.stateT = 12;
    p2.koAir = true;
    p1.hp = 82;
    p1.meter = 64;
    p2.meter = 30;
    game.timeLeft = 41;
    game.koZoom = 1;
    game.banner = { text: 'K.O.', sub: 'BRAM takes the round', colour: '#C1272D', size: 140, y: 270, at: game.now, ms: 60000 };
    game.spawnSparks(680, 480, 34, '#FFD34D');
    game.spawnSparks(680, 480, 16, '#FFF6E8');
    // A few big star shards so the impact reads even at thumbnail size.
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + 0.4;
      game.particles.push({
        x: 675 + Math.cos(ang) * 70, y: 475 + Math.sin(ang) * 58,
        vx: 0, vy: 0, size: 14 + (i % 3) * 6, colour: i % 2 ? '#FFD34D' : '#FFF6E8',
        life: 9999, maxLife: 9999, shape: 'star', rot: ang,
      });
    }
    // Dust + stone debris around the impact.
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + 0.9;
      game.particles.push({
        x: 675 + Math.cos(ang) * (90 + (i % 3) * 22), y: 520 + Math.sin(ang) * 40,
        vx: 0, vy: 0, size: 5 + (i % 3) * 3, colour: i % 2 ? '#C89B62' : '#8F4A2C',
        life: 9999, maxLife: 9999, shape: 'dot', rot: 0,
      });
    }
    game.floaters.push({ text: '15', x: 720, y: 420, size: 80, colour: '#FFD34D', life: 9999, maxLife: 9999 });
    game.floaters.push({ text: 'QUARRY HAMMER', x: 640, y: 158, size: 40, colour: '#FFF6E8', life: 9999, maxLife: 9999 });
  } else if (name === 'fight') {
    // V2: no more plain jab — the combat peak is BRAM's Quarry Hammer
    // (heavy, 15 dmg) landing on KITE, who reels back and lifts off the
    // floor. Big damage number (80px) + big "3 HITS" combo (60px, HUD).
    p1.x = 500; p1.y = 648; p1.facing = 1;
    p2.x = 730; p2.y = 618; p2.facing = -1;
    p1.state = 'attack';
    p1.attack = { move: { kind: 'heavy', startup: 16, active: 5, recovery: 24 }, kind: 'heavy', frame: 17, hasHit: true, hitsDone: 1 };
    p2.state = 'hitstun';
    p2.stateT = 4;
    p2._lastKind = 'heavy';
    p1.hp = 88; p2.hp = 71;
    p1.meter = 42; p2.meter = 55;
    p1.combo = 3; p1.comboTimer = 90;
    game.timeLeft = 47;
    game.spawnSparks(695, 470, 30, '#FFD34D');
    game.spawnSparks(695, 470, 12, '#FFF6E8');
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.2;
      game.particles.push({
        x: 695 + Math.cos(ang) * 62, y: 465 + Math.sin(ang) * 50,
        vx: 0, vy: 0, size: 12 + (i % 2) * 5, colour: i % 2 ? '#FFD34D' : '#FFF6E8',
        life: 9999, maxLife: 9999, shape: 'star', rot: ang,
      });
    }
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.7;
      game.particles.push({
        x: 695 + Math.cos(ang) * (80 + (i % 3) * 20), y: 525 + Math.sin(ang) * 34,
        vx: 0, vy: 0, size: 5 + (i % 3) * 3, colour: i % 2 ? '#C89B62' : '#8F4A2C',
        life: 9999, maxLife: 9999, shape: 'dot', rot: 0,
      });
    }
    game.floaters.push({ text: '15', x: 780, y: 335, size: 80, colour: '#FFD34D', life: 9999, maxLife: 9999 });
    game.floaters.push({ text: 'QUARRY HAMMER', x: 640, y: 170, size: 44, colour: '#FFF6E8', life: 9999, maxLife: 9999 });
  } else if (name === 'special') {
    // V2: KITE's Cyclone Ribbon (bigger spiral) lands on BRAM — he reels
    // back in hitstun instead of passively blocking — while three terracotta
    // slabs tumble through the air between them (stage.falling, frozen in
    // shot mode) above the crumbled edge pits.
    p1.x = 470; p1.y = 648; p1.facing = 1;
    p2.x = 720; p2.y = 648; p2.facing = -1;
    p2.state = 'attack';
    p2.attack = { move: { kind: 'special', startup: 14, active: 14, recovery: 24, multiHit: true }, kind: 'special', frame: 18, hasHit: false, hitsDone: 0 };
    p1.state = 'hitstun';
    p1.stateT = 6;
    p1._lastKind = 'special';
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
    // Three slabs caught mid-fall in the air (frozen: shot mode never ticks).
    game.stage.falling = [
      { x: 560, y: 555, vy: 0, rot: 0.45, vr: 0, life: 9999, frozen: true },
      { x: 660, y: 615, vy: 0, rot: -0.35, vr: 0, life: 9999, frozen: true },
      { x: 920, y: 575, vy: 0, rot: 0.6, vr: 0, life: 9999, frozen: true },
    ];
    game.stage.warnUntil = game.now + 60000;
    game.spawnSparks(720, 500, 18, '#E85D75');
    game.spawnSparks(720, 500, 10, '#FFD34D');
    game.spawnSparks(520, 470, 14, '#FFD34D');
    // Dust + debris around the falling slabs.
    for (const [dx, dy] of [[560, 555], [660, 615], [920, 575]]) {
      for (let i = 0; i < 4; i++) {
        game.particles.push({
          x: dx + (i - 1.5) * 26, y: dy + 24 + (i % 2) * 12,
          vx: 0, vy: 0, size: 5 + (i % 2) * 3, colour: i % 2 ? '#C89B62' : '#8F4A2C',
          life: 9999, maxLife: 9999, shape: 'dot', rot: 0,
        });
      }
    }
    game.floaters.push({ text: 'CYCLONE RIBBON', x: 640, y: 215, size: 56, colour: '#FFF6E8', life: 9999, maxLife: 9999 });
    game.floaters.push({ text: '8', x: 530, y: 375, size: 64, colour: '#FFD34D', life: 9999, maxLife: 9999 });
  } else if (name === 'result') {
    // V2: BRAM in victory pose (state 'win', fist raised) on the left,
    // KITE fallen on the right — both clear of the smaller 520x300 panel.
    p1.x = 260; p1.y = 648; p1.facing = 1;
    p2.x = 1030; p2.y = 648; p2.facing = -1;
    p1.state = 'win';
    p2.state = 'ko';
    p2.stateT = 12;
    p2.hp = 0;
    p1.hp = 58;
    p1.roundsWon = 1;
    p2.roundsWon = 0;
    game.phase = 'matchEnd';
    game.winner = p1;
    game.timeLeft = 12;
    game.banner = null;
    // Light victory confetti + dust around the winner (frozen, shot mode).
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      game.particles.push({
        x: 260 + Math.cos(ang) * (60 + (i % 3) * 40), y: 420 + Math.sin(ang) * (50 + (i % 2) * 40),
        vx: 0, vy: 0, size: 6 + (i % 3) * 3, colour: ['#FFD34D', '#FFF6E8', '#E85D75'][i % 3],
        life: 9999, maxLife: 9999, shape: i % 2 ? 'star' : 'dot', rot: ang,
      });
    }
    for (let i = 0; i < 6; i++) {
      game.particles.push({
        x: 1030 + (i - 2.5) * 30, y: 620 + (i % 2) * 14,
        vx: 0, vy: 0, size: 5 + (i % 2) * 3, colour: '#C89B62',
        life: 9999, maxLife: 9999, shape: 'dot', rot: 0,
      });
    }
  }
}
