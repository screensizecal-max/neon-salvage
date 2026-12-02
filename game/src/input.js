// input.js — keyboard and mouse for the salvage drone: a held-key vector,
// pointer steering, and the pulse / start / pause keys.
import { FIELD } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const input = { mx: 0, my: 0, pointer: null, pointerSeen: 0 };
  let lastPointer = null;

  function updateVector() {
    let mx = 0;
    let my = 0;
    if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) mx -= 1;
    if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) mx += 1;
    if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) my -= 1;
    if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) my += 1;
    input.mx = mx;
    input.my = my;
    // Keys win over the mouse; the mouse only steers when no key is held.
    input.pointer = (mx === 0 && my === 0 && lastPointer) ? lastPointer : null;
  }

  function toField(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (FIELD.width / r.width),
      y: (e.clientY - r.top) * (FIELD.height / r.height),
    };
  }

  canvas.addEventListener('pointermove', (e) => {
    lastPointer = toField(e);
    input.pointerSeen = performance.now();
    updateVector();
  });
  canvas.addEventListener('pointerdown', (e) => {
    lastPointer = toField(e);
    updateVector();
  });

  return {
    input,
    keys,
    attach(onPulse, onStart, onPause, onMute) {
      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        if (e.repeat) { keys.add(e.key); updateVector(); return; }
        keys.add(e.key);
        updateVector();
        if (e.key === ' ' || e.key === 'Spacebar') onPulse();
        else if (e.key === 'Enter') onStart();
        else if (e.key.toLowerCase() === 'p') onPause();
        else if (e.key.toLowerCase() === 'm') onMute();
      });
      window.addEventListener('keyup', (e) => { keys.delete(e.key); updateVector(); });
      window.addEventListener('blur', () => { keys.clear(); updateVector(); });
      canvas.addEventListener('pointerdown', () => onPulse());
    },
  };
}
