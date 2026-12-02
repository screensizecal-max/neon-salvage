// render.js — every pixel of Neon Salvage, drawn on one canvas: the neon
// debris field, the drone, orbs, mines, chasers, power-ups, particles and
// the HUD (score at the top, lives in a corner, wave number, and the
// game-over card with the final score). No DOM is needed to play.
import { FIELD, PALETTE, FONT, FONT_MONO, DRONE, PULSE, waveQuota } from './config.js';

export const W = FIELD.width;
export const H = FIELD.height;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowCircle(ctx, x, y, r, color, core) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, core);
  g.addColorStop(0.35, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackground(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PALETTE.bgTop);
  g.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Nebula blobs.
  ctx.save();
  ctx.globalAlpha = 0.16;
  glowCircle(ctx, 220, 180, 260, '#5b2eff', '#5b2eff');
  glowCircle(ctx, 1060, 560, 300, '#ff2e88', '#ff2e88');
  glowCircle(ctx, 900, 140, 200, '#00b3ff', '#00b3ff');
  ctx.restore();
  // Stars.
  for (const s of state.stars) {
    ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(s.tw));
    ctx.fillStyle = '#cfe6ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Faint grid.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 80) { ctx.moveTo(x, 76); ctx.lineTo(x, H); }
  for (let y = 76; y <= H; y += 80) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();
}

function drawDrone(ctx, state, t) {
  const d = state.drone;
  ctx.save();
  ctx.translate(d.x, d.y);
  if (state.invuln > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  // Thruster flame.
  if (d.thrust > 0) {
    const fl = 16 + Math.sin(t * 40) * 5 + d.thrust * 8;
    ctx.save();
    ctx.rotate(d.angle);
    const fg = ctx.createLinearGradient(-DRONE.radius, 0, -DRONE.radius - fl, 0);
    fg.addColorStop(0, '#ffe45e');
    fg.addColorStop(1, 'rgba(255, 77, 109, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-DRONE.radius + 2, -6);
    ctx.lineTo(-DRONE.radius - fl, 0);
    ctx.lineTo(-DRONE.radius + 2, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Shield ring.
  if (state.shield) {
    ctx.strokeStyle = 'rgba(77, 216, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, DRONE.radius + 10 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Hull: a swept salvage drone.
  ctx.rotate(d.angle);
  ctx.shadowColor = PALETTE.drone;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.drone;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.droneTrim;
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b0620';
  ctx.beginPath();
  ctx.arc(5, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOrb(ctx, o) {
  const pulse = 1 + Math.sin(o.pulse) * 0.12;
  const r = o.r * pulse;
  const color = o.kind === 'big' ? '#ffe45e' : PALETTE.orb;
  glowCircle(ctx, o.x, o.y, r * 2.4, color, PALETTE.orbCore);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b0620';
  ctx.font = `bold ${o.kind === 'big' ? 13 : 11}px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.kind === 'big' ? '★' : '◆', o.x, o.y + 0.5);
}

function drawMine(ctx, m, t) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.rot);
  glowCircle(ctx, 0, 0, m.r * 2.1, PALETTE.mine, 'rgba(255,77,109,0.55)');
  ctx.fillStyle = '#3d0a18';
  ctx.strokeStyle = PALETTE.mine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const spikes = 8;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? m.r + 6 : m.r - 3;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = Math.floor(t * 3) % 2 === 0 ? '#ff8ba0' : '#ff4d6d';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawChaser(ctx, c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.rot);
  ctx.shadowColor = PALETTE.chaser;
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.chaser;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(4, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, p) {
  const label = p.kind === 'shield' ? 'S' : p.kind === 'magnet' ? 'M' : '×2';
  const color = p.kind === 'shield' ? PALETTE.shield : p.kind === 'magnet' ? PALETTE.magnet : PALETTE.overdrive;
  const r = p.r * (1 + Math.sin(p.pulse) * 0.1);
  glowCircle(ctx, p.x, p.y, r * 2.2, color, '#ffffff');
  ctx.fillStyle = '#0b0620';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = `bold 13px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, p.x, p.y + 0.5);
}

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, W, 64);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(W, 64);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  // Score, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('SCORE', 20, 18);
  ctx.fillStyle = PALETTE.score;
  ctx.font = `bold 30px ${FONT_MONO}`;
  ctx.fillText(String(state.score).padStart(6, '0'), 20, 42);
  // Combo under the score.
  if (state.combo > 1) {
    ctx.fillStyle = '#39ff9c';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`COMBO ×${state.combo}`, 150, 42);
  }
  // Wave, top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('WAVE', W / 2, 18);
  ctx.fillStyle = PALETTE.wave;
  ctx.font = `bold 30px ${FONT_MONO}`;
  ctx.fillText(String(state.wave), W / 2, 42);
  // Lives, top-right corner, as drone icons.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('LIVES', W - 20, 18);
  for (let i = 0; i < 3; i++) {
    const x = W - 34 - i * 30;
    const y = 42;
    ctx.save();
    ctx.translate(x, y);
    if (i < state.lives) {
      ctx.fillStyle = PALETTE.drone;
      ctx.shadowColor = PALETTE.drone;
      ctx.shadowBlur = 8;
    } else {
      ctx.fillStyle = 'rgba(120,130,160,0.35)';
    }
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Best score, under the lives.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText(`BEST ${state.best}`, W - 20, 58);

  // Bottom-left: pulse charge.
  const pct = 1 - Math.max(0, state.pulseCooldown) / 3;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('PULSE  [SPACE / CLICK]', 20, H - 26);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 20, H - 18, 150, 8, 4);
  ctx.fill();
  ctx.fillStyle = pct >= 1 ? '#00e5ff' : '#5b8fd6';
  roundRect(ctx, 20, H - 18, 150 * pct, 8, 4);
  ctx.fill();
  // Bottom-centre: wave quota progress.
  const quota = waveQuota(state.wave);
  const qPct = Math.min(1, state.orbsCollected / quota);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText(`ORBS ${state.orbsCollected}/${quota} TO CLEAR WAVE ${state.wave}`, W / 2, H - 26);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, W / 2 - 75, H - 18, 150, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#39ff9c';
  roundRect(ctx, W / 2 - 75, H - 18, 150 * qPct, 8, 4);
  ctx.fill();
  // Bottom-right: active effects + hint.
  ctx.textAlign = 'right';
  const effects = [];
  if (state.shield) effects.push('SHIELD');
  if (state.time < state.magnetUntil) effects.push('MAGNET');
  if (state.time < state.overdriveUntil) effects.push('OVERDRIVE ×2');
  ctx.fillStyle = '#ffe45e';
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText(effects.join('  ·  ') || 'ARROWS / WASD move · P pause · M sound', W - 20, H - 22);
}

function drawFloaters(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = `bold 16px ${FONT}`;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawCard(ctx, lines, accent) {
  const w = 560;
  const h = 140 + lines.length * 34;
  const x = (W - w) / 2;
  const y = (H - h) / 2 - 20;
  ctx.fillStyle = 'rgba(8, 6, 26, 0.88)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
  return { x, y, w, h };
}

export function render(ctx, state, t) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state, t);

  // Pulse flash ring under everything else.
  if (state.pulseFlash > 0) {
    ctx.globalAlpha = state.pulseFlash * 1.4;
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(state.drone.x, state.drone.y, PULSE.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  for (const o of state.orbs) drawOrb(ctx, o);
  for (const p of state.powerups) drawPowerup(ctx, p);
  for (const m of state.mines) drawMine(ctx, m, t);
  for (const c of state.chasers) drawChaser(ctx, c);

  // Particles.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Expanding rings.
  for (const r of state.rings) {
    ctx.globalAlpha = Math.max(0, r.life * 2);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  if (state.screen !== 'over') drawDrone(ctx, state, t);
  drawFloaters(ctx, state);
  drawHud(ctx, state);

  // Wave banner.
  if (state.waveBanner > 0 && (state.screen === 'play' || state.screen === 'waveclear')) {
    ctx.globalAlpha = Math.min(1, state.waveBanner);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.wave;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, W / 2, 180);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(`Collect ${waveQuota(state.wave)} energy orbs to clear the wave`, W / 2, 216);
    ctx.globalAlpha = 1;
  }
  if (state.screen === 'waveclear') {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.score;
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillText('WAVE CLEAR!', W / 2, 300);
  }

  // Title screen.
  if (state.screen === 'title') {
    ctx.fillStyle = 'rgba(6, 4, 20, 0.55)';
    ctx.fillRect(0, 64, W, H - 64);
    const card = drawCard(ctx, ['', '', '', ''], '#00e5ff');
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.wave;
    ctx.font = `bold 58px ${FONT}`;
    ctx.fillText('NEON SALVAGE', W / 2, card.y + 74);
    ctx.fillStyle = PALETTE.score;
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText('Pilot the salvage drone · grab the orbs · dodge the mines', W / 2, card.y + 112);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('Arrows / WASD or mouse to fly  ·  SPACE or click for a pulse blast', W / 2, card.y + 146);
    ctx.fillText('Chain orbs for a combo up to ×8  ·  Grab S / M / ×2 power-ups  ·  3 lives', W / 2, card.y + 172);
    ctx.fillStyle = Math.floor(t * 2) % 2 === 0 ? '#ffffff' : '#9fb4d8';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('PRESS ENTER OR CLICK TO START', W / 2, card.y + 212);
    if (state.best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 15px ${FONT}`;
      ctx.fillText(`BEST SCORE  ${state.best}`, W / 2, card.y + 240);
    }
  }

  // Paused.
  if (state.screen === 'paused') {
    ctx.fillStyle = 'rgba(6, 4, 20, 0.6)';
    ctx.fillRect(0, 64, W, H - 64);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText('PAUSED', W / 2, H / 2 - 10);
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('Press P to keep flying', W / 2, H / 2 + 30);
  }

  // Game over — the final score, big and unmissable.
  if (state.screen === 'over') {
    ctx.fillStyle = 'rgba(10, 2, 10, 0.72)';
    ctx.fillRect(0, 64, W, H - 64);
    const card = drawCard(ctx, ['', '', '', ''], '#ff4d6d');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff4d6d';
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillText('GAME OVER', W / 2, card.y + 72);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('FINAL SCORE', W / 2, card.y + 108);
    ctx.fillStyle = PALETTE.score;
    ctx.font = `bold 52px ${FONT_MONO}`;
    ctx.fillText(String(state.score), W / 2, card.y + 158);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 17px ${FONT}`;
    ctx.fillText(
      `Wave ${state.wave}  ·  ${state.collectedTotal} orbs salvaged  ·  ${state.destroyedTotal} hazards zapped`,
      W / 2, card.y + 194,
    );
    if (state.newBest) {
      ctx.fillStyle = '#39ff9c';
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillText('★ NEW BEST SCORE ★', W / 2, card.y + 222);
    } else {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 15px ${FONT}`;
      ctx.fillText(`Best score  ${state.best}`, W / 2, card.y + 222);
    }
    ctx.fillStyle = Math.floor(t * 2) % 2 === 0 ? '#ffffff' : '#9fb4d8';
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillText('PRESS ENTER TO FLY AGAIN', W / 2, card.y + 252);
  }
  ctx.restore();
}
