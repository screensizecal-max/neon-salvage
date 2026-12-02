// world.js — the Neon Salvage simulation: the drone, drifting orbs, mines,
// chaser drones, power-ups, waves and the pulse blast. Fixed-step, seeded,
// and free of any DOM or audio calls; it returns event names for main.js
// to turn into sounds.
import {
  FIELD, STEP, DRONE, PULSE, ORB, MINE, CHASER, POWERUP, LIVES,
  waveQuota, waveBonus,
} from './config.js';
import { mulberry32, range, pick } from './rng.js';
import { newState, saveBest } from './state.js';

export const EVENT_COLLECT = 'collect';
export const EVENT_HIT = 'hit';
export const EVENT_PULSE = 'pulse';
export const EVENT_WAVE = 'wave';
export const EVENT_OVER = 'over';
export const EVENT_POWERUP = 'powerup';
export const EVENT_SHIELD = 'shield';

function dist2(ax, ay, bx, by) { const dx = ax - bx; const dy = ay - by; return dx * dx + dy * dy; }

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const state = newState(seed);

  // Starfield, fixed per seed so the backdrop is stable.
  for (let i = 0; i < 110; i++) {
    state.stars.push({
      x: rng() * FIELD.width, y: rng() * FIELD.height,
      r: 0.6 + rng() * 1.7, tw: rng() * Math.PI * 2, sp: 0.4 + rng() * 1.6,
    });
  }

  function spawnOrb(farFromDrone) {
    let x, y, tries = 0;
    do {
      x = range(rng, 50, FIELD.width - 50);
      y = range(rng, 90, FIELD.height - 60);
      tries++;
    } while (farFromDrone && tries < 12 && dist2(x, y, state.drone.x, state.drone.y) < 150 * 150);
    state.orbs.push({
      x, y, vx: range(rng, -18, 18), vy: range(rng, -14, 14),
      r: ORB.radius, pulse: rng() * Math.PI * 2, kind: rng() < 0.14 ? 'big' : 'orb',
    });
  }
  function spawnMine() {
    state.mines.push({
      x: range(rng, 40, FIELD.width - 40), y: -24,
      vx: range(rng, -14, 14), vy: MINE.baseSpeed + MINE.speedPerWave * (state.wave - 1) + range(rng, 0, 30),
      r: MINE.radius, rot: rng() * Math.PI * 2, spin: range(rng, -1.4, 1.4),
      sway: range(rng, 0, Math.PI * 2),
    });
  }
  function spawnChaser() {
    const edge = Math.floor(rng() * 4);
    const x = edge === 0 ? 30 : edge === 1 ? FIELD.width - 30 : range(rng, 60, FIELD.width - 60);
    const y = edge === 2 ? 90 : edge === 3 ? FIELD.height - 30 : range(rng, 90, FIELD.height - 60);
    state.chasers.push({
      x, y, vx: 0, vy: 0,
      r: CHASER.radius, rot: 0, wob: rng() * Math.PI * 2,
    });
  }
  function spawnPowerup() {
    state.powerups.push({
      x: range(rng, 70, FIELD.width - 70), y: range(rng, 110, FIELD.height - 70),
      vx: range(rng, -10, 10), vy: range(rng, -8, 8),
      r: POWERUP.radius, kind: pick(rng, POWERUP.kinds), pulse: 0,
    });
  }
  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const s = range(rng, speed * 0.3, speed);
      state.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: range(rng, 0.35, 0.8), max: 0.8, r: range(rng, 1.5, 3.5), color,
      });
    }
  }
  function floater(x, y, text, color) {
    state.floaters.push({ x, y, text, life: 1.1, color });
  }

  function startWave(n) {
    state.wave = n;
    state.orbsCollected = 0;
    state.orbs = [];
    state.mines = [];
    state.chasers = [];
    state.powerups = [];
    const orbs = Math.min(6 + n, 12);
    for (let i = 0; i < orbs; i++) spawnOrb(true);
    for (let i = 0; i < Math.min(2 + n, 7); i++) spawnMine();
    if (n >= 2) spawnChaser();
    state.waveBanner = 2.2;
    state.spawn.orb = 1.1;
    state.spawn.mine = Math.max(2.4 - n * 0.22, 0.9);
    state.spawn.chaser = n >= 2 ? 5.5 : 999;
    state.spawn.powerup = 11;
  }

  function reset() {
    const fresh = newState(state.seed);
    fresh.stars = state.stars;
    fresh.best = state.best;
    Object.keys(fresh).forEach((k) => { state[k] = fresh[k]; });
    state.screen = 'title';
    startWave(1);
  }

  function gameOver() {
    state.screen = 'over';
    state.waveClearTimer = 0;
    if (state.score > state.best) {
      state.best = state.score;
      state.newBest = true;
      saveBest(state.best);
    }
  }

  function damage(hazard) {
    if (state.invuln > 0 || state.screen !== 'play') return [];
    if (state.shield) {
      state.shield = false;
      burst(hazard.x, hazard.y, '#4dd8ff', 18, 200);
      floater(hazard.x, hazard.y - 20, 'SHIELD DOWN', '#4dd8ff');
      state.shake = 6;
      return [EVENT_SHIELD];
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.invuln = DRONE.invulnerable;
    state.shake = 14;
    burst(state.drone.x, state.drone.y, '#ff4d6d', 34, 320);
    burst(state.drone.x, state.drone.y, '#ffe45e', 16, 180);
    state.rings.push({ x: state.drone.x, y: state.drone.y, r: 10, max: 130, life: 0.5, color: '#ff4d6d' });
    if (state.lives <= 0) {
      gameOver();
      return [EVENT_HIT, EVENT_OVER];
    }
    return [EVENT_HIT];
  }

  function pulse() {
    if (state.screen !== 'play' || state.pulseCooldown > 0) return [];
    state.pulseCooldown = PULSE.cooldown;
    state.pulseFlash = 0.35;
    state.rings.push({ x: state.drone.x, y: state.drone.y, r: 20, max: PULSE.radius, life: 0.45, color: '#00e5ff' });
    let kills = 0;
    const zap = (list) => {
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i];
        if (dist2(e.x, e.y, state.drone.x, state.drone.y) < (PULSE.radius + e.r) * (PULSE.radius + e.r)) {
          burst(e.x, e.y, '#00e5ff', 12, 220);
          list.splice(i, 1);
          kills++;
        }
      }
    };
    zap(state.mines);
    zap(state.chasers);
    if (kills > 0) {
      const pts = kills * PULSE.destroyPoints;
      state.score += pts;
      state.destroyedTotal += kills;
      floater(state.drone.x, state.drone.y - 34, `PULSE +${pts}`, '#00e5ff');
    }
    return [EVENT_PULSE];
  }

  function step(dt, input) {
    const events = [];
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    if (state.pulseFlash > 0) state.pulseFlash -= dt;
    if (state.waveBanner > 0) state.waveBanner -= dt;
    for (const s of state.stars) s.tw += dt * s.sp;

    // Particles, rings and floaters always animate.
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98; p.vy *= 0.98; p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.rings.length - 1; i >= 0; i--) {
      const r = state.rings[i];
      r.r += (r.max - r.r) * dt * 9; r.life -= dt;
      if (r.life <= 0) state.rings.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i--) {
      const f = state.floaters[i];
      f.y -= 34 * dt; f.life -= dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }

    if (state.screen === 'title') {
      // Ambient drift behind the title card.
      for (const o of state.orbs) {
        o.x += o.vx * dt; o.y += o.vy * dt; o.pulse += dt * 2;
        if (o.x < 30 || o.x > FIELD.width - 30) o.vx *= -1;
        if (o.y < 90 || o.y > FIELD.height - 30) o.vy *= -1;
      }
      for (const m of state.mines) {
        m.y += m.vy * 0.4 * dt; m.rot += m.spin * dt;
        if (m.y > FIELD.height + 30) { m.y = -24; m.x = range(rng, 40, FIELD.width - 40); }
      }
      return events;
    }
    if (state.screen === 'waveclear') {
      state.waveClearTimer -= dt;
      for (const o of state.orbs) { o.pulse += dt * 3; }
      if (state.waveClearTimer <= 0) {
        startWave(state.wave + 1);
        state.screen = 'play';
        events.push(EVENT_WAVE);
      }
      return events;
    }
    if (state.screen !== 'play') return events;

    // --- timers ---
    if (state.invuln > 0) state.invuln -= dt;
    if (state.pulseCooldown > 0) state.pulseCooldown -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // --- drone movement ---
    const d = state.drone;
    const mx = input.mx || 0;
    const my = input.my || 0;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my) || 1;
      d.vx += (mx / len) * DRONE.accel * dt;
      d.vy += (my / len) * DRONE.accel * dt;
      d.thrust = 1;
    } else if (input.pointer) {
      // Mouse steering: ease toward the pointer.
      const dx = input.pointer.x - d.x;
      const dy = input.pointer.y - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        const sp = Math.min(DRONE.maxSpeed, dist * 4);
        d.vx += ((dx / dist) * sp - d.vx) * Math.min(1, dt * 6);
        d.vy += ((dy / dist) * sp - d.vy) * Math.min(1, dt * 6);
        d.thrust = 0.7;
      } else { d.thrust = 0; }
    } else { d.thrust = 0; }
    const drag = Math.pow(DRONE.drag, dt * 60);
    d.vx *= drag; d.vy *= drag;
    const speed = Math.hypot(d.vx, d.vy);
    if (speed > DRONE.maxSpeed) { d.vx = (d.vx / speed) * DRONE.maxSpeed; d.vy = (d.vy / speed) * DRONE.maxSpeed; }
    d.x += d.vx * dt; d.y += d.vy * dt;
    if (d.x < DRONE.radius + 8) { d.x = DRONE.radius + 8; d.vx = Math.abs(d.vx) * 0.4; }
    if (d.x > FIELD.width - DRONE.radius - 8) { d.x = FIELD.width - DRONE.radius - 8; d.vx = -Math.abs(d.vx) * 0.4; }
    if (d.y < 84) { d.y = 84; d.vy = Math.abs(d.vy) * 0.4; }
    if (d.y > FIELD.height - DRONE.radius - 8) { d.y = FIELD.height - DRONE.radius - 8; d.vy = -Math.abs(d.vy) * 0.4; }
    if (speed > 40) d.angle = Math.atan2(d.vy, d.vx);

    // --- spawning ---
    state.spawn.orb -= dt;
    if (state.spawn.orb <= 0) {
      spawnOrb(true);
      state.spawn.orb = Math.max(1.6 - state.wave * 0.12, 0.7);
    }
    state.spawn.mine -= dt;
    if (state.spawn.mine <= 0) {
      spawnMine();
      state.spawn.mine = Math.max(2.6 - state.wave * 0.24, 0.85);
    }
    if (state.wave >= 2) {
      state.spawn.chaser -= dt;
      if (state.spawn.chaser <= 0) {
        spawnChaser();
        state.spawn.chaser = Math.max(7 - state.wave * 0.5, 3.2);
      }
    }
    state.spawn.powerup -= dt;
    if (state.spawn.powerup <= 0) {
      spawnPowerup();
      state.spawn.powerup = 13;
    }

    // --- orbs ---
    const magnetOn = state.time < state.magnetUntil;
    for (let i = state.orbs.length - 1; i >= 0; i--) {
      const o = state.orbs[i];
      o.pulse += dt * 3;
      if (magnetOn) {
        const dx = d.x - o.x; const dy = d.y - o.y;
        const dd = Math.hypot(dx, dy);
        if (dd < 240 && dd > 1) { o.vx += (dx / dd) * 500 * dt; o.vy += (dy / dd) * 500 * dt; }
      }
      o.x += o.vx * dt; o.y += o.vy * dt;
      o.vx *= 0.995; o.vy *= 0.995;
      if (o.x < 24 || o.x > FIELD.width - 24) o.vx *= -1;
      if (o.y < 88 || o.y > FIELD.height - 24) o.vy *= -1;
      const rr = o.r + DRONE.radius + 4;
      if (dist2(o.x, o.y, d.x, d.y) < rr * rr) {
        state.orbs.splice(i, 1);
        state.combo = Math.min(state.combo + 1, ORB.maxCombo);
        state.comboTimer = ORB.comboWindow;
        const mult = state.combo * (state.time < state.overdriveUntil ? 2 : 1);
        const pts = ORB.points * mult;
        state.score += pts;
        state.orbsCollected += 1;
        state.collectedTotal += 1;
        burst(o.x, o.y, o.kind === 'big' ? '#ffe45e' : '#39ff9c', o.kind === 'big' ? 14 : 9, 170);
        floater(o.x, o.y - 16, `+${pts}${state.combo > 1 ? ' ×' + state.combo : ''}`, '#39ff9c');
        events.push(EVENT_COLLECT);
      }
    }

    // --- mines ---
    for (let i = state.mines.length - 1; i >= 0; i--) {
      const m = state.mines[i];
      m.sway += dt;
      m.x += (m.vx + Math.sin(m.sway * 1.6) * 22) * dt;
      m.y += m.vy * dt;
      m.rot += m.spin * dt;
      if (m.y > FIELD.height + 30) { state.mines.splice(i, 1); continue; }
      const rr = m.r + DRONE.radius - 4;
      if (dist2(m.x, m.y, d.x, d.y) < rr * rr) {
        state.mines.splice(i, 1);
        events.push(...damage(m));
        if (state.screen !== 'play') return events;
      }
    }

    // --- chasers ---
    const chaseSpeed = CHASER.baseSpeed + CHASER.speedPerWave * (state.wave - 1);
    for (let i = state.chasers.length - 1; i >= 0; i--) {
      const c = state.chasers[i];
      c.wob += dt * 2;
      const dx = d.x - c.x; const dy = d.y - c.y;
      const dd = Math.hypot(dx, dy) || 1;
      c.vx += (dx / dd) * CHASER.accel * dt + Math.cos(c.wob) * 26 * dt;
      c.vy += (dy / dd) * CHASER.accel * dt + Math.sin(c.wob) * 26 * dt;
      const cs = Math.hypot(c.vx, c.vy);
      if (cs > chaseSpeed) { c.vx = (c.vx / cs) * chaseSpeed; c.vy = (c.vy / cs) * chaseSpeed; }
      c.x += c.vx * dt; c.y += c.vy * dt;
      c.rot = Math.atan2(c.vy, c.vx);
      if (c.x < 20) c.x = 20; if (c.x > FIELD.width - 20) c.x = FIELD.width - 20;
      if (c.y < 86) c.y = 86; if (c.y > FIELD.height - 20) c.y = FIELD.height - 20;
      const rr = c.r + DRONE.radius - 4;
      if (dist2(c.x, c.y, d.x, d.y) < rr * rr) {
        state.chasers.splice(i, 1);
        events.push(...damage(c));
        if (state.screen !== 'play') return events;
      }
    }

    // --- power-ups ---
    for (let i = state.powerups.length - 1; i >= 0; i--) {
      const p = state.powerups[i];
      p.pulse += dt * 3;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 30 || p.x > FIELD.width - 30) p.vx *= -1;
      if (p.y < 100 || p.y > FIELD.height - 30) p.vy *= -1;
      const rr = p.r + DRONE.radius + 4;
      if (dist2(p.x, p.y, d.x, d.y) < rr * rr) {
        state.powerups.splice(i, 1);
        if (p.kind === 'shield') {
          state.shield = true;
          floater(d.x, d.y - 30, 'SHIELD UP', '#4dd8ff');
        } else if (p.kind === 'magnet') {
          state.magnetUntil = state.time + POWERUP.magnetSeconds;
          floater(d.x, d.y - 30, 'MAGNET 10s', '#7cff5c');
        } else {
          state.overdriveUntil = state.time + POWERUP.overdriveSeconds;
          floater(d.x, d.y - 30, 'OVERDRIVE ×2', '#ffb703');
        }
        burst(p.x, p.y, '#ffffff', 12, 160);
        events.push(EVENT_POWERUP);
      }
    }

    // --- wave clear ---
    if (state.orbsCollected >= waveQuota(state.wave)) {
      const bonus = waveBonus(state.wave);
      state.score += bonus;
      floater(d.x, d.y - 40, `WAVE ${state.wave} CLEAR  +${bonus}`, '#ffe45e');
      burst(d.x, d.y, '#ffe45e', 30, 300);
      state.screen = 'waveclear';
      state.waveClearTimer = 1.8;
      events.push(EVENT_WAVE);
    }
    return events;
  }

  function begin() {
    if (state.screen === 'title' || state.screen === 'over') {
      reset();
      state.screen = 'play';
      state.best = state.best || 0;
    }
  }

  startWave(1);
  return { state, rng, step, pulse, reset, begin, startWave, spawnOrb, spawnMine, spawnChaser, spawnPowerup };
}
