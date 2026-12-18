// Tiny WebAudio harbour sounds: card snaps, lantern chimes, captain thuds, surge bells.
// Everything is synthesised — no audio files, no network. M toggles; the first user
// gesture unlocks the context, as browsers require. Every sound is a handful of
// oscillators with an exponential decay, so nothing here can leak or loop forever.
// Revised 2026-12-18: resume() rejection swallowed, nodes disconnected on end.
let ctx = null;
let enabled = true;

export function soundEnabled() { return enabled; }
export function toggleSound() { enabled = !enabled; return enabled; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') {
    // resume() returns a promise that rejects if the gesture did not count;
    // a silent harbour is fine, an unhandled rejection in the console is not.
    ctx.resume().catch(() => {});
  }
  return ctx;
}

/** One decaying tone. `slideTo` glides the pitch; `delay` schedules arpeggio notes. */
function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (!enabled) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  // Exponential ramps cannot touch zero; clamp the target so a future slideTo
  // of 0 degrades to a very low note instead of throwing mid-battle.
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.onended = () => { osc.disconnect(); amp.disconnect(); };
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  card() { tone(520, 0.09, 'triangle', 0.07, 880); },
  hit() { tone(140, 0.16, 'square', 0.06, 70); tone(90, 0.2, 'sine', 0.1, 55); },
  block() { tone(300, 0.12, 'triangle', 0.08, 210); },
  lantern() { tone(1180, 0.14, 'sine', 0.05); tone(1560, 0.18, 'sine', 0.04, null, 0.07); },
  surge() { [660, 880, 1320].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, null, i * 0.08)); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.05, 110); },
  coin() { tone(1560, 0.1, 'square', 0.035); tone(2090, 0.16, 'square', 0.03, null, 0.06); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, null, i * 0.12)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.08, null, i * 0.15)); },
  click() { tone(700, 0.06, 'triangle', 0.05, 900); },
  draft() { tone(880, 0.12, 'triangle', 0.06); tone(1174, 0.16, 'triangle', 0.05, null, 0.08); },
};
