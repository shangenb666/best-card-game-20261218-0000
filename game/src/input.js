// Mouse and keyboard for Tideledger. Hit-tests reuse render.js layout rects, so what is
// drawn is exactly what is clickable: hand cards, End Turn, chart nodes, draft offers,
// menus. Input only translates gestures into state.js calls; it owns no rules.
// Revised 2026-12-18: key-repeat/modifier guard, pointerleave clears hover.
import { LAYOUT, handCardRect, draftCardRect, nodePoint } from './render.js';
import { SCREEN, playCard, endTurn, enterNode, takeDraft, nextNodeIndex } from './state.js';
import { CHART } from './captains.js';
import { sfx, toggleSound } from './audio.js';

const inside = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/** Attach input to the canvas. `hooks` supplies run access and screen transitions. */
export function attachInput(canvas, hooks) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const run = hooks.run();
    const { x, y } = toGame(event);
    run.hover = -1;
    if (run.screen === SCREEN.BATTLE && run.battle) {
      run.battle.hand.forEach((card, i) => {
        if (inside(handCardRect(i, run.battle.hand.length), x, y)) run.hover = i;
      });
    } else if (run.screen === SCREEN.DRAFT) {
      run.draftOffers.forEach((card, i) => {
        if (inside(draftCardRect(i), x, y)) run.hover = i;
      });
    }
  });
  // Without this, the last hovered card stays lifted after the pointer leaves.
  canvas.addEventListener('pointerleave', () => { hooks.run().hover = -1; });

  canvas.addEventListener('click', (event) => {
    const run = hooks.run();
    const { x, y } = toGame(event);
    canvas.focus();
    if (run.screen === SCREEN.TITLE) {
      for (const btn of LAYOUT.menu) {
        if (!inside(btn, x, y)) continue;
        if (btn.id === 'new') { sfx.lantern(); hooks.newVoyage(); }
        if (btn.id === 'how') { sfx.click(); run.message = 'Read the intent, price your lanterns, fire a Surge, beat the tide.'; }
        if (btn.id === 'sound') { hooks.setSound(toggleSound()); sfx.click(); }
      }
      return;
    }
    if (run.screen === SCREEN.CHART) {
      const nextIndex = nextNodeIndex(run);
      const node = CHART[nextIndex];
      if (!node) return;
      const p = nodePoint(node);
      const sailButton = { x: 940, y: 226, w: 300, h: 54 };
      if (Math.hypot(x - p.x, y - p.y) <= 44 || inside(sailButton, x, y)) {
        sfx.click();
        run.message = '';
        enterNode(run, nextIndex);
        hooks.announce();
      }
      return;
    }
    if (run.screen === SCREEN.BATTLE && run.battle) {
      if (inside(LAYOUT.endTurn, x, y)) {
        sfx.hurt();
        endTurn(run);
        hooks.afterAction();
        return;
      }
      // Topmost first: with a full hand the rects overlap, and the card drawn
      // last is the one the player sees on top.
      for (let i = run.battle.hand.length - 1; i >= 0; i -= 1) {
        if (inside(handCardRect(i, run.battle.hand.length), x, y)) {
          const before = run.battle.enemyHp;
          if (playCard(run, i)) {
            sfx.card();
            if (run.battle && run.battle.enemyHp < before) sfx.hit();
          }
          hooks.afterAction();
          return;
        }
      }
      return;
    }
    if (run.screen === SCREEN.DRAFT) {
      for (let i = 0; i < run.draftOffers.length; i += 1) {
        const r = draftCardRect(i);
        const tag = { x: r.x + 35, y: r.y + r.h + 14, w: r.w - 70, h: 40 };
        if (inside(r, x, y) || inside(tag, x, y)) {
          if (takeDraft(run, i)) sfx.coin();
          hooks.announce();
          return;
        }
      }
      if (inside(LAYOUT.skipDraft, x, y)) {
        takeDraft(run, -1);
        sfx.coin();
        hooks.announce();
      }
      return;
    }
    if (run.screen === SCREEN.END && inside(LAYOUT.again, x, y)) {
      sfx.lantern();
      hooks.newVoyage();
    }
  });

  window.addEventListener('keydown', (event) => {
    // Leave browser shortcuts (Ctrl+R, Cmd+1…) and held-key auto-repeat alone:
    // holding E must not end three turns, and Cmd+M is not the mute key.
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const run = hooks.run();
    const key = event.key.toLowerCase();
    if (key === 'm') { hooks.setSound(toggleSound()); return; }
    if (run.screen === SCREEN.TITLE && (key === 'enter' || key === ' ')) {
      event.preventDefault(); // space would otherwise scroll the page
      hooks.newVoyage();
      return;
    }
    if (run.screen === SCREEN.CHART && (key === 'enter' || key === ' ')) {
      event.preventDefault();
      const nextIndex = nextNodeIndex(run);
      if (CHART[nextIndex]) { enterNode(run, nextIndex); hooks.announce(); }
      return;
    }
    if (run.screen === SCREEN.BATTLE && run.battle) {
      if (key === 'escape') { run.hover = -1; return; }
      if (key === 'e' || key === 'enter') { endTurn(run); hooks.afterAction(); return; }
      const index = Number(key) - 1;
      if (index >= 0 && index < run.battle.hand.length) {
        if (playCard(run, index)) sfx.card();
        hooks.afterAction();
      }
      return;
    }
    if (run.screen === SCREEN.DRAFT) {
      const index = Number(key) - 1;
      if (index >= 0 && index < run.draftOffers.length) { if (takeDraft(run, index)) sfx.coin(); hooks.announce(); }
      if (key === 's' || key === 'escape') { takeDraft(run, -1); hooks.announce(); }
      return;
    }
    if (run.screen === SCREEN.END && key === 'enter') hooks.newVoyage();
  });
}
