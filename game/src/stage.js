// stage.js — the sandstone courtyard: the bright noon sky, the pillars,
// the shade cloths, the terracotta floor, and the crumbling-edge hazard.
// The hazard eats one edge tile every 15 seconds, alternating sides, so the
// arena narrows and the duel is forced close. Fallen tiles are drawn as gaps
// with rubble below, so the hazard reads in a screenshot.

import { ARENA, GROUND_Y, PALETTE, VIEW_W } from './config.js';

export class Stage {
  constructor() {
    this.left = ARENA.left;
    this.right = ARENA.right;
    this.fallen = []; // { side: 'left'|'right', index, t }
    // V2: tiles tumbling through the air — real game state, advanced by
    // update() in live play, frozen in ?shot= mode (no tick runs there).
    // { x, y, vy, rot, vr, life, frozen }
    this.falling = [];
    this.nextHazardAt = 15000;
    this.warnUntil = 0;
    this.shake = 0;
  }

  reset() {
    this.left = ARENA.left;
    this.right = ARENA.right;
    this.fallen = [];
    this.falling = [];
    this.nextHazardAt = 15000;
    this.warnUntil = 0;
  }

  update(now, matchTimeMs) {
    if (matchTimeMs >= this.nextHazardAt) {
      const side = this.fallen.length % 2 === 0 ? 'left' : 'right';
      const cx = (this.left + this.right) / 2;
      if (this.right - this.left > ARENA.minHalfWidth * 2) {
        this.fallen.push({ side, t: now });
        // The tile that just gave way tumbles down into the pit.
        const tx = side === 'left' ? this.left + ARENA.tileW / 2 : this.right - ARENA.tileW / 2;
        this.falling.push({ x: tx, y: GROUND_Y + 4, vy: 0.6, rot: 0, vr: (side === 'left' ? 1 : -1) * 0.03, life: 110, frozen: false });
        if (side === 'left') this.left += ARENA.tileW;
        else this.right -= ARENA.tileW;
        this.warnUntil = now + 2500;
      }
      this.nextHazardAt += ARENA.hazardEveryMs;
    }
    // Tumbling tiles: gravity + spin until they vanish below the floor.
    for (const t of this.falling) {
      if (t.frozen) continue;
      t.vy += 0.16;
      t.y += t.vy;
      t.rot += t.vr;
      t.life--;
    }
    this.falling = this.falling.filter((t) => t.life > 0 && t.y < 860);
  }

  get bounds() { return { left: this.left, right: this.right }; }

  draw(ctx, now) {
    // Sky — bright cream to warm sand.
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);
    // Sun — tucked in a gap between the palace towers, clear of the HUD.
    // V2: soft halo so it reads as a noon sun, not a flat disc.
    ctx.fillStyle = 'rgba(255,243,196,0.35)';
    ctx.beginPath();
    ctx.arc(1095, 200, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1095, 200, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,183,5,0.5)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(1095, 200, 52, 0, Math.PI * 2);
    ctx.stroke();

    // V2: far palace layer — paler, taller towers behind the near row, so
    // the skyline has two depths instead of one flat silhouette.
    ctx.fillStyle = '#EBD3A0';
    ctx.fillRect(0, 330, VIEW_W, 170);
    for (let i = 0; i < 5; i++) {
      const x = 150 + i * 250;
      ctx.fillRect(x, 168 + (i % 2) * 30, 70, 332 - (i % 2) * 30);
      ctx.beginPath();
      ctx.moveTo(x - 6, 168 + (i % 2) * 30);
      ctx.lineTo(x + 35, 132 + (i % 2) * 30);
      ctx.lineTo(x + 76, 168 + (i % 2) * 30);
      ctx.closePath();
      ctx.fill();
    }
    // Distant palace silhouette.
    ctx.fillStyle = '#E3C491';
    ctx.fillRect(0, 300, VIEW_W, 200);
    ctx.fillStyle = '#D9B87E';
    for (let i = 0; i < 7; i++) {
      const x = 60 + i * 180;
      ctx.fillRect(x, 210 + (i % 2) * 40, 90, 290 - (i % 2) * 40);
      ctx.beginPath();
      ctx.moveTo(x - 8, 210 + (i % 2) * 40);
      ctx.lineTo(x + 45, 168 + (i % 2) * 40);
      ctx.lineTo(x + 98, 210 + (i % 2) * 40);
      ctx.closePath();
      ctx.fill();
      // V2: narrow tower windows so the near towers read as buildings.
      ctx.fillStyle = '#8F6B3A';
      ctx.fillRect(x + 38, 250 + (i % 2) * 40, 12, 26);
      ctx.fillRect(x + 38, 300 + (i % 2) * 40, 12, 26);
      ctx.fillStyle = '#D9B87E';
    }
    // Distant arches.
    ctx.fillStyle = '#C9A86F';
    for (let i = 0; i < 5; i++) {
      const x = 200 + i * 230;
      ctx.beginPath();
      ctx.arc(x, 500, 34, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x - 34, 500, 68, 40);
      // V2: inner arch shadow for depth.
      ctx.fillStyle = '#A9854F';
      ctx.beginPath();
      ctx.arc(x, 500, 22, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x - 22, 500, 44, 40);
      ctx.fillStyle = '#C9A86F';
    }

    // Pillars flanking the arena.
    this.drawPillar(ctx, 30, 150);
    this.drawPillar(ctx, 1215, 150);

    // Shade cloths strung above the courtyard — kept below the HUD band
    // (health bars, timer and meter end around y=130) so they never cross it.
    this.drawCloth(ctx, 180, 168, 420, 34);
    this.drawCloth(ctx, 700, 152, 400, 30);

    // Floor: terracotta tiles across the whole width, with gaps where tiles fell.
    const tileW = ARENA.tileW;
    const tileH = ARENA.tileH;
    for (let x = 40; x < 1240; x += tileW) {
      const cx = x + tileW / 2;
      const fallenHere = (cx < this.left && cx >= ARENA.left) || (cx > this.right && cx <= ARENA.right);
      if (fallenHere) {
        // The hole: dark pit + rubble at the bottom.
        ctx.fillStyle = '#5A3220';
        ctx.fillRect(x, GROUND_Y, tileW - 4, 130);
        ctx.fillStyle = '#8F6B4A';
        ctx.beginPath();
        ctx.moveTo(x + 8, GROUND_Y + 128);
        ctx.lineTo(x + 22, GROUND_Y + 96);
        ctx.lineTo(x + 38, GROUND_Y + 128);
        ctx.closePath();
        ctx.fill();
        continue;
      }
      const shade = ((x / tileW) | 0) % 2 === 0 ? PALETTE.terracotta : '#C06A3E';
      ctx.fillStyle = shade;
      ctx.fillRect(x, GROUND_Y, tileW - 3, tileH);
      ctx.fillStyle = PALETTE.sandMid;
      ctx.fillRect(x, GROUND_Y + tileH, tileW - 3, 128 - tileH);
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(x, GROUND_Y + tileH, tileW - 3, 4);
      // V2: tile top highlight + a deterministic crack on some tiles, so
      // the floor reads as worn stone instead of flat stripes.
      ctx.fillStyle = 'rgba(255,240,200,0.25)';
      ctx.fillRect(x, GROUND_Y, tileW - 3, 3);
      const ti = (x / tileW) | 0;
      if (ti % 3 === 1) {
        ctx.strokeStyle = 'rgba(90,40,20,0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 14, GROUND_Y + 4);
        ctx.lineTo(x + 26, GROUND_Y + 14);
        ctx.lineTo(x + 20, GROUND_Y + 24);
        ctx.stroke();
      }
      if (ti % 5 === 2) {
        ctx.strokeStyle = 'rgba(90,40,20,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 44, GROUND_Y + 6);
        ctx.lineTo(x + 36, GROUND_Y + 16);
        ctx.lineTo(x + 46, GROUND_Y + 25);
        ctx.stroke();
      }
    }
    // V2: falling tiles tumbling through the air — terracotta slabs with a
    // dark edge, drawn from game state (stage.falling), never composited.
    for (const t of this.falling) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.rot);
      ctx.globalAlpha = Math.min(1, t.life / 30);
      ctx.fillStyle = '#8F4A2C';
      ctx.fillRect(-34, -15, 68, 30);
      ctx.fillStyle = PALETTE.terracotta;
      ctx.fillRect(-32, -13, 64, 26);
      ctx.fillStyle = 'rgba(255,240,200,0.3)';
      ctx.fillRect(-32, -13, 64, 4);
      ctx.strokeStyle = 'rgba(90,40,20,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.lineTo(2, 2);
      ctx.lineTo(-6, 11);
      ctx.stroke();
      ctx.restore();
      // Dust puff trailing the slab.
      ctx.fillStyle = 'rgba(200,155,98,0.5)';
      ctx.beginPath();
      ctx.arc(t.x - 18, t.y + 12, 7, 0, Math.PI * 2);
      ctx.arc(t.x + 10, t.y + 18, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // V2: ambient dust motes drifting over the courtyard (pure function of
    // now — no state, frozen-safe in shot mode).
    ctx.fillStyle = 'rgba(255,246,220,0.55)';
    for (let i = 0; i < 12; i++) {
      const mx = (i * 173 + Math.sin(now / 2400 + i * 1.7) * 26 + 1280) % 1280;
      const my = 300 + ((i * 97) % 300) + Math.sin(now / 1700 + i) * 12;
      ctx.beginPath();
      ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Arena edge markers — the live walls.
    ctx.fillStyle = PALETTE.koRed;
    ctx.fillRect(this.left - 5, GROUND_Y - 14, 6, 14);
    ctx.fillRect(this.right - 1, GROUND_Y - 14, 6, 14);

    // Hazard warning banner — V2: 40px with a dark outline (V1's 26px
    // nearly vanished at 300px).
    if (now < this.warnUntil) {
      ctx.save();
      ctx.globalAlpha = 0.85 + 0.15 * Math.sin(now / 90);
      ctx.font = 'bold 40px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(46,26,12,0.9)';
      ctx.strokeText('THE FLOOR CRUMBLES!', VIEW_W / 2, 150);
      ctx.fillStyle = '#7E1226';
      ctx.fillText('THE FLOOR CRUMBLES!', VIEW_W / 2, 150);
      ctx.restore();
    }
  }

  drawPillar(ctx, x, top) {
    ctx.fillStyle = PALETTE.pillarShadow;
    ctx.fillRect(x, top, 34, GROUND_Y - top);
    ctx.fillStyle = PALETTE.pillar;
    ctx.fillRect(x + 5, top, 24, GROUND_Y - top);
    ctx.fillStyle = PALETTE.pillarShadow;
    ctx.fillRect(x - 6, top - 14, 46, 18);
    ctx.fillRect(x - 6, GROUND_Y - 20, 46, 20);
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.fillRect(x + 5, top, 4, GROUND_Y - top);
  }

  drawCloth(ctx, x, y, w, sag) {
    ctx.fillStyle = PALETTE.shadeCloth;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y + sag, x + w, y);
    ctx.lineTo(x + w, y + 16);
    ctx.quadraticCurveTo(x + w / 2, y + sag + 16, x, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.shadeClothAlt;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.25, y + sag * 0.45);
    ctx.quadraticCurveTo(x + w / 2, y + sag + 8, x + w * 0.75, y + sag * 0.45);
    ctx.lineTo(x + w * 0.75, y + sag * 0.45 + 14);
    ctx.quadraticCurveTo(x + w / 2, y + sag + 20, x + w * 0.25, y + sag * 0.45 + 14);
    ctx.closePath();
    ctx.fill();
  }
}
