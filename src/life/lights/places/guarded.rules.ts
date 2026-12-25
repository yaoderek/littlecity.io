// The guarded places' fights (World 08): an outpost, an armed watchtower, a raider camp. Owner: World. Pure.
//
// - An OUTPOST's guns fight as a guarded wonder's (../fighting/wonder-guns: they are found in its box). Its patrol
//   sloop (`outpost:<id>`, ../fighting/foes/sloop) is laid off its pier when she first comes within
//   GUARDS.sloop.wake, holding there till she is within GUARDS.sloop.holds, then hunting her in its home water. The
//   outpost is taken when guns were found, none stands and its sloop has struck: the places rules' `take`
//   (@/empire/lights/places/places.rules.ts) makes it hers (its land lit, its buildings hers, its rate paid) and the
//   conquest rules say it (../fighting/conquest). A struck sloop never sails again.
// - An ARMED WATCHTOWER (variant 1) is done when its gun falls: its tower's wreckage floats (../fighting/wreckage).
// - A RAIDER CAMP puts out two longships, more against a stronger fleet (`camp:<id>`, ../fighting/foes/longship;
//   ../fighting/foes/muster.ts), when she comes within GUARDS.camp.near; when all are sunk its stash floats out (PAY.stash, as wreckage) and it is done: the camp
//   stays empty and its tents fall (./guarded.show.ts).
//
// Nothing of its own is saved: the sloops and longships keep their bags, the places theirs (`done`, `taken`).

import { PAY } from '@/empire/lights/sea/pay';
import { shipsSeen } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { placesOf } from '@/empire/lights/places/places.rules';
import { GUARDS } from '@/empire/lights/places/tuning';
import type { WorldPlace } from '@/world/big/places';
import { beaten as bandBeaten, placeLongships } from '../fighting/foes/longship/longship.rules';
import { MUSTER, moreFor, strengthOf } from '../fighting/foes/muster';
import { beaten as sloopBeaten, placeSloop } from '../fighting/foes/sloop/sloop.rules';
import { leaveWreck } from '../fighting/wreckage/wreckage.rules';
import { gunsFound, gunsStanding } from '../fighting/wonder-guns/wonder-guns.rules';

/** Seconds between two looks round. */
const EVERY = 0.5;

export const sloopOf = (place: string): string => `outpost:${place}`;
export const bandOf = (place: string): string => `camp:${place}`;
export const isArmedTower = (p: Pick<WorldPlace, 'kind' | 'variant'>): boolean => p.kind === 'watchtower' && p.variant === 1;

/** Where a place's water is: its pier's mark, else its middle. */
export const pierOf = (p: Pick<WorldPlace, 'marks' | 'x' | 'z'>): { x: number; z: number } => {
  const m = p.marks.find((q) => q.kind === 'pier');
  return m ? { x: m.x + 0.5, z: m.z + 0.5 } : { x: p.x + 0.5, z: p.z + 0.5 };
};

export default defineRules<Record<string, never>, null>({
  name: 'guarded',
  read: () => ({}),
  install({ ctx }) {
    let wait = 0;
    let guarded: WorldPlace[] | null = null;
    return {
      tick(dt) {
        if ((wait -= dt) > 0) return false;
        wait = EVERY;
        const api = placesOf(ctx);
        if (!api) return false;
        guarded ??= api.all().filter((p) => p.kind === 'outpost' || p.kind === 'raider-camp' || isArmedTower(p));
        const ships = shipsSeen(ctx);
        const nearest = (x: number, z: number): number => ships.reduce((d, s) => Math.min(d, Math.hypot(s.x - x, s.z - z)), Infinity);
        let changed = false;
        for (const p of guarded) {
          if (api.taken(p.id) || api.done(p.id)) continue;
          const d = nearest(p.x, p.z);
          if (p.kind === 'outpost') {
            const sid = sloopOf(p.id);
            if (d <= GUARDS.sloop.wake) placeSloop(ctx, sid, pierOf(p), GUARDS.sloop.r, GUARDS.sloop.holds);
            if (gunsFound(ctx, p.id) > 0 && gunsStanding(ctx, p.id) === 0 && sloopBeaten(ctx, sid)) changed = api.take(p.id) || changed;
          } else if (p.kind === 'raider-camp') {
            const band = bandOf(p.id);
            if (d <= GUARDS.camp.near) placeLongships(ctx, band, GUARDS.camp.n + moreFor(MUSTER.camp, strengthOf(ctx)), pierOf(p), GUARDS.camp.r);
            if (bandBeaten(ctx, band)) {
              const at = pierOf(p);
              leaveWreck(ctx, at.x, at.z, PAY.stash);
              api.finish(p.id);
              changed = true;
            }
          } else if (gunsFound(ctx, p.id) > 0 && gunsStanding(ctx, p.id) === 0) {
            api.finish(p.id);
            changed = true;
          }
        }
        return changed;
      },
      api: null,
    };
  },
});
