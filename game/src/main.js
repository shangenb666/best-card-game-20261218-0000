// Tideledger boot: one canvas, one run, a requestAnimationFrame loop. Ordinary play
// starts on the title screen; ?shot=title|battle|chart|audit stages a screenshot scene
// instead, and ?seed=N makes any voyage reproducible. No network, no assets, no build.
// This file owns the seams — canvas, status line, sound toggle — and no game rules.
// Revised 2026-12-18: seed parsing hardened; announcements include block and soak.
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { SCREEN, newRun, currentIntent } from './state.js';
import { soundEnabled, sfx } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam !== 0 ? seedParam : 7;

let run = stageShot(params.get('shot'), seed) || newRun(seed);
let soundOn = soundEnabled();

/** Keep the screen-reader status line telling the same story the canvas draws. */
function announce() {
  if (run.screen === SCREEN.BATTLE && run.battle) {
    const b = run.battle;
    const intent = currentIntent(b);
    const guards = [
      b.playerBlock ? `block ${b.playerBlock}` : '',
      b.playerSoak ? `soak ${b.playerSoak}` : '',
      b.enemySoak ? `captain soak ${b.enemySoak}` : '',
    ].filter(Boolean).join(', ');
    status.textContent = `${b.captain.name}, HP ${Math.max(0, b.enemyHp)}. Intent ${intent.kind} ${intent.amount}. `
      + `Your HP ${run.hp}, ${b.lanterns} lanterns${guards ? `, ${guards}` : ''}, `
      + `hand: ${b.hand.map((c) => `${c.name} costs ${c.cost}`).join(', ')}.`;
  } else if (run.screen === SCREEN.CHART) {
    status.textContent = `Harbour chart. Node ${run.cleared.length + 1} of 18 is lit. HP ${run.hp}, gold ${run.gold}.`;
  } else if (run.screen === SCREEN.DRAFT) {
    status.textContent = `Draft: ${run.draftOffers.map((c) => `${c.name}, ${c.price} gold`).join('; ')}. Or skip for 15 gold.`;
  } else if (run.screen === SCREEN.END) {
    status.textContent = run.won ? `Victory. Final score ${run.score}.` : `Defeat. Final score ${run.score}.`;
  } else {
    status.textContent = 'Tideledger title screen. Press Enter for a new voyage.';
  }
}

function afterAction() {
  if (run.screen === SCREEN.END) {
    if (run.won) sfx.win(); else sfx.lose();
  }
  if (run.screen === SCREEN.DRAFT) sfx.coin();
  announce();
}

attachInput(canvas, {
  run: () => run,
  setSound: (on) => { soundOn = on; },
  newVoyage: () => {
    run = newRun((Math.random() * 1e9) | 0);
    run.screen = SCREEN.CHART;
    run.log = [{ text: 'Node 1 is lit: Moss Agatha, HP 34, reward 22g. Sail there.', colour: '#ffd98a' }];
    announce();
  },
  afterAction,
  announce,
});

canvas.focus();
document.title = params.get('shot') ? `Tideledger — ${params.get('shot')}` : 'Tideledger — Harbour Cards';
announce();
function frame(time) {
  render(ctx, run, time, soundOn);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
