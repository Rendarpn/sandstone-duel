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
    this.nextHazardAt = 15000;
    this.warnUntil = 0;
    this.shake = 0;
  }

  reset() {
    this.left = ARENA.left;
    this.right = ARENA.right;
    this.fallen = [];
    this.nextHazardAt = 15000;
    this.warnUntil = 0;
  }

  update(now, matchTimeMs) {
    if (matchTimeMs >= this.nextHazardAt) {
      const side = this.fallen.length % 2 === 0 ? 'left' : 'right';
      const cx = (this.left + this.right) / 2;
      if (this.right - this.left > ARENA.minHalfWidth * 2) {
        this.fallen.push({ side, t: now });
        if (side === 'left') this.left += ARENA.tileW;
        else this.right -= ARENA.tileW;
        this.warnUntil = now + 2500;
      }
      this.nextHazardAt += ARENA.hazardEveryMs;
    }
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
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1095, 200, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,183,5,0.5)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(1095, 200, 52, 0, Math.PI * 2);
    ctx.stroke();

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
    }
    // Distant arches.
    ctx.fillStyle = '#C9A86F';
    for (let i = 0; i < 5; i++) {
      const x = 200 + i * 230;
      ctx.beginPath();
      ctx.arc(x, 500, 34, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x - 34, 500, 68, 40);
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
    }
    // Arena edge markers — the live walls.
    ctx.fillStyle = PALETTE.koRed;
    ctx.fillRect(this.left - 5, GROUND_Y - 14, 6, 14);
    ctx.fillRect(this.right - 1, GROUND_Y - 14, 6, 14);

    // Hazard warning banner.
    if (now < this.warnUntil) {
      ctx.save();
      ctx.globalAlpha = 0.85 + 0.15 * Math.sin(now / 90);
      ctx.fillStyle = '#7E1226';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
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
