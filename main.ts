// Tideledger hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ — index.html plus ES modules, no build
// step and no network. This program is only the courier: it copies game/ and screenshots/
// beside it into the output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally)
// and writes dossier.json with the kit's vendored buildDossier, under the scorer's caps.
//
// The copy is deliberately dumb and total: whatever is in game/ is what gets scored, so
// there is no bundling step that could silently drop or rename a file. The one sanity
// check worth doing before copying is that game/index.html exists — if it does not, the
// working directory is wrong and a dossier of an empty tree would only hide that.
//
// Revised 2026-12-18: fail loudly when game/ is missing, report the screenshot count.
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   then open the printed localhost address.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, spelled out once so a future cap change is a one-line edit here
// rather than a hunt through the copy logic below.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const gameDir = join(here, 'game');
if (!existsSync(join(gameDir, 'index.html'))) {
  console.error(`main.ts: no game/index.html beside this file (looked in ${gameDir}); nothing handed in.`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });

// screenshots/ is optional for a local smoke run but expected for a real hand-in;
// create the directory either way so buildDossier sees the same shape every time.
const shotsDir = join(here, 'screenshots');
mkdirSync(join(out, 'screenshots'), { recursive: true });
let shotCount = 0;
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });
  shotCount = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).length;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Tideledger handed in: game/, ${shotCount} screenshot(s) and dossier.json written to ${out}.`);
} catch (err) {
  if (err instanceof DossierError) {
    // A cap violation is a content problem, not a crash: say what the kit objected to
    // and exit non-zero so a scripted hand-in cannot mistake it for success.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
