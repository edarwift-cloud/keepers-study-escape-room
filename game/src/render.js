// The Keeper's Study — renderer, part 1: the room itself.
// Everything is drawn in canvas 2D from the state: no image files, no
// fonts from the network, no assets at all. The same draw() call paints
// the live game and the frozen frame a screenshot takes.

import { PALETTE, TEXTS, VIEW_W, VIEW_H } from './config.js';
import {
  HOTSPOTS,
  INVENTORY_BAR,
  INVENTORY_SLOTS,
  HINT_BUTTON,
  MODAL,
  MODAL_CLOSE,
  KEYPAD,
  WHEELS,
  WHEEL_UP,
  WHEEL_DOWN,
  DOOR_TRY,
  BOLT_SLOTS,
  SWING_BUTTON,
  inside,
} from './layout.js';
import { messageVisible, hasItem, hintIndex } from './state.js';
import { examineText } from './puzzles.js';

// --- small drawing helpers ------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrapLines(ctx, str, maxWidth) {
  const out = [];
  for (const para of str.split('\n')) {
    const words = para.split(' ');
    let line = '';
    for (const word of words) {
      const test = line === '' ? word : `${line} ${word}`;
      if (ctx.measureText(test).width > maxWidth && line !== '') {
        out.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  return out;
}

function paragraph(ctx, str, x, y, maxWidth, size, color, lineHeight) {
  ctx.fillStyle = color;
  ctx.font = `${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const lines = wrapLines(ctx, str, maxWidth);
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  return lines.length;
}

// Deterministic rain: the same (i, t) always draws the same drop, so a
// frozen screenshot is stable run after run.
function rainDrop(i, t, w, h) {
  const x = ((i * 137.5 + t * 0.12) % (w + 40)) - 20;
  const y = ((i * 89.3 + t * 0.55) % (h + 40)) - 20;
  return [x, y];
}

// --- the room --------------------------------------------------------------

function drawRoom(ctx, state, t) {
  // Wall and floor.
  ctx.fillStyle = PALETTE.wall;
  ctx.fillRect(0, 0, VIEW_W, 520);
  ctx.fillStyle = PALETTE.wallPanel;
  for (let x = 0; x < VIEW_W; x += 160) {
    ctx.fillRect(x + 8, 12, 144, 496);
  }
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(0, 508, VIEW_W, 14);
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, 522, VIEW_W, 142);
  ctx.fillStyle = PALETTE.floorDark;
  for (let y = 540; y < 664; y += 28) ctx.fillRect(0, y, VIEW_W, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let x = 0; x < VIEW_W; x += 220) ctx.fillRect(x, 522, 3, 142);

  drawWindow(ctx, t);
  drawClock(ctx);
  drawShelf(ctx);
  drawDesk(ctx, state);
  drawPaintingAndSafe(ctx, state);
  drawDoor(ctx, state);
  drawRug(ctx);
  drawInventory(ctx, state, t);
  drawMessage(ctx, state, t);
}

function drawWindow(ctx, t) {
  const r = HOTSPOTS.window;
  ctx.fillStyle = '#101826';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  // The lighthouse beam sweeps past, slow and patient.
  const sweep = (t / 9000) % 1;
  const bx = r.x + sweep * r.w;
  ctx.fillStyle = 'rgba(255, 220, 140, 0.20)';
  ctx.beginPath();
  ctx.moveTo(bx, r.y);
  ctx.lineTo(bx + 46, r.y + r.h);
  ctx.lineTo(bx - 46, r.y + r.h);
  ctx.closePath();
  ctx.fill();
  // Rain on the glass.
  ctx.strokeStyle = 'rgba(143, 179, 217, 0.55)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 42; i++) {
    const [x, y] = rainDrop(i, t, r.w, r.h);
    ctx.beginPath();
    ctx.moveTo(r.x + x, r.y + y);
    ctx.lineTo(r.x + x - 5, r.y + y + 16);
    ctx.stroke();
  }
  // Frame and mullions.
  ctx.strokeStyle = PALETTE.wood;
  ctx.lineWidth = 10;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(r.x + r.w / 2, r.y);
  ctx.lineTo(r.x + r.w / 2, r.y + r.h);
  ctx.moveTo(r.x, r.y + r.h / 2);
  ctx.lineTo(r.x + r.w, r.y + r.h / 2);
  ctx.stroke();
  text(ctx, 'the storm', r.x + r.w / 2, r.y + r.h + 18, 15, PALETTE.muted, 'center', false);
}

function drawClock(ctx) {
  const r = HOTSPOTS.clock;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  // Brass rim, cream face.
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.arc(cx, cy, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#efe6cc';
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  ctx.fill();
  // Tick marks.
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * 44, cy - Math.cos(a) * 44);
    ctx.lineTo(cx + Math.sin(a) * 50, cy - Math.cos(a) * 50);
    ctx.stroke();
  }
  // Stopped at 4:17 — hour hand just past 4, minute hand on 17.
  const hourA = ((4 + 17 / 60) / 12) * Math.PI * 2;
  const minA = (17 / 60) * Math.PI * 2;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(hourA) * 26, cy - Math.cos(hourA) * 26);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(minA) * 42, cy - Math.cos(minA) * 42);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '4:17', cx, cy + 68, 15, PALETTE.muted);
}

function drawShelf(ctx) {
  const r = HOTSPOTS.shelf;
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(r.x, r.y, r.w, 10);
  const spineColors = ['#7a3b2e', '#3e5a44', '#5b4a7a', '#8a6d1d', '#2e4a5a', '#6b2e4a'];
  for (let shelf = 0; shelf < 3; shelf++) {
    const y = r.y + 22 + shelf * 56;
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(r.x + 6, y + 40, r.w - 12, 8);
    for (let b = 0; b < 8; b++) {
      ctx.fillStyle = spineColors[(shelf * 8 + b) % spineColors.length];
      const bw = 16 + ((b * 7) % 10);
      ctx.fillRect(r.x + 12 + b * 24, y + 40 - 34 + (b % 3), bw, 34 - (b % 3));
    }
  }
  // A jar of lamp oil on the bottom shelf.
  ctx.fillStyle = 'rgba(220, 190, 120, 0.85)';
  rr(ctx, r.x + 150, r.y + 132, 34, 40, 6);
  ctx.fill();
  text(ctx, 'logbooks & oil', r.x + r.w / 2, r.y + r.h + 2, 14, PALETTE.muted);
}

function drawDesk(ctx, state) {
  // Lamp glow on the left end of the desk.
  const glow = ctx.createRadialGradient(430, 400, 10, 430, 400, 190);
  glow.addColorStop(0, 'rgba(255, 184, 77, 0.30)');
  glow.addColorStop(1, 'rgba(255, 184, 77, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(240, 210, 380, 380);
  // Desk top and legs.
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(380, 440, 520, 26);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(396, 466, 22, 150);
  ctx.fillRect(862, 466, 22, 150);
  // Lamp.
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(424, 396, 10, 46);
  ctx.fillStyle = PALETTE.lampGlow;
  ctx.beginPath();
  ctx.moveTo(408, 398);
  ctx.lineTo(452, 398);
  ctx.lineTo(442, 366);
  ctx.lineTo(418, 366);
  ctx.closePath();
  ctx.fill();
  // Drawer front with its three-digit dial.
  const d = HOTSPOTS.drawer;
  ctx.fillStyle = state.drawerOpen ? '#7a5a35' : PALETTE.wood;
  ctx.fillRect(d.x, d.y, d.w, d.h);
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(d.x, d.y, d.w, d.h);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(d.x + d.w / 2, d.y + 26, 7, 0, Math.PI * 2);
  ctx.fill();
  if (state.drawerOpen) {
    text(ctx, 'open — note & brass key taken', d.x + d.w / 2, d.y + 56, 14, PALETTE.paper);
  } else {
    const shown = state.drawerCode.padEnd(3, '–');
    text(ctx, shown.split('').join('  '), d.x + d.w / 2, d.y + 56, 20, PALETTE.paper, 'center', true);
  }
  // The logbook, open on the desk.
  const l = HOTSPOTS.logbook;
  ctx.fillStyle = PALETTE.paper;
  rr(ctx, l.x, l.y, l.w, l.h, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(l.x + l.w / 2, l.y + 4);
  ctx.lineTo(l.x + l.w / 2, l.y + l.h - 4);
  ctx.stroke();
  text(ctx, 'E. Marlowe', l.x + l.w / 2, l.y + l.h / 2, 13, PALETTE.ink, 'center', true);
}

function drawPaintingAndSafe(ctx, state) {
  const p = HOTSPOTS.painting;
  if (!state.paintingSwung) {
    // Gilt frame, dark portrait, brass plaque.
    ctx.fillStyle = '#8a6d1d';
    ctx.fillRect(p.x - 8, p.y - 8, p.w + 16, p.h + 16);
    ctx.fillStyle = '#1c2436';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    // The keeper's silhouette and his lighthouse.
    ctx.fillStyle = '#0e1420';
    ctx.beginPath();
    ctx.arc(p.x + 118, p.y + 66, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(p.x + 96, p.y + 90, 44, 62);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(p.x + 176, p.y + 30, 10, 84);
    ctx.beginPath();
    ctx.arc(p.x + 181, p.y + 28, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    rr(ctx, p.x + 74, p.y + p.h - 30, 90, 22, 3);
    ctx.fill();
    text(ctx, 'EST. 1897', p.x + 119, p.y + p.h - 19, 14, PALETTE.ink, 'center', true);
  } else {
    // Swung aside: the painting hangs at an angle to the left.
    ctx.save();
    ctx.translate(p.x + 10, p.y + 10);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#8a6d1d';
    ctx.fillRect(-8, -8, p.w + 16, p.h + 16);
    ctx.fillStyle = '#1c2436';
    ctx.fillRect(0, 0, p.w, p.h);
    ctx.restore();
    // The wall safe behind it.
    const s = HOTSPOTS.safe;
    ctx.fillStyle = '#3a3f45';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeStyle = '#22262b';
    ctx.lineWidth = 4;
    ctx.strokeRect(s.x, s.y, s.w, s.h);
    if (state.safeOpen) {
      ctx.fillStyle = '#14171a';
      ctx.fillRect(s.x + 14, s.y + 14, s.w - 28, s.h - 28);
      text(ctx, 'empty', s.x + s.w / 2, s.y + s.h / 2, 16, PALETTE.muted);
    } else {
      ctx.fillStyle = '#22262b';
      ctx.beginPath();
      ctx.arc(s.x + 52, s.y + s.h / 2, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(s.x + 52, s.y + s.h / 2, 8, 0, Math.PI * 2);
      ctx.fill();
      const shown = state.safeCode.padEnd(4, '–');
      text(ctx, shown.split('').join(' '), s.x + 118, s.y + s.h / 2, 20, PALETTE.paper, 'center', true);
    }
  }
}

function drawDoor(ctx, state) {
  const r = HOTSPOTS.door;
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(r.x - 10, r.y - 10, r.w + 20, r.h + 14);
  ctx.fillStyle = '#5d3f24';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = '#4a2f1a';
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  // Two bolts: brass below, iron above. A drawn bolt slides aside.
  bolt(ctx, r.x + 18, r.y + 96, state.bolts.upper, PALETTE.iron, 'iron');
  bolt(ctx, r.x + 18, r.y + 300, state.bolts.lower, PALETTE.brass, 'brass');
  // Letter wheels, small, on the door itself.
  text(ctx, state.dials.join('  '), r.x + r.w / 2, r.y + 200, 30, PALETTE.paper, 'center', true);
  text(ctx, 'the keeper’s name', r.x + r.w / 2, r.y + 232, 14, PALETTE.muted);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(r.x + r.w - 26, r.y + r.h / 2, 7, 0, Math.PI * 2);
  ctx.fill();
}

function bolt(ctx, x, y, drawn, color, label) {
  ctx.fillStyle = '#2c2118';
  rr(ctx, x, y, 92, 26, 4);
  ctx.fill();
  ctx.fillStyle = color;
  rr(ctx, x + (drawn ? 46 : 6), y + 4, 40, 18, 3);
  ctx.fill();
  text(ctx, label, x + 46, y + 38, 12, PALETTE.muted);
}

function drawRug(ctx) {
  ctx.fillStyle = '#5a2e2e';
  ctx.beginPath();
  ctx.ellipse(640, 628, 260, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(640, 628, 230, 19, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// --- inventory, hint and message -------------------------------------------

const ITEM_LABELS = { note: 'torn note', brass: 'brass key', iron: 'iron key' };

function drawItemIcon(ctx, id, x, y) {
  if (id === 'note') {
    ctx.fillStyle = PALETTE.paper;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.12);
    ctx.fillRect(-16, -12, 32, 24);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11, -4);
    ctx.lineTo(11, -4);
    ctx.moveTo(-11, 3);
    ctx.lineTo(6, 3);
    ctx.stroke();
    ctx.restore();
  } else {
    const color = id === 'brass' ? PALETTE.brass : PALETTE.iron;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x - 8, y, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 22, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 16, y);
    ctx.lineTo(x + 16, y + 8);
    ctx.moveTo(x + 22, y);
    ctx.lineTo(x + 22, y + 8);
    ctx.stroke();
  }
}

function drawInventory(ctx, state, t) {
  const bar = INVENTORY_BAR;
  ctx.fillStyle = 'rgba(12, 10, 8, 0.88)';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(bar.x, bar.y, bar.w, 2);
  text(ctx, 'INVENTORY', 1060, bar.y + 28, 15, PALETTE.muted, 'right', true);
  state.inventory.forEach((id, i) => {
    const slot = INVENTORY_SLOTS[i];
    if (!slot) return;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 1.5;
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 6);
    ctx.stroke();
    drawItemIcon(ctx, id, slot.x + 28, slot.y + 20);
    text(ctx, ITEM_LABELS[id], slot.x + 52, slot.y + 21, 14, PALETTE.text, 'left');
  });
  // Hint button: it glows once the room has stalled.
  const hb = HINT_BUTTON;
  const glow = state.hintReady;
  ctx.fillStyle = glow ? PALETTE.brass : '#3a3128';
  rr(ctx, hb.x, hb.y, hb.w, hb.h, 8);
  ctx.fill();
  if (glow) {
    ctx.strokeStyle = PALETTE.lampGlow;
    ctx.lineWidth = 2 + Math.sin(t / 300) * 1;
    rr(ctx, hb.x, hb.y, hb.w, hb.h, 8);
    ctx.stroke();
  }
  text(ctx, TEXTS.hintButton, hb.x + hb.w / 2, hb.y + 21, 16, glow ? PALETTE.ink : PALETTE.muted, 'center', true);
}

function drawMessage(ctx, state, t) {
  if (!messageVisible(state, t)) return;
  const lines = wrapLines(ctx, state.message, 900);
  const y = 600 - lines.length * 12;
  ctx.font = '18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    const w = ctx.measureText(line).width;
    ctx.fillStyle = 'rgba(8, 8, 12, 0.78)';
    rr(ctx, 640 - w / 2 - 14, y + i * 26 - 13, w + 28, 26, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(line, 640, y + i * 26);
  });
}

// --- modals ----------------------------------------------------------------

function drawModalShell(ctx, state, t, title) {
  ctx.fillStyle = PALETTE.modalDim;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  let dx = 0;
  if (state.shake > t) dx = Math.sin(t / 28) * 7;
  ctx.save();
  ctx.translate(dx, 0);
  ctx.fillStyle = PALETTE.modalPanel;
  rr(ctx, MODAL.x, MODAL.y, MODAL.w, MODAL.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.modalEdge;
  ctx.lineWidth = 2;
  rr(ctx, MODAL.x, MODAL.y, MODAL.w, MODAL.h, 12);
  ctx.stroke();
  text(ctx, title, MODAL.x + MODAL.w / 2, MODAL.y + 34, 24, PALETTE.text, 'center', true);
  // Close button.
  ctx.fillStyle = '#3a3128';
  rr(ctx, MODAL_CLOSE.x, MODAL_CLOSE.y, MODAL_CLOSE.w, MODAL_CLOSE.h, 8);
  ctx.fill();
  text(ctx, '✕', MODAL_CLOSE.x + 20, MODAL_CLOSE.y + 21, 18, PALETTE.text);
  return dx;
}

function drawExamineModal(ctx, state, t, title, body) {
  drawModalShell(ctx, state, t, title);
  paragraph(ctx, body, MODAL.x + 48, MODAL.y + 96, MODAL.w - 96, 21, PALETTE.text, 34);
  text(ctx, 'click anywhere to close', MODAL.x + MODAL.w / 2, MODAL.y + MODAL.h - 40, 15, PALETTE.muted);
  ctx.restore();
}

function drawKeypadModal(ctx, state, t, title, code, maxLen, hint) {
  drawModalShell(ctx, state, t, title);
  // Entry line: the digits so far, dashed for the rest.
  ctx.fillStyle = '#14100c';
  rr(ctx, KEYPAD.entry.x, KEYPAD.entry.y, KEYPAD.entry.w, KEYPAD.entry.h, 8);
  ctx.fill();
  const shown = code.padEnd(maxLen, '–');
  text(ctx, shown.split('').join('   '), KEYPAD.entry.x + KEYPAD.entry.w / 2, KEYPAD.entry.y + 29, 30, PALETTE.paper, 'center', true);
  // Digit grid: 1-9, then C, 0, backspace.
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
  keys.forEach((key, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = KEYPAD.ox + col * (KEYPAD.kw + KEYPAD.gap);
    const y = KEYPAD.oy + row * (KEYPAD.kh + KEYPAD.gap);
    ctx.fillStyle = '#3a3128';
    rr(ctx, x, y, KEYPAD.kw, KEYPAD.kh, 8);
    ctx.fill();
    text(ctx, key, x + KEYPAD.kw / 2, y + KEYPAD.kh / 2 + 1, 24, PALETTE.text, 'center', true);
  });
  text(ctx, hint, MODAL.x + MODAL.w / 2, MODAL.y + MODAL.h - 40, 15, PALETTE.muted);
  ctx.restore();
}

function drawPaintingModal(ctx, state, t) {
  drawModalShell(ctx, state, t, 'The First Keeper');
  // The portrait, large.
  ctx.fillStyle = '#1c2436';
  ctx.fillRect(MODAL.x + 120, MODAL.y + 70, 360, 220);
  ctx.fillStyle = '#0e1420';
  ctx.beginPath();
  ctx.arc(MODAL.x + 300, MODAL.y + 150, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(MODAL.x + 258, MODAL.y + 190, 84, 100);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(MODAL.x + 420, MODAL.y + 96, 14, 120);
  ctx.beginPath();
  ctx.arc(MODAL.x + 427, MODAL.y + 92, 20, 0, Math.PI * 2);
  ctx.fill();
  paragraph(ctx, TEXTS.painting, MODAL.x + 48, MODAL.y + 316, MODAL.w - 96, 20, PALETTE.text, 32);
  ctx.fillStyle = PALETTE.brass;
  rr(ctx, SWING_BUTTON.x, SWING_BUTTON.y, SWING_BUTTON.w, SWING_BUTTON.h, 10);
  ctx.fill();
  text(ctx, 'Swing the painting aside', SWING_BUTTON.x + SWING_BUTTON.w / 2, SWING_BUTTON.y + 27, 19, PALETTE.ink, 'center', true);
  ctx.restore();
}

function drawDoorModal(ctx, state, t) {
  drawModalShell(ctx, state, t, 'The Door');
  // Bolt slots: click to turn the key you carry.
  BOLT_SLOTS.forEach((slot, i) => {
    const which = i === 0 ? 'lower' : 'upper';
    const key = i === 0 ? 'brass' : 'iron';
    const done = state.bolts[which];
    ctx.fillStyle = done ? '#2e4a2e' : '#3a3128';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.fill();
    if (done) {
      text(ctx, '✓ bolt drawn', slot.x + slot.w / 2, slot.y + 29, 17, PALETTE.ok, 'center', true);
    } else if (hasItem(state, key)) {
      text(ctx, `turn ${key} key`, slot.x + slot.w / 2, slot.y + 29, 17, PALETTE.text, 'center', true);
    } else {
      text(ctx, `${key} key needed`, slot.x + slot.w / 2, slot.y + 29, 17, PALETTE.muted, 'center', true);
    }
  });
  text(ctx, 'Spell the keeper’s name:', MODAL.x + MODAL.w / 2, 284, 15, PALETTE.muted);
  // Three letter wheels with up/down arrows.
  WHEELS.forEach((wheel, i) => {
    const up = WHEEL_UP(i);
    const down = WHEEL_DOWN(i);
    ctx.fillStyle = '#3a3128';
    rr(ctx, up.x, up.y, up.w, up.h, 6);
    ctx.fill();
    text(ctx, '▲', up.x + up.w / 2, up.y + 18, 16, PALETTE.text);
    ctx.fillStyle = '#14100c';
    rr(ctx, wheel.x, wheel.y, wheel.w, wheel.h, 8);
    ctx.fill();
    ctx.strokeStyle = i === state.wheel ? PALETTE.brass : '#3a3128';
    ctx.lineWidth = i === state.wheel ? 3 : 1.5;
    rr(ctx, wheel.x, wheel.y, wheel.w, wheel.h, 8);
    ctx.stroke();
    text(ctx, state.dials[i], wheel.x + wheel.w / 2, wheel.y + wheel.h / 2 + 2, 56, PALETTE.paper, 'center', true);
    ctx.fillStyle = '#3a3128';
    rr(ctx, down.x, down.y, down.w, down.h, 6);
    ctx.fill();
    text(ctx, '▼', down.x + down.w / 2, down.y + 18, 16, PALETTE.text);
  });
  ctx.fillStyle = PALETTE.brass;
  rr(ctx, DOOR_TRY.x, DOOR_TRY.y, DOOR_TRY.w, DOOR_TRY.h, 10);
  ctx.fill();
  text(ctx, 'Try the handle', DOOR_TRY.x + DOOR_TRY.w / 2, DOOR_TRY.y + 27, 19, PALETTE.ink, 'center', true);
  ctx.restore();
}

function drawHintModal(ctx, state, t) {
  drawModalShell(ctx, state, t, 'A thought');
  const { hints } = TEXTS;
  const idx = Math.min(hintIndex(state), hints.length - 1);
  paragraph(ctx, hints[idx], MODAL.x + 48, MODAL.y + 120, MODAL.w - 96, 22, PALETTE.text, 36);
  text(ctx, 'click anywhere to close', MODAL.x + MODAL.w / 2, MODAL.y + MODAL.h - 40, 15, PALETTE.muted);
  ctx.restore();
}

function drawModal(ctx, state, t) {
  const m = state.modal;
  if (!m) return;
  switch (m.kind) {
    case 'examine':
      drawExamineModal(ctx, state, t, m.title, examineText(state, m.name));
      break;
    case 'keypad-drawer':
      drawKeypadModal(ctx, state, t, 'Desk Drawer', state.drawerCode, 3, TEXTS.keypadHint);
      break;
    case 'keypad-safe':
      drawKeypadModal(ctx, state, t, 'Wall Safe', state.safeCode, 4, TEXTS.keypadHint);
      break;
    case 'painting':
      drawPaintingModal(ctx, state, t);
      break;
    case 'door':
      drawDoorModal(ctx, state, t);
      break;
    case 'note':
      drawExamineModal(ctx, state, t, 'Torn Note', TEXTS.note);
      break;
    case 'hint':
      drawHintModal(ctx, state, t);
      break;
    default:
      break;
  }
}

// --- title and win screens ---------------------------------------------------

function drawTitle(ctx, state, t) {
  drawRoom(ctx, state, t);
  ctx.fillStyle = 'rgba(8, 8, 14, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const glow = ctx.createRadialGradient(640, 300, 20, 640, 300, 420);
  glow.addColorStop(0, 'rgba(255, 184, 77, 0.16)');
  glow.addColorStop(1, 'rgba(255, 184, 77, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, TEXTS.title, 640, 250, 64, PALETTE.text, 'center', true);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(520, 292, 240, 2);
  const lines = TEXTS.subtitle.split('\n');
  lines.forEach((line, i) => text(ctx, line, 640, 340 + i * 34, 22, PALETTE.muted));
  const pulse = 0.6 + 0.4 * Math.sin(t / 500);
  ctx.globalAlpha = pulse;
  text(ctx, TEXTS.begin, 640, 470, 26, PALETTE.lampGlow, 'center', true);
  ctx.globalAlpha = 1;
}

function drawWin(ctx, t) {
  // Dawn breaks through the open door.
  const dawn = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  dawn.addColorStop(0, '#2c3a55');
  dawn.addColorStop(0.55, '#c98f4e');
  dawn.addColorStop(1, '#f2d8a0');
  ctx.fillStyle = dawn;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255, 240, 200, 0.5)';
  ctx.beginPath();
  ctx.arc(960, 180, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.85)';
  rr(ctx, 290, 190, 700, 260, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  rr(ctx, 290, 190, 700, 260, 14);
  ctx.stroke();
  text(ctx, TEXTS.winTitle, 640, 250, 34, PALETTE.text, 'center', true);
  const lines = TEXTS.winBody.split('\n');
  lines.forEach((line, i) => text(ctx, line, 640, 310 + i * 32, 20, PALETTE.muted));
  const pulse = 0.6 + 0.4 * Math.sin(t / 500);
  ctx.globalAlpha = pulse;
  text(ctx, TEXTS.playAgain, 640, 520, 22, '#3a2a12', 'center', true);
  ctx.globalAlpha = 1;
}

// --- entry point ------------------------------------------------------------

// Draw one frame. `t` is milliseconds of game time; in shot mode the
// caller passes a fixed t, so the frame is identical every run.
export function draw(ctx, state, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'title') {
    drawTitle(ctx, state, t);
    return;
  }
  if (state.screen === 'win') {
    drawWin(ctx, t);
    return;
  }
  drawRoom(ctx, state, t);
  drawModal(ctx, state, t);
}
