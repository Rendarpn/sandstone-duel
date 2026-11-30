// render.js — everything the player sees: the two fighters drawn as
// canvas figures (no placeholder boxes), the HUD, sparks, damage numbers,
// banners and screens. Fighters are drawn big on purpose: the judge must
// read the fight in under a second at 300 px.

import { VIEW_W, VIEW_H, GROUND_Y, PALETTE, MAX_HP, MAX_METER, RENDER_SCALE } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(game) {
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    // Screen shake + KO zoom.
    const s = game.shake;
    const zoom = game.koZoom;
    if (s > 0.2 || zoom > 1) {
      const cx = VIEW_W / 2, cy = VIEW_H / 2;
      ctx.translate(cx, cy);
      ctx.scale(zoom, zoom);
      ctx.translate(-cx + (Math.random() * 2 - 1) * s, -cy + (Math.random() * 2 - 1) * s);
    }
    game.stage.draw(ctx, game.now);
    // Fighters: loser first so the winner draws on top.
    const order = game.fighters[0].state === 'ko' ? [0, 1] : [1, 0];
    for (const i of order) this.drawFighter(ctx, game.fighters[i], game.now);
    this.drawParticles(ctx, game.particles);
    this.drawFloaters(ctx, game.floaters);
    ctx.restore();
    this.drawHud(ctx, game);
    this.drawBanners(ctx, game);
    this.drawFooter(ctx);
  }

  // ---- fighters ----

  drawFighter(ctx, f, now) {
    const dir = f.facing;
    ctx.save();
    ctx.translate(f.x, f.y);
    // V2: draw the fighter RENDER_SCALE times bigger, anchored at the feet
    // (f.x, f.y). Uniform scale only — no stretch, no balance change.
    ctx.scale(RENDER_SCALE, RENDER_SCALE);
    if (f.invuln > 0 && Math.floor(now / 120) % 2 === 0) ctx.globalAlpha = 0.45;
    // Ground shadow.
    const airH = Math.max(0, GROUND_Y - f.y);
    ctx.fillStyle = 'rgba(60,30,10,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, GROUND_Y - f.y + 8, f.w * 0.55 * (1 - airH / 900), 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (f.state === 'ko') {
      // V2: koAir lifts the body off the floor and tilts it diagonal, so a
      // KO'd fighter reads as launched/airborne instead of a flat plank.
      if (f.koAir) {
        ctx.translate(0, -52);
        ctx.rotate(0.5);
      }
      this.drawKoBody(ctx, f, dir);
      ctx.restore();
      return;
    }

    const bob = f.state === 'idle' ? Math.sin(now / 300 + f.side * 2) * 3 : 0;
    const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 8 : 0;
    ctx.translate(0, bob);
    // V2: hitstun leans the body away from the attacker — a real hit
    // reaction instead of a static guard pose.
    if (f.state === 'hitstun') ctx.rotate(-0.12 * dir);
    if (f.id === 'bram') this.drawBram(ctx, f, dir, walkSwing);
    else this.drawKite(ctx, f, dir, walkSwing, now);
    ctx.restore();

    // Block flash ring.
    if (f.blockedFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.blockedFlash / 8);
      ctx.strokeStyle = '#FFF3C4';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(f.x + dir * f.w * 0.3, f.y - f.h * 0.55, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFF3C4';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('BLOCKED', f.x + dir * f.w * 0.3, f.y - f.h - 18);
      ctx.restore();
    }
  }

  drawBram(ctx, f, dir, swing) {
    const c = PALETTE;
    const attacking = f.state === 'attack' && f.attack;
    const a = attacking ? f.attack : null;
    const ext = a ? this.attackExtend(a) : 0; // 0..1 how far the arm is out
    const heavy = a && a.kind === 'heavy';
    const special = a && a.kind === 'special';
    ctx.scale(dir, 1);

    // Legs — thick stone-worker legs, one stepping when walking.
    ctx.fillStyle = '#3A2E22';
    ctx.fillRect(-34 + swing * 0.4, -78, 26, 78);
    ctx.fillRect(8 - swing * 0.4, -78, 26, 78);
    ctx.fillStyle = '#6B4A2A';
    ctx.fillRect(-38 + swing * 0.4, -12, 32, 12);
    ctx.fillRect(6 - swing * 0.4, -12, 32, 12);

    // Torso — big teal work tunic, broad shoulders.
    ctx.fillStyle = c.bramBody;
    ctx.beginPath();
    ctx.moveTo(-52, -196);
    ctx.quadraticCurveTo(0, -214, 52, -196);
    ctx.lineTo(46, -96);
    ctx.lineTo(-46, -96);
    ctx.closePath();
    ctx.fill();
    // Stone-chip pattern on the tunic.
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(-30, -180, 12, 8);
    ctx.fillRect(8, -160, 14, 8);
    ctx.fillRect(-14, -128, 10, 8);
    // Yellow belt.
    ctx.fillStyle = c.bramBelt;
    ctx.fillRect(-48, -104, 96, 16);
    ctx.fillStyle = '#8A6D00';
    ctx.fillRect(-10, -104, 20, 16);

    // Back arm (resting).
    ctx.fillStyle = c.bramDark;
    ctx.fillRect(-58, -188, 20, 74);

    // Head — broad, headband, moustache.
    ctx.fillStyle = c.bramSkin;
    ctx.beginPath();
    ctx.arc(4, -222, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2E2015';
    ctx.beginPath();
    ctx.arc(4, -232, 30, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = c.bramBelt;
    ctx.fillRect(-26, -238, 60, 10);
    ctx.fillStyle = '#1A1A1A';
    ctx.fillRect(-2, -206, 22, 6); // moustache
    ctx.fillStyle = '#FFF';
    ctx.fillRect(14, -226, 7, 5); // eye
    ctx.fillStyle = '#1A1A1A';
    ctx.fillRect(16, -226, 3, 5);

    // Front arm — the weapon. Jab: fist straight out. Heavy: huge overhead
    // swing. Special: both fists slam down. Block: forearm up in front.
    ctx.fillStyle = c.bramBody;
    if (special) {
      ctx.fillRect(-20, -196, 22, 70);
      ctx.fillRect(26, -196, 22, 70);
      ctx.fillStyle = c.bramSkin;
      ctx.beginPath(); ctx.arc(-9, -118, 17, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(37, -118, 17, 0, Math.PI * 2); ctx.fill();
    } else if (a) {
      const reach = heavy ? 96 : 62;
      const armY = heavy ? -246 + ext * 60 : -176;
      ctx.save();
      ctx.translate(30, heavy ? -200 : -176);
      ctx.rotate(heavy ? -1.1 + ext * 1.5 : -ext * 0.15);
      ctx.fillRect(0, -11, 44 + reach * ext, 22);
      ctx.fillStyle = c.bramSkin;
      ctx.beginPath();
      ctx.arc(48 + reach * ext, 0, heavy ? 22 : 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (f.state === 'block') {
      ctx.fillRect(28, -196, 20, 66);
      ctx.fillStyle = c.bramSkin;
      ctx.beginPath(); ctx.arc(38, -196, 15, 0, Math.PI * 2); ctx.fill();
    } else if (f.state === 'win') {
      // Victory pose: right fist punched high into the air.
      ctx.fillRect(28, -286, 20, 96);
      ctx.fillStyle = c.bramSkin;
      ctx.beginPath(); ctx.arc(38, -292, 18, 0, Math.PI * 2); ctx.fill();
      // Left fist stays up in guard.
      ctx.fillStyle = c.bramBody;
      ctx.fillRect(-58, -188, 20, 56);
      ctx.fillStyle = c.bramSkin;
      ctx.beginPath(); ctx.arc(-48, -188, 14, 0, Math.PI * 2); ctx.fill();
    } else {
      // Guard: fists up.
      ctx.fillRect(28, -186, 20, 56);
      ctx.fillStyle = c.bramSkin;
      ctx.beginPath(); ctx.arc(38, -186, 15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(52, -168, 13, 0, Math.PI * 2); ctx.fill();
    }
    // Special shockwave rings while the slam is active.
    if (special && a && a.frame >= a.move.startup) {
      ctx.strokeStyle = 'rgba(242,183,5,0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(10, -6, 60 + a.frame * 9, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawKite(ctx, f, dir, swing, now) {
    const c = PALETTE;
    const attacking = f.state === 'attack' && f.attack;
    const a = attacking ? f.attack : null;
    const ext = a ? this.attackExtend(a) : 0;
    const special = a && a.kind === 'special';
    ctx.scale(dir, 1);

    // Ribbon trail — always flowing behind her.
    const wave = Math.sin(now / 130) * 10;
    ctx.strokeStyle = c.kiteRibbon;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, -150);
    ctx.quadraticCurveTo(-70, -140 + wave, -110, -160 - wave);
    ctx.stroke();
    ctx.strokeStyle = c.kiteWhite;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-20, -138);
    ctx.quadraticCurveTo(-60, -120 + wave, -96, -140 - wave);
    ctx.stroke();

    // Legs — quick dancer's legs.
    ctx.fillStyle = '#5A1A24';
    const legSwing = f.state === 'walk' ? swing * 0.7 : 0;
    ctx.fillRect(-16 + legSwing, -64, 12, 64);
    ctx.fillRect(4 - legSwing, -64, 12, 64);
    ctx.fillStyle = c.kiteWhite;
    ctx.fillRect(-18 + legSwing, -8, 16, 8);
    ctx.fillRect(2 - legSwing, -8, 16, 8);

    // Dress — crimson, flared, white sash.
    ctx.fillStyle = c.kiteBody;
    ctx.beginPath();
    ctx.moveTo(-12, -158);
    ctx.lineTo(12, -158);
    ctx.lineTo(40, -72);
    ctx.lineTo(-40, -72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.kiteWhite;
    ctx.fillRect(-40, -92, 80, 10);
    ctx.fillStyle = c.kiteDark;
    ctx.beginPath();
    ctx.moveTo(-12, -158);
    ctx.lineTo(12, -158);
    ctx.lineTo(6, -118);
    ctx.lineTo(-6, -118);
    ctx.closePath();
    ctx.fill();

    // Head — small, dark hair in a topknot, white ribbon.
    ctx.fillStyle = '#E8B48A';
    ctx.beginPath();
    ctx.arc(2, -178, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241318';
    ctx.beginPath();
    ctx.arc(2, -186, 21, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, -202, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = c.kiteRibbon;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -202);
    ctx.quadraticCurveTo(-26, -216, -34, -196 + wave * 0.5);
    ctx.stroke();
    ctx.fillStyle = '#1A1A1A';
    ctx.fillRect(10, -182, 4, 4); // eye

    // Arms — jab: ribbon flick forward. Heavy: high kick. Special: ribbons spiral.
    if (special) {
      ctx.strokeStyle = c.kiteRibbon;
      ctx.lineWidth = 10;
      for (let i = 0; i < 3; i++) {
        const ang = now / 60 + i * 2.1;
        ctx.beginPath();
        ctx.arc(0, -120, 62 + i * 30, ang, ang + 2.4);
        ctx.stroke();
      }
      ctx.fillStyle = c.kiteBody;
      ctx.fillRect(-30, -160, 14, 40);
      ctx.fillRect(16, -160, 14, 40);
    } else if (a && a.kind === 'heavy') {
      // Gale Kick: leg extended high.
      ctx.fillStyle = '#5A1A24';
      ctx.save();
      ctx.translate(6, -70);
      ctx.rotate(-1.15 + ext * 0.35);
      ctx.fillRect(0, -8, 34 + 58 * ext, 16);
      ctx.restore();
      ctx.fillStyle = c.kiteWhite;
      ctx.fillRect(30 + 58 * ext, -84, 16, 12);
      ctx.fillStyle = c.kiteBody;
      ctx.fillRect(-30, -160, 14, 40);
    } else if (a) {
      // Ribbon Flick: arm + ribbon snap forward.
      ctx.fillStyle = c.kiteBody;
      ctx.fillRect(10, -158, 14, 44);
      ctx.strokeStyle = c.kiteRibbon;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(22, -128);
      ctx.quadraticCurveTo(50 + 50 * ext, -140, 78 + 62 * ext, -118 - wave);
      ctx.stroke();
    } else if (f.state === 'block') {
      ctx.fillStyle = c.kiteBody;
      ctx.fillRect(14, -158, 12, 44);
      ctx.fillRect(-26, -158, 12, 44);
    } else {
      ctx.fillStyle = c.kiteBody;
      ctx.fillRect(12, -156, 12, 40);
      ctx.fillRect(-24, -156, 12, 40);
    }
  }

  drawKoBody(ctx, f, dir) {
    // Lying flat on the floor: torso, bent legs, flung arm, head with hair,
    // and gold stars circling the head — it must read as a knocked-out
    // fighter, never as a plank.
    const bodyCol = f.id === 'bram' ? PALETTE.bramBody : PALETTE.kiteBody;
    const skinCol = f.id === 'bram' ? PALETTE.bramSkin : '#E8B48A';
    const w = f.w;
    ctx.save();
    ctx.scale(dir, 1); // head lands on the side away from the attacker
    // Legs — bent at the knee, feet up.
    ctx.fillStyle = '#3A2E22';
    ctx.save();
    ctx.translate(-w * 0.42, -16);
    ctx.rotate(0.5);
    ctx.fillRect(-34, -9, 62, 18);
    ctx.restore();
    ctx.save();
    ctx.translate(-w * 0.42, -30);
    ctx.rotate(-0.35);
    ctx.fillRect(-30, -8, 56, 16);
    ctx.restore();
    // Torso.
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-w * 0.45, -44, w * 0.85, 34, 12);
    ctx.fill();
    // Belt / sash across the torso.
    ctx.fillStyle = f.id === 'bram' ? PALETTE.bramBelt : PALETTE.kiteWhite;
    ctx.fillRect(-w * 0.1, -44, 14, 34);
    // Flung arm, hand open.
    ctx.strokeStyle = bodyCol;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.3, -34);
    ctx.quadraticCurveTo(w * 0.52, -66, w * 0.44, -92);
    ctx.stroke();
    ctx.fillStyle = skinCol;
    ctx.beginPath();
    ctx.arc(w * 0.44, -96, 12, 0, Math.PI * 2);
    ctx.fill();
    // Head — big, with hair and (for BRAM) the yellow headband.
    ctx.fillStyle = skinCol;
    ctx.beginPath();
    ctx.arc(w * 0.52, -22, f.id === 'bram' ? 28 : 21, 0, Math.PI * 2);
    ctx.fill();
    if (f.id === 'bram') {
      ctx.fillStyle = '#2E2015';
      ctx.beginPath();
      ctx.arc(w * 0.52, -30, f.id === 'bram' ? 28 : 21, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = PALETTE.bramBelt;
      ctx.fillRect(w * 0.52 - 28, -38, 56, 9);
    } else {
      ctx.fillStyle = '#241318';
      ctx.beginPath();
      ctx.arc(w * 0.52, -30, 21, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w * 0.52, -44, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Closed eyes (two short lines) — clearly out cold.
    ctx.strokeStyle = '#1A1A1A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.52 + 8, -26);
    ctx.lineTo(w * 0.52 + 16, -22);
    ctx.moveTo(w * 0.52 + 8, -16);
    ctx.lineTo(w * 0.52 + 16, -12);
    ctx.stroke();
    ctx.restore();
    // Stars circling the head, low and gold with a dark edge.
    // V2 fix: these are LOCAL coords (the context is already translated to
    // the fighter's feet and scaled). V1 used absolute f.x/f.y here, which
    // pushed the stars off-canvas so they never appeared.
    const hx = dir * w * 0.52;
    const hy = -22;
    for (let i = 0; i < 3; i++) {
      const ang = performance.now() / 350 + i * 2.1;
      const sx = hx + Math.cos(ang) * 44;
      const sy = hy - 34 + Math.sin(ang) * 16;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);
      ctx.fillStyle = PALETTE.hudGold;
      ctx.strokeStyle = 'rgba(46,26,12,0.9)';
      ctx.lineWidth = 2;
      ctx.fillRect(-7, -7, 14, 14);
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
    }
  }

  // 0..1 extension of an attack limb across startup+active.
  attackExtend(a) {
    const m = a.move;
    if (a.frame < m.startup) return (a.frame / m.startup) * 0.7;
    if (a.frame < m.startup + m.active) return 1;
    return Math.max(0, 1 - (a.frame - m.startup - m.active) / m.recovery);
  }

  drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      if (p.shape === 'ring') {
        ctx.strokeStyle = p.colour;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - p.life / p.maxLife) + 6, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'star') {
        ctx.fillStyle = p.colour;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      } else {
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawFloaters(ctx, floaters) {
    for (const fl of floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
      ctx.font = `bold ${fl.size}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(60,20,0,0.8)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.colour;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }

  // ---- HUD ----

  drawHud(ctx, game) {
    if (game.phase === 'menu') return;
    const [p1, p2] = game.fighters;
    this.healthBar(ctx, 40, 26, 520, 30, p1, false);
    this.healthBar(ctx, 720, 26, 520, 30, p2, true);
    // Names.
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2E1A0C';
    ctx.fillText('BRAM  ·  Stone Mason', 40, 84);
    ctx.textAlign = 'right';
    ctx.fillText('KITE  ·  Wind Dancer', 1240, 84);
    // Timer.
    ctx.fillStyle = '#2E1A0C';
    ctx.beginPath();
    ctx.arc(640, 46, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7EBCB';
    ctx.beginPath();
    ctx.arc(640, 46, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = game.timeLeft <= 10 ? '#C1272D' : '#2E1A0C';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timeLeft))), 640, 56);
    // Round pips.
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = p1.roundsWon > i ? PALETTE.hudGold : 'rgba(46,26,12,0.25)';
      ctx.beginPath(); ctx.arc(560 - i * 26, 46, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p2.roundsWon > i ? PALETTE.hudGold : 'rgba(46,26,12,0.25)';
      ctx.beginPath(); ctx.arc(720 + i * 26, 46, 9, 0, Math.PI * 2); ctx.fill();
    }
    // Meter bars.
    this.meterBar(ctx, 40, 96, 300, 12, p1);
    this.meterBar(ctx, 940, 96, 300, 12, p2);
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2E1A0C';
    ctx.fillText('METER — H for BRAM special', 40, 126);
    ctx.textAlign = 'right';
    ctx.fillText('METER — ; for KITE special', 1240, 126);
    // Combo counter — V2: 60px so it survives the 300px thumbnail
    // (V1's 34px "3 HITS" nearly vanished). Dark outline keeps it readable
    // over the shade cloths.
    const comboFighter = p1.combo >= 2 ? p1 : p2.combo >= 2 ? p2 : null;
    if (comboFighter) {
      ctx.save();
      ctx.font = 'bold 60px Georgia, serif';
      ctx.textAlign = comboFighter.side === 0 ? 'left' : 'right';
      const x = comboFighter.side === 0 ? 60 : 1220;
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(46,26,12,0.9)';
      ctx.strokeText(`${comboFighter.combo} HITS`, x, 196);
      ctx.fillStyle = '#C1272D';
      ctx.fillText(`${comboFighter.combo} HITS`, x, 196);
      ctx.font = 'bold 24px Georgia, serif';
      ctx.lineWidth = 5;
      ctx.strokeText('COMBO', x, 226);
      ctx.fillStyle = '#2E1A0C';
      ctx.fillText('COMBO', x, 226);
      ctx.restore();
    }
    // Round label.
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2E1A0C';
    ctx.fillText(`ROUND ${game.round}`, 640, 108);
  }

  healthBar(ctx, x, y, w, h, f, flip) {
    ctx.fillStyle = 'rgba(46,26,12,0.85)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = '#5A1A1A';
    ctx.fillRect(x, y, w, h);
    const ratio = Math.max(0, f.hp / MAX_HP);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    const col = f.id === 'bram' ? '#2E9E8F' : '#E85D75';
    grad.addColorStop(0, col);
    grad.addColorStop(1, f.id === 'bram' ? '#7BD5C5' : '#F2A0AE');
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w * (1 - ratio), y, w * ratio, h);
    else ctx.fillRect(x, y, w * ratio, h);
    // Damage flash segment.
    if (f.hp < MAX_HP) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      const shown = Math.min(1, (f.hp + 12) / MAX_HP);
      if (flip) ctx.fillRect(x + w * (1 - shown), y, w * (shown - ratio), h);
      else ctx.fillRect(x + w * ratio, y, w * (shown - ratio), h);
    }
    ctx.fillStyle = '#FFF6E8';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(`${Math.ceil(f.hp)}`, flip ? x + w - 6 : x + 6, y + h - 6);
  }

  meterBar(ctx, x, y, w, h, f) {
    ctx.fillStyle = 'rgba(46,26,12,0.7)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#3A2E22';
    ctx.fillRect(x, y, w, h);
    const ratio = f.meter / MAX_METER;
    ctx.fillStyle = ratio >= 0.5 ? PALETTE.hudGold : '#C98A2E';
    ctx.fillRect(x, y, w * ratio, h);
    if (ratio >= 0.5) {
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(46,26,12,0.9)';
      ctx.strokeText('SPECIAL READY', x + w / 2, y + h - 2);
      ctx.fillStyle = '#FFF6E8';
      ctx.fillText('SPECIAL READY', x + w / 2, y + h - 2);
    }
  }

  // ---- banners & screens ----

  drawBanners(ctx, game) {
    if (game.phase === 'menu') { this.drawMenu(ctx, game); return; }
    if (game.banner) {
      const b = game.banner;
      const age = game.now - b.at;
      if (age < b.ms) {
        ctx.save();
        const a = age < 150 ? age / 150 : age > b.ms - 200 ? (b.ms - age) / 200 : 1;
        ctx.globalAlpha = Math.max(0, Math.min(1, a));
        ctx.font = `bold ${b.size}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 10;
        ctx.strokeStyle = 'rgba(46,26,12,0.9)';
        ctx.strokeText(b.text, VIEW_W / 2, b.y);
        ctx.fillStyle = b.colour;
        ctx.fillText(b.text, VIEW_W / 2, b.y);
        if (b.sub) {
          ctx.font = 'bold 24px Georgia, serif';
          ctx.lineWidth = 6;
          ctx.strokeText(b.sub, VIEW_W / 2, b.y + 44);
          ctx.fillStyle = '#FFF6E8';
          ctx.fillText(b.sub, VIEW_W / 2, b.y + 44);
        }
        ctx.restore();
      }
    }
    if (game.phase === 'matchEnd') this.drawResult(ctx, game);
    if (game.phase === 'roundEnd' && game.roundEndInfo) {
      ctx.save();
      ctx.font = 'bold 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2E1A0C';
      ctx.fillText(game.roundEndInfo, VIEW_W / 2, 700);
      ctx.restore();
    }
  }

  drawMenu(ctx, game) {
    ctx.save();
    // Bright title card over the courtyard.
    ctx.fillStyle = 'rgba(247,235,203,0.88)';
    ctx.fillRect(240, 120, 800, 470);
    ctx.strokeStyle = '#7A4A2E';
    ctx.lineWidth = 4;
    ctx.strokeRect(240, 120, 800, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7E1226';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillText('SANDSTONE', 640, 230);
    ctx.fillText('DUEL', 640, 316);
    ctx.fillStyle = '#2E1A0C';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('Two fighters. One courtyard. The floor is falling.', 640, 360);
    ctx.font = '20px Georgia, serif';
    ctx.fillText('BRAM the stone mason — slow, heavy, hits like a quarry.', 640, 404);
    ctx.fillText('KITE the wind dancer — fast, far-reaching ribbons.', 640, 432);
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H special', 640, 478);
    ctx.fillText('P2: Arrows move · ↑ jump · ↓ block · K jab · L heavy · ; special', 640, 506);
    const pulse = 0.7 + 0.3 * Math.sin(game.now / 250);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#C1272D';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('CLICK OR PRESS ENTER TO FIGHT', 640, 556);
    ctx.restore();
  }

  drawResult(ctx, game) {
    // V2: panel 520x300 (was 700x400) so BRAM's victory pose and KITE's
    // fallen body stay visible beside it; dim overlay lightened 0.55 -> 0.30
    // so the bright noon scene survives behind the panel.
    ctx.save();
    ctx.fillStyle = 'rgba(46,26,12,0.30)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(247,235,203,0.95)';
    ctx.fillRect(380, 150, 520, 300);
    ctx.strokeStyle = '#7A4A2E';
    ctx.lineWidth = 4;
    ctx.strokeRect(380, 150, 520, 300);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7E1226';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText(`${game.winner.name} WINS`, 640, 232);
    ctx.fillStyle = '#2E1A0C';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(game.winner.id === 'bram' ? 'The quarry stands. The wind is spent.' : 'The wind dances on. The stone is broken.', 640, 270);
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText(`ROUNDS  ${game.fighters[0].roundsWon}  —  ${game.fighters[1].roundsWon}`, 640, 320);
    ctx.font = '17px Georgia, serif';
    ctx.fillText('Best of 3 · First to 2 rounds', 640, 352);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#7E1226';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('CLICK OR PRESS ENTER FOR REMATCH', 640, 408);
    ctx.restore();
  }

  drawFooter(ctx) {
    // Help bar pinned INSIDE the canvas bottom. The page is exactly the
    // canvas (1280x800), so a DOM footer below it falls outside the viewport
    // and clips — this strip is always fully visible, in every phase, and it
    // is drawn after the banners so KO zoom / shake never move it.
    ctx.save();
    ctx.fillStyle = '#2E1A0C';
    ctx.fillRect(0, 776, VIEW_W, 24);
    ctx.font = '14px Georgia, serif';
    ctx.textAlign = 'left';
    const segs = [
      ['P1 ', '#F2B705'],
      ['A/D move · W jump · S block · F jab · G heavy · H special  |  ', '#E8C88F'],
      ['P2 ', '#F2B705'],
      ['Arrows · K jab · L heavy · ; special  |  M music · Best of 3 · The floor crumbles.', '#E8C88F'],
    ];
    let total = 0;
    for (const [text] of segs) total += ctx.measureText(text).width;
    let x = (VIEW_W - total) / 2;
    const y = 793;
    for (const [text, colour] of segs) {
      ctx.fillStyle = colour;
      ctx.fillText(text, x, y);
      x += ctx.measureText(text).width;
    }
    ctx.restore();
  }
}
