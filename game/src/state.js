// The Keeper's Study — game state.
// One plain object holds everything the room knows. Nothing is hidden in
// closures: the shot stager, the renderer and the click handler all read
// the same object, so a screenshot can stage any honest moment of play.

import { DRAWER_CODE, SAFE_CODE, DOOR_NAME, STAGES } from './config.js';

// A brand-new game: title screen, empty pockets, every lock shut.
export function freshState() {
  return {
    screen: 'title', // 'title' | 'room' | 'win'
    modal: null, // null or { kind, ... } — see interact.js
    drawerCode: '',
    safeCode: '',
    drawerOpen: false,
    paintingSwung: false,
    safeOpen: false,
    inventory: [], // ids in the order found: 'note', 'brass', 'iron'
    bolts: { lower: false, upper: false },
    dials: ['A', 'A', 'A'],
    wheel: 0, // which letter wheel the keyboard is pointing at
    won: false,
    message: '',
    messageUntil: 0,
    hintReady: false,
    hintOpen: false,
    lastProgressAt: 0,
    startedAt: 0,
    shake: 0,
    flashes: [], // lightning flashes, { at, until }
  };
}

// --- inventory -----------------------------------------------------------

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function takeItem(state, id) {
  if (!hasItem(state, id)) state.inventory.push(id);
}

// --- progress ------------------------------------------------------------

// Which stage the player is on: the first lock they have not finished.
export function currentStage(state) {
  if (!state.drawerOpen) return 'drawer';
  if (!state.paintingSwung) return 'painting';
  if (!state.safeOpen) return 'safe';
  if (!hasItem(state, 'iron')) return 'safe';
  if (!state.won) return 'door';
  return 'door';
}

// The hint index follows the stage, so a hint is never ahead of the player.
export function hintIndex(state) {
  const stage = currentStage(state);
  return STAGES.indexOf(stage);
}

// --- locks ---------------------------------------------------------------

export function drawerSolved(state) {
  return state.drawerOpen;
}

export function safeSolved(state) {
  return state.safeOpen;
}

export function doorSolved(state) {
  return (
    state.bolts.lower &&
    state.bolts.upper &&
    state.dials.join('') === DOOR_NAME
  );
}

// --- messages ------------------------------------------------------------

export function say(state, text, now, ms = 4200) {
  state.message = text;
  state.messageUntil = now + ms;
}

export function messageVisible(state, now) {
  return state.message !== '' && now < state.messageUntil;
}

// --- stall timer ---------------------------------------------------------

// Call whenever the player makes real progress; the hint clock restarts.
export function markProgress(state, now) {
  state.lastProgressAt = now;
  state.hintReady = false;
  state.hintOpen = false;
}
