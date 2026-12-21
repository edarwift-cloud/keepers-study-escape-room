// The Keeper's Study — boot and game loop.
// Reads ?shot= for staged screenshots; otherwise starts on the title
// screen and runs on requestAnimationFrame. The stall timer offers a hint
// after ninety seconds without progress, and lightning rolls in on its own
// slow dice. In shot mode the loop draws exactly one frozen frame.

import { VIEW_W, VIEW_H, HINT_DELAY_MS } from './config.js';
import { freshState } from './state.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { playSound, soundFor } from './audio.js';
import { shotState, shotTime } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const state = shot ? shotState(shot) : freshState();
const statusEl = document.getElementById('status');

// The clock the game reads: real time in play, frozen in a staged shot.
const startedAtReal = performance.now();
function now() {
  return shot ? shotTime(shot) : performance.now() - startedAtReal;
}

attachInput(canvas, state, now, (name) => playSound(name));

let prev = { won: false, drawerOpen: false, safeOpen: false, shake: 0 };
let lastFrame = 0;

function frame(time) {
  const t = now();
  // Stall timer: ninety seconds without progress arms the hint button.
  if (!shot && state.screen === 'room' && !state.hintReady && t - state.lastProgressAt > HINT_DELAY_MS) {
    state.hintReady = true;
  }
  // Lightning: a rare, brief flash over the window.
  if (!shot && Math.random() < 0.0012) {
    state.flashes.push({ at: t, until: t + 160 });
  }
  state.flashes = state.flashes.filter((f) => t < f.until);

  const sound = soundFor(state, prev);
  if (sound) playSound(sound);
  prev = { won: state.won, drawerOpen: state.drawerOpen, safeOpen: state.safeOpen, shake: state.shake };

  draw(ctx, state, t);
  if (state.flashes.length > 0) {
    ctx.fillStyle = 'rgba(220, 230, 255, 0.10)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  updateStatus();
  lastFrame = time;

  if (!shot) requestAnimationFrame(frame);
}

function updateStatus() {
  if (!statusEl) return;
  if (state.screen === 'title') statusEl.textContent = 'The Keeper’s Study — click to begin.';
  else if (state.screen === 'win') statusEl.textContent = 'You escaped the keeper’s study.';
  else if (state.modal) statusEl.textContent = 'Examining… press Escape to close.';
  else statusEl.textContent = 'Find your way out. Click things to look closer.';
}

if (shot) {
  // One frozen frame, drawn once: the screenshot is deterministic.
  draw(ctx, state, shotTime(shot));
  updateStatus();
  document.title = `The Keeper's Study — shot ${shot}`;
} else {
  requestAnimationFrame(frame);
}

// Exposed for automated play-testing in the browser console.
window.__keeper = { state, now };
