// Tideledger rules: campaign state, battle state, and every priced decision between
// them. Pure logic — no drawing here. The renderer reads this state; input.js mutates
// it through the functions below; shots.js stages deterministic states for the
// screenshots. One run object carries the whole voyage: hull HP and deck persist
// between captains, while block, lanterns and strength are per-battle or per-turn.
// Revised 2026-12-18: per-battle flawless bonus; soak damage audited; input guards.
import { CARDS, STARTER_DECK, SUITS } from './cards.js';
import { CAPTAINS, CHART, floodDamage } from './captains.js';

export const SCREEN = { TITLE: 'title', CHART: 'chart', BATTLE: 'battle', DRAFT: 'draft', END: 'end' };
export const PLAYER_MAX_HP = 72;
export const HAND_SIZE = 5;
export const MAX_HAND = 8;
export const BASE_LANTERNS = 3;

/** Small seeded RNG so a seed always deals the same voyage (screenshots rely on it). */
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    screen: SCREEN.TITLE, seed, rng,
    hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP, gold: 40, score: 0, streak: 0, bestStreak: 0,
    deck: [...STARTER_DECK], nodeIndex: -1, cleared: [],
    battle: null, draftOffers: [], draftFrom: null, log: [], floaters: [], shake: 0,
    stats: { turns: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, biggestHit: 0, goldEarned: 0, captainsBeaten: 0, surges: 0 },
    won: false, hover: -1, message: '',
  };
}

export function pushLog(run, text, colour = '#cfe6ef') {
  run.log.unshift({ text, colour });
  run.log = run.log.slice(0, 7);
}
export function addFloater(run, x, y, text, colour, big = false) {
  run.floaters.push({ x, y, text, colour, big, born: performance.now() });
}

/** The one lit node on the chart: the first not yet cleared. */
export function nextNodeIndex(run) {
  return run.cleared.length ? Math.max(...run.cleared) + 1 : 0;
}

/** Sail to a chart node: battles start a fight, the rest resolve on the spot. */
export function enterNode(run, index) {
  const node = CHART[index];
  if (!node) return;
  run.nodeIndex = index;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    startBattle(run, CAPTAINS[node.captain], node.kind);
  } else if (node.kind === 'draft' || node.kind === 'shop') {
    run.draftFrom = node.kind;
    run.draftOffers = draftOffers(run, 3);
    run.screen = SCREEN.DRAFT;
    pushLog(run, node.kind === 'shop' ? 'The chandler lays out three cards, priced.' : 'Salvage draft: take one card, or take the gold.', '#ffd98a');
  } else if (node.kind === 'rest') {
    const healed = Math.min(18, run.maxHp - run.hp);
    run.hp += healed;
    run.cleared.push(index);
    run.screen = SCREEN.CHART;
    pushLog(run, `Dry dock: hull mended +${healed} HP.`, '#7ee787');
    run.message = `DRY DOCK  +${healed} HP`;
  }
}

/** Three draft offers, weighted to rarer cards deeper into the chart. */
export function draftOffers(run, count) {
  const depth = Math.max(0, run.nodeIndex) / CHART.length;
  const pool = CARDS.filter((c) => c.rarity === 0 || run.rng() < 0.35 + depth * 0.6);
  return shuffled(pool, run.rng).slice(0, count);
}

export function startBattle(run, captain, kind) {
  const bonus = kind === 'elite' ? 14 : 0;
  run.battle = {
    captain, kind, turn: 1,
    enemyHp: captain.hp + bonus, enemyMaxHp: captain.hp + bonus,
    enemyBlock: 0, enemySoak: 0, enemyStr: 0, enemyHand: 5,
    playerBlock: 0, playerSoak: 0, strength: 0, lanterns: BASE_LANTERNS,
    drawPile: shuffled(run.deck, run.rng), hand: [], discard: [], playedThisTurn: [],
    suitCount: { tide: 0, ember: 0, gale: 0, stone: 0 }, surged: {},
    intentIndex: 0, over: false,
    // Snapshot for the flawless bonus: "took no damage in THIS battle", not
    // "has taken no damage all voyage" — the latter made the bonus unearnable
    // after the first scratch of node 1.
    damageTakenAtStart: run.stats.damageTaken,
  };
  drawCards(run, HAND_SIZE);
  run.screen = SCREEN.BATTLE;
  pushLog(run, `${captain.name} bars the channel. HP ${run.battle.enemyMaxHp}.`, '#ffd98a');
}

export function currentIntent(battle) {
  return battle.captain.pattern[battle.intentIndex % battle.captain.pattern.length];
}

export function drawCards(run, count) {
  const b = run.battle;
  if (!b) return;
  for (let i = 0; i < count; i += 1) {
    if (b.drawPile.length === 0) {
      b.drawPile = shuffled(b.discard, run.rng);
      b.discard = [];
    }
    if (b.drawPile.length === 0 || b.hand.length >= MAX_HAND) return;
    b.hand.push(b.drawPile.pop());
  }
}

function damageEnemy(run, amount, x, y) {
  const b = run.battle;
  const blocked = Math.min(b.enemyBlock, amount);
  b.enemyBlock -= blocked;
  const dealt = amount - blocked;
  b.enemyHp = Math.max(0, b.enemyHp - dealt);
  run.stats.damageDealt += dealt;
  run.stats.biggestHit = Math.max(run.stats.biggestHit, dealt);
  run.score += dealt * 2;
  addFloater(run, x, y, blocked ? `-${dealt} (${blocked} blocked)` : `-${dealt}`, '#ff8a7a', dealt >= 14);
  if (b.enemyHp <= 0) winBattle(run);
}
function damagePlayer(run, amount, x, y) {
  const b = run.battle;
  const blocked = Math.min(b.playerBlock, amount);
  b.playerBlock -= blocked;
  const dealt = amount - blocked;
  run.hp -= dealt;
  run.stats.damageTaken += dealt;
  run.shake = dealt > 0 ? Math.min(10, 3 + dealt * 0.4) : 0;
  addFloater(run, x, y, blocked ? `-${dealt} (${blocked} blocked)` : `-${dealt}`, '#ff5a4e', dealt >= 14);
  if (run.hp <= 0) { run.hp = 0; loseRun(run); }
}

/** Play hand[index] if the lanterns cover it. Returns true when the card was played. */
export function playCard(run, index) {
  const b = run.battle;
  if (!b || b.over || index < 0 || index >= b.hand.length) return false;
  const card = b.hand[index];
  if (card.cost > b.lanterns) {
    pushLog(run, `${card.name} costs ${card.cost} lanterns — you hold ${b.lanterns}.`, '#ff8a7a');
    return false;
  }
  b.lanterns -= card.cost;
  b.hand.splice(index, 1);
  b.discard.push(card);
  b.playedThisTurn.push(card);
  run.stats.cardsPlayed += 1;
  const suit = SUITS[card.suit];
  if (card.dmg) damageEnemy(run, card.dmg + b.strength, 640, 210);
  if (b.over) return true;
  if (card.blk) { b.playerBlock += card.blk; addFloater(run, 300, 470, `+${card.blk} BLOCK`, '#57b8ff'); }
  if (card.soak) { b.enemySoak += card.soak; addFloater(run, 760, 250, `SOAK ${b.enemySoak}`, '#1fb6a6'); }
  if (card.mend) { run.hp = Math.min(run.maxHp, run.hp + card.mend); addFloater(run, 300, 430, `+${card.mend} HP`, '#7ee787'); }
  if (card.str) { b.strength += card.str; addFloater(run, 380, 470, `STR +${b.strength}`, '#f0762b'); }
  if (card.lamp) { b.lanterns += card.lamp; addFloater(run, 1010, 470, `+${card.lamp} LANTERN`, '#ffd98a'); }
  if (card.draw) drawCards(run, card.draw);
  pushLog(run, `Played ${card.name} (${suit.label}, ${card.cost} lantern${card.cost === 1 ? '' : 's'}).`, suit.colour);
  b.suitCount[card.suit] += 1;
  if (b.suitCount[card.suit] >= 3 && !b.surged[card.suit]) fireSurge(run, card.suit);
  return true;
}

/** Three of one suit in a turn: the suit's Surge fires once. */
export function fireSurge(run, suitKey) {
  const b = run.battle;
  b.surged[suitKey] = true;
  run.stats.surges += 1;
  run.score += 40;
  addFloater(run, 640, 150, SUITS[suitKey].surge, SUITS[suitKey].colour, true);
  pushLog(run, SUITS[suitKey].surge, SUITS[suitKey].colour);
  if (suitKey === 'tide') { b.playerBlock += 6; drawCards(run, 1); }
  if (suitKey === 'ember') damageEnemy(run, 5, 640, 190);
  if (suitKey === 'gale') { b.lanterns += 1; drawCards(run, 1); }
  if (suitKey === 'stone') { b.playerBlock += 8; run.hp = Math.min(run.maxHp, run.hp + 2); }
}

/** End the player's turn: soak ticks, the captain acts on the shown intent, tide rises. */
export function endTurn(run) {
  const b = run.battle;
  if (!b || b.over) return;
  run.stats.turns += 1;
  if (b.enemySoak > 0) {
    // Soak ignores block and ticks before the captain acts, so it can kill a
    // guarding captain before the telegraphed strike ever lands.
    b.enemyHp = Math.max(0, b.enemyHp - b.enemySoak);
    addFloater(run, 640, 240, `SOAK -${b.enemySoak}`, '#1fb6a6');
    pushLog(run, `Soak bites ${b.captain.name} for ${b.enemySoak}.`, '#1fb6a6');
    b.enemySoak = Math.max(0, b.enemySoak - 1);
    if (b.enemyHp <= 0) return winBattle(run);
  }
  const intent = currentIntent(b);
  b.intentIndex += 1;
  b.enemyHand = 5;
  if (intent.kind === 'strike' || intent.kind === 'heavy') {
    pushLog(run, `${b.captain.name} strikes for ${intent.amount + b.enemyStr}.`, '#ff8a7a');
    damagePlayer(run, intent.amount + b.enemyStr, 300, 430);
  } else if (intent.kind === 'guard') {
    b.enemyBlock += intent.amount;
    pushLog(run, `${b.captain.name} guards: +${intent.amount} block.`, '#57b8ff');
  } else if (intent.kind === 'soak') {
    b.playerSoak += intent.amount;
    pushLog(run, `${b.captain.name} soaks you: ${b.playerSoak} at turn start.`, '#1fb6a6');
  } else if (intent.kind === 'rally') {
    b.enemyStr += intent.amount;
    pushLog(run, `${b.captain.name} rallies: strength +${b.enemyStr}.`, '#f0762b');
  } else if (intent.kind === 'mend') {
    b.enemyHp = Math.min(b.enemyMaxHp, b.enemyHp + intent.amount);
    pushLog(run, `${b.captain.name} mends ${intent.amount} HP.`, '#7ee787');
  }
  if (run.screen !== SCREEN.BATTLE) return;
  const flood = floodDamage(b.turn + 1);
  if (flood > 0) {
    pushLog(run, `The tide floods the table: both sides take ${flood}.`, '#57b8ff');
    b.enemyHp = Math.max(0, b.enemyHp - flood);
    if (b.enemyHp <= 0) return winBattle(run);
    damagePlayer(run, flood, 300, 400);
    if (run.screen !== SCREEN.BATTLE) return;
  }
  b.discard.push(...b.hand);
  b.hand = [];
  b.playedThisTurn = [];
  b.suitCount = { tide: 0, ember: 0, gale: 0, stone: 0 };
  b.surged = {};
  b.playerBlock = 0;
  b.turn += 1;
  b.lanterns = BASE_LANTERNS;
  if (b.playerSoak > 0) {
    run.hp -= b.playerSoak;
    run.stats.damageTaken += b.playerSoak;
    pushLog(run, `Your soak bites for ${b.playerSoak}.`, '#1fb6a6');
    b.playerSoak = Math.max(0, b.playerSoak - 1);
    if (run.hp <= 0) { run.hp = 0; return loseRun(run); }
  }
  drawCards(run, HAND_SIZE);
}

/** Captain beaten: gold, score, streak — then a priced draft, or the end of the chart. */
export function winBattle(run) {
  const b = run.battle;
  if (!b || b.over) return;
  b.over = true;
  const flawless = run.stats.damageTaken === b.damageTakenAtStart;
  const gold = b.captain.gold + (b.kind === 'elite' ? 25 : 0);
  run.gold += gold;
  run.stats.goldEarned += gold;
  run.stats.captainsBeaten += 1;
  run.streak += 1;
  run.bestStreak = Math.max(run.bestStreak, run.streak);
  run.score += 150 + gold + (flawless ? 100 : 0);
  run.cleared.push(run.nodeIndex);
  run.hp = Math.min(run.maxHp, run.hp + 6); // salvage crews patch the hull between captains
  pushLog(run, `${b.captain.name} yields. +${gold} gold, hull +6. Streak ${run.streak}.`, '#ffd98a');
  if (b.kind === 'boss') { run.won = true; run.screen = SCREEN.END; return; }
  run.draftFrom = 'reward';
  run.draftOffers = draftOffers(run, 3);
  run.screen = SCREEN.DRAFT;
}

/** Take a draft offer (shop offers cost their printed price) or skip for gold. */
export function takeDraft(run, index) {
  if (index >= 0) {
    const card = run.draftOffers[index];
    if (!card) return false;
    if (run.draftFrom === 'shop') {
      if (run.gold < card.price) { pushLog(run, `${card.name} is priced ${card.price}g — you hold ${run.gold}g.`, '#ff8a7a'); return false; }
      run.gold -= card.price;
    }
    run.deck.push(card);
    pushLog(run, `${card.name} joins the deck (${run.deck.length} cards).`, SUITS[card.suit].colour);
  } else {
    run.gold += 15;
    run.stats.goldEarned += 15;
    pushLog(run, 'Skipped the draft: +15 gold instead.', '#ffd98a');
  }
  if (run.draftFrom === 'draft' || run.draftFrom === 'shop') run.cleared.push(run.nodeIndex);
  run.draftOffers = [];
  run.screen = SCREEN.CHART;
  return true;
}

export function loseRun(run) {
  run.won = false;
  run.streak = 0;
  run.screen = SCREEN.END;
  pushLog(run, 'The tide collects. The ledger closes.', '#ff5a4e');
}

/** Final grade for the audit screen, from score and how far the voyage got. */
export function grade(run) {
  const s = run.score + run.stats.captainsBeaten * 120 + (run.won ? 600 : 0);
  if (s >= 2600) return 'S';
  if (s >= 2000) return 'A';
  if (s >= 1400) return 'B';
  if (s >= 800) return 'C';
  return 'D';
}
