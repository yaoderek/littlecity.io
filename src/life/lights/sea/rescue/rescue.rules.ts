// The shipwrecked off the harbour's tip (Sea 46, Derek 2026-12-24: "you talk to them … will you take us aboard? You click
// yes, and you unlock a new item, the cannon … and you should get some gold"). Owner: Sea. Pure.
//
//   waiting   three of them on the rocks (the world's find `rescue`, landing 9), from the first moment of a new Empire, for as
//             long as she likes. Her first boat has no cannon meanwhile (acts/gun.rules.ts `waits`), and nothing hunts her
//             (./early.ts)
//   aboard    she took them: their gold paid, their cannon hers. Barrels float by the rocks to try it on, till she has hit
//             them or sailed off
//   home      she came in: they are people of her town
//   off       none here: an older world, or one whose boat was mended before they were thought of
//
// Its bag (`state.content.rescue`): `state`; `owed`: they are aboard and their cannon and gold are on the way over (the page
// closed on that moment: hers as it opens); `beds`: how many of them still wait for a bed at home (a town holds no more people
// than its houses do).

import { hideShips } from '@/empire/lights/fighting/foes';
import { mayGo } from '@/empire/lights/shared/births';
import { defineRules } from '@/empire/lights/shared/content';
import { PAY } from '@/empire/lights/sea/pay';
import { key } from '@/core/grid';
import type { Ctx } from '@/empire/lights/shared/context';
import { joinDeck } from '../met/deck/deck.rules';
import type { GunBag } from '../acts/gun.rules';
import { unarmed, wreckedAt } from './early';

export const RESCUE = {
  people: 3,
  /** Their gold (the one table: src/empire/lights/sea/pay.ts). */
  gold: PAY.sailors.gold,
  /** Columns from the rocks at which they can be talked to, and within which she slows. */
  talk: 9,
  slow: 13,
  /** Barrels to try the cannon on; gone once she is this far from them. */
  barrels: 3,
  leave: 60,
} as const;

export type RescueState = 'new' | 'waiting' | 'aboard' | 'home' | 'off';

export interface Barrel {
  id: string;
  x: number;
  z: number;
  /** Seconds of play when it was hit, or null. */
  hit: number | null;
}

export interface Rescue {
  readonly state: RescueState;
  /** The rocks they are on, or null: none in this world. */
  readonly at: { readonly x: number; readonly z: number } | null;
  /** She has asked to talk, and the talk is not begun: the drawing's to take (once). */
  ask(): boolean;
  takeAsked(): boolean;
  /** They come aboard: whether the cannon is theirs to give (she has none). Null: they are not waiting. */
  take(): { gun: boolean } | null;
  /** Their cannon and gold are over: hers. */
  give(): void;
  /** None here after all (a prepared scene that is about another thing): her cannon is hers. */
  none(): void;
  readonly barrels: readonly Barrel[];
  /** Barrels float by and her new cannon has not been fired. */
  readonly trying: boolean;
  layBarrels(at: readonly { x: number; z: number }[]): void;
  /** People come ashore as she came in, told once. */
  ashore(): number;
}

const STATES: readonly RescueState[] = ['new', 'waiting', 'aboard', 'home', 'off'];

export default defineRules<{ state: RescueState; owed?: boolean; beds?: number }, Rescue>({
  name: 'rescue',
  read(saved) {
    const s = saved && typeof saved === 'object' ? (saved as { state?: unknown }).state : undefined;
    const owed = !!s && (saved as { owed?: unknown }).owed === true;
    const beds = Math.max(0, Math.min(RESCUE.people, Math.floor(Number((saved as { beds?: unknown } | null | undefined)?.beds) || 0)));
    return { state: STATES.includes(s as RescueState) ? (s as RescueState) : 'new', ...(owed ? { owed } : {}), ...(beds ? { beds } : {}) };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    const gun = (c: Ctx): GunBag | undefined => c.s.content.gun as GunBag | undefined;
    let asked = false, landed = 0, coming = false;
    const arm = (): void => {
      const g = gun(ctx);
      if (!g?.waits) return;
      g.fitted = true;
      delete g.waits;
    };
    const give = (): void => {
      if (!bag.owed) return;
      delete bag.owed;
      coming = false;
      arm();
      const f = wreckedAt(ctx);
      ctx.payGold(RESCUE.gold, key(f?.x ?? 0, 0, f?.z ?? 0), 'discovery');
      ctx.emit('changed', null);
    };
    let barrels: Barrel[] = [];
    /** Those of them without a bed take the ones that are free. */
    const bed = (): void => {
      const n = Math.min(bag.beds ?? 0, ctx.homesAll - s.people);
      if (n <= 0) return;
      s.people += n;
      if (n === bag.beds) delete bag.beds;
      else bag.beds! -= n;
      ctx.restaff();
      ctx.emit('changed', null);
    };
    /** The world is known: whether they are in it, and her cannon with them. */
    const settle = (): void => {
      if (bag.state !== 'new' || ctx.findsById.size === 0) return;
      const theirs = !!wreckedAt(ctx) && !s.boatRepaired;
      bag.state = theirs ? 'waiting' : 'off';
      const g = gun(ctx);
      if (theirs && g) Object.assign(g, { fitted: false, waits: true });
    };
    hideShips(ctx, 'unarmed', (k) => k === 'first' && unarmed(ctx));
    joinDeck(ctx, {
      name: 'rescue',
      own: true,
      begin: () => {},
      step: () => false,
      cut: () => {},
      always(_dt, h) {
        const near = barrels[0];
        if (near && Math.hypot(near.x - h.x, near.z - h.z) > RESCUE.leave && barrels.every((b) => b.hit !== null || mayGo(ctx, b.x, b.z, 1))) barrels = [];
        if (bag.state !== 'aboard' || !h.docked) return;
        bag.state = 'home';
        landed = RESCUE.people;
        bag.beds = RESCUE.people;
        bed();
        ctx.emit('changed', null);
      },
    });
    // (A thing of no side: her own hand may hit one, no foe's ring or pin is drawn for it and nothing counts it a fight.)
    ctx.claimFoes(
      'barrel',
      () => barrels.filter((b) => b.hit === null).map((b) => ({ id: b.id, x: b.x, z: b.z, r: 0.5, hits: 1, taken: 0, afloat: true, town: 'barrel', passes: true })),
      (id) => {
        const b = barrels.find((q) => q.id === id);
        if (b && b.hit === null) b.hit = s.played;
      },
    );
    return {
      tick() {
        if (bag.state === 'new') settle();
        if (bag.owed && !coming) give();
        if (bag.beds) bed();
        return false;
      },
      api: {
        get state() {
          return bag.state;
        },
        get at() {
          const f = wreckedAt(ctx);
          return f && { x: f.x + 0.5, z: f.z + 0.5 };
        },
        ask() {
          if (bag.state !== 'waiting') return false;
          asked = true;
          return true;
        },
        takeAsked() {
          const was = asked;
          asked = false;
          return was;
        },
        take() {
          if (bag.state !== 'waiting') return null;
          bag.state = 'aboard';
          bag.owed = coming = true;
          ctx.emit('changed', null);
          return { gun: gun(ctx)?.waits === true };
        },
        give,
        none() {
          if (bag.state === 'new' || bag.state === 'waiting') bag.state = 'off';
          arm();
        },
        get barrels() {
          return barrels;
        },
        get trying() {
          return barrels.length > 0 && gun(ctx)?.shots === 0;
        },
        layBarrels(at) {
          barrels = at.slice(0, RESCUE.barrels).map((p, i) => ({ id: `barrel-${i}`, x: p.x, z: p.z, hit: null }));
        },
        ashore() {
          const n = landed;
          landed = 0;
          return n;
        },
      },
    };
  },
});
