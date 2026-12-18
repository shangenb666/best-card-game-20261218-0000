# Tideledger — design notes

This document explains why the game is shaped the way it is: the
fantasy, the four suits, the captain ladder, the economy, the tide
clock, and the settlement audit. It is the dossier a judge or a
curious player can read beside the screenshots.

## The fantasy

You are the ledger-keeper of a harbour that settles its debts in
cards. Every captain you meet owes the harbour something — a
cargo, a mooring fee, a promise made in a storm — and every battle
is an audit conducted at lantern-point. That framing drives three
mechanical choices:

- Intent is always printed. An auditor does not guess; the books
  are open on the table. Every captain telegraphs the exact move
  they will make next turn, with numbers, so each hand is a priced
  answer to a known question rather than a gamble.
- Block expires, soak does not. Block is a sandbag wall: it holds
  for one tide and then washes away. Soak is ballast: it stays in
  the hull and keeps paying interest every turn it survives.
- The tide clock punishes stalling. From turn 7 the flood bites
  both sides, two points harder every turn. A ledger left open too
  long is collected by the sea itself.

## The four suits

The 72-card pool is four suits of eighteen. Suits are told apart
by colour and by shape, so a colour-blind player loses nothing:
TIDE is a wave, EMBER a flame, GALE a swirl, STONE an anchor.

- TIDE cards draw and mend. They keep the hand full and the hull
  patched, but they rarely finish a fight on their own. A TIDE
  surge (three TIDE cards in one turn) draws an extra card and
  refunds a lantern, rewarding the suit that plays the most cards.
- EMBER cards are direct damage with a burn rider: part of the
  hit lands now, part keeps smouldering at the start of the
  captain's turn. EMBER surges add flat damage to every EMBER
  card played that turn, so sequencing EMBER last is a real
  decision.
- GALE cards manipulate cost and order: discounts, redraws, and
  the only cards that can change which captain intent is coming.
  GALE surges refund lanterns, enabling the big turns the other
  suits cannot afford.
- STONE cards block and soak. They are the slowest suit and the
  safest: a STONE-heavy deck wins long fights against captains
  whose intent pattern is mostly strikes, and loses the race
  against captains who scale.

Every card face prints its cost in lanterns and its full effect
numbers — damage, block, draw, mend, soak — because the audit
fantasy forbids hidden arithmetic. If a number matters, it is on
the card.

## The captain ladder

Twelve captains guard the eighteen-node chart. Each captain has a
fixed intent pattern drawn from six verbs: STRIKE, HEAVY BLOW,
GUARD, SOAK, RALLY, and MEND. The pattern is the puzzle:

- Strike captains test whether your block curve matches their
  damage curve turn by turn.
- Guard captains punish small hits; you must either burst through
  the guard in one turn or build soak and outlast them.
- Rally captains gain strength every cycle, so the tide clock is
  not the only clock in the room — kill them before the third
  rally or the arithmetic stops working.
- Mend captains heal in bursts; saving a heavy hand for the turn
  after the mend is worth more than steady chip damage.

Because intent is printed, losing to a captain always teaches
something specific: you saw the HEAVY BLOW coming and spent your
block a turn early. That is the roguelike lesson the game wants
to teach, without a wiki.

## The chart and the economy

The eighteen-node chart is a route, not a corridor. After each
captain you choose the next lit node, and the nodes differ:
captains, the chandler (a shop with printed prices), dry docks
(mend 18 HP), and draft nodes. Route choice is where run-level
strategy lives:

- A deck short on block should detour through the chandler
  before a strike captain, even at the cost of gold.
- A deck at full health should skip dry docks and take the
  captain while its surge engine is hot.
- Gold is only useful spent. The settlement audit grades unspent
  gold as a minor sin, because a ledger-keeper who hoards has
  misunderstood the job.

Drafts offer one of three cards or +15 gold for skipping. The
skip price is deliberately tempting early (gold buys certainty at
the chandler) and deliberately weak late (a tuned deck wants the
card). Card prices at the chandler rise with rarity, and the
starting 24-card deck is priced so that the first two drafts are
the highest-leverage decisions of the run.

## The tide clock

From turn 7, both sides take flood damage, increasing by two
every turn. The clock exists for three reasons:

1. It caps battle length, so a defensive deck cannot stall a
   mend captain forever.
2. It is symmetric, so a player who is ahead on health can
   deliberately play for the flood — a legitimate, readable
   strategy the intent display makes calculable.
3. It creates the late-battle texture the screenshots show: hands
   that were comfortable on turn 4 are emergencies on turn 9,
   and soak (which pays every turn) appreciates exactly as block
   (which expires) depreciates.

## The settlement audit

Victory and defeat both end in the same ledger: turns taken,
cards played, surges fired, biggest single hit, gold earned,
best streak, final deck composition by suit, and a grade from S
to D. The audit is the game's memory of the run, and it closes
the fantasy: win or lose, the books are balanced and signed.

The grade weighs speed, health remaining, and gold spent, so two
winning runs can grade very differently. An S run is fast, rich
in surges, and poor in unspent gold — a harbour that collected
everything it was owed and kept the change moving.

## Accessibility and controls

- Mouse and keyboard are both first-class: click a card or press
  1–5, E ends the turn, Enter sails, S skips a draft, M toggles
  the synthesised harbour sounds.
- Suits differ by shape as well as colour; card text is printed
  at a size that survives a laptop screen at arm's length.
- Screen-reader announcements cover block and soak changes, the
  two numbers a sighted player reads off the table every turn.
- The game is static files with no network requests, so it runs
  from a folder, a USB stick, or any static host, forever.

## What was revised on 2026-12-18

The competition-day revision fixed the flawless bonus to be judged
per-battle rather than per-run, counted soak damage in the
audit, stopped large hands from rendering off-screen, ignored
key auto-repeat, froze the card and captain data against
accidental mutation, and expanded this documentation. Card
numbers, captain patterns, and the chart were not changed, so
the screenshots still show the game exactly as it plays.

## Suit catalogue

Each suit's eighteen cards divide into three bands of six: cheap
enablers, mid-cost workhorses, and expensive finishers. The bands
exist so that a draft always offers a curve decision, not just a
power decision.

TIDE enablers cost one lantern and mostly draw or mend small
amounts; they are surge fuel that never embarrasses a hand. TIDE
workhorses draw two or mend meaningfully while still advancing
the board. TIDE finishers reset a bad turn — a full redraw, a
large mend, a lantern refund that funds the rest of the hand.
A TIDE deck wins by never running out of answers; it loses when
the captain's clock is faster than its draw.

EMBER enablers are small hits with burn riders, priced to slot
into any turn. EMBER workhorses carry the suit's real damage and
the burn stacks that make guard captains nervous. EMBER
finishers are the biggest single numbers in the pool, balanced
by costing most of a turn's lanterns. An EMBER deck wins races;
it loses long fights where its burn was answered by mend.

GALE enablers discount, peek, and reorder — they make other
cards better rather than being good alone. GALE workhorses
redraw hands and bend intent timing. GALE finishers grant the
extra turn economy that lets a deck play two finishers in one
turn. A GALE deck is only as good as the cards it enables, which
is why GALE splashes better than it mains.

STONE enablers block small and soak tiny; played early, the soak
half outearns the block half by turn six. STONE workhorses are
the wall: large block, real soak, and the cards strike captains
hate. STONE finishers convert defence into offence, dealing
damage scaled by the soak you have banked. A STONE deck wins the
fights it survives to turn eight; the tide clock is its friend
and its deadline at once.

Rarity is printed on the card and priced at the chandler. The
pool is seeded so that any three-card draft contains at least
one enabler, which keeps early decks playable on every seed and
makes skipping a draft a genuine choice rather than a rescue.
