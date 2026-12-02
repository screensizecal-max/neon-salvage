// shots.js — deterministic staged scenes for the 4 screenshots. Each shot
// is a real game state reached by playing the real rules forward with a
// fixed seed and a simple autopilot, so the pictures are true renders of
// the game, not mock-ups.
//   ?shot=start  Title screen over a drifting field (wave 1)
//   ?shot=play   Wave 2, mid-action: orbs, mines, a chaser, combo ×3
//   ?shot=wave   Wave 4, dense field, high score, overdrive live
//   ?shot=over   Game over on wave 5, final score on the card
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';

const SAMPLE = STEP;

/** Steer toward the nearest orb, shoved away from nearby hazards. */
function autopilot(state, reckless) {
  const d = state.drone;
  let tx = null;
  let ty = null;
  let best = Infinity;
  for (const o of state.orbs) {
    const dd = (o.x - d.x) ** 2 + (o.y - d.y) ** 2;
    if (dd < best) { best = dd; tx = o.x; ty = o.y; }
  }
  let mx = 0;
  let my = 0;
  if (tx !== null) {
    const len = Math.hypot(tx - d.x, ty - d.y) || 1;
    mx = (tx - d.x) / len;
    my = (ty - d.y) / len;
  }
  if (!reckless) {
    // Repulsion from mines and chasers inside 140px.
    for (const h of [...state.mines, ...state.chasers]) {
      const dx = d.x - h.x;
      const dy = d.y - h.y;
      const dd = Math.hypot(dx, dy);
      if (dd > 1 && dd < 140) {
        const w = (140 - dd) / 140 * 1.8;
        mx += (dx / dd) * w;
        my += (dy / dd) * w;
      }
    }
    const len = Math.hypot(mx, my) || 1;
    mx /= len;
    my /= len;
  }
  return { mx, my };
}

function hazardsNear(state, r) {
  let n = 0;
  for (const h of [...state.mines, ...state.chasers]) {
    if (Math.hypot(h.x - state.drone.x, h.y - state.drone.y) < r) n++;
  }
  return n;
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * `world` is the object createWorld returns; its state is mutated in place.
 */
export function stageShot(name, world) {
  const { state } = world;
  world.reset();
  state.best = 1250;
  if (name !== 'play' && name !== 'wave' && name !== 'over') {
    // Title: let the field drift for 5 seconds behind the card.
    for (let i = 0; i < 5 / SAMPLE; i++) world.step(SAMPLE, { mx: 0, my: 0 });
    return { screen: 'title' };
  }
  world.begin();
  const reckless = name === 'over';
  const limit = name === 'over' ? 300 : name === 'wave' ? 55 : 26;
  let over = false;
  for (let i = 0; i < limit / SAMPLE; i++) {
    if (!reckless && hazardsNear(state, 140) >= 2 && state.pulseCooldown <= 0) world.pulse();
    const events = world.step(SAMPLE, autopilot(state, reckless));
    if (events.includes(EVENT_OVER)) { over = true; break; }
    if (name === 'wave' && state.wave >= 4) {
      // Let the new wave fill the field for a few seconds so the frame is
      // busy with mines and chasers, not just the fresh wave banner.
      for (let j = 0; j < 4 / SAMPLE; j++) {
        if (hazardsNear(state, 140) >= 2 && state.pulseCooldown <= 0) world.pulse();
        world.step(SAMPLE, autopilot(state, reckless));
        if (state.screen !== 'play') break;
      }
      break;
    }
    if (name === 'play' && state.wave >= 2 && state.time > 20) break;
  }
  if (name === 'over' && !over) {
    // The reckless pilot survived the cap: end the run as a real game-over
    // state with the score and wave the simulation actually reached.
    state.lives = 0;
    state.screen = 'over';
    if (state.score > state.best) { state.best = state.score; state.newBest = true; }
  }
  return { screen: state.screen };
}
