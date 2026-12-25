// (Sea 22) A man-o'-war: a galleon-class foe the duel's rules run (../../duel/duel.rules.ts), what a frigate is
// built to beat. A galleon's drawn hull and pace (CRAFT.galleon.top); 36 balls sink it; its broadside is fired a gun
// at a time (reach 15.75: inside her 19, and a little under DUEL.wearTo, so it is out of its own reach as it wears off), a shot every 0.9 s. It hunts her
// inside its home water and never boards. Sized by ./warship.test.ts; its reach and hits
// of Fighting 32 are chosen by judgement, not measured again. Beaten, it sinks: it is no prize. Placed only by a prepared scene for
// now (`lay`); nothing in the campaign lays one.
// Drawn by ./warship.show.ts. Pure.
//
// Its bag (`state.content.warship`): each one by its id: where it lies, its bow, its home, the hits it has taken and
// whether it is sunk.

import { drawnHullOf } from '@/empire/voyage/sailing';
import type { FoeArms } from '@/empire/lights/fighting/foes';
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

export interface Warship {
  x: number;
  z: number;
  heading: number;
  home: { x: number; z: number; r: number };
  taken: number;
  sunk: boolean;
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

export default defineRules<WarshipBag, Warships>({
  name: 'warship',
  read(saved) {
    const ships: Record<string, Warship> = {};
    for (const [id, raw] of Object.entries(rec(rec(saved).ships))) {
      const s = rec(raw), h = rec(s.home);
      if (!Number.isFinite(s.x) || !Number.isFinite(s.z) || !Number.isFinite(h.x) || !Number.isFinite(h.z)) continue;
      const sunk = s.sunk === true;
      ships[id] = {
        x: s.x as number,
        z: s.z as number,
        heading: num(s.heading, 0),
        home: { x: h.x as number, z: h.z as number, r: Math.max(1, num(h.r, 20)) },
        taken: sunk ? WARSHIP.hits : Math.max(0, Math.min(WARSHIP.hits - 1, Math.floor(num(s.taken, 0)))),
        sunk,
      };
    }
    return { ships };
  },
  install({ ctx, bag }) {
    const of = (fid: string): Warship | null => (fid.startsWith(PREFIX) ? (bag.ships[fid.slice(PREFIX.length)] ?? null) : null);
    ctx.claimFoes(
      'warship',
      () =>
        Object.entries(bag.ships)
          .filter(([, s]) => !s.sunk)
          .map(([id, s]) => ({
            id: PREFIX + id,
            x: s.x,
            z: s.z,
            heading: s.heading,
            r: WARSHIP.r,
            long: WARSHIP.long,
            beam: WARSHIP.beam,
            hits: WARSHIP.hits,
            taken: s.taken,
            afloat: true,
            armed: WARSHIP.armed,
            moves: 'hunt' as const,
            home: s.home,
            speed: WARSHIP.speed,
          })),
      (fid) => {
        const s = of(fid);
        if (!s || s.sunk) return;
        s.taken++;
        if (s.taken >= WARSHIP.hits) s.sunk = true;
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
        bag.ships[id] = { x, z, heading, home: { x: home.x, z: home.z, r: Math.max(1, home.r) }, taken: 0, sunk: false };
      },
      beaten: (id) => bag.ships[id]?.sunk ?? false,
      get ships() {
        return bag.ships;
      },
    };
    return { api };
  },
});
