// Her planes (Fighting 48): built once each at the runway, then hers for good. Pure. Owner: Fighting.
//
//   build    gold and Blocks, on the runway's card. One of each kind
//   away     seconds till she stands on the strip again: none when she lands there, a little when she is fetched from a meadow
//            or the water, the longest when she came apart. Bought back at once for a share of her price (`hurry`)
//   glider   one bought in the Shop before planes had a runway is hers here too, and her first runway is given (`gift`)
//
// A take-off marks the longest wait, so a page closed in the air brings her back as well. Nothing here is ever lost.
// Its bag: `state.content.planes`.

import { foeById, foesOf, strikeFoe, struckWith } from '@/empire/lights/fighting/foes';
import { boughtGlider } from '@/empire/lights/sea/gear';
import { defineRules } from '@/empire/lights/shared/content';
import type { PlaneKind } from '@/parts/lights/planes/planes';
import { shellBursts, type ShellFall } from '../sea/mortar/mortar.rules';

export const PLANE_LIST: readonly PlaneKind[] = ['glider', 'biplane', 'blimp'];
export interface PlanePrice {
  gold: number;
  blocks: number;
  /** Seconds till she stands on the strip again: fetched, or built anew after she came apart. */
  fetched: number;
  anew: number;
}
export const PLANE_PRICE: Readonly<Record<PlaneKind, PlanePrice>> = {
  glider: { gold: 1500, blocks: 50, fetched: 12, anew: 45 },
  biplane: { gold: 12000, blocks: 300, fetched: 15, anew: 90 },
  blimp: { gold: 30000, blocks: 600, fetched: 20, anew: 150 },
};
/** Of her gold price, what having her back at once costs. */
export const HURRY = 0.05;
/** Bullets that do as much as one ball. */
const BULLETS = 5;

export type Back = 'strip' | 'fetched' | 'lost';

export interface PlanesBag {
  have: PlaneKind[];
  /** When each is on the strip again (seconds of play). */
  ready: Partial<Record<PlaneKind, number>>;
  /** Flights of each; and the one that stands on the strip. */
  flown: Partial<Record<PlaneKind, number>>;
  out: PlaneKind | null;
  /** The runway given for a Shop's glider has been given. */
  gift: boolean;
  /** She was told so. */
  told: boolean;
  /** Her first flight's lesson is over. */
  taught: boolean;
}
export interface Planes {
  has(kind: PlaneKind): boolean;
  readonly have: readonly PlaneKind[];
  /** The one that stands on the strip, or null: none is hers yet. */
  readonly out: PlaneKind | null;
  price(kind: PlaneKind): { gold: number; blocks: number };
  build(kind: PlaneKind): boolean;
  /** Seconds till she is on the strip again (0: she is), and that share done; what having her at once costs. */
  waits(kind: PlaneKind): number;
  hurryFor(kind: PlaneKind): number;
  hurry(kind: PlaneKind): boolean;
  /** Brings her out onto the strip. */
  choose(kind: PlaneKind): void;
  flown(kind: PlaneKind): number;
  /** She takes off. False: not hers, or not back yet. */
  launch(kind: PlaneKind): boolean;
  back(kind: PlaneKind, how: Back): void;
  /** The glider from the Shop is hers here now, and she has not been told: true once, and never again. */
  news(): boolean;
  /** Her first flight's lesson: over once it is done or left. */
  readonly taught: boolean;
  learnt(): void;
  /** A bomb of hers comes down here. */
  bomb(p: { x: number; z: number }): ShellFall;
  /** A bullet passes here: the foe it hits, or null. */
  bullet(p: { x: number; y: number; z: number }): string | null;
}

const isPlane = (v: unknown): v is PlaneKind => (PLANE_LIST as readonly unknown[]).includes(v);
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0);
const counts = (v: unknown): Partial<Record<PlaneKind, number>> => {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, out: Partial<Record<PlaneKind, number>> = {};
  for (const k of PLANE_LIST) if (num(o[k]) > 0) out[k] = num(o[k]);
  return out;
};

export default defineRules<PlanesBag, Planes>({
  name: 'planes',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const have = PLANE_LIST.filter((k) => Array.isArray(o.have) && o.have.includes(k));
    return { have, ready: counts(o.ready), flown: counts(o.flown), out: isPlane(o.out) && have.includes(o.out) ? o.out : (have[0] ?? null), gift: o.gift === true, told: o.told === true, taught: o.taught === true };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    // (Never further off than her longest wait: a bag gone wrong must not keep her.)
    for (const k of PLANE_LIST) if ((bag.ready[k] ?? 0) > s.played + PLANE_PRICE[k].anew) bag.ready[k] = s.played + PLANE_PRICE[k].anew;
    // The glider she bought in the Shop, before there were runways.
    if (boughtGlider(s.content.shop) && !bag.have.includes('glider')) {
      bag.have.unshift('glider');
      bag.out ??= 'glider';
      if (!bag.gift) {
        bag.gift = true;
        s.owned.runway = (s.owned.runway ?? 0) + 1;
      }
    }
    let n = 0;
    const holed = new Map<string, number>();
    const changed = (): void => ctx.emit('changed', null);
    const api: Planes = {
      has: (k) => bag.have.includes(k),
      get have() {
        return bag.have;
      },
      get out() {
        return bag.out;
      },
      price: (k) => PLANE_PRICE[k],
      build(k) {
        const { gold, blocks } = PLANE_PRICE[k];
        if (bag.have.includes(k) || s.gold < gold || ctx.blocksLeft() < blocks) return false;
        s.gold -= gold;
        s.lost.blocks += blocks; // spent, outside the world
        bag.have = PLANE_LIST.filter((q) => q === k || bag.have.includes(q));
        bag.out = k;
        changed();
        return true;
      },
      waits: (k) => Math.max(0, (bag.ready[k] ?? 0) - s.played),
      hurryFor: (k) => Math.max(1, Math.round(PLANE_PRICE[k].gold * HURRY)),
      hurry(k) {
        const gold = api.hurryFor(k);
        if (api.waits(k) <= 0 || s.gold < gold) return false;
        s.gold -= gold;
        delete bag.ready[k];
        changed();
        return true;
      },
      choose(k) {
        if (!bag.have.includes(k) || bag.out === k) return;
        bag.out = k;
        changed();
      },
      flown: (k) => bag.flown[k] ?? 0,
      launch(k) {
        if (!bag.have.includes(k) || api.waits(k) > 0) return false;
        bag.flown[k] = (bag.flown[k] ?? 0) + 1;
        bag.out = k;
        bag.ready[k] = s.played + PLANE_PRICE[k].anew;
        changed();
        return true;
      },
      back(k, how) {
        if (how === 'strip') delete bag.ready[k];
        else bag.ready[k] = s.played + (how === 'lost' ? PLANE_PRICE[k].anew : PLANE_PRICE[k].fetched);
        changed();
      },
      news() {
        if (!bag.gift || bag.told) return false;
        bag.told = true;
        changed();
        return true;
      },
      get taught() {
        return bag.taught;
      },
      learnt() {
        if (bag.taught) return;
        bag.taught = true;
        changed();
      },
      bomb(p) {
        const f = shellBursts(ctx, { n: n++, x: p.x, z: p.z, lands: s.played, bomb: true });
        changed();
        return f;
      },
      bullet(p) {
        for (const f of foesOf(ctx)) {
          if (f.town !== undefined) continue;
          const r = Math.max(f.r, (f.beam ?? 0) / 2) + 0.35, base = f.afloat ? 0.4 : (f.muzzle ?? 1) - 1;
          if (p.y < base - 0.4 || p.y > base + 2.6 || Math.hypot(f.x - p.x, f.z - p.z) > r) continue;
          const had = (holed.get(f.id) ?? 0) + 1;
          holed.set(f.id, had % BULLETS);
          if (had >= BULLETS && foeById(ctx, f.id)) {
            struckWith(ctx, 'plane', () => strikeFoe(ctx, f.id));
            changed();
          }
          return f.id;
        }
        return null;
      },
    };
    return { api };
  },
});
