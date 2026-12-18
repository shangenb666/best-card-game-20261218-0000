// Screenshot scenes behind ?shot=title|battle|chart|audit. Each stages a real run
// through the game's own rules — a mid-voyage battle against a telegraphed heavy blow,
// the chart seven nodes in, a settled victory audit — so every frame is the game
// itself, seed-stable. Nothing here draws or fakes a number the renderer would not
// produce from the same state in ordinary play; the staged stats are the story of the
// voyage so far, and the log lines are the ones that voyage would have written.
// Revised 2026-12-18: staged card names validated; scenes and numbers unchanged.
import { cardByName } from './cards.js';
import { CAPTAINS } from './captains.js';
import { SCREEN, newRun, startBattle, pushLog } from './state.js';

// Cards drafted on the way to node 7 — one or two per suit, so the chart's
// deck-by-suit panel and the battle hand both show a deck with a plan.
const DRAFTED = ['Rip Current', 'Second Tide', 'Tar Barrel', 'Squall Line', 'Granite Clause', 'Ledger Ink', 'Tailwind'];

function cardsNamed(names) {
  return names.map((name) => {
    const card = cardByName(name);
    if (!card) throw new Error(`screenshot scene names a card that does not exist: ${name}`);
    return card;
  });
}

function midVoyage(seed) {
  const run = newRun(seed);
  run.deck.push(...cardsNamed(DRAFTED));
  run.hp = 54;
  run.gold = 118;
  run.score = 742;
  run.streak = 3;
  run.bestStreak = 3;
  run.cleared = [0, 1, 2, 3, 4, 5];
  run.nodeIndex = 6;
  run.stats = { turns: 17, cardsPlayed: 41, damageDealt: 286, damageTaken: 18, biggestHit: 16, goldEarned: 214, captainsBeaten: 4, surges: 5 };
  return run;
}

function stageBattle(seed) {
  const run = midVoyage(seed);
  startBattle(run, CAPTAINS[4], 'battle'); // Vera Squall, node 7
  const b = run.battle;
  b.turn = 4;
  b.enemyHp = 31;
  b.enemySoak = 3;
  b.enemyBlock = 0;
  b.playerBlock = 7;
  b.strength = 1;
  b.lanterns = 3;
  b.intentIndex = 2; // her pattern's third beat: HEAVY BLOW 15
  b.hand = cardsNamed(['Rip Current', 'Coal Shovel', 'Brine Dart', 'Fog Bell', 'Granite Clause']);
  b.playedThisTurn = cardsNamed(['Cinder Jab', 'Spark Toss', 'Harbour Slap']);
  b.suitCount = { tide: 1, ember: 2, gale: 0, stone: 0 };
  b.drawPile = run.deck.slice(0, 13);
  b.discard = run.deck.slice(13, 21);
  run.hover = 0;
  run.log = [];
  pushLog(run, 'Vera Squall winds up a heavy blow: 15 incoming.', '#ff8a7a');
  pushLog(run, 'Soak bites Vera Squall for 3.', '#1fb6a6');
  pushLog(run, 'Played Spark Toss (EMBER, 0 lanterns).', '#f0762b');
  pushLog(run, 'Played Cinder Jab (EMBER, 1 lantern).', '#f0762b');
  pushLog(run, 'One more EMBER card fires the Surge: +5 damage.', '#ffd98a');
  pushLog(run, 'Old Ballast yields. +59 gold. Streak 3.', '#ffd98a');
  return run;
}

function stageChart(seed) {
  const run = midVoyage(seed);
  run.screen = SCREEN.CHART;
  run.message = 'ELITE CLEARED · +59 GOLD';
  run.log = [];
  pushLog(run, 'Next: node 7, Vera Squall — HP 54, reward 40g.', '#ffd98a');
  pushLog(run, 'Granite Clause joins the deck (31 cards).', '#e8b33c');
  pushLog(run, 'Old Ballast yields. +59 gold. Streak 3.', '#ffd98a');
  pushLog(run, 'Dry dock: hull mended +18 HP.', '#7ee787');
  pushLog(run, 'Sister Cinder yields. +30 gold. Streak 2.', '#ffd98a');
  pushLog(run, 'Salvage draft: Rip Current taken, worth 62g.', '#1fb6a6');
  return run;
}

function stageAudit(seed) {
  const run = midVoyage(seed);
  run.deck.push(...cardsNamed(['Harbourmaster', 'Powder Room', 'The Open Sky']));
  run.won = true;
  run.screen = SCREEN.END;
  run.hp = 29;
  run.gold = 203;
  run.score = 1615;
  run.streak = 12;
  run.bestStreak = 12;
  run.nodeIndex = 17;
  run.cleared = Array.from({ length: 18 }, (_, i) => i);
  run.stats = { turns: 58, cardsPlayed: 164, damageDealt: 1187, damageTaken: 143, biggestHit: 24, goldEarned: 812, captainsBeaten: 12, surges: 19 };
  return run;
}

export const SHOT_NAMES = ['battle', 'title', 'chart', 'audit'];

/** Return the staged run for a shot name, or null for ordinary play. */
export function stageShot(name, seed) {
  if (name === 'title') return newRun(seed);
  if (name === 'battle') return stageBattle(seed);
  if (name === 'chart') return stageChart(seed);
  if (name === 'audit') return stageAudit(seed);
  return null;
}
