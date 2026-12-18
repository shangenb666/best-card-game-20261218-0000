// Tideledger renderer: every screen drawn on one 1280x720 canvas — title, harbour
// chart, battle table, draft, and the settlement audit. Big type, priced cards,
// colour+shape suits, and a readable enemy intent are the house style: a frame must
// read at thumbnail size, because that is the size a screenshot is first judged at.
// Layout rects exported here are the same rects input.js hit-tests, so what is drawn
// is exactly what is clickable — there is no second, drifting copy of the geometry.
// Revised 2026-12-18: 6–8 card hands fan on-table; lantern dots compress; dead code cut.
import { SUITS, SUIT_KEYS, RARITY, headlineNumbers } from './cards.js';
import { CAPTAINS, CHART, NODE_LABEL, NODE_GLYPH, INTENTS, floodDamage } from './captains.js';
import { SCREEN, currentIntent, grade } from './state.js';

export const W = 1280;
export const H = 720;
const INK = '#eaf6fb';
const DIM = '#9fc3d4';
const GOLD = '#ffd98a';
const PANEL = 'rgba(8, 32, 48, 0.88)';
const EDGE = 'rgba(120, 200, 225, 0.35)';

// ---- shared layout (input.js hit-tests against these same rects) ----
export const LAYOUT = {
  endTurn: { x: 1064, y: 548, w: 200, h: 92 },
  menu: [
    { id: 'new', label: 'NEW VOYAGE', x: 440, y: 612, w: 190, h: 56 },
    { id: 'how', label: 'HOW TO PLAY', x: 646, y: 612, w: 190, h: 56 },
    { id: 'sound', label: 'SOUND: ON', x: 852, y: 612, w: 170, h: 56 },
  ],
  skipDraft: { x: 540, y: 622, w: 200, h: 54 },
  again: { x: 465, y: 640, w: 350, h: 56 },
};
export function handCardRect(index, count) {
  const w = 168, h = 232, gap = 14;
  // Five cards sit side by side; a drawn-up hand of six to eight overlaps like a
  // real fan instead of marching off both edges of the table. The step shrinks,
  // the card size does not, so faces stay readable and hover lift reveals the rest.
  const step = count <= 5 ? w + gap : Math.min(w + gap, (920 - w) / (count - 1));
  const total = w + (count - 1) * step;
  return { x: (W - total) / 2 - 60 + index * step, y: 472, w, h };
}
export function draftCardRect(index) {
  return { x: 250 + index * 270, y: 168, w: 230, h: 318 };
}
export function nodePoint(node) {
  return { x: 40 + node.x * 820, y: 92 + node.y * 340 };
}

// ---- small drawing helpers ----
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h, fill = PANEL) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function text(ctx, str, x, y, size, colour = INK, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrapText(ctx, str, x, y, maxWidth, size, colour, lineHeight, align = 'left') {
  ctx.font = `600 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, cy, size, colour, align, 600);
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) text(ctx, line, x, cy, size, colour, align, 600);
  return cy;
}
function chip(ctx, x, y, label, value, colour = GOLD) {
  ctx.font = '800 14px "Trebuchet MS", "Segoe UI", sans-serif';
  const labelW = ctx.measureText(label).width;
  ctx.font = '800 17px "Trebuchet MS", "Segoe UI", sans-serif';
  const valueW = ctx.measureText(String(value)).width;
  const w = 14 + labelW + 7 + valueW + 14;
  rr(ctx, x, y, w, 32, 16);
  ctx.fillStyle = 'rgba(6, 24, 38, 0.9)';
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.stroke();
  text(ctx, label, x + 14, y + 17, 14, DIM, 'left', 800);
  text(ctx, String(value), x + 14 + labelW + 7, y + 17, 17, colour, 'left', 800);
  return w;
}
function bar(ctx, x, y, w, h, frac, colour, label) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(4, 16, 26, 0.9)';
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.stroke();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 2) {
    rr(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2);
    ctx.fillStyle = colour;
    ctx.fill();
  }
  if (label) text(ctx, label, x + w / 2, y + h / 2 + 1, Math.min(19, h - 4), '#ffffff', 'center', 900);
}

/** Suit shapes, drawn not typed: wave, flame, swirl, anchor — plus sword/shield/cross/coin/cards. */
export function glyph(ctx, shape, x, y, s, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = Math.max(2, s * 0.14);
  ctx.lineCap = 'round';
  if (shape === 'wave') {
    for (const dy of [-0.32, 0.05, 0.42]) {
      ctx.beginPath();
      for (let i = 0; i <= 20; i += 1) {
        const px = -s + (2 * s * i) / 20;
        const py = dy * s + Math.sin((i / 20) * Math.PI * 2) * s * 0.16;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (shape === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.25, s * 0.62, s * 0.55, 0, s * 0.85);
    ctx.bezierCurveTo(-s * 0.62, s * 0.55, -s * 0.75, -s * 0.25, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 230, 170, 0.9)';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.38, s * 0.3, s * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'swirl') {
    ctx.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const a = (i / 40) * Math.PI * 3.4;
      const r = s * (0.12 + 0.85 * (i / 40));
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * 0.82;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (shape === 'anchor') {
    ctx.beginPath(); ctx.arc(0, -s * 0.68, s * 0.26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.42); ctx.lineTo(0, s * 0.8);
    ctx.moveTo(-s * 0.55, -s * 0.08); ctx.lineTo(s * 0.55, -s * 0.08);
    ctx.moveTo(-s * 0.82, s * 0.28);
    ctx.quadraticCurveTo(-s * 0.8, s * 0.85, 0, s * 0.85);
    ctx.quadraticCurveTo(s * 0.8, s * 0.85, s * 0.82, s * 0.28);
    ctx.stroke();
  } else if (shape === 'sword') {
    ctx.beginPath();
    ctx.moveTo(s * 0.7, -s * 0.9); ctx.lineTo(s * 0.85, -s * 0.15); ctx.lineTo(-s * 0.35, s * 0.55);
    ctx.lineTo(-s * 0.55, s * 0.35); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.15, s * 0.75); ctx.lineTo(s * 0.35, s * 0.25);
    ctx.moveTo(-s * 0.55, s * 0.55); ctx.lineTo(-s * 0.85, s * 0.9);
    ctx.stroke();
  } else if (shape === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9); ctx.lineTo(s * 0.75, -s * 0.6); ctx.lineTo(s * 0.75, s * 0.15);
    ctx.quadraticCurveTo(s * 0.75, s * 0.75, 0, s * 0.95);
    ctx.quadraticCurveTo(-s * 0.75, s * 0.75, -s * 0.75, s * 0.15);
    ctx.lineTo(-s * 0.75, -s * 0.6); ctx.closePath(); ctx.fill();
  } else if (shape === 'cross') {
    ctx.fillRect(-s * 0.28, -s * 0.9, s * 0.56, s * 1.8);
    ctx.fillRect(-s * 0.9, -s * 0.28, s * 1.8, s * 0.56);
  } else if (shape === 'coin') {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90, 60, 0, 0.8)';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.58, 0, Math.PI * 2); ctx.stroke();
  } else if (shape === 'cards') {
    for (const dx of [-0.42, 0, 0.42]) {
      rr(ctx, dx * s - s * 0.34, -s * 0.72, s * 0.68, s * 1.44, s * 0.12);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** One priced card face. scale follows width, so draft cards reuse the hand layout bigger. */
export function cardFace(ctx, x, y, w, h, card, opts = {}) {
  const suit = SUITS[card.suit];
  const k = w / 168;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.lift ? 26 : 12;
  ctx.shadowOffsetY = opts.lift ? 14 : 6;
  rr(ctx, x, y, w, h, 14 * k);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#fdf6e3');
  grad.addColorStop(1, '#f0dfba');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 3 * k;
  ctx.strokeStyle = suit.dark;
  ctx.stroke();
  // suit header band
  rr(ctx, x + 5 * k, y + 5 * k, w - 10 * k, 40 * k, 10 * k);
  ctx.fillStyle = suit.colour;
  ctx.fill();
  glyph(ctx, suit.shape, x + w - 24 * k, y + 25 * k, 13 * k, '#ffffff');
  text(ctx, suit.label, x + w - 44 * k, y + 26 * k, 13 * k, '#ffffff', 'right', 900);
  // name
  wrapText(ctx, card.name.toUpperCase(), x + 12 * k, y + 60 * k, w - 24 * k, 17 * k, '#20303c', 19 * k);
  // art window: big suit glyph over harbour stripes
  const ay = y + 86 * k, ah = 52 * k;
  rr(ctx, x + 10 * k, ay, w - 20 * k, ah, 9 * k);
  const ag = ctx.createLinearGradient(x, ay, x, ay + ah);
  ag.addColorStop(0, suit.dark);
  ag.addColorStop(1, '#0a2436');
  ctx.fillStyle = ag;
  ctx.fill();
  ctx.save();
  rr(ctx, x + 10 * k, ay, w - 20 * k, ah, 9 * k);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2 * k;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    for (let j = 0; j <= 24; j += 1) {
      const px = x + 10 * k + ((w - 20 * k) * j) / 24;
      const py = ay + ah * (0.3 + i * 0.2) + Math.sin(j * 0.9 + i) * 3 * k;
      if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  glyph(ctx, suit.shape, x + w / 2, ay + ah / 2, 24 * k, suit.colour);
  ctx.restore();
  // headline numbers, the priced decision
  const nums = headlineNumbers(card);
  const ny = ay + ah + 22 * k;
  nums.forEach(([label, value], i) => {
    const cx = x + (w / (nums.length + 1)) * (i + 1);
    text(ctx, String(value), cx, ny, 30 * k, '#16242e', 'center', 900);
    text(ctx, label, cx, ny + 23 * k, 12 * k, suit.dark, 'center', 900);
  });
  // printed text + rarity/price footer, kept clear of each other
  wrapText(ctx, card.text, x + 12 * k, ny + 40 * k, w - 24 * k, 12.5 * k, '#41525e', 15 * k);
  text(ctx, RARITY[card.rarity], x + 12 * k, y + h - 10 * k, 11 * k, suit.dark, 'left', 900);
  text(ctx, `${card.price}g`, x + w - 12 * k, y + h - 10 * k, 13 * k, '#8a6a14', 'right', 900);
  // cost orb: lanterns, top-left, red when unaffordable
  const afford = opts.affordable !== false;
  ctx.beginPath();
  ctx.arc(x + 24 * k, y + 24 * k, 20 * k, 0, Math.PI * 2);
  ctx.fillStyle = afford ? '#ffb52e' : '#8c3b34';
  ctx.fill();
  ctx.lineWidth = 3 * k;
  ctx.strokeStyle = '#5c3d05';
  ctx.stroke();
  text(ctx, String(card.cost), x + 24 * k, y + 25 * k, 24 * k, '#2c1d02', 'center', 900);
  if (opts.key) {
    rr(ctx, x + w / 2 - 15 * k, y - 13 * k, 30 * k, 26 * k, 7 * k);
    ctx.fillStyle = '#0a2436';
    ctx.fill();
    ctx.strokeStyle = EDGE;
    ctx.stroke();
    text(ctx, opts.key, x + w / 2, y, 16 * k, GOLD, 'center', 900);
  }
  if (!afford) {
    rr(ctx, x, y, w, h, 14 * k);
    ctx.fillStyle = 'rgba(10, 20, 30, 0.45)';
    ctx.fill();
  }
  if (opts.glow) {
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 16 * k);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

export function cardBack(ctx, x, y, w, h, angle = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  rr(ctx, -w / 2, -h / 2, w, h, 10);
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  g.addColorStop(0, '#14486b');
  g.addColorStop(1, '#0a2c44');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#7fc7de';
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 8);
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.7)';
  ctx.stroke();
  glyph(ctx, 'anchor', 0, 0, Math.min(w, h) * 0.3, GOLD);
  ctx.restore();
}

function backdrop(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d3350');
  g.addColorStop(0.55, '#0a2a42');
  g.addColorStop(1, '#061a2a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // moon + harbour silhouettes
  ctx.beginPath(); ctx.arc(1160, 86, 34, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 240, 200, 0.92)'; ctx.fill();
  ctx.beginPath(); ctx.arc(1146, 76, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#0d3350'; ctx.fill();
  ctx.fillStyle = 'rgba(5, 20, 33, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (const [x, y] of [[90, 430], [150, 452], [230, 408], [300, 448], [420, 424], [560, 456], [700, 418], [840, 452], [980, 426], [1120, 454], [1280, 432]]) ctx.lineTo(x, y);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  // masts with lanterns
  for (const mx of [180, 520, 900, 1180]) {
    ctx.strokeStyle = 'rgba(5, 20, 33, 0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(mx, 470); ctx.lineTo(mx, 330); ctx.stroke();
    const flicker = 0.75 + Math.sin(time / 240 + mx) * 0.25;
    ctx.beginPath(); ctx.arc(mx, 322, 7, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 181, 46, ${flicker})`; ctx.fill();
    ctx.beginPath(); ctx.arc(mx, 322, 20, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 181, 46, ${0.14 * flicker})`; ctx.fill();
  }
  // moving wave lines
  ctx.strokeStyle = 'rgba(90, 190, 220, 0.16)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row += 1) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 520 + row * 42 + Math.sin(x / 90 + time / 700 + row * 1.7) * 6;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function topBar(ctx, run, rightLabel) {
  ctx.fillStyle = 'rgba(5, 22, 36, 0.92)';
  ctx.fillRect(0, 0, W, 48);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 48, W, 2);
  glyph(ctx, 'anchor', 30, 25, 15, GOLD);
  text(ctx, 'TIDELEDGER', 54, 26, 24, INK, 'left', 900);
  text(ctx, 'harbour cards', 212, 27, 15, DIM, 'left', 700);
  let x = 330;
  ctx.font = '800 14px "Trebuchet MS", sans-serif';
  const node = run.nodeIndex >= 0 ? `${run.nodeIndex + 1} / ${CHART.length}` : `— / ${CHART.length}`;
  x += chip(ctx, x, 8, 'NODE', node, INK) + 10;
  x += chip(ctx, x, 8, 'HP', `${run.hp}/${run.maxHp}`, run.hp <= 18 ? '#ff8a7a' : '#7ee787') + 10;
  x += chip(ctx, x, 8, 'GOLD', `${run.gold}g`) + 10;
  x += chip(ctx, x, 8, 'SCORE', run.score, INK) + 10;
  x += chip(ctx, x, 8, 'STREAK', run.streak, '#f0762b') + 10;
  chip(ctx, x, 8, 'DECK', run.deck.length, INK);
  if (rightLabel) text(ctx, rightLabel, W - 18, 26, 16, GOLD, 'right', 900);
}

// ---- title screen ----
function drawTitle(ctx, run, time, soundOn) {
  backdrop(ctx, time);
  text(ctx, 'TIDELEDGER', W / 2, 92, 92, INK, 'center', 900);
  text(ctx, 'H A R B O U R   C A R D S', W / 2, 146, 26, GOLD, 'center', 900);
  text(ctx, 'Read the captain\'s intent. Price your hand in lanterns. Balance the ledger before the tide collects.', W / 2, 182, 19, DIM, 'center', 600);
  // four suit cards fanned, one per suit
  const fan = [
    run.deck.find((c) => c.suit === 'tide'), run.deck.find((c) => c.suit === 'ember'),
    run.deck.find((c) => c.suit === 'gale'), run.deck.find((c) => c.suit === 'stone'),
  ];
  fan.forEach((card, i) => {
    const bob = Math.sin(time / 600 + i * 1.3) * 5;
    cardFace(ctx, 446 + i * 104, 232 + Math.abs(i - 1.5) * 16 + bob, 150, 208, card, { angle: (i - 1.5) * 0.07 });
  });
  // left: how a turn works, priced
  panel(ctx, 36, 216, 330, 372);
  text(ctx, 'HOW A TURN WORKS', 58, 246, 21, GOLD, 'left', 900);
  const rows = [
    ['1  READ', 'The captain shows one intent:\nSTRIKE 11, GUARD +9, SOAK 3…'],
    ['2  PRICE', 'You hold 3 lanterns. Every card\nprints its cost and its numbers.'],
    ['3  COMBINE', 'Three of one suit in a turn fires\na Surge. Soak ticks every turn.'],
    ['4  BEAT THE TIDE', 'From turn 7 the flood bites both\nsides, +2 harder every turn.'],
  ];
  rows.forEach(([head, body], i) => {
    const y = 292 + i * 74;
    text(ctx, head, 58, y, 18, INK, 'left', 900);
    body.split('\n').forEach((line, j) => text(ctx, line, 58, y + 26 + j * 21, 16, DIM, 'left', 600));
  });
  // right: the voyage in numbers + suit legend
  panel(ctx, 914, 216, 330, 372);
  text(ctx, 'THE VOYAGE, IN NUMBERS', 936, 246, 21, GOLD, 'left', 900);
  const facts = [
    ['72', 'cards, 4 suits × 18'],
    ['18', 'nodes on the chart'],
    ['12', 'captains, intent shown'],
    ['24', 'cards in your deck'],
    ['72 HP', 'your hull, priced in'],
  ];
  facts.forEach(([big, small], i) => {
    const y = 288 + i * 40;
    text(ctx, big, 936, y, 24, GOLD, 'left', 900);
    text(ctx, small, 1024, y, 16, DIM, 'left', 600);
  });
  SUIT_KEYS.forEach((key, i) => {
    const suit = SUITS[key];
    const x = 936 + (i % 2) * 162;
    const yy = 496 + Math.floor(i / 2) * 44;
    glyph(ctx, suit.shape, x + 14, yy, 13, suit.colour);
    text(ctx, suit.label, x + 36, yy, 16, suit.colour, 'left', 900);
  });
  // menu
  for (const btn of LAYOUT.menu) {
    const label = btn.id === 'sound' ? `SOUND: ${soundOn ? 'ON' : 'OFF'}` : btn.label;
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fillStyle = btn.id === 'new' ? '#ffb52e' : 'rgba(10, 42, 64, 0.95)';
    ctx.fill();
    ctx.strokeStyle = btn.id === 'new' ? '#5c3d05' : EDGE;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, 20, btn.id === 'new' ? '#2c1d02' : INK, 'center', 900);
  }
  text(ctx, 'Mouse or keys 1–5 play a card · E ends the turn · M sound · an original harbour game', W / 2, 694, 15, DIM, 'center', 600);
  if (run.message) text(ctx, run.message, W / 2, 560, 18, GOLD, 'center', 800);
}

// ---- harbour chart ----
function drawChart(ctx, run, time) {
  backdrop(ctx, time);
  topBar(ctx, run, 'THE HARBOUR CHART');
  panel(ctx, 16, 62, 884, 408);
  text(ctx, 'SAIL THE CHART — 18 NODES, ONE HARBOURMASTER', 40, 90, 21, GOLD, 'left', 900);
  // route
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  CHART.forEach((node, i) => {
    const p = nodePoint(node);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  const nextIndex = run.cleared.length ? Math.max(...run.cleared) + 1 : 0;
  CHART.forEach((node, i) => {
    const p = nodePoint(node);
    const done = run.cleared.includes(i);
    const isNext = i === nextIndex;
    const r = node.kind === 'boss' ? 27 : node.kind === 'elite' ? 23 : 20;
    if (isNext) {
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 9 + Math.sin(time / 220) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = done ? '#1d5c46' : isNext ? '#ffb52e' : 'rgba(10, 42, 64, 0.95)';
    ctx.fill();
    ctx.strokeStyle = done ? '#7ee787' : isNext ? '#5c3d05' : EDGE;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const glyphColour = done ? '#b8f4c8' : isNext ? '#2c1d02' : DIM;
    if (done) text(ctx, '✓', p.x, p.y + 1, 24, glyphColour, 'center', 900);
    else glyph(ctx, NODE_GLYPH[node.kind], p.x, p.y, r * 0.55, glyphColour);
    text(ctx, String(i + 1), p.x, p.y - r - 13, 14, isNext ? GOLD : DIM, 'center', 900);
  });
  // right panel: next node, priced; legend; deck by suit
  panel(ctx, 916, 62, 348, 408);
  const next = CHART[nextIndex];
  text(ctx, 'NEXT NODE', 940, 92, 17, DIM, 'left', 900);
  if (next) {
    text(ctx, `${nextIndex + 1} · ${NODE_LABEL[next.kind]}`, 940, 126, 27, INK, 'left', 900);
    const lines = [];
    if (next.captain !== undefined) {
      const cap = CAPTAINS[next.captain];
      lines.push(cap ? `${cap.name}` : '', cap ? `HP ${cap.hp} · reward ${cap.gold}g` : '');
    } else if (next.kind === 'draft') lines.push('Take 1 of 3 cards,', 'or skip for +15 gold.');
    else if (next.kind === 'rest') lines.push('Mend 18 HP in dry dock.');
    else if (next.kind === 'shop') lines.push('Three cards, printed prices.', `You hold ${run.gold}g.`);
    lines.filter(Boolean).forEach((line, i) => text(ctx, line, 940, 162 + i * 26, 18, DIM, 'left', 700));
    rr(ctx, 940, 226, 300, 54, 12);
    ctx.fillStyle = '#ffb52e'; ctx.fill();
    ctx.strokeStyle = '#5c3d05'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'SAIL THERE  →', 1090, 254, 22, '#2c1d02', 'center', 900);
  }
  text(ctx, 'YOUR DECK BY SUIT', 940, 322, 17, DIM, 'left', 900);
  SUIT_KEYS.forEach((key, i) => {
    const suit = SUITS[key];
    const count = run.deck.filter((c) => c.suit === key).length;
    const x = 940 + (i % 2) * 156;
    const y = 356 + Math.floor(i / 2) * 46;
    glyph(ctx, suit.shape, x + 13, y, 13, suit.colour);
    text(ctx, `${suit.label}  ${count}`, x + 34, y, 18, INK, 'left', 900);
  });
  text(ctx, `Deck ${run.deck.length} cards · gold ${run.gold}g · score ${run.score}`, 940, 452, 16, DIM, 'left', 700);
  // bottom: log + deck strip
  panel(ctx, 16, 484, 884, 220);
  text(ctx, 'SHIP\'S LOG', 40, 512, 18, GOLD, 'left', 900);
  run.log.slice(0, 6).forEach((entry, i) => text(ctx, entry.text, 40, 544 + i * 26, 17, entry.colour, 'left', 600));
  panel(ctx, 916, 484, 348, 220);
  text(ctx, 'LEGEND', 940, 512, 18, GOLD, 'left', 900);
  [['sword', 'Captain — intent shown'], ['flame', 'Elite — +14 HP, +25g'], ['cards', 'Draft — 1 of 3, or +15g'], ['cross', 'Dry dock — mend 18'], ['coin', 'Chandler — priced cards'], ['anchor', 'The Harbourmaster']].forEach(([shape, label], i) => {
    const y = 544 + i * 26;
    glyph(ctx, shape, 956, y, 11, GOLD);
    text(ctx, label, 980, y, 16, DIM, 'left', 600);
  });
  if (run.message) text(ctx, run.message, 458, 512, 18, '#7ee787', 'center', 900);
}

// ---- battle table ----
function drawBattle(ctx, run, time) {
  const b = run.battle;
  backdrop(ctx, time);
  topBar(ctx, run, `TURN ${b.turn} · ${b.kind.toUpperCase()}`);
  const intent = currentIntent(b);
  const intentMeta = INTENTS[intent.kind];
  // left: log
  panel(ctx, 16, 62, 240, 268);
  text(ctx, 'SHIP\'S LOG', 34, 86, 17, GOLD, 'left', 900);
  let logY = 114;
  for (const entry of run.log.slice(0, 6)) {
    if (logY > 312) break;
    logY = wrapText(ctx, entry.text, 34, logY, 206, 14.5, entry.colour, 17) + 21;
  }
  // left: player panel
  panel(ctx, 16, 342, 240, 118);
  text(ctx, 'YOU · LEDGER-KEEPER', 34, 364, 15, DIM, 'left', 900);
  bar(ctx, 34, 380, 204, 26, run.hp / run.maxHp, run.hp <= 18 ? '#ff5a4e' : '#3fae6a', `HP ${run.hp} / ${run.maxHp}`);
  const chips = [];
  if (b.playerBlock) chips.push([`BLOCK ${b.playerBlock}`, '#57b8ff']);
  if (b.strength) chips.push([`STR +${b.strength}`, '#f0762b']);
  if (b.playerSoak) chips.push([`SOAK ${b.playerSoak}`, '#1fb6a6']);
  chips.forEach(([label, colour], i) => {
    rr(ctx, 34 + i * 82, 416, 76, 30, 9);
    ctx.fillStyle = 'rgba(6,24,38,0.9)'; ctx.fill();
    ctx.strokeStyle = colour; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, label, 72 + i * 82, 432, 14, colour, 'center', 900);
  });
  if (!chips.length) text(ctx, 'No block up. The intent is priced above.', 34, 432, 14, DIM, 'left', 600);
  // centre: captain
  const cx = 640;
  text(ctx, b.captain.name.toUpperCase(), cx, 84, 34, INK, 'center', 900);
  text(ctx, b.captain.title, cx, 112, 16, DIM, 'center', 600);
  const pulse = 1 + Math.sin(time / 420) * 0.02;
  ctx.beginPath(); ctx.arc(cx, 192, 58 * pulse, 0, Math.PI * 2);
  const mg = ctx.createRadialGradient(cx - 18, 168, 8, cx, 192, 62);
  mg.addColorStop(0, SUITS[b.captain.suit].colour);
  mg.addColorStop(1, SUITS[b.captain.suit].dark);
  ctx.fillStyle = mg; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  glyph(ctx, SUITS[b.captain.suit].shape, cx, 192, 30, '#ffffff');
  bar(ctx, cx - 210, 264, 420, 28, b.enemyHp / b.enemyMaxHp, '#e8483f', `CAPTAIN HP ${Math.max(0, b.enemyHp)} / ${b.enemyMaxHp}`);
  const echips = [];
  if (b.enemyBlock) echips.push([`BLOCK ${b.enemyBlock}`, '#57b8ff']);
  if (b.enemySoak) echips.push([`SOAK ${b.enemySoak}/turn`, '#1fb6a6']);
  if (b.enemyStr) echips.push([`STR +${b.enemyStr}`, '#f0762b']);
  echips.forEach(([label, colour], i) => {
    const w = 118;
    const x = cx - (echips.length * (w + 10) - 10) / 2 + i * (w + 10);
    rr(ctx, x, 300, w, 28, 9);
    ctx.fillStyle = 'rgba(6,24,38,0.9)'; ctx.fill();
    ctx.strokeStyle = colour; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, label, x + w / 2, 315, 14, colour, 'center', 900);
  });
  // intent banner: the readable question
  const iy = echips.length ? 338 : 308;
  const intentText = intent.kind === 'strike' || intent.kind === 'heavy'
    ? `INTENT: ${intentMeta.label} ${intent.amount + b.enemyStr} → YOU`
    : intent.kind === 'guard' ? `INTENT: GUARD +${intent.amount} BLOCK`
    : intent.kind === 'soak' ? `INTENT: SOAK YOU ${intent.amount}`
    : intent.kind === 'rally' ? `INTENT: RALLY +${intent.amount} STRENGTH`
    : `INTENT: MEND ${intent.amount} HP`;
  rr(ctx, cx - 270, iy, 540, 52, 14);
  ctx.fillStyle = 'rgba(60, 12, 16, 0.92)'; ctx.fill();
  ctx.strokeStyle = intentMeta.colour; ctx.lineWidth = 3; ctx.stroke();
  glyph(ctx, intentMeta.glyph, cx - 232, iy + 26, 17, intentMeta.colour);
  text(ctx, intentText, cx + 14, iy + 27, 27, '#ffffff', 'center', 900);
  // played this turn + suit counters toward Surge
  const py = iy + 66;
  text(ctx, 'PLAYED THIS TURN', cx - 270, py + 8, 13, DIM, 'left', 900);
  b.playedThisTurn.slice(-6).forEach((card, i) => {
    const x = cx - 270 + i * 62;
    rr(ctx, x, py + 22, 54, 34, 7);
    ctx.fillStyle = SUITS[card.suit].colour; ctx.fill();
    glyph(ctx, SUITS[card.suit].shape, x + 15, py + 39, 9, '#ffffff');
    text(ctx, card.dmg ? String(card.dmg) : card.blk ? `+${card.blk}` : '·', x + 38, py + 40, 17, '#ffffff', 'center', 900);
  });
  SUIT_KEYS.forEach((key, i) => {
    const suit = SUITS[key];
    const x = cx + 92 + i * 46;
    glyph(ctx, suit.shape, x, py + 14, 11, suit.colour);
    text(ctx, `${b.suitCount[key]}/3`, x, py + 40, 15, b.surged[key] ? GOLD : DIM, 'center', 900);
  });
  text(ctx, '3 of a suit in one turn = SURGE', cx - 270, py + 58, 12, DIM, 'left', 900);
  // right: opponent hand + tide clock
  panel(ctx, 1026, 62, 238, 176);
  text(ctx, 'OPPONENT\'S HAND', 1145, 86, 16, DIM, 'center', 900);
  for (let i = 0; i < b.enemyHand; i += 1) {
    cardBack(ctx, 1044 + i * 36, 104, 62, 88, (i - 2) * 0.07);
  }
  text(ctx, `${b.enemyHand} cards, face down`, 1145, 218, 14, DIM, 'center', 600);
  panel(ctx, 1026, 250, 238, 210);
  text(ctx, 'TIDE CLOCK', 1145, 274, 17, GOLD, 'center', 900);
  for (let t = 1; t <= 10; t += 1) {
    const x = 1050 + (t - 1) * 21;
    const flood = floodDamage(t);
    const hgt = 26 + t * 9;
    rr(ctx, x, 392 - hgt, 16, hgt, 4);
    ctx.fillStyle = t < b.turn ? 'rgba(90,140,165,0.5)' : t === b.turn ? GOLD : flood ? '#2e7fb8' : 'rgba(46,127,184,0.45)';
    ctx.fill();
    if (t === b.turn) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, String(t), x + 8, 406, 12, t === b.turn ? GOLD : DIM, 'center', 900);
  }
  const nextFlood = floodDamage(b.turn + 1);
  text(ctx, nextFlood ? `Flood next turn: ${nextFlood} to both` : 'Flood starts turn 7', 1145, 432, 15, nextFlood ? '#7fd0ff' : DIM, 'center', 800);
  // lanterns + end turn. Lantern cards can push the count past the base three, so
  // the dots compress to stay inside their panel instead of spilling onto the hand.
  panel(ctx, 16, 548, 118, 92);
  text(ctx, 'LANTERNS', 75, 570, 14, DIM, 'center', 900);
  const lanternDots = Math.max(3, b.lanterns);
  const lanternStep = lanternDots <= 3 ? 32 : 72 / (lanternDots - 1);
  for (let i = 0; i < lanternDots; i += 1) {
    const x = 44 + i * lanternStep;
    ctx.beginPath(); ctx.arc(x, 606, 13, 0, Math.PI * 2);
    ctx.fillStyle = i < b.lanterns ? '#ffb52e' : 'rgba(90,110,125,0.4)';
    ctx.fill();
    ctx.strokeStyle = '#5c3d05'; ctx.lineWidth = 2; ctx.stroke();
    if (i < b.lanterns) text(ctx, '✦', x, 607, 14, '#2c1d02', 'center', 900);
  }
  const et = LAYOUT.endTurn;
  rr(ctx, et.x, et.y, et.w, et.h, 16);
  ctx.fillStyle = '#ffb52e'; ctx.fill();
  ctx.strokeStyle = '#5c3d05'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'END TURN', et.x + et.w / 2, et.y + 34, 27, '#2c1d02', 'center', 900);
  text(ctx, `captain acts · key E`, et.x + et.w / 2, et.y + 64, 15, '#5c3d05', 'center', 800);
  text(ctx, `Draw ${b.drawPile.length} · Discard ${b.discard.length}`, 1145, 676, 15, DIM, 'center', 700);
  // the hand: priced, keyed, unaffordable dimmed
  b.hand.forEach((card, i) => {
    const r = handCardRect(i, b.hand.length);
    const lift = run.hover === i ? 26 : 0;
    const bob = Math.sin(time / 650 + i * 1.1) * 2;
    cardFace(ctx, r.x, r.y - lift + bob, r.w, r.h, card, {
      affordable: card.cost <= b.lanterns, key: String(i + 1), lift: run.hover === i,
      glow: run.hover === i && card.cost <= b.lanterns,
    });
  });
}

// ---- draft / shop ----
function drawDraft(ctx, run, time) {
  backdrop(ctx, time);
  topBar(ctx, run, run.draftFrom === 'shop' ? 'THE CHANDLER' : 'SALVAGE DRAFT');
  const heading = run.draftFrom === 'shop' ? 'THE CHANDLER\'S SHELF — PRINTED PRICES'
    : run.draftFrom === 'reward' ? 'THE CAPTAIN YIELDS — TAKE ONE CARD' : 'SALVAGE DRAFT — TAKE ONE CARD';
  text(ctx, heading, W / 2, 96, 34, INK, 'center', 900);
  text(ctx, run.draftFrom === 'shop'
    ? `You hold ${run.gold}g. A card joins your ${run.deck.length}-card deck at its printed price, or walk away with +15g.`
    : `Free pick for your ${run.deck.length}-card deck — or skip and take +15 gold. Prices show what the chandler would charge.`,
  W / 2, 130, 18, DIM, 'center', 600);
  run.draftOffers.forEach((card, i) => {
    const r = draftCardRect(i);
    const lift = run.hover === i ? 14 : 0;
    cardFace(ctx, r.x, r.y - lift, r.w, r.h, card, { key: String(i + 1), lift: run.hover === i, glow: run.hover === i });
    const tag = run.draftFrom === 'shop' ? `BUY ${card.price}g` : `TAKE · worth ${card.price}g`;
    rr(ctx, r.x + 35, r.y + r.h + 14, r.w - 70, 40, 10);
    ctx.fillStyle = run.draftFrom === 'shop' && run.gold < card.price ? 'rgba(90,60,60,0.9)' : '#ffb52e';
    ctx.fill();
    ctx.strokeStyle = '#5c3d05'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, tag, r.x + r.w / 2, r.y + r.h + 35, 19, '#2c1d02', 'center', 900);
  });
  const sk = LAYOUT.skipDraft;
  rr(ctx, sk.x, sk.y, sk.w, sk.h, 12);
  ctx.fillStyle = 'rgba(10, 42, 64, 0.95)'; ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'SKIP · +15 GOLD', sk.x + sk.w / 2, sk.y + sk.h / 2 + 1, 19, INK, 'center', 900);
  run.log.slice(0, 2).forEach((entry, i) => text(ctx, entry.text, W / 2, 560 + i * 24, 16, entry.colour, 'center', 600));
}

// ---- settlement audit: victory or defeat, with the other ending priced beside it ----
function drawEnd(ctx, run, time) {
  backdrop(ctx, time);
  topBar(ctx, run, 'SETTLEMENT AUDIT');
  const won = run.won;
  panel(ctx, 36, 70, 760, 548, won ? 'rgba(10, 46, 40, 0.92)' : 'rgba(52, 16, 20, 0.92)');
  text(ctx, won ? 'VICTORY' : 'DEFEAT', 416, 138, 84, won ? '#7ee787' : '#ff5a4e', 'center', 900);
  text(ctx, won ? 'The ledger balances. The harbour is yours.' : 'The tide collects. The ledger closes.', 416, 190, 21, INK, 'center', 700);
  text(ctx, won ? 'The Harbourmaster signs, in seawater, without complaint.' : `Your hull gave out at node ${run.nodeIndex + 1} of ${CHART.length}.`, 416, 220, 17, DIM, 'center', 600);
  const s = run.stats;
  const rows = [
    ['Captains beaten', `${s.captainsBeaten} / 12`], ['Nodes cleared', `${run.cleared.length} / ${CHART.length}`],
    ['Turns fought', s.turns], ['Cards played', s.cardsPlayed], ['Surges fired', s.surges],
    ['Damage dealt', s.damageDealt], ['Damage taken', s.damageTaken], ['Biggest single hit', s.biggestHit],
    ['Gold earned', `${s.goldEarned}g`], ['Gold in hand', `${run.gold}g`], ['Best streak', run.bestStreak],
    ['Deck at the end', `${run.deck.length} cards`], ['Final score', run.score],
  ];
  rows.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 76 + col * 372;
    const y = 268 + row * 44;
    text(ctx, label, x, y, 17, DIM, 'left', 700);
    text(ctx, String(value), x + 322, y, 21, INK, 'right', 900);
  });
  // grade stamp
  ctx.save();
  ctx.translate(700, 150);
  ctx.rotate(0.22);
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, grade(run), 0, -8, 56, GOLD, 'center', 900);
  text(ctx, 'GRADE', 0, 30, 14, GOLD, 'center', 900);
  ctx.restore();
  // the other ending, priced — both screens of the game in one audit
  panel(ctx, 820, 70, 424, 548);
  text(ctx, won ? 'THE OTHER ENDING: DEFEAT' : 'THE OTHER ENDING: VICTORY', 1032, 108, 20, won ? '#ff8a7a' : '#7ee787', 'center', 900);
  const other = won
    ? ['Had your hull reached 0 HP,', 'the tide would collect:', '', '· score frozen where it stood', '· streak reset to 0', '· deck returned to the salvage', '· the chart re-drawn, node 1 lit', '', 'You never saw it. This time.']
    : ['Beat the Harbourmaster at', 'node 18 and the audit reads:', '', '· VICTORY — the ledger balances', '· +160g and the harbour\'s keys', '· grade stamped S, A, B, C or D', '· streak and surges on record', '', 'The chart is already re-drawn.'];
  other.forEach((line, i) => text(ctx, line, 852, 148 + i * 30, 17, DIM, 'left', 600));
  text(ctx, 'FINAL DECK BY SUIT', 852, 452, 16, GOLD, 'left', 900);
  SUIT_KEYS.forEach((key, i) => {
    const suit = SUITS[key];
    const count = run.deck.filter((c) => c.suit === key).length;
    const x = 852 + (i % 2) * 196;
    const y = 488 + Math.floor(i / 2) * 44;
    glyph(ctx, suit.shape, x + 13, y, 13, suit.colour);
    text(ctx, `${suit.label}  ${count}`, x + 34, y, 18, INK, 'left', 900);
  });
  const again = LAYOUT.again;
  rr(ctx, again.x, again.y, again.w, again.h, 14);
  ctx.fillStyle = '#ffb52e'; ctx.fill();
  ctx.strokeStyle = '#5c3d05'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'SAIL AGAIN — NEW VOYAGE', again.x + again.w / 2, again.y + again.h / 2 + 1, 21, '#2c1d02', 'center', 900);
}

function drawFloaters(ctx, run, time) {
  run.floaters = run.floaters.filter((f) => time - f.born < 1500);
  for (const f of run.floaters) {
    const age = (time - f.born) / 1500;
    ctx.globalAlpha = 1 - age * age;
    text(ctx, f.text, f.x, f.y - age * 64, f.big ? 34 : 23, f.colour, 'center', 900);
  }
  ctx.globalAlpha = 1;
}

/** Draw whichever screen the run is on, plus floating numbers and screen shake. */
export function render(ctx, run, time, soundOn) {
  ctx.save();
  if (run.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * run.shake, (Math.random() - 0.5) * run.shake);
    run.shake *= 0.88;
  }
  if (run.screen === SCREEN.TITLE) drawTitle(ctx, run, time, soundOn);
  else if (run.screen === SCREEN.CHART) drawChart(ctx, run, time);
  else if (run.screen === SCREEN.BATTLE) drawBattle(ctx, run, time);
  else if (run.screen === SCREEN.DRAFT) drawDraft(ctx, run, time);
  else drawEnd(ctx, run, time);
  drawFloaters(ctx, run, time);
  ctx.restore();
}
