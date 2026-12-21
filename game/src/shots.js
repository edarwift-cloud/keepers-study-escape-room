// The Keeper's Study — screenshot staging.
// `?shot=` puts the game into an honest moment of play, frozen in time,
// so the maker's screenshots are real renders of the game's own code:
//   cover — drawer solved, painting swung, safe keypad open, loot carried
//   play  — the room as a new player finds it
//   mid   — the painting, plaque and all, opened large
//   dials — the door's letter wheels set to the keeper's name
//   end   — the win screen, door open to the dawn
// The frozen frame uses a fixed clock (t = 0), so the same shot renders
// the same pixels on every run.

import { freshState } from './state.js';

export function shotState(shot) {
  const state = freshState();
  state.screen = 'room';
  state.startedAt = 0;
  state.lastProgressAt = 0;
  switch (shot) {
    case 'cover': {
      state.drawerOpen = true;
      state.inventory = ['note', 'brass'];
      state.paintingSwung = true;
      state.modal = { kind: 'keypad-safe' };
      break;
    }
    case 'mid': {
      state.modal = { kind: 'painting' };
      break;
    }
    case 'dials': {
      state.drawerOpen = true;
      state.paintingSwung = true;
      state.safeOpen = true;
      state.inventory = ['note', 'brass', 'iron'];
      state.bolts = { lower: true, upper: true };
      state.dials = ['M', 'A', 'R'];
      state.modal = { kind: 'door' };
      break;
    }
    case 'end': {
      state.drawerOpen = true;
      state.paintingSwung = true;
      state.safeOpen = true;
      state.inventory = ['note', 'brass', 'iron'];
      state.bolts = { lower: true, upper: true };
      state.dials = ['M', 'A', 'R'];
      state.won = true;
      state.screen = 'win';
      break;
    }
    case 'play':
    default:
      break;
  }
  return state;
}

export function shotTime(shot) {
  // Every staged shot renders at t = 0: rain, beam and lamp pulse frozen.
  return 0;
}
