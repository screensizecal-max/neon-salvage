// audio.js — tiny WebAudio bleeps for Neon Salvage. No audio files, no
// network: every sound is synthesized. Created lazily on first user
// interaction so browsers never block it.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const gain = c.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(gain);
  gain.connect(c.destination);
  src.start(t0);
}

export const sfx = {
  // Collect pitch climbs with the combo, so a streak sounds like a streak.
  collect(combo = 1) {
    const base = 520 * Math.pow(1.059, Math.min(combo, 12));
    tone(base, 0.09, 'sine', 0.16);
    tone(base * 1.5, 0.12, 'sine', 0.1);
  },
  hit() { noise(0.35, 0.3); tone(160, 0.3, 'sawtooth', 0.2, 50); },
  shield() { tone(880, 0.15, 'triangle', 0.16, 440); },
  pulse() { tone(1200, 0.22, 'square', 0.1, 180); noise(0.12, 0.08); },
  powerup() { tone(660, 0.1, 'sine', 0.16); setTimeout(() => tone(990, 0.14, 'sine', 0.16), 80); },
  wave() {
    tone(523, 0.12, 'triangle', 0.16);
    setTimeout(() => tone(659, 0.12, 'triangle', 0.16), 110);
    setTimeout(() => tone(784, 0.2, 'triangle', 0.18), 220);
  },
  over() {
    tone(392, 0.25, 'sawtooth', 0.14, 300);
    setTimeout(() => tone(311, 0.25, 'sawtooth', 0.14, 220), 220);
    setTimeout(() => tone(233, 0.5, 'sawtooth', 0.14, 110), 440);
  },
};
