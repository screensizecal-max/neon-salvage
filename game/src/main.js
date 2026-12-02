// main.js — wires Neon Salvage together: the fixed-step loop, keyboard and
// mouse input, sounds, the best-score save, and the ?shot= staging used
// for the screenshots.
import { STEP, FIELD } from './config.js';
import { createWorld, EVENT_COLLECT, EVENT_HIT, EVENT_PULSE, EVENT_WAVE, EVENT_OVER, EVENT_POWERUP, EVENT_SHIELD } from './world.js';
import { render, W, H } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { loadBest } from './state.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const isShot = !!shotName && ['start', 'play', 'wave', 'over'].includes(shotName);

const world = createWorld(isShot ? 1 : (Date.now() % 2147483647));
const state = world.state;
state.best = loadBest();
if (isShot) setMuted(true);

const { input, attach } = createInput(canvas);

function playEvents(events) {
  for (const e of events) {
    if (e === EVENT_COLLECT) sfx.collect(state.combo);
    else if (e === EVENT_HIT) sfx.hit();
    else if (e === EVENT_SHIELD) sfx.shield();
    else if (e === EVENT_PULSE) sfx.pulse();
    else if (e === EVENT_POWERUP) sfx.powerup();
    else if (e === EVENT_WAVE) sfx.wave();
    else if (e === EVENT_OVER) sfx.over();
  }
}

function setStatus() {
  const el = $('status');
  if (!el) return;
  el.textContent = state.screen === 'over'
    ? `Game over. Final score ${state.score}. Best ${state.best}. Press Enter to play again.`
    : state.screen === 'title'
      ? 'Neon Salvage. Press Enter to start.'
      : `Score ${state.score}. Wave ${state.wave}. Lives ${state.lives}.`;
}

if (isShot) {
  const staged = stageShot(shotName, world);
  render(ctx, state, 1.2);
  setStatus();
  document.title = `Neon Salvage — ${shotName}`;
  window.__shotReady = true;
} else {
  attach(
    () => { // pulse (Space or click)
      if (state.screen === 'title' || state.screen === 'over') { world.begin(); setStatus(); return; }
      playEvents(world.pulse());
    },
    () => { // Enter: start / restart
      if (state.screen === 'title' || state.screen === 'over') { world.begin(); setStatus(); }
    },
    () => { // P: pause
      if (state.screen === 'play') state.screen = 'paused';
      else if (state.screen === 'paused') state.screen = 'play';
      setStatus();
    },
    () => { // M: mute
      setMuted(!isMuted());
      const btn = $('soundBtn');
      if (btn) btn.textContent = isMuted() ? 'Sound off' : 'Sound on';
    },
  );
  const soundBtn = $('soundBtn');
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      setMuted(!isMuted());
      soundBtn.textContent = isMuted() ? 'Sound off' : 'Sound on';
    });
  }
  const startBtn = $('startBtn');
  if (startBtn) startBtn.addEventListener('click', () => { world.begin(); setStatus(); });

  setStatus();
  let last = performance.now();
  let acc = 0;
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state.screen === 'play' || state.screen === 'waveclear' || state.screen === 'title') {
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 8) {
        const events = world.step(STEP, input);
        playEvents(events);
        acc -= STEP;
        guard++;
      }
      if (guard >= 8) acc = 0;
    }
    render(ctx, state, now / 1000);
    setStatus();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
