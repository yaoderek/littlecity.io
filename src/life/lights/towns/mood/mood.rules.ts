// A town that is cross with her, and one that is grateful (Neighbours 10), at its pier. Pure. Owner: Neighbours. What it
// remembers is the neighbours' (src/empire/lights/neighbours/memory.ts); here is what it does about it by itself:
//
//   its gun     fired on again and again, it runs a cannon out to its pier's end and fires at her for as long as she goes on
//               (`firesAt`): an armed foe like any other (src/empire/lights/fighting/foes.ts), fought and drawn by the duel.
//               MOOD.hits of hers silence it for MOOD.silent seconds. A hit on it is one more shot at the town.
//   thanks      she comes by a town that owes her thanks: `comesBy`.
//
// Nothing here is saved: loaded again, the gun is back in its shed.

import { CELL_H, key } from '@/core/grid';
import { herOf, HER_STALE, type FoeClaim } from '@/empire/lights/fighting/foes';
import { comesBy, firesAt, TOWN_GUNS, wrongTown } from '@/empire/lights/neighbours/memory';
import type { Ctx } from '@/empire/lights/shared/context';
import { defineRules } from '@/empire/lights/shared/content';

export const MOOD = {
  /** Its gun: how far it fires, how slowly it is laid and loaded (townspeople, not gunners), what silences it and for how long. */
  reach: 28, lay: 2.4, wait: 6, reload: 7, hits: 5, silent: 90,
  /** Seconds before it is run out and loaded; its mouth over the pier's planks. */
  out: 2.5, mouth: 0.42,
  /** Columns from its berth its pier's end is looked for. */
  pier: 6,
} as const;

export interface TownGun {
  id: string;
  town: string;
  x: number;
  z: number;
  /** Seconds of play since when it is being run out. */
  since: number;
  taken: number;
}

export interface Mood {
  /** The guns out now, the same objects while they are. */
  guns(): readonly TownGun[];
}

type Berthed = { id: string; berth?: { x: number; z: number } };

/** The end of a town's pier: the dock nearest its berth, or null. */
function pierEnd(ctx: Ctx, t: Berthed): { x: number; z: number } | null {
  if (!t.berth) return null;
  let best: { x: number; z: number } | null = null, d = Infinity;
  for (let dz = -MOOD.pier; dz <= MOOD.pier; dz++)
    for (let dx = -MOOD.pier; dx <= MOOD.pier; dx++) {
      const x = t.berth.x + dx, z = t.berth.z + dz, e = Math.hypot(dx, dz);
      if (e >= d || x < 0 || z < 0 || ctx.world?.blocks.get(key(x, 0, z))?.kind !== 'dock' || ctx.world.blocks.has(key(x, 1, z))) continue;
      [best, d] = [{ x: x + 0.5, z: z + 0.5 }, e];
    }
  return best;
}

export default defineRules<object, Mood>({
  name: 'mood',
  read: () => ({}),
  install({ ctx }) {
    const guns: TownGun[] = [];
    const silent = new Map<string, number>();
    let wait = 0;
    ctx.claimFoes(
      TOWN_GUNS,
      () =>
        guns.filter((g) => ctx.s.played - g.since >= MOOD.out).map(
          (g): FoeClaim => ({
            id: g.id, x: g.x, z: g.z, r: 0.8, hits: MOOD.hits, taken: g.taken, afloat: true, heading: null, moves: 'drift', muzzle: CELL_H + MOOD.mouth,
            armed: { reach: MOOD.reach, lay: MOOD.lay, wait: MOOD.wait, reload: MOOD.reload, round: true },
          }),
        ),
      (id) => {
        const g = guns.find((q) => q.id === id);
        if (!g) return;
        g.taken++;
        wrongTown(ctx, g.town, { x: g.x, z: g.z });
        if (g.taken < MOOD.hits) return;
        silent.set(g.town, ctx.s.played + MOOD.silent);
        guns.splice(guns.indexOf(g), 1);
      },
    );
    return {
      tick(dt) {
        if ((wait -= dt) > 0) return false;
        wait = 0.25;
        const her = herOf(ctx), now = ctx.s.played;
        if (her && now - her.at <= HER_STALE) comesBy(ctx, her.x, her.z);
        for (const t of ctx.townList) {
          const i = guns.findIndex((g) => g.town === t.id), up = firesAt(ctx, t.id) && !ctx.townOf(t.id).joined && now >= (silent.get(t.id) ?? 0);
          if (!up && i >= 0) guns.splice(i, 1);
          if (!up || i >= 0) continue;
          const at = pierEnd(ctx, t as Berthed);
          if (at) guns.push({ id: `${TOWN_GUNS}-${t.id}`, town: t.id, ...at, since: now, taken: 0 });
        }
        return false;
      },
      api: { guns: () => guns },
    };
  },
});
