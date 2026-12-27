// The glider (Fighting 41): wings of canvas and wood she flies by hand off the deck of a frigate or greater. Pure.
//
//   hers     bought once in the Shop (GEAR.glider, in the Shop's own bag `open`), then never lost
//   aloft    three bombs, each a mortar's shell where it comes down (../mortar/mortar.rules.ts `shellBursts`)
//   again    it is ready again GLIDER.again seconds after it is back: soonest landed on a ship of hers, later fished out of
//            the sea, latest shot down. A launch marks the longest wait, so a page closed in the air brings it back too
//
// Its bag (`state.content.glider`): when it is ready (seconds of play), and how often she has flown. Owner: Fighting.

import { atHelmOf, goneOf } from '@/empire/lights/fighting/foes';
import { GEAR, openIn, readGear, type GearKind } from '@/empire/lights/sea/gear';
import { defineRules } from '@/empire/lights/shared/content';
import { MORTAR, shellBursts, type ShellFall } from '../mortar/mortar.rules';

export type Back = 'ship' | 'sea' | 'shot';
export const GLIDER = {
  bombs: 3,
  again: { ship: 12, sea: 25, shot: 40 } as Readonly<Record<Back, number>>,
} as const;

export interface GliderBag {
  ready: number;
  flown: number;
}
export interface Glider {
  readonly owned: boolean;
  /** The ship at the helm may launch it: hers, and a deck long enough. */
  readonly here: boolean;
  /** The ship of hers named is lost (it went down while she flew). */
  gone(craft: { kind: string; ship?: number | null }): boolean;
  /** How near it is to ready (0 to 1). */
  readonly loaded: number;
  readonly flown: number;
  /** Off her deck. False: not hers, not ready, or no deck for it. */
  launch(): boolean;
  /** A bomb came down here. */
  bomb(p: { x: number; z: number }): ShellFall;
  /** It is back. */
  back(how: Back): void;
  /** Where its bombs came down, the last few seconds'. */
  readonly falls: readonly ShellFall[];
}

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0);

export default defineRules<GliderBag, Glider>({
  name: 'glider',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    return { ready: num(o.ready), flown: Math.floor(num(o.flown)) };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    let falls: ShellFall[] = [], n = 0, wait: number = GLIDER.again.shot;
    // (Never further off than the longest wait: a bag gone wrong must not keep it.)
    if (bag.ready > s.played + GLIDER.again.shot) bag.ready = s.played + GLIDER.again.shot;
    const left = (): number => Math.max(0, bag.ready - s.played);
    const waits = (how: Back): void => {
      wait = GLIDER.again[how];
      bag.ready = s.played + wait;
      ctx.emit('changed', null);
    };
    const api: Glider = {
      get owned() {
        return openIn(readGear(s.content.shop), 'glider');
      },
      get here() {
        const h = atHelmOf(ctx);
        return !!h?.craft && GEAR.glider.kinds!.includes(h.craft.kind as GearKind) && !goneOf(ctx, h.craft) && api.owned;
      },
      gone: (craft) => goneOf(ctx, craft as Parameters<typeof goneOf>[1]),
      get loaded() {
        return 1 - Math.min(1, left() / wait);
      },
      get flown() {
        return bag.flown;
      },
      launch() {
        if (!api.here || left() > 0) return false;
        bag.flown++;
        waits('shot');
        return true;
      },
      bomb(p) {
        const f = shellBursts(ctx, { n: n++, x: p.x, z: p.z, lands: s.played });
        falls.push(f);
        ctx.emit('changed', null);
        return f;
      },
      back: waits,
      get falls() {
        return falls;
      },
    };
    return {
      tick() {
        if (falls.length && falls[0]!.at < s.played - MORTAR.kept) falls = falls.filter((f) => f.at >= s.played - MORTAR.kept);
        return false;
      },
      api,
    };
  },
});
