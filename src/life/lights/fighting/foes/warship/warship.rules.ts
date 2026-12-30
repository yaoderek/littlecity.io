// (Sea 22) A man-o'-war: a galleon-class foe the duel's rules run (../../duel/duel.rules.ts), what a frigate is
// built to beat. A galleon's drawn hull and pace (CRAFT.galleon.top); 36 balls sink it; its broadside is fired a gun
// at a time (reach 15.75: inside her 19, and a little under DUEL.wearTo, so it is out of its own reach as it wears off), a shot every 0.9 s. It hunts her
// inside its home water and never boards. Sized by ./warship.test.ts; its reach and hits
// of Fighting 32 are chosen by judgement, not measured again. Beaten, it sinks: it is no prize. Laid by a prepared scene (`lay`)
// and, since Home 38, as the raider with a price on it (`layWarship`, ../../../sea/jobs): in one of TIERS, a ship for each of hers.
// Drawn by ./warship.show.ts. Pure.
//
// Its bag (`state.content.warship`): each one by its id: where it lies, its bow, its home, the hits it has taken and
// whether it is sunk.

import { drawnHullOf } from '@/empire/voyage/sailing';
import type { FoeArms } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { defineRules } from '@/empire/lights/shared/content';
import { CRAFT } from '@/empire/lights/sea/tuning';

const [LONG, BEAM] = drawnHullOf('galleon');

export const WARSHIP = {
  /** Balls it takes (her guns throw a broadside a side: a galleon's six balls a time, a frigate's four). */
  hits: 36,
  /** Its hull's radius for a ball (columns). */
  r: 1.6,
  long: LONG,
  beam: BEAM,
  /** Its broadside a gun at a time: a shot every 0.9 s, each laid in a second. */
  armed: { reach: 15.75, lay: 1, wait: 1.5, reload: 0.9 } as FoeArms,
  speed: CRAFT.galleon.top,
} as const;

type Hull = 'cog' | 'frigate' | 'galleon' | 'ironclad';
/** (Home 38) A raider for each stage of hers from the cog on: its hull, its hits, its guns, its pace. The fourth is a frigate of the Court's strength and more, the fifth an ironclad's. */
export const TIERS: Readonly<Record<2 | 3 | 4 | 5, { hull: Hull; hits: number; armed: FoeArms; speed: number }>> = {
  2: { hull: 'cog', hits: 12, armed: { reach: 12.5, lay: 2, wait: 4, reload: 6 }, speed: 2 },
  3: { hull: 'frigate', hits: WARSHIP.hits, armed: WARSHIP.armed, speed: 2 },
  4: { hull: 'galleon', hits: 95, armed: { reach: 20, volley: 5, lay: 2, wait: 9, reload: 9, drilled: true }, speed: WARSHIP.speed },
  5: { hull: 'ironclad', hits: 230, armed: { reach: 25, volley: 4, lay: 2, wait: 9, reload: 8, power: 2, drilled: true }, speed: 2 },
};
/** What it is: a man-o'-war, or its tier's ship. */
export function buildOf(s: { tier?: number; hits?: number }): { hull: Hull; hits: number; armed: FoeArms; speed: number; r: number; long: number; beam: number } {
  const t = TIERS[s.tier as 2 | 3 | 4 | 5];
  if (!t) return { ...WARSHIP, hull: 'galleon' };
  const [long, beam] = drawnHullOf(t.hull);
  return { ...t, hits: s.hits ?? t.hits, long, beam, r: t.hull === 'cog' ? 1.2 : WARSHIP.r };
}

export interface Warship {
  x: number;
  z: number;
  heading: number;
  home: { x: number; z: number; r: number };
  taken: number;
  sunk: boolean;
  /** (Home 38) One of TIERS (left out: the man-o'-war). */
  tier?: number;
  /** (World 28) How many balls this one takes, where that is not its tier's. */
  hits?: number;
}

export interface WarshipBag {
  ships: Record<string, Warship>;
}

export interface Warships {
  /** Lays warship `id` at (x, z) now, its bow at `heading`, its home water the circle `home`. */
  lay(id: string, x: number, z: number, heading: number, home: { x: number; z: number; r: number }): void;
  /** Sunk (beaten). */
  beaten(id: string): boolean;
  readonly ships: Readonly<Record<string, Readonly<Warship>>>;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const PREFIX = 'warship-';

/** (Home 38) Each empire's, by its context: other rules lay one, ask of it, take it away. */
const byCtx = new WeakMap<Ctx, WarshipBag>();
const fresh = (x: number, z: number, heading: number, home: { x: number; z: number; r: number }): Warship => ({ x, z, heading, home: { x: home.x, z: home.z, r: Math.max(1, home.r) }, taken: 0, sunk: false });
export function layWarship(ctx: Ctx, id: string, x: number, z: number, heading: number, home: { x: number; z: number; r: number }, tier: number, hits?: number): void {
  const bag = byCtx.get(ctx);
  if (bag) bag.ships[id] = { ...fresh(x, z, heading, home), tier, ...(hits ? { hits } : {}) };
}
export const warshipOf = (ctx: Ctx, id: string): Readonly<Warship> | null => byCtx.get(ctx)?.ships[id] ?? null;
export const clearWarship = (ctx: Ctx, id: string): void => void delete byCtx.get(ctx)?.ships[id];

export default defineRules<WarshipBag, Warships>({
  name: 'warship',
  read(saved) {
    const ships: Record<string, Warship> = {};
    for (const [id, raw] of Object.entries(rec(rec(saved).ships))) {
      const s = rec(raw), h = rec(s.home);
      if (!Number.isFinite(s.x) || !Number.isFinite(s.z) || !Number.isFinite(h.x) || !Number.isFinite(h.z)) continue;
      const sunk = s.sunk === true, tier = [2, 3, 4, 5].includes(s.tier as number) ? (s.tier as number) : undefined, own = tier && num(s.hits, 0) >= 1 ? Math.floor(num(s.hits, 0)) : undefined, hits = buildOf({ tier, ...(own ? { hits: own } : {}) }).hits;
      ships[id] = {
        x: s.x as number,
        z: s.z as number,
        heading: num(s.heading, 0),
        home: { x: h.x as number, z: h.z as number, r: Math.max(1, num(h.r, 20)) },
        taken: sunk ? hits : Math.max(0, Math.min(hits - 1, Math.floor(num(s.taken, 0)))),
        sunk,
        ...(tier ? { tier } : {}),
        ...(own ? { hits: own } : {}),
      };
    }
    return { ships };
  },
  install({ ctx, bag }) {
    byCtx.set(ctx, bag);
    const of = (fid: string): Warship | null => (fid.startsWith(PREFIX) ? (bag.ships[fid.slice(PREFIX.length)] ?? null) : null);
    ctx.claimFoes(
      'warship',
      () =>
        Object.entries(bag.ships)
          .filter(([, s]) => !s.sunk)
          .map(([id, s]) => [id, s, buildOf(s)] as const)
          .map(([id, s, w]) => ({
            id: PREFIX + id,
            x: s.x,
            z: s.z,
            heading: s.heading,
            r: w.r,
            long: w.long,
            beam: w.beam,
            hits: w.hits,
            taken: s.taken,
            afloat: true,
            armed: w.armed,
            moves: 'hunt' as const,
            home: s.home,
            speed: w.speed,
          })),
      (fid) => {
        const s = of(fid);
        if (!s || s.sunk) return;
        s.taken++;
        if (s.taken >= buildOf(s).hits) s.sunk = true;
        ctx.emit('changed', null);
      },
      {
        moved(fid, x, z, heading) {
          const s = of(fid);
          if (s && !s.sunk) Object.assign(s, { x, z, heading });
        },
        whole(fid) {
          const s = of(fid);
          if (s && !s.sunk) s.taken = 0;
        },
      },
    );
    const api: Warships = {
      lay(id, x, z, heading, home) {
        bag.ships[id] = fresh(x, z, heading, home);
      },
      beaten: (id) => bag.ships[id]?.sunk ?? false,
      get ships() {
        return bag.ships;
      },
    };
    return { api };
  },
});
