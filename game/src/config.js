// The Keeper's Study — game constants.
// One room, one stormy night, three locks. Nothing here is loaded from the
// network: every colour, answer and line of text lives in this file.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The three answers. Each one is earned from a clue in plain sight:
//   the stopped clock (4:17) opens the drawer,
//   the plaque year (1897) opens the safe,
//   the keeper's name (MAR, from the logbook) opens the door.
export const DRAWER_CODE = '417';
export const SAFE_CODE = '1897';
export const DOOR_NAME = 'MAR';

// How long the room must stall before a hint is offered.
export const HINT_DELAY_MS = 90_000;

// Palette: lamplight amber against a cold, storm-blue night.
export const PALETTE = {
  wall: '#2b2620',
  wallPanel: '#33291f',
  floor: '#4a3626',
  floorDark: '#3d2c1e',
  wood: '#6b4a2b',
  woodDark: '#54371f',
  brass: '#c9a227',
  brassDark: '#8a6d1d',
  iron: '#7d838a',
  paper: '#e8dcc0',
  ink: '#2a2118',
  night: '#0d1526',
  rain: '#8fb3d9',
  lampGlow: '#ffb84d',
  modalDim: 'rgba(8, 8, 14, 0.55)',
  modalPanel: '#241d16',
  modalEdge: '#c9a227',
  text: '#f2e8d5',
  muted: '#b8ab90',
  danger: '#c0392b',
  ok: '#7fb069',
};

// Lines the room speaks. Every clue is readable in the room itself.
export const TEXTS = {
  title: "The Keeper's Study",
  subtitle: 'A lighthouse keeper’s study, one stormy night. The door is bolted.\nFind your way out before dawn.',
  begin: 'Click to begin',
  winTitle: 'You escaped the keeper’s study.',
  winBody:
    'The bolts give way, the letters fall into place, and the door swings\n' +
    'open onto the grey light of dawn. The storm is spent. You are free.',
  playAgain: 'Click to play again',

  clock:
    'The clock has stopped at 4:17. The keeper wound it every day — until he didn’t.',
  window:
    'Rain hammers the glass. Somewhere out there the light sweeps the sea, slow and patient.',
  shelf:
    'Logbooks, tide tables, a jar of lamp oil. Nothing here opens anything.',
  drawerLocked: 'A desk drawer with a three-digit dial. It wants a number.',
  drawerOpen:
    'The dial clicks. Inside: a torn note and a brass key.',
  note: '“The safe opens to the year the light first burned.”',
  painting:
    'A portrait of the first keeper, stern under the lamp. The brass plaque reads: EST. 1897.',
  paintingSwung: 'The painting swings aside on its hinge. A wall safe hides behind it.',
  safeLocked: 'A wall safe with a four-digit keypad. It wants a year.',
  safeOpen: 'The safe sighs open. Inside: a heavy iron key.',
  logbook:
    'Logbook, E. Marlowe, Keeper of the Light.\n' +
    '“The door answers to the keeper’s name — three letters, no more.”',
  doorLocked:
    'Two bolts and three letter wheels. The door will not move until the bolts are drawn and the wheels spell the keeper’s name.',
  doorBoltBrass: 'The brass key turns. The lower bolt slides free.',
  doorBoltIron: 'The iron key turns. The upper bolt slides free.',
  doorNoKey: 'This bolt needs its key. You don’t have it yet.',
  doorWrongName: 'The wheels are wrong. The door holds fast.',
  doorNoBolts: 'The bolts are still drawn. The door holds fast.',
  keypadWrong: 'Wrong. The dial resets.',
  keypadHint: 'Enter the code, digit by digit.',

  hintButton: 'Hint',
  hints: [
    'Look at the clock. A stopped clock is still right about one thing.',
    'The drawer wants three digits. The clock is stopped at 4:17.',
    'The torn note says the safe opens to the year the light first burned. The plaque under the painting has a year.',
    'The safe wants four digits: 1897.',
    'Read the logbook on the desk. The door answers to the keeper’s name — three letters.',
    'Two keys, two bolts, then the wheels: M — A — R.',
  ],
};

// Progress stages, in order. The hint text follows the earliest unfinished one.
export const STAGES = ['clock', 'drawer', 'painting', 'safe', 'logbook', 'door'];
