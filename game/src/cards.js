// The 72-card Tideledger pool: four suits of eighteen, every card priced in lanterns
// (cost) and printed with the numbers it moves — damage, block, draw, mend, soak,
// strength, lanterns. Suits are told apart by colour AND shape: tide = teal wave,
// ember = orange flame, gale = violet swirl, stone = amber anchor. Playing three of one
// suit in a turn fires a Surge, so the pool is built suit-first: each suit has its own
// way to win (soak, burst, tempo, wall) and its own cheap cantrips to start a Surge.
// Revised 2026-12-18: cards frozen; starter-deck names validated at load.

export const SUITS = {
  tide:  { label: 'TIDE',  colour: '#1fb6a6', dark: '#0b4f4a', shape: 'wave',   surge: 'SURGE: +6 block, draw 1' },
  ember: { label: 'EMBER', colour: '#f0762b', dark: '#6e2c0c', shape: 'flame',  surge: 'SURGE: +5 damage to captain' },
  gale:  { label: 'GALE',  colour: '#9a6bff', dark: '#3d2670', shape: 'swirl',  surge: 'SURGE: +1 lantern, draw 1' },
  stone: { label: 'STONE', colour: '#e8b33c', dark: '#6b4d0e', shape: 'anchor', surge: 'SURGE: +8 block, mend 2' },
};
export const SUIT_KEYS = Object.keys(SUITS);
export const RARITY = ['COMMON', 'RARE', 'EPIC'];

// [name, suit, cost, damage, block, draw, mend, soak, strength, lanterns, rarity, printed text]
// Cost is the real price: roughly 6 points of effect per lantern, with draw, strength
// and lanterns taxed harder because they compound. Rarity gates draft odds, not power
// alone — several COMMONs (Kindling, Tailwind) are build-defining.
const ROWS = [
  // ---- TIDE: soak, draw, steady pressure (18) ----
  ['Harbour Slap', 'tide', 1, 6, 0, 0, 0, 0, 0, 0, 0, 'Deal 6. The quay applauds politely.'],
  ['Brine Dart', 'tide', 0, 3, 0, 0, 0, 1, 0, 0, 0, 'Deal 3. Apply 1 Soak.'],
  ['Net Haul', 'tide', 1, 4, 4, 0, 0, 0, 0, 0, 0, 'Deal 4. Gain 4 Block.'],
  ['Undertow', 'tide', 1, 5, 0, 1, 0, 0, 0, 0, 0, 'Deal 5. Draw 1.'],
  ['Salt Rinse', 'tide', 1, 0, 6, 0, 0, 0, 0, 0, 0, 'Gain 6 Block. Shake off the spray.'],
  ['Fog Bell', 'tide', 1, 0, 5, 1, 0, 0, 0, 0, 0, 'Gain 5 Block. Draw 1.'],
  ['Keel Song', 'tide', 2, 9, 0, 0, 0, 2, 0, 0, 0, 'Deal 9. Apply 2 Soak.'],
  ['Second Tide', 'tide', 2, 7, 7, 0, 0, 0, 0, 0, 1, 'Deal 7. Gain 7 Block.'],
  ['Ledger Ink', 'tide', 1, 0, 0, 2, 0, 0, 0, 0, 1, 'Draw 2. The ink is seawater.'],
  ['Drowning Bell', 'tide', 2, 6, 0, 0, 0, 4, 0, 0, 1, 'Deal 6. Apply 4 Soak.'],
  ['Moonpool', 'tide', 2, 0, 9, 0, 4, 0, 0, 0, 1, 'Gain 9 Block. Mend 4.'],
  ['Rip Current', 'tide', 2, 12, 0, 0, 0, 0, 0, 0, 1, 'Deal 12. No refunds.'],
  ['Tide Table', 'tide', 0, 0, 3, 1, 0, 0, 0, 0, 1, 'Gain 3 Block. Draw 1.'],
  ['Harbourmaster', 'tide', 3, 14, 8, 1, 0, 0, 0, 0, 2, 'Deal 14. Gain 8 Block. Draw 1.'],
  ['The Long Ebb', 'tide', 3, 10, 0, 0, 0, 6, 0, 0, 2, 'Deal 10. Apply 6 Soak.'],
  ['Glasswater', 'tide', 1, 4, 0, 0, 3, 0, 0, 0, 0, 'Deal 4. Mend 3.'],
  ['Foam Ledger', 'tide', 2, 8, 5, 1, 0, 0, 0, 0, 1, 'Deal 8. Gain 5 Block. Draw 1.'],
  ['Ninth Wave', 'tide', 3, 18, 0, 0, 0, 3, 0, 0, 2, 'Deal 18. Apply 3 Soak. It was counted.'],
  // ---- EMBER: raw damage, strength, risk (18) ----
  ['Cinder Jab', 'ember', 1, 7, 0, 0, 0, 0, 0, 0, 0, 'Deal 7.'],
  ['Spark Toss', 'ember', 0, 4, 0, 0, 0, 0, 0, 0, 0, 'Deal 4.'],
  ['Lantern Swing', 'ember', 1, 6, 3, 0, 0, 0, 0, 0, 0, 'Deal 6. Gain 3 Block.'],
  ['Coal Shovel', 'ember', 1, 8, 0, 0, 0, 0, 0, 0, 0, 'Deal 8. Mind the sparks.'],
  ['Kindling', 'ember', 1, 0, 0, 0, 0, 0, 1, 0, 0, 'Gain 1 Strength.'],
  ['Furnace Door', 'ember', 1, 0, 8, 0, 0, 0, 0, 0, 0, 'Gain 8 Block. It glows.'],
  ['Tar Barrel', 'ember', 2, 13, 0, 0, 0, 0, 0, 0, 1, 'Deal 13.'],
  ['Signal Flare', 'ember', 1, 5, 0, 1, 0, 0, 0, 0, 1, 'Deal 5. Draw 1.'],
  ['Stoke', 'ember', 0, 0, 0, 0, 0, 0, 0, 1, 1, 'Gain 1 Lantern.'],
  ['Cannon Kiss', 'ember', 2, 11, 5, 0, 0, 0, 0, 0, 1, 'Deal 11. Gain 5 Block.'],
  ['Wildfire Clause', 'ember', 2, 9, 0, 0, 0, 0, 1, 0, 1, 'Deal 9. Gain 1 Strength.'],
  ['Ash Ledger', 'ember', 2, 10, 0, 2, 0, 0, 0, 0, 1, 'Deal 10. Draw 2.'],
  ['Brand the Mast', 'ember', 1, 4, 0, 0, 0, 0, 1, 0, 1, 'Deal 4. Gain 1 Strength.'],
  ['Powder Room', 'ember', 3, 22, 0, 0, 0, 0, 0, 0, 2, 'Deal 22. Sign here first.'],
  ['Forge Heart', 'ember', 2, 0, 6, 0, 0, 0, 2, 0, 2, 'Gain 6 Block. Gain 2 Strength.'],
  ['Ember Rain', 'ember', 3, 16, 0, 1, 0, 0, 0, 0, 2, 'Deal 16. Draw 1.'],
  ['Hot Rivet', 'ember', 1, 6, 0, 0, 0, 1, 0, 0, 0, 'Deal 6. Apply 1 Soak (steam).'],
  ['Last Lantern', 'ember', 3, 15, 10, 0, 0, 0, 0, 0, 2, 'Deal 15. Gain 10 Block.'],
  // ---- GALE: draw, lanterns, tempo (18) ----
  ['Gust Cut', 'gale', 1, 6, 0, 1, 0, 0, 0, 0, 0, 'Deal 6. Draw 1.'],
  ['Paper Kite', 'gale', 0, 2, 0, 1, 0, 0, 0, 0, 0, 'Deal 2. Draw 1.'],
  ['Sail Snap', 'gale', 1, 5, 4, 0, 0, 0, 0, 0, 0, 'Deal 5. Gain 4 Block.'],
  ['Crosswind', 'gale', 1, 4, 0, 0, 0, 0, 0, 1, 0, 'Deal 4. Gain 1 Lantern.'],
  ['Rigging Run', 'gale', 1, 0, 4, 1, 0, 0, 0, 0, 0, 'Gain 4 Block. Draw 1.'],
  ['Weather Eye', 'gale', 0, 0, 0, 2, 0, 0, 0, 0, 1, 'Draw 2.'],
  ['Squall Line', 'gale', 2, 10, 0, 1, 0, 0, 0, 0, 1, 'Deal 10. Draw 1.'],
  ['Tailwind', 'gale', 1, 0, 0, 0, 0, 0, 0, 2, 1, 'Gain 2 Lanterns.'],
  ['Gull Ambush', 'gale', 1, 7, 0, 0, 0, 0, 0, 0, 0, 'Deal 7. They brought friends.'],
  ['Storm Ledger', 'gale', 2, 8, 6, 1, 0, 0, 0, 0, 1, 'Deal 8. Gain 6 Block. Draw 1.'],
  ['Cyclone Post', 'gale', 2, 12, 0, 0, 0, 0, 0, 1, 1, 'Deal 12. Gain 1 Lantern.'],
  ['Thin Air', 'gale', 1, 0, 7, 1, 0, 0, 0, 0, 1, 'Gain 7 Block. Draw 1.'],
  ['Headwind Tax', 'gale', 2, 9, 0, 0, 0, 3, 0, 0, 1, 'Deal 9. Apply 3 Soak.'],
  ['The Open Sky', 'gale', 3, 13, 0, 3, 0, 0, 0, 1, 2, 'Deal 13. Draw 3. Gain 1 Lantern.'],
  ['Zephyr Clause', 'gale', 2, 6, 6, 0, 0, 0, 1, 0, 2, 'Deal 6. Gain 6 Block. Gain 1 Strength.'],
  ['Kite String', 'gale', 0, 3, 3, 0, 0, 0, 0, 0, 0, 'Deal 3. Gain 3 Block.'],
  ['Barometer', 'gale', 1, 0, 0, 1, 2, 0, 0, 1, 1, 'Draw 1. Mend 2. Gain 1 Lantern.'],
  ['Hurricane Receipt', 'gale', 3, 20, 0, 2, 0, 0, 0, 0, 2, 'Deal 20. Draw 2. Itemised.'],
  // ---- STONE: block, mend, immovable (18) ----
  ['Quay Stone', 'stone', 1, 5, 5, 0, 0, 0, 0, 0, 0, 'Deal 5. Gain 5 Block.'],
  ['Anchor Drop', 'stone', 1, 8, 0, 0, 0, 0, 0, 0, 0, 'Deal 8.'],
  ['Breakwater', 'stone', 1, 0, 9, 0, 0, 0, 0, 0, 0, 'Gain 9 Block.'],
  ['Ballast', 'stone', 0, 0, 5, 0, 0, 0, 0, 0, 0, 'Gain 5 Block.'],
  ['Dry Dock', 'stone', 1, 0, 5, 0, 4, 0, 0, 0, 0, 'Gain 5 Block. Mend 4.'],
  ['Granite Clause', 'stone', 2, 10, 8, 0, 0, 0, 0, 0, 1, 'Deal 10. Gain 8 Block.'],
  ['Lighthouse', 'stone', 2, 0, 12, 1, 0, 0, 0, 0, 1, 'Gain 12 Block. Draw 1.'],
  ['Keelhaul', 'stone', 2, 12, 0, 0, 0, 2, 0, 0, 1, 'Deal 12. Apply 2 Soak.'],
  ['Stone Ledger', 'stone', 1, 4, 6, 1, 0, 0, 0, 0, 1, 'Deal 4. Gain 6 Block. Draw 1.'],
  ['Harbour Wall', 'stone', 3, 8, 18, 0, 0, 0, 0, 0, 2, 'Deal 8. Gain 18 Block.'],
  ['Mend the Hull', 'stone', 2, 0, 8, 0, 8, 0, 0, 0, 1, 'Gain 8 Block. Mend 8.'],
  ['Iron Keel', 'stone', 2, 0, 10, 0, 0, 0, 1, 0, 1, 'Gain 10 Block. Gain 1 Strength.'],
  ['Pebble Tax', 'stone', 0, 3, 0, 0, 0, 0, 0, 0, 0, 'Deal 3. Small change.'],
  ['Cathedral Rock', 'stone', 3, 16, 12, 0, 0, 0, 0, 0, 2, 'Deal 16. Gain 12 Block.'],
  ['Tide Gauge', 'stone', 1, 0, 4, 0, 0, 0, 0, 1, 1, 'Gain 4 Block. Gain 1 Lantern.'],
  ['Barnacle Armour', 'stone', 2, 6, 11, 0, 0, 0, 0, 0, 1, 'Deal 6. Gain 11 Block.'],
  ['Dry Ledger', 'stone', 1, 0, 6, 2, 0, 0, 0, 0, 2, 'Gain 6 Block. Draw 2.'],
  ['The Final Stone', 'stone', 3, 24, 0, 0, 0, 0, 0, 0, 2, 'Deal 24. It was always coming.'],
];

// Printed gold price, one formula for the whole pool so the chandler never haggles:
// base 18, +14 per lantern of cost, +26 per rarity step, + the card's biggest number.
// Cards are frozen: a deck holds references into this pool, and a mutated card would
// quietly rewrite every copy in every deck.
export const CARDS = ROWS.map((r, i) => Object.freeze({
  id: i, name: r[0], suit: r[1], cost: r[2], dmg: r[3], blk: r[4], draw: r[5],
  mend: r[6], soak: r[7], str: r[8], lamp: r[9], rarity: r[10], text: r[11],
  price: 18 + r[2] * 14 + r[10] * 26 + Math.max(r[3], r[4]),
}));
export const cardByName = (name) => CARDS.find((c) => c.name === name);

/** Pool census for the title screen and audit: { tide: 18, ember: 18, gale: 18, stone: 18 }. */
export const POOL_BY_SUIT = Object.fromEntries(
  SUIT_KEYS.map((key) => [key, CARDS.filter((c) => c.suit === key).length]),
);

/** The 24-card starting deck: six per suit, a priced spread of all four plans. */
export const STARTER_DECK = [
  'Harbour Slap', 'Harbour Slap', 'Brine Dart', 'Net Haul', 'Salt Rinse', 'Fog Bell',
  'Cinder Jab', 'Cinder Jab', 'Spark Toss', 'Lantern Swing', 'Kindling', 'Furnace Door',
  'Gust Cut', 'Gust Cut', 'Paper Kite', 'Sail Snap', 'Crosswind', 'Rigging Run',
  'Quay Stone', 'Quay Stone', 'Anchor Drop', 'Breakwater', 'Ballast', 'Dry Dock',
].map((name) => {
  const card = cardByName(name);
  // A typo here would deal `undefined` into the first hand; fail at load instead.
  if (!card) throw new Error(`starter deck names a card that does not exist: ${name}`);
  return card;
});

/** Headline numbers for a card face, biggest first: [[label, value], ...]. */
export function headlineNumbers(card) {
  const out = [];
  if (card.dmg) out.push(['DMG', card.dmg]);
  if (card.blk) out.push(['BLK', card.blk]);
  if (card.soak) out.push(['SOAK', card.soak]);
  if (card.mend) out.push(['MEND', card.mend]);
  if (card.draw) out.push(['DRAW', card.draw]);
  if (card.str) out.push(['STR', '+' + card.str]);
  if (card.lamp) out.push(['LAMP', '+' + card.lamp]);
  return out.slice(0, 3);
}
