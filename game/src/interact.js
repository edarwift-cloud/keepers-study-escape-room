// The Keeper's Study — interaction.
// One click handler and one key handler, both pure functions of the state.
// A click either opens a modal, presses a button inside one, or picks up
// an inventory item. Nothing here draws anything; it only changes state.

import { TEXTS } from './config.js';
import {
  HOTSPOTS,
  INVENTORY_SLOTS,
  HINT_BUTTON,
  MODAL_CLOSE,
  KEYPAD,
  WHEELS,
  WHEEL_UP,
  WHEEL_DOWN,
  DOOR_TRY,
  BOLT_SLOTS,
  SWING_BUTTON,
  inside,
  hotspotAt,
} from './layout.js';
import { hasItem, say, markProgress } from './state.js';
import {
  pressDrawerKey,
  pressSafeKey,
  clearCode,
  tryBolt,
  turnWheel,
  tryHandle,
} from './puzzles.js';

// Keypad grid keys, in the same order render.js draws them.
const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];

function keypadKeyAt(x, y) {
  for (let i = 0; i < 12; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const rect = {
      x: KEYPAD.ox + col * (KEYPAD.kw + KEYPAD.gap),
      y: KEYPAD.oy + row * (KEYPAD.kh + KEYPAD.gap),
      w: KEYPAD.kw,
      h: KEYPAD.kh,
    };
    if (inside(rect, x, y)) return KEYPAD_KEYS[i];
  }
  return null;
}

function pressKeypadKey(state, which, key, now) {
  if (key === 'C') {
    clearCode(state, which);
    return;
  }
  if (key === '⌫') {
    if (which === 'drawer') state.drawerCode = state.drawerCode.slice(0, -1);
    else state.safeCode = state.safeCode.slice(0, -1);
    return;
  }
  if (which === 'drawer') pressDrawerKey(state, key, now);
  else pressSafeKey(state, key, now);
}

// Open the right modal for a room hotspot.
function openHotspot(state, name, now) {
  switch (name) {
    case 'clock':
    case 'window':
    case 'shelf':
      state.modal = { kind: 'examine', name, title: HOTSPOTS[name].label };
      break;
    case 'drawer':
      state.modal = state.drawerOpen
        ? { kind: 'examine', name, title: 'Desk Drawer' }
        : { kind: 'keypad-drawer' };
      break;
    case 'painting':
      state.modal = { kind: 'painting' };
      break;
    case 'safe':
      state.modal = state.safeOpen
        ? { kind: 'examine', name, title: 'Wall Safe' }
        : { kind: 'keypad-safe' };
      break;
    case 'logbook':
      state.modal = { kind: 'examine', name, title: 'Logbook' };
      break;
    case 'door':
      state.modal = { kind: 'door' };
      break;
    default:
      break;
  }
  if (name === 'logbook' || name === 'clock') markProgress(state, now);
}

// --- clicks ----------------------------------------------------------------

export function click(state, x, y, now) {
  // Title and win screens: any click moves on.
  if (state.screen === 'title') {
    state.screen = 'room';
    state.startedAt = now;
    state.lastProgressAt = now;
    return;
  }
  if (state.screen === 'win') {
    Object.assign(state, freshStateForReplay());
    state.screen = 'room';
    state.startedAt = now;
    state.lastProgressAt = now;
    return;
  }

  // A modal is open: the click belongs to it.
  if (state.modal) {
    clickModal(state, x, y, now);
    return;
  }

  // Inventory: the note can be re-read.
  for (let i = 0; i < state.inventory.length; i++) {
    const slot = INVENTORY_SLOTS[i];
    if (slot && inside(slot, x, y)) {
      const id = state.inventory[i];
      if (id === 'note') state.modal = { kind: 'note' };
      return;
    }
  }

  // Hint button.
  if (inside(HINT_BUTTON, x, y)) {
    if (state.hintReady) {
      state.modal = { kind: 'hint' };
      state.hintOpen = true;
    } else {
      say(state, 'No hint yet — keep looking. One comes if the room stalls.', now);
    }
    return;
  }

  // Room hotspots.
  const name = hotspotAt(state, x, y);
  if (name) openHotspot(state, name, now);
}

function clickModal(state, x, y, now) {
  const m = state.modal;
  if (inside(MODAL_CLOSE, x, y)) {
    state.modal = null;
    return;
  }
  switch (m.kind) {
    case 'keypad-drawer':
    case 'keypad-safe': {
      const key = keypadKeyAt(x, y);
      if (key) pressKeypadKey(state, m.kind === 'keypad-drawer' ? 'drawer' : 'safe', key, now);
      // A solved lock closes its own keypad.
      if ((m.kind === 'keypad-drawer' && state.drawerOpen) || (m.kind === 'keypad-safe' && state.safeOpen)) {
        state.modal = { kind: 'examine', name: m.kind === 'keypad-drawer' ? 'drawer' : 'safe', title: m.kind === 'keypad-drawer' ? 'Desk Drawer' : 'Wall Safe' };
      }
      return;
    }
    case 'painting': {
      if (inside(SWING_BUTTON, x, y)) {
        state.paintingSwung = true;
        markProgress(state, now);
        say(state, TEXTS.paintingSwung, now);
        state.modal = null;
      }
      return;
    }
    case 'door': {
      for (let i = 0; i < 2; i++) {
        if (inside(BOLT_SLOTS[i], x, y)) {
          tryBolt(state, i === 0 ? 'lower' : 'upper', now);
          return;
        }
      }
      for (let i = 0; i < 3; i++) {
        if (inside(WHEEL_UP(i), x, y)) {
          state.wheel = i;
          turnWheel(state, i, 1);
          return;
        }
        if (inside(WHEEL_DOWN(i), x, y)) {
          state.wheel = i;
          turnWheel(state, i, -1);
          return;
        }
        if (inside(WHEELS[i], x, y)) {
          state.wheel = i;
          return;
        }
      }
      if (inside(DOOR_TRY, x, y)) {
        tryHandle(state, now);
      }
      return;
    }
    default:
      // Examine, note and hint modals close on any click inside them.
      state.modal = null;
      return;
  }
}

// --- keyboard ---------------------------------------------------------------

export function key(state, code, now) {
  if (state.screen === 'title' || state.screen === 'win') {
    if (code === 'Enter' || code === 'Space') click(state, 640, 360, now);
    return;
  }
  if (code === 'Escape') {
    state.modal = null;
    return;
  }
  const m = state.modal;
  if (!m) return;
  if (m.kind === 'keypad-drawer' || m.kind === 'keypad-safe') {
    const which = m.kind === 'keypad-drawer' ? 'drawer' : 'safe';
    if (/^Digit[0-9]$/.test(code)) pressKeypadKey(state, which, code.slice(5), now);
    else if (code === 'Backspace') pressKeypadKey(state, which, '⌫', now);
    else if (code === 'KeyC') pressKeypadKey(state, which, 'C', now);
    if ((which === 'drawer' && state.drawerOpen) || (which === 'safe' && state.safeOpen)) {
      state.modal = { kind: 'examine', name: which, title: which === 'drawer' ? 'Desk Drawer' : 'Wall Safe' };
    }
    return;
  }
  if (m.kind === 'door') {
    if (code === 'ArrowLeft') state.wheel = (state.wheel + 2) % 3;
    else if (code === 'ArrowRight') state.wheel = (state.wheel + 1) % 3;
    else if (code === 'ArrowUp') turnWheel(state, state.wheel, 1);
    else if (code === 'ArrowDown') turnWheel(state, state.wheel, -1);
    else if (code === 'Enter') tryHandle(state, now);
  }
}

// A fresh state that keeps the player in the room (used for "play again").
function freshStateForReplay() {
  // Imported lazily to avoid a cycle: state.js does not import interact.js.
  // We rebuild the fields here instead of importing freshState.
  return {
    screen: 'room',
    modal: null,
    drawerCode: '',
    safeCode: '',
    drawerOpen: false,
    paintingSwung: false,
    safeOpen: false,
    inventory: [],
    bolts: { lower: false, upper: false },
    dials: ['A', 'A', 'A'],
    wheel: 0,
    won: false,
    message: '',
    messageUntil: 0,
    hintReady: false,
    hintOpen: false,
    lastProgressAt: 0,
    startedAt: 0,
    shake: 0,
    flashes: [],
  };
}
