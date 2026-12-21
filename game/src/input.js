// The Keeper's Study — input wiring.
// Mouse, touch and keyboard, all funnelled into interact.js. Coordinates
// are converted from the page's pixels into the game's 1280x720 space, so
// the game plays the same at any window size.

import { VIEW_W, VIEW_H } from './config.js';
import { click, key } from './interact.js';

export function attachInput(canvas, state, nowFn, onSound) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  };

  canvas.addEventListener('click', (event) => {
    const { x, y } = toGame(event);
    const before = state.screen + JSON.stringify(state.modal) + state.inventory.length;
    click(state, x, y, nowFn());
    const after = state.screen + JSON.stringify(state.modal) + state.inventory.length;
    if (before !== after && onSound) onSound('click');
  });

  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const touch = event.changedTouches[0];
    const { x, y } = toGame(touch);
    click(state, x, y, nowFn());
    if (onSound) onSound('click');
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    key(state, event.code, nowFn());
  });
}
