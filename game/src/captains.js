// The twelve captains of the harbour and the 18-node chart they guard.
// Every captain telegraphs one readable intent per turn — strike, guard, soak, rally or
// mend — cycling a fixed pattern, so the player's hand is always a priced answer to a
// known question and a careful player can plan two turns ahead. The tide clock adds the
// pressure the patterns alone would not: from turn 7 the flood bites both sides, harder
// every turn after, so a purely defensive deck still has to close the fight.
// Revised 2026-12-18: captains and patterns frozen as shared read-only data.

export const INTENTS = {
  strike: { label: 'STRIKE', colour: '#ff5a4e', glyph: 'sword' },
  heavy:  { label: 'HEAVY BLOW', colour: '#ff2e63', glyph: 'sword' },
  guard:  { label: 'GUARD', colour: '#57b8ff', glyph: 'shield' },
  soak:   { label: 'SOAK', colour: '#1fb6a6', glyph: 'wave' },
  rally:  { label: 'RALLY', colour: '#f0762b', glyph: 'flame' },
  mend:   { label: 'MEND', colour: '#7ee787', glyph: 'cross' },
};

// [name, title, hp, gold reward, suit, pattern of [intent, amount] the captain cycles through]
// HP and rewards climb with chart position; patterns teach one new idea at a time —
// soak first, then rally, then heavy blows, then combinations of all three.
const ROWS = [
  ['Moss Agatha', 'Keeper of the Low Quay', 34, 22, 'tide', [['strike', 7], ['soak', 2], ['strike', 8], ['guard', 7]]],
  ['Pell the Netter', 'He counts other people\'s fish', 40, 26, 'gale', [['strike', 8], ['guard', 8], ['strike', 9], ['soak', 2]]],
  ['Sister Cinder', 'Chaplain of the Powder Room', 46, 30, 'ember', [['strike', 9], ['rally', 1], ['strike', 10], ['guard', 6]]],
  ['Old Ballast', 'He has never once floated', 58, 34, 'stone', [['guard', 11], ['strike', 9], ['strike', 11], ['mend', 6]]],
  ['Vera Squall', 'Postmistress of the Cyclone', 54, 40, 'gale', [['strike', 10], ['soak', 3], ['heavy', 15], ['guard', 8]]],
  ['The Ink Widow', 'Her ledger has no erasures', 62, 46, 'tide', [['soak', 3], ['strike', 11], ['guard', 10], ['heavy', 16]]],
  ['Brother Furnace', 'He stokes, therefore he is', 70, 52, 'ember', [['rally', 1], ['strike', 12], ['strike', 12], ['heavy', 17]]],
  ['Mother Breakwater', 'The harbour leans on her', 86, 58, 'stone', [['guard', 14], ['strike', 12], ['mend', 9], ['heavy', 18]]],
  ['Captain Ledgerline', 'Auditor of the Ninth Wave', 92, 70, 'tide', [['strike', 13], ['soak', 4], ['heavy', 19], ['guard', 12]]],
  ['The Gale Twins', 'One laughs, one invoices', 98, 78, 'gale', [['strike', 12], ['strike', 13], ['rally', 2], ['heavy', 20]]],
  ['Saint Powder', 'Patron of short fuses', 108, 88, 'ember', [['heavy', 18], ['guard', 12], ['rally', 2], ['heavy', 22]]],
  ['THE HARBOURMASTER', 'Final auditor. The tide itself', 140, 160, 'stone', [['strike', 14], ['soak', 4], ['guard', 16], ['heavy', 24], ['rally', 2]]],
];

// Captains are shared, read-only data: battle state copies hp into the battle object,
// so freezing here turns an accidental mutation into a loud error instead of a
// silently easier second voyage.
export const CAPTAINS = ROWS.map((r, i) => Object.freeze({
  id: i, name: r[0], title: r[1], hp: r[2], gold: r[3], suit: r[4],
  pattern: Object.freeze(r[5].map((p) => Object.freeze({ kind: p[0], amount: p[1] }))),
}));

// The chart: 18 nodes in three reaches. kind: battle | elite | draft | rest | shop | boss.
// x/y are chart coordinates (0..1) the renderer scales into the chart panel. Non-battle
// nodes are spaced so a draft, a mend or a shop is never more than three fights away.
export const CHART = [
  { kind: 'battle', captain: 0, x: 0.02, y: 0.74 },
  { kind: 'battle', captain: 1, x: 0.08, y: 0.36 },
  { kind: 'draft', x: 0.14, y: 0.68 },
  { kind: 'battle', captain: 2, x: 0.20, y: 0.28 },
  { kind: 'rest', x: 0.26, y: 0.60 },
  { kind: 'elite', captain: 3, x: 0.32, y: 0.24 },
  { kind: 'battle', captain: 4, x: 0.38, y: 0.66 },
  { kind: 'shop', x: 0.44, y: 0.32 },
  { kind: 'battle', captain: 5, x: 0.50, y: 0.72 },
  { kind: 'draft', x: 0.56, y: 0.40 },
  { kind: 'elite', captain: 6, x: 0.62, y: 0.74 },
  { kind: 'battle', captain: 7, x: 0.68, y: 0.34 },
  { kind: 'rest', x: 0.74, y: 0.66 },
  { kind: 'battle', captain: 8, x: 0.80, y: 0.28 },
  { kind: 'elite', captain: 9, x: 0.855, y: 0.60 },
  { kind: 'shop', x: 0.905, y: 0.32 },
  { kind: 'elite', captain: 10, x: 0.95, y: 0.64 },
  { kind: 'boss', captain: 11, x: 1.0, y: 0.34 },
];

export const NODE_LABEL = {
  battle: 'CAPTAIN', elite: 'ELITE', draft: 'DRAFT', rest: 'DRY DOCK', shop: 'CHANDLER', boss: 'HARBOURMASTER',
};
export const NODE_GLYPH = { battle: 'sword', elite: 'flame', draft: 'cards', rest: 'cross', shop: 'coin', boss: 'anchor' };

/** The captain guarding a chart node, or null for draft / rest / shop nodes. */
export function captainAtNode(index) {
  const node = CHART[index];
  return node && node.captain !== undefined ? CAPTAINS[node.captain] : null;
}

/**
 * Flood damage on a given battle turn: the tide clock that stops stalling.
 * Turn 7 bites for 2, then +2 every turn (4, 6, 8, …), applied to both sides —
 * a soaked captain can be finished by the flood while block absorbs your half.
 */
export function floodDamage(turn) {
  return turn < 7 ? 0 : 2 + (turn - 7) * 2;
}
