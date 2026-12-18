# Tideledger — Harbour Cards

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) [![rank](https://make.fun/badge/best-card-game-20261218-0000/shangenb666/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) [![reward](https://make.fun/badge/best-card-game-20261218-0000/shangenb666/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original card battler for the browser. You are the ledger-keeper of a harbour that
settles its debts in cards: sail an 18-node chart, face 12 captains whose next move is
always printed on the table, and balance the ledger before the tide collects.

Everything is drawn and sounded in code on one 1280×720 canvas — no image files, no
audio files, no network requests, no build step. A frame is meant to read at thumbnail
size: big type, a priced card face, suits told apart by colour *and* shape, and the
captain's intent in a banner you cannot miss.

## The game in numbers

- **72 cards** in the pool — four suits of eighteen (TIDE wave, EMBER flame, GALE swirl,
  STONE anchor), every card priced in lanterns with its damage / block / draw / mend /
  soak numbers printed on its face, plus the gold price the chandler would charge.
- **24-card starting deck**, six per suit, grown by priced drafts: after each captain,
  take 1 of 3 cards or skip for +15 gold; the chandler sells at printed prices; dry
  docks mend 18 HP; salvage crews patch +6 HP after every captain beaten.
- **12 captains** with readable intent — STRIKE, HEAVY BLOW, GUARD, SOAK, RALLY, MEND —
  cycling a fixed pattern, so every hand is a priced answer to a known question. Three
  of them guard elite nodes (+14 HP, +25 gold); the twelfth is the Harbourmaster.
- **18 nodes** on one chart: 7 captains, 4 elites, 2 salvage drafts, 2 dry docks,
  2 chandlers, 1 Harbourmaster. One node is lit at a time; the route is the campaign.
- **72 HP** is your hull for the whole voyage. There is no per-battle reset — block is
  per-turn, HP is per-voyage, and that difference is the game.

## How a turn works

1. **Read.** The captain shows one intent with its exact number: `STRIKE 11 → YOU`,
   `GUARD +9 BLOCK`, `SOAK YOU 3`. Strength already rallied is included in the number.
2. **Price.** You hold 3 lanterns. A card's cost orb is red when you cannot afford it;
   unaffordable cards are dimmed, never hidden, so the hand you *wish* you had stays
   visible while you plan next turn's draw.
3. **Combine.** Three cards of one suit in a single turn fire that suit's Surge, once
   per suit per turn. The suit counters beside the played strip show `2/3` progress.
4. **End.** Soak ticks on the captain, the captain acts on the shown intent, the tide
   clock bites if it is late enough, your hand discards, block falls, you draw five.

## The four suits and their Surges

| Suit | Shape | Character | Surge (3 in one turn) |
| --- | --- | --- | --- |
| TIDE | wave | soak, draw, steady pressure | +6 block, draw 1 |
| EMBER | flame | raw damage, strength, risk | +5 damage to the captain |
| GALE | swirl | draw, lanterns, tempo | +1 lantern, draw 1 |
| STONE | anchor | block, mend, immovable | +8 block, mend 2 |

A mixed hand is flexible; a committed hand surges. The draft is where you choose which
of those decks you are building — and the skip-for-15-gold button is a real choice,
because a bloated deck draws its answers late.

## Strategy notes

- **Soak is a loan with interest.** It ticks at the end of *your* turn, before the
  captain acts, and decays by 1 — so 4 soak is worth 4+3+2+1 = 10 damage if the fight
  lasts, and it kills through block. Front-load soak against GUARD-heavy captains
  (Old Ballast, Mother Breakwater); do not waste it on a captain who dies this turn.
- **Block expires, HP does not come back cheaply.** Blocking a 7-strike with 12 block
  wastes 5. Against a telegraphed HEAVY BLOW, though, over-blocking is correct: the
  alternative is paying hull you will want at node 17.
- **Strength compounds.** Every +1 strength is +1 on every damage card for the rest of
  the battle. Kindling on turn 1 is worth far more than Kindling on turn 6 — and a
  captain's RALLY deserves the same respect in reverse: kill rallied captains fast.
- **The tide clock prices stalling.** From turn 7 the flood deals 2 to both sides,
  then 4, 6, 8… A defensive STONE deck that cannot close will be closed *by* the
  flood; sometimes the winning line is to let the flood finish a soaked captain while
  your block absorbs your half.
- **Draft for the next three nodes, not the last one.** The chart is printed: if a
  chandler is two nodes away, skipping for gold is drafting with extra steps. Rarity
  odds improve deeper into the chart, so early picks should fix curve (cheap cards,
  draw) and late picks can chase EPIC finishers like Powder Room or The Final Stone.
- **Curve is a price too.** A hand of three 3-lantern cards plays one card. GALE's
  lantern cards and 0-cost cantrips (Brine Dart, Spark Toss, Paper Kite, Ballast) are
  what let a Surge turn actually happen.

## The settlement audit

Victory and defeat both end in the same full ledger, because a run you cannot read is
a run you cannot improve: captains beaten, nodes cleared, turns fought, cards played,
surges fired, damage dealt and taken, biggest single hit, gold earned and in hand,
best streak, final deck size and composition by suit — and a grade stamp, S–D, from
score, captains beaten and whether the Harbourmaster signed. Beside it sits the other
ending, priced: what defeat would have cost, or what victory would have paid. Score
comes from damage dealt, surges (+40), captains beaten (150 + their gold, +100 more
for a flawless battle) — the audit is the receipt for every one of those decisions.

## Controls

- Mouse: click a card to play it, click END TURN, click the lit chart node (or
  SAIL THERE) to sail, click a draft card or its price tag to take it.
- Keyboard: `1`–`5` play a hand card (up to `8` with a full hand), `E` ends the turn,
  `Enter` sails / starts / sails again, `S` skips a draft, `Esc` clears hover,
  `M` toggles the synthesised harbour sounds.
- A screen-reader status line announces the captain, intent, HP, lanterns and hand
  after every action; the canvas itself is focusable with a visible focus ring.

## Run it

Static files, no build step, no network requests:

```sh
node serve.ts        # serves game/ on localhost:8080  (--port N to change)
```

Or open `game/index.html` through any static file server. `?seed=N` makes a voyage
reproducible. Screenshot scenes are staged through the game's own rules at
`?shot=title|battle|chart|audit&seed=7` (see `shots.json`) — each is a real run state,
not a mock-up: the battle shot is Vera Squall's telegraphed HEAVY BLOW 15 with two
EMBER cards already played and the Surge one card away.

## Layout

- `game/index.html` — page shell, one 1280×720 canvas
- `game/src/cards.js` — the 72-card pool, suits, starting deck, printed prices
- `game/src/captains.js` — 12 captains, intents, the 18-node chart, tide clock
- `game/src/state.js` — campaign and battle rules (pure logic, no drawing)
- `game/src/render.js` — every screen, card faces, layout rects input hit-tests
- `game/src/input.js` — mouse and keyboard, hit-testing the drawn rects
- `game/src/audio.js` — synthesised WebAudio sounds, no audio files
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot, frame loop, screen-reader announcements
- `main.ts` — hand-in program: copies `game/` + `screenshots/` out, writes `dossier.json`
- `serve.ts` — tiny static server for local play
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Screenshots

`screenshots/1-battle.jpg` (cover: mid-battle, heavy blow telegraphed), `2-title.jpg`,
`3-chart.jpg` (18-node chart, seven nodes in), `4-audit.jpg` (victory settlement,
defeat ending priced beside it). All four are real renders of the scenes in `shots.json`.

## Revision note (2026-12-18)

Re-authored the day the competition opened: flawless-battle bonus now measures the
battle, not the whole voyage; player soak counts in the audit's damage taken; a full
8-card hand fans instead of leaving the table; lantern dots compress past three;
held keys and browser shortcuts no longer end turns; cards and captains are frozen
shared data; this README gained the strategy and audit sections above. Card numbers,
captain patterns, chart layout and every screenshot scene are unchanged.

## License

MIT — see `LICENSE`.
