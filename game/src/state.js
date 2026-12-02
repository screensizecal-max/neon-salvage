// state.js — the salvage run's saveable state: the drone, the field's
// entities, score, combo, wave and lives. Pure data; world.js changes it.
import { DRONE, FIELD, LIVES } from './config.js';

export function newState(seed = (Date.now() % 2147483647)) {
  return {
    seed,
    screen: 'title', // title | play | waveclear | over
    time: 0,
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    wave: 1,
    orbsCollected: 0, // in the current wave
    lives: LIVES,
    drone: {
      x: FIELD.width / 2, y: FIELD.height / 2 + 60,
      vx: 0, vy: 0, angle: -Math.PI / 2, thrust: 0,
    },
    invuln: 0,
    shield: false,
    magnetUntil: 0,
    overdriveUntil: 0,
    pulseCooldown: 0,
    pulseFlash: 0,
    orbs: [],
    mines: [],
    chasers: [],
    powerups: [],
    particles: [],
    rings: [],
    floaters: [], // floating score popups {x,y,text,life,color}
    stars: [],
    waveBanner: 0,
    shake: 0,
    waveClearTimer: 0,
    spawn: { orb: 0, mine: 0, chaser: 0, powerup: 0 },
    collectedTotal: 0,
    destroyedTotal: 0,
    newBest: false,
  };
}

export function saveBest(best) {
  try { localStorage.setItem('neon-salvage.best', String(best)); } catch { /* private mode */ }
}
export function loadBest() {
  try {
    const raw = localStorage.getItem('neon-salvage.best');
    const n = raw == null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) ? n : 0;
  } catch { return 0; }
}
