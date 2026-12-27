// One thing worth stopping for on each ordinary island (Sea 51; Derek, 2026-12-26: "having small things to find in the sea").
// Owner: Sea. Pure.
//
// World lays the islands and leaves a level place by each one's front shore (WorldPlan.isles). Here it is said what stands
// there: a chest, a hermit, a village of two huts, a wreck cast up, or only a sight (a camp's fire, a flag, seals, a whale's
// bones, old stones, an arch, a boat drawn up). An island with no room has its wreck or its chest just off the shore. Which, by
// what the island is and by the seed; the same thing never twice within sight.
//
// Once each: she comes near and E opens the chest (gold), asks the hermit (a chart of an area not found yet), greets the
// village (rockets or spears); a wreck gives as every wreck does (../wrecks), sailed by. A sight asks nothing.
//
// Its bag (`state.content.ashore`): the ids that have given what they had. An Empire without such islands has none of this.

import { atHelmOf } from '@/empire/lights/fighting/foes';
import { hasRare, GEAR_FX } from '@/empire/lights/sea/gear';
import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { defineRules } from '@/empire/lights/shared/content';
import { hash } from '@/core/rand';
import type { WorldPlan } from '@/world/big/empire-world';
import type { IsleKind } from '@/world/big/isles/isle';
import { areasIn } from '../areas/areas.rules';
import { coin, TAU, wet } from '../met/kit/beast';
import { treasureOf } from '../treasure/treasure.rules';
import { shipOf, wrecksIn, WRECKS } from '../wrecks/wrecks.rules';

export const ASHORE = {
  /** Columns from it at which E is hers, on the land and off the shore (a wreck there too); and at which a wreck on the land gives. */
  reach: 11,
  afloat: 8,
  wreck: 9,
  /** Columns within which the same thing never stands twice. */
  apart: 90,
  /** How far off its shore a thing lies whose island has no room, and how far out it is looked for. */
  off: 3,
  far: 44,
} as const;

export type Gives = 'chest' | 'hermit' | 'village' | 'wreck';
export type Sight = 'camp' | 'flag' | 'seals' | 'bones' | 'stones' | 'arch' | 'skiff';
export type StopWhat = Gives | Sight;
const GIVES: readonly string[] = ['chest', 'hermit', 'village', 'wreck'];
export const givesOf = (w: StopWhat): w is Gives => GIVES.includes(w);

/** What suits an island, by what it is. */
const SUITS: Readonly<Record<IsleKind, readonly StopWhat[]>> = {
  cay: ['seals', 'chest', 'bones', 'skiff', 'wreck', 'flag'],
  pines: ['camp', 'hermit', 'flag', 'chest', 'stones'],
  wood: ['hermit', 'camp', 'stones', 'skiff', 'chest'],
  pasture: ['village', 'stones', 'skiff', 'camp', 'flag'],
  stacks: ['seals', 'flag', 'chest', 'bones'],
  marsh: ['skiff', 'hermit', 'wreck', 'camp', 'stones'],
  burnt: ['flag', 'wreck', 'bones', 'chest', 'arch'],
  ruin: ['arch', 'chest', 'stones', 'camp'],
  orchard: ['village', 'skiff', 'camp', 'arch'],
  heath: ['stones', 'hermit', 'flag', 'camp', 'chest'],
  scrub: ['bones', 'chest', 'arch', 'wreck', 'flag'],
};
const NO_ROOM: readonly StopWhat[] = ['wreck', 'chest'];

export interface Stop {
  readonly id: string;
  readonly what: StopWhat;
  readonly x: number;
  readonly z: number;
  /** In the water off the shore: its island has no room. */
  readonly afloat: boolean;
  /** The way the water lies from it (radians, as a mesh's yaw: 0 is +Z). */
  readonly face: number;
}

type Isles = NonNullable<WorldPlan['isles']>;
/** Every island's one thing, by the seed, what the islands are and where the water is. */
export function layStops(seed: number, isles: Isles, home: { x: number; z: number }, isWet: (x: number, z: number, r: number) => boolean): Stop[] {
  const out: Stop[] = [];
  for (const i of isles) {
    const id = `isle:${i.x},${i.z}`, roll = hash(seed, id) >>> 0;
    let x = 0, z = 0;
    if (i.stop) [x, z] = [i.stop.x + 0.5, i.stop.z + 0.5];
    else {
      // (The side toward home first, then round to its back.)
      const front = Math.atan2(home.x - i.x, home.z - i.z);
      let at: [number, number] | null = null;
      for (let k = 0; k < 12 && !at; k++) {
        const a = front + (Math.ceil(k / 2) * (k % 2 ? 1 : -1) * TAU) / 12, dx = Math.sin(a), dz = Math.cos(a);
        // (Out past its last land that way, so never in a pond of its own.)
        let last = 0;
        for (let r = 1; r < ASHORE.far; r++) if (!isWet(i.x + dx * r, i.z + dz * r, 0)) last = r;
          else if (r - last > 6) break;
        const r = last + ASHORE.off;
        if (r < ASHORE.far && isWet(i.x + dx * r, i.z + dz * r, 2)) at = [i.x + dx * r, i.z + dz * r];
      }
      if (!at) continue;
      [x, z] = at;
    }
    let fx = 0, fz = 0;
    for (let k = 0; k < 16; k++) for (const r of [4, 7]) {
      const dx = Math.sin((k / 16) * TAU), dz = Math.cos((k / 16) * TAU);
      if (isWet(x + dx * r, z + dz * r, 0)) [fx, fz] = [fx + dx, fz + dz];
    }
    const list = i.stop ? SUITS[i.kind] : NO_ROOM;
    const near = (w: StopWhat): number => Math.min(...out.filter((o) => o.what === w).map((o) => Math.hypot(o.x - x, o.z - z)), Infinity);
    const from = roll % list.length, turned = list.map((_w, k) => list[(from + k) % list.length]!);
    const what = turned.find((w) => near(w) > ASHORE.apart) ?? turned.reduce((a, b) => (near(b) > near(a) ? b : a));
    out.push({ id, what, x, z, afloat: !i.stop, face: fx || fz ? Math.atan2(fx, fz) : 0 });
  }
  return out;
}

export interface Ashore {
  /** The world's islands, once, from the drawing, which has the plan (none in a world without them): `top`, how high the land stands at a column over the water's zero. */
  begin(isles: Isles | undefined, home: { x: number; z: number }, top: (x: number, z: number) => number): void;
  readonly stops: readonly Stop[];
  done(id: string): boolean;
  /** The one E is for now: she is near it and it still has something. */
  readonly at: Stop | null;
  /** E at it. */
  visit(): boolean;
}

export default defineRules<{ done: string[] }, Ashore>({
  name: 'ashore',
  read(saved) {
    const d = (saved && typeof saved === 'object' ? (saved as { done?: unknown }) : {}).done;
    return { done: Array.isArray(d) ? [...new Set(d.filter((v): v is string => typeof v === 'string'))] : [] };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let stops: Stop[] = [], begun: unknown = null, here: Stop | null = null, look = 0;
    const done = (id: string): boolean => bag.done.includes(id);
    const api: Ashore = {
      begin(isles, home, top) {
        if (!isles || begun === isles) return;
        begun = isles;
        stops = layStops(seed, isles, home, (x, z, r) => (r > 0 ? wet(ctx, x, z, r) : !ctx.isWater || ctx.isWater(Math.floor(x), Math.floor(z))));
        const wrecks = stops.filter((q) => q.what === 'wreck').map((q) => ({ id: q.id, ship: shipOf(q.id), x: q.x, z: q.z, reach: q.afloat ? ASHORE.afloat : ASHORE.wreck, y: top(q.x, q.z) + 0.55 }));
        wrecksIn(ctx)?.also({
          standing: () => wrecks.filter((w) => !done(w.id)),
          finish(id) {
            if (!wrecks.some((w) => w.id === id)) return false;
            bag.done.push(id);
            return true;
          },
        });
      },
      get stops() {
        return stops;
      },
      done,
      get at() {
        return here;
      },
      visit() {
        const q = here, w = wrecksIn(ctx);
        if (!q || !w || done(q.id) || !atHelmOf(ctx)?.craft) return false;
        bag.done.push(q.id);
        here = null;
        if (q.what === 'chest') {
          const gold = at(PAY.ashore, stageOf(s, q.x, q.z)) * (hasRare(s.content.shop, 'luckycoin') && q.afloat ? GEAR_FX.luckycoin : 1);
          w.bring({ kind: 'gold', n: coin(ctx, q.x, q.z, gold) }, q.x, q.z);
        } else {
          const area = q.what === 'hermit' ? (areasIn(ctx)?.chart(q.x, q.z) ?? null) : null;
          if (area !== null) w.bring({ kind: 'chart', area }, q.x, q.z);
          else if (q.what === 'hermit' && treasureOf(ctx)?.give()) w.bring({ kind: 'map' }, q.x, q.z);
          else if (hash(seed, q.id, 'gift') % 2) w.bring({ kind: 'gear', id: 'spear', n: WRECKS.spears }, q.x, q.z);
          else w.bring({ kind: 'gear', id: 'firework', n: WRECKS.rockets }, q.x, q.z);
        }
        ctx.emit('changed', null);
        return true;
      },
    };
    return {
      api,
      tick(dt) {
        if ((look -= dt) > 0) return false;
        look = 0.25;
        const h = atHelmOf(ctx), was = here;
        here = null;
        if (h?.craft && h.craft.kind !== 'dinghy') {
          let best = Infinity;
          for (const q of stops) {
            const d = Math.hypot(q.x - h.x, q.z - h.z);
            if (d >= best || d > (q.afloat ? ASHORE.afloat : ASHORE.reach) || !givesOf(q.what) || q.what === 'wreck' || done(q.id)) continue;
            [best, here] = [d, q];
          }
        }
        return was !== here;
      },
    };
  },
});
