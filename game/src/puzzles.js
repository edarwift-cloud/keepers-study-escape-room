// The Keeper's Study — the three locks and everything they say.
// Each lock is a small pure function: feed it the state and the player's
// input, get back what changed and what the room should say. The renderer
// never decides a puzzle outcome; it only draws what these return.

import {
  DRAWER_CODE,
  SAFE_CODE,
  DOOR_NAME,
  TEXTS,
} from './config.js';
import { hasItem, takeItem, say, markProgress, doorSolved } from './state.js';

// --- drawer keypad: three digits, the stopped clock's time ---------------

export function pressDrawerKey(state, digit, now) {
  if (state.drawerOpen) return;
  if (state.drawerCode.length >= DRAWER_CODE.length) return;
  state.drawerCode += digit;
  if (state.drawerCode.length === DRAWER_CODE.length) {
    if (state.drawerCode === DRAWER_CODE) {
      state.drawerOpen = true;
      takeItem(state, 'note');
      takeItem(state, 'brass');
      markProgress(state, now);
      say(state, TEXTS.drawerOpen, now);
    } else {
      state.drawerCode = '';
      state.shake = now + 350;
      say(state, TEXTS.keypadWrong, now);
    }
  }
}

// --- safe keypad: four digits, the year the light first burned -----------

export function pressSafeKey(state, digit, now) {
  if (state.safeOpen) return;
  if (state.safeCode.length >= SAFE_CODE.length) return;
  state.safeCode += digit;
  if (state.safeCode.length === SAFE_CODE.length) {
    if (state.safeCode === SAFE_CODE) {
      state.safeOpen = true;
      takeItem(state, 'iron');
      markProgress(state, now);
      say(state, TEXTS.safeOpen, now);
    } else {
      state.safeCode = '';
      state.shake = now + 350;
      say(state, TEXTS.keypadWrong, now);
    }
  }
}

export function clearCode(state, which) {
  if (which === 'drawer') state.drawerCode = '';
  else state.safeCode = '';
}

// --- door: two keyed bolts and three letter wheels -----------------------

export function tryBolt(state, which, now) {
  const key = which === 'lower' ? 'brass' : 'iron';
  if (state.bolts[which]) return;
  if (!hasItem(state, key)) {
    say(state, TEXTS.doorNoKey, now);
    return;
  }
  state.bolts[which] = true;
  markProgress(state, now);
  say(state, which === 'lower' ? TEXTS.doorBoltBrass : TEXTS.doorBoltIron, now);
}

export function turnWheel(state, index, step) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const at = letters.indexOf(state.dials[index]);
  const next = (at + step + 26) % 26;
  state.dials[index] = letters[next];
}

export function tryHandle(state, now) {
  if (!state.bolts.lower || !state.bolts.upper) {
    say(state, TEXTS.doorNoBolts, now);
    return false;
  }
  if (state.dials.join('') !== DOOR_NAME) {
    say(state, TEXTS.doorWrongName, now);
    return false;
  }
  state.won = true;
  state.screen = 'win';
  state.modal = null;
  markProgress(state, now);
  return true;
}

// --- examining things ----------------------------------------------------

export function examineText(state, name) {
  switch (name) {
    case 'clock':
      return TEXTS.clock;
    case 'window':
      return TEXTS.window;
    case 'shelf':
      return TEXTS.shelf;
    case 'drawer':
      return state.drawerOpen ? TEXTS.drawerOpen : TEXTS.drawerLocked;
    case 'painting':
      return TEXTS.painting;
    case 'safe':
      return state.safeOpen ? TEXTS.safeOpen : TEXTS.safeLocked;
    case 'logbook':
      return TEXTS.logbook;
    case 'door':
      return TEXTS.doorLocked;
    default:
      return '';
  }
}

// Whether the door modal can be escaped from right now (for the renderer).
export function doorReady(state) {
  return doorSolved(state);
}
