// Empire's interface, "The lights went out" (design 4, 7, 13; CONTRACTS Stage 1). Owner: Interface.
//
// ../interface.ts makes one of these only when it is given an Empire (`host.lights`); every Empire path of
// the interface hangs off it, so with none Free build is exactly as it was. What it puts on the screen is
// what the design allows and no more: the count at the top right (./count.ts), the two small cards it opens
// (./cards.ts), the Blocks count and the special pieces' prices on the tray (./tray.ts). The player's hand
// goes through the Empire (./gate.ts); a click is first the town's (./town.ts).

import type { Game } from '@/app/game';
import { track } from '@/app/analytics';
import type { LifeStage } from '@/life/api';
import { t } from '@/i18n';
import type { Tray } from '../tray';
import type { Empire } from './api';
import { createAsks, createGoldCard, type Card } from './cards';
import { createCount, type Count } from './count';
import { lightsGame, type LightsRefusal } from './gate';
import { createDiscoveryNames, type DiscoveryNames } from './names';
import { flyTargets, townTap, type Ray } from './town';
import type { Vec3 } from '@/core/mat4';
import { createLightsTray, type LightsTray } from './tray';
import { goldText } from './words';

export interface LightsHost {
  /** The Empire being played. */
  readonly empire: Empire;
  /** A new empire, opened for the first time: a House in hand, the goal said (design 4, chapter 1). */
  readonly opening: boolean;
}

/** The card peeks out by itself this long when the goal changes, ms. */
const PEEK_MS = 9000;

export interface LightsUi {
  readonly count: Count;
  readonly tray: LightsTray;
  readonly gold: Card;
  readonly asks: Card;
  /** The game the player's hand edits through (the game's rules, then the Empire). */
  readonly handGame: Game;
  attach(tray: Tray, root: HTMLElement, canvas: HTMLCanvasElement): void;
  /** If the last refused edit was the Empire's, shows it and returns true. */
  showRefusal(x: number, y: number): boolean;
  /** A click on the town, first offered to the town's own taps (a ripe bubble): true if taken. */
  tap(stage: LifeStage, ray: Ray): boolean;
  /** Closes the cards and the tag; true if any was open. */
  closeAll(): boolean;
  /** The town changed. */
  changed(): void;
  /** Once a frame. */
  frame(): void;
  debug(): ReturnType<Count['debug']> & ReturnType<LightsTray['debug']> & { card: string | null };
  dispose(): void;
}

export function createLightsUi(o: {
  host: LightsHost;
  game: Game;
  /** A short line by the pointer (the interface's refusal words). */
  say(line: string, x: number, y: number): void;
  /** The town on screen: where a discovery's name is written (./names.ts). */
  view?: { readonly stage: LifeStage; worldToScreen(p: Vec3): readonly [number, number] };
}): LightsUi {
  const empire = (): Empire => o.host.empire;
  let tray: Tray | null = null;
  let root: HTMLElement | null = null;
  let refusal: LightsRefusal | null = null;
  const offs: (() => void)[] = [];
  const view = o.view;
  const names: DiscoveryNames | null = view ? createDiscoveryNames(view.stage, (p) => view.worldToScreen(p)) : null;

  const gold = createGoldCard(empire);
  const asks = createAsks(empire);
  const only = (c: Card): void => {
    for (const other of [gold, asks]) if (other !== c) other.close();
    lightsTray.close();
    tray?.closePopups();
  };
  const toggle = (c: Card): void => {
    peekUntil = 0;
    if (c.isOpen) return void c.close();
    only(c);
    c.open();
  };
  const count = createCount(empire, { openGold: () => toggle(gold), openAsks: () => toggle(asks) });
  const lightsTray = createLightsTray(empire, {
    bought: (n, cost) => track('empire_bought', { stock: 'blocks', n, coins: cost }),
    opened: () => {
      gold.close();
      asks.close();
      tray?.closePopups();
    },
  });
  const handGame = lightsGame(o.game, empire, (r) => (refusal = r));

  // ── what the Empire says ───────────────────────────────────────────────
  let dirty = true;
  offs.push(
    empire().on('changed', () => (dirty = true)),
    empire().on('blocks', (b) => {
      dirty = true;
      if (b.n > 0) lightsTray.bump();
    }),
    empire().on('earned', () => count.bump(true)),
    empire().on('away', (a) => {
      if (a.gold > 0) count.line(t('While you were away: {gold} gold came in', { gold: goldText(a.gold) }));
    }),
  );

  // The town asks peeks out by itself when the goal changes, and goes again unless the player is reading it.
  let goalWas = '';
  let peekUntil = 0;
  let reading = false;
  asks.el.addEventListener('pointerenter', () => (reading = true));
  asks.el.addEventListener('pointerleave', () => (reading = false));
  asks.el.addEventListener('pointerdown', () => (peekUntil = 0));
  let refreshIn = 0;

  const api: LightsUi = {
    count,
    tray: lightsTray,
    gold,
    asks,
    handGame,
    attach(t0, r, canvas) {
      tray = t0;
      root = r;
      r.classList.add('lc-lights');
      r.append(count.el, gold.el, asks.el);
      if (names) r.append(names.el);
      lightsTray.attach(t0.el);
      t0.refresh();
      lightsTray.paint();
      goalWas = empire().goal.line;
      // The opening (design 4, chapter 1): a House in hand, the goal where the count will be.
      if (o.host.opening) t0.select('house');
      const onCanvas = (p: readonly [number, number]): [number, number] => {
        const c = canvas.getBoundingClientRect();
        return [p[0] - c.left, p[1] - c.top];
      };
      flyTargets(
        () => onCanvas(count.coinTarget()),
        () => {
          const r = lightsTray.count.getBoundingClientRect();
          return onCanvas([r.left + r.width / 2, r.top + r.height / 2]);
        },
      );
      count.show();
    },
    showRefusal(x, y) {
      const r = refusal;
      refusal = null;
      if (!r) return false;
      if (r.why === 'blocks') {
        // The ghost already said no; the count shakes, and its tag opens to buy more.
        lightsTray.shake();
        o.say(t('No blocks left: fell a tree, discover a building, or buy some'), x, y);
      } else {
        lightsTray.shakePrice(r.piece);
        count.bump(false);
        o.say(t('Not enough gold'), x, y);
      }
      track('empire_refused', { why: r.why });
      return true;
    },
    tap: (stage, ray) => townTap(stage, ray),
    closeAll() {
      const a = gold.close();
      const b = asks.close();
      return lightsTray.close() || a || b;
    },
    changed() {
      dirty = true;
    },
    frame() {
      count.show();
      names?.frame();
      const e = empire();
      if (e.goal.line !== goalWas) {
        goalWas = e.goal.line;
        if (!asks.isOpen && !gold.isOpen) {
          only(asks);
          asks.open();
          peekUntil = performance.now() + PEEK_MS;
        }
      }
      if (peekUntil > 0 && performance.now() > peekUntil && !reading) {
        peekUntil = 0;
        asks.close();
      }
      if (lightsTray.specialsChanged()) tray?.refresh();
      if (dirty) {
        dirty = false;
        lightsTray.paint();
      }
      // The open card follows the Empire a few times a second.
      if (++refreshIn >= 15) {
        refreshIn = 0;
        gold.refresh();
        asks.refresh();
      }
    },
    debug: () => ({ ...count.debug(), ...lightsTray.debug(), card: gold.isOpen ? 'gold' : asks.isOpen ? 'asks' : null }),
    dispose() {
      for (const off of offs) off();
      flyTargets(null, null);
      names?.dispose();
      lightsTray.close();
      root?.classList.remove('lc-lights');
      for (const n of [count.el, gold.el, asks.el, lightsTray.side, lightsTray.tag]) n.remove();
    },
  };
  return api;
}
