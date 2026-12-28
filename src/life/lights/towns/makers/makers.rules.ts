// Buildings that make things for her ships (Sea 54; Derek: "certain buildings that would give you special items"). Pure.
// Owner: Towns.
//
//   smithy        a kraken spear, once she has a ship to throw one from
//   rocketworks   a rocket, into the Shop's store, as if bought
//   charthouse    the place of an area she has not found, marked on her maps (as a wreck's old chart does)
//
// Each kind has one clock: two of a kind make it twice as fast, three three times, no more. It stands still while the store
// holds `most` of the thing (what is on her ships does not count), so nothing piles up while she is away, and none of it can
// be sold for gold: a trader buys no rockets or spears. A chart waits till the last one drawn has been sailed to.

import { giveGear, type GearBag } from '@/empire/lights/sea/gear';
import { stageWith } from '@/empire/lights/sea/pay';
import { defineRules } from '@/empire/lights/shared/content';
import { areasIn } from '../../sea/areas/areas.rules';

/** `every`: seconds of play for one; `most`: the store is full; `stage`: from which class of ship (../../../../empire/lights/sea/pay.ts). */
export const MAKES = {
  smithy: { gives: 'spear', every: 480, most: 3, stage: 2 },
  rocketworks: { gives: 'firework', every: 300, most: 3, stage: 1 },
  charthouse: { gives: 'chart', every: 600, most: 1, stage: 1 },
} as const;
export type MakerKind = keyof typeof MAKES;
export const MAKER_KINDS = Object.keys(MAKES) as MakerKind[];
export const isMaker = (kind: string): kind is MakerKind => Object.hasOwn(MAKES, kind);

export interface Made {
  kind: MakerKind;
  /** The area a chart shows. */
  area?: number;
}
export interface MakerNow {
  /** In store now, of how many it fills up to. */
  has: number;
  most: number;
  /** Seconds one takes with those she has standing. */
  every: number;
  /** It has nothing to make now: no ship for it yet, or every area found. */
  idle: boolean;
}
export interface Makers {
  /** What this kind makes and holds, or null: none stands. */
  now(kind: string): MakerNow | null;
  /** What was made and not told of yet: the first of its kind ever, and every chart. Taken. */
  told(): Made | null;
}
interface MakersBag {
  /** Seconds each kind has worked at the one it is making. */
  at: Partial<Record<MakerKind, number>>;
  /** The kinds whose first piece was told of. */
  first: MakerKind[];
}

export default defineRules<MakersBag, Makers>({
  name: 'makers',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as { at?: Record<string, unknown>; first?: unknown }, at: MakersBag['at'] = {};
    for (const k of MAKER_KINDS) {
      const v = o.at && typeof o.at === 'object' ? o.at[k] : 0;
      if (typeof v === 'number' && v > 0 && v <= MAKES[k].every) at[k] = v;
    }
    return { at, first: Array.isArray(o.first) ? MAKER_KINDS.filter((k) => (o.first as unknown[]).includes(k)) : [] };
  },
  install({ ctx, bag }) {
    const s = ctx.s, news: Made[] = [];
    const shop = (): GearBag | undefined => s.content.shop as GearBag | undefined;
    const standing = (kind: MakerKind): number => Math.min(3, ctx.found.reduce((n, f) => n + (f.kind === kind ? 1 : 0), 0));
    const stock = (kind: MakerKind): number => {
      const g = MAKES[kind].gives;
      return g === 'chart' ? (areasIn(ctx)?.charted.length ?? 0) : (shop()?.store[g] ?? 0);
    };
    const idle = (kind: MakerKind): boolean => {
      if (stageWith(s.ships) < MAKES[kind].stage) return true;
      const a = kind === 'charthouse' ? areasIn(ctx) : null;
      return !!a?.map && a.found >= a.map.list.length;
    };
    const make = (kind: MakerKind): void => {
      const g = MAKES[kind].gives, home = ctx.homeTownsAt[0] ?? { x: 0, z: 0 };
      if (g === 'chart') {
        const area = areasIn(ctx)?.chart(home.x, home.z) ?? null;
        if (area !== null) news.push({ kind, area });
        return;
      }
      giveGear(shop()!, g);
      if (!bag.first.includes(kind)) {
        bag.first.push(kind);
        news.push({ kind });
      }
      ctx.emit('changed', null);
    };
    let since = 0;
    return {
      api: {
        now(kind) {
          const n = isMaker(kind) ? standing(kind) : 0;
          return isMaker(kind) && n > 0 ? { has: Math.min(MAKES[kind].most, stock(kind)), most: MAKES[kind].most, every: MAKES[kind].every / n, idle: idle(kind) } : null;
        },
        told: () => news.shift() ?? null,
      },
      tick(dt) {
        if ((since += dt) < 1) return false;
        const past = since;
        since = 0;
        if (!shop()) return false;
        let did = false;
        for (const kind of MAKER_KINDS) {
          const n = standing(kind);
          // (Before the sea is up its areas are not known: the chart waits.)
          if (n === 0 || stock(kind) >= MAKES[kind].most || idle(kind) || (kind === 'charthouse' && !areasIn(ctx)?.map)) continue;
          const at = (bag.at[kind] ?? 0) + past * n;
          bag.at[kind] = at >= MAKES[kind].every ? 0 : at;
          if (at < MAKES[kind].every) continue;
          make(kind);
          did = true;
        }
        return did;
      },
    };
  },
});
