// config.js — every tunable fact about Neon Salvage: field size, drone,
// hazards, scoring and wave pacing. Data only; no game logic lives here.
export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const DRONE = {
  radius: 16,
  accel: 2600,
  maxSpeed: 460,
  drag: 0.86, // velocity kept per step at 60Hz (applied as pow(drag, dt*60))
  invulnerable: 2.0,
};

export const PULSE = {
  radius: 150,
  cooldown: 3.0,
  destroyPoints: 5,
};

export const ORB = {
  radius: 11,
  points: 10,
  comboWindow: 3.0, // seconds between pickups to keep the combo alive
  maxCombo: 8,
};

export const MINE = {
  radius: 17,
  baseSpeed: 55,
  speedPerWave: 9,
};

export const CHASER = {
  radius: 15,
  baseSpeed: 95,
  speedPerWave: 11,
  accel: 320,
};

export const POWERUP = {
  radius: 14,
  kinds: ['shield', 'magnet', 'overdrive'],
  overdriveSeconds: 8,
  magnetSeconds: 10,
};

export const LIVES = 3;

/** Orbs to collect to clear a wave; wave clears also give a bonus. */
export function waveQuota(wave) { return 8 + wave * 2; }
export function waveBonus(wave) { return 50 * wave; }

export const PALETTE = {
  bgTop: '#0b0620',
  bgBottom: '#120a33',
  grid: 'rgba(120, 90, 255, 0.10)',
  hud: 'rgba(10, 8, 30, 0.72)',
  hudBorder: 'rgba(0, 229, 255, 0.45)',
  text: '#eaf6ff',
  muted: '#9fb4d8',
  score: '#ffe45e',
  wave: '#00e5ff',
  orb: '#39ff9c',
  orbCore: '#d8ffe9',
  mine: '#ff4d6d',
  chaser: '#ff5cf1',
  shield: '#4dd8ff',
  magnet: '#7cff5c',
  overdrive: '#ffb703',
  drone: '#00e5ff',
  droneTrim: '#ffffff',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const FONT_MONO = '"Consolas", "SF Mono", ui-monospace, monospace';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-salvage.best';
