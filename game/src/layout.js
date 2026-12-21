// The Keeper's Study — layout.
// Every clickable rectangle in the room, and every button in every modal,
// lives here and nowhere else. The renderer draws from these same numbers,
// so what you see is exactly what you can click.

import { VIEW_W } from './config.js';

// Hotspots in the room (x, y, width, height, in 1280x720 space).
export const HOTSPOTS = {
  window: { x: 48, y: 64, w: 208, h: 246, label: 'Window' },
  clock: { x: 578, y: 78, w: 124, h: 124, label: 'Clock' },
  painting: { x: 826, y: 84, w: 238, h: 186, label: 'Painting' },
  safe: { x: 856, y: 104, w: 178, h: 146, label: 'Safe' },
  shelf: { x: 48, y: 336, w: 208, h: 184, label: 'Bookshelf' },
  drawer: { x: 556, y: 498, w: 188, h: 76, label: 'Desk drawer' },
  logbook: { x: 764, y: 436, w: 92, h: 44, label: 'Logbook' },
  door: { x: 1092, y: 148, w: 164, h: 372, label: 'Door' },
};

// The inventory strip along the bottom of the room.
export const INVENTORY_BAR = { x: 0, y: 664, w: VIEW_W, h: 56 };
export const INVENTORY_SLOTS = [
  { x: 24, y: 672, w: 120, h: 40 },
  { x: 152, y: 672, w: 120, h: 40 },
  { x: 280, y: 672, w: 120, h: 40 },
];
export const HINT_BUTTON = { x: 1120, y: 672, w: 136, h: 40 };

// Modal geometry: a centred panel with a close button in its corner.
export const MODAL = { x: 340, y: 110, w: 600, h: 480 };
export const MODAL_CLOSE = { x: 884, y: 126, w: 40, h: 40 };

// Keypad modal: digits in a 3x4 grid inside the panel, entry line above.
export const KEYPAD = {
  entry: { x: 460, y: 190, w: 360, h: 56 },
  // grid origin, key size, gap
  ox: 460,
  oy: 270,
  kw: 112,
  kh: 56,
  gap: 12,
};

// Letter-wheel modal (the door): three wheels with up/down arrows.
export const WHEELS = [
  { x: 452, y: 330, w: 96, h: 120 },
  { x: 592, y: 330, w: 96, h: 120 },
  { x: 732, y: 330, w: 96, h: 120 },
];
export const WHEEL_UP = (i) => ({ x: WHEELS[i].x, y: 292, w: 96, h: 34 });
export const WHEEL_DOWN = (i) => ({ x: WHEELS[i].x, y: 454, w: 96, h: 34 });
export const DOOR_TRY = { x: 470, y: 512, w: 340, h: 52 };
export const BOLT_SLOTS = [
  { x: 452, y: 216, w: 180, h: 56 }, // lower bolt — brass key
  { x: 648, y: 216, w: 180, h: 56 }, // upper bolt — iron key
];

// The painting modal's "swing aside" button.
export const SWING_BUTTON = { x: 470, y: 512, w: 340, h: 52 };

// Point-in-rect test shared by every click handler.
export function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

// Which room hotspot (if any) sits under a click, honouring what is open.
export function hotspotAt(state, x, y) {
  const names = ['door', 'logbook', 'drawer', 'shelf', 'clock', 'window'];
  // The safe only exists once the painting has swung aside.
  if (state.paintingSwung) names.unshift('safe');
  // The painting is gone (swung aside) once it has been moved.
  if (!state.paintingSwung) names.unshift('painting');
  for (const name of names) {
    if (inside(HOTSPOTS[name], x, y)) return name;
  }
  return null;
}
