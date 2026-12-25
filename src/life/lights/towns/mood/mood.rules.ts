// A town that is cross with her, and one that is grateful (Neighbours 10), at its pier. Pure. Owner: Neighbours. What it
// remembers is the neighbours' (src/empire/lights/neighbours/memory.ts); here is what it does about it by itself:
//
//   its gun     (Derek, 2026-12-25: "the cannon should always be there, but it should only be hostile to you if you attack
//               them … put on a raised platform so I can know where it is") a cannon on a stone battery by its pier, there from the
//               start and at peace: a thing of the town's (`town`), as its ships are. Fired on, the town fires it at her for as
//               long as she goes on (`firesAt`): an armed foe like any other (src/empire/lights/fighting/foes.ts), the duel's.
//   it falls    (Derek, 2026-12-25: "if you kill their cannon, their territory should just become yours") MOOD.hits of hers
//               on the gun: the town is hers from then on, as one that was paid to join is.
//   thanks      she comes by a town that owes her thanks: `comesBy`.
//
// Nothing here is saved: loaded again, the gun is back in its shed.

import { CELL_H, key } from '@/core/grid';
import { herOf, HER_STALE, type FoeClaim } from '@/empire/lights/fighting/foes';
import { comesBy, fellTo, firesAt, TOWN_GUNS, wrongTown } from '@/empire/lights/neighbours/memory';
import { joinTown } from '@/empire/lights/neighbours/rules';
import type { Ctx } from '@/empire/lights/shared/context';
import { defineRules } from '@/empire/lights/shared/content';

export const MOOD = {
  /** Its gun: how far it fires, how slowly it is laid and loaded (townspeople, not gunners), what it takes. */
  reach: 28, lay: 2.4, wait: 6, reload: 7, hits: 3,
  /** The battery it stands on (world units: how high, how wide at its top), and its mouth over that. */
  high: 1.7, wide: 0.85, mouth: 0.62,
  /** Seconds the crew take to man it. */
  out: 1.2,
  /** Columns from its berth the ground for it is looked for. */
  shore: 12,
} as const;

export interface TownGun {
  id: string;
  town: string;
  x: number;
  z: number;
  /** The ground its battery stands on (world units). */
  y: number;
  /** Seconds of play since when it is manned against her; null: at peace. */
  since: number | null;
  taken: number;
}

export interface Mood {
  /** Every town's gun that stands, at peace or not: the same objects while they do. */
  guns(): readonly TownGun[];
  /** Towns taken by force since the game was opened, in order; and where the gun of one stood. */
  fell(): readonly string[];
  lost(town: string): TownGun | null;
}

type Berthed = { id: string; berth?: { x: number; z: number } };

/**
 * Where a town's battery stands: the bare ground nearest its berth, low by the water and with room round it for choice. (Not on the pier, which her first shot breaks.) Null: no ground there at all.
 */
function shoreBy(ctx: Ctx, t: Berthed): { x: number; z: number; y: number } | null {
  if (!t.berth || !ctx.isWater || !ctx.world) return null;
  const bare = (x: number, z: number): boolean => {
    if (x < 0 || z < 0 || ctx.isWater!(x, z)) return false;
    for (let l = 0; l < 6; l++) if (ctx.world!.blocks.has(key(x, l, z))) return false;
    return true;
  };
  let best: { x: number; z: number } | null = null, d = Infinity;
  for (let dz = -MOOD.shore; dz <= MOOD.shore; dz++)
    for (let dx = -MOOD.shore; dx <= MOOD.shore; dx++) {
      const x = t.berth.x + dx, z = t.berth.z + dz;
      if (Math.hypot(dx, dz) >= d || !bare(x, z)) continue;
      let shut = 0;
      for (let i = 0; i < 9; i++) if (!bare(x + (i % 3) - 1, z + Math.floor(i / 3) - 1)) shut++;
      const e = Math.hypot(dx, dz) + shut * 0.2 + 3 * Math.max(0, (ctx.ground?.(x, z) ?? 1) - 1);
      if (e < d) [best, d] = [{ x, z }, e];
    }
  return best && { x: best.x + 0.5, z: best.z + 0.5, y: Math.max(1, ctx.ground?.(best.x, best.z) ?? 1) * CELL_H };
}

export default defineRules<object, Mood>({
  name: 'mood',
  read: () => ({}),
  install({ ctx }) {
    const guns: TownGun[] = [];
    const fell: string[] = [], lost = new Map<string, TownGun>();
    /** Towns whose battery has been looked for. */
    const placed = new Set<string>();
    /** Its cannon is lost: the town is hers. */
    const falls = (town: string): void => {
      const i = guns.findIndex((g) => g.town === town);
      if (i >= 0) lost.set(town, guns.splice(i, 1)[0]!);
      if (ctx.townOf(town).joined) return;
      fellTo(ctx, town);
      fell.push(town);
      joinTown(ctx, town);
    };
    let wait = 0;
    ctx.claimFoes(
      TOWN_GUNS,
      () =>
        guns.map(
          (g): FoeClaim => ({
            ...(g.since === null ? { town: g.town } : {}),
            id: g.id, x: g.x, z: g.z, r: 0.8, hits: MOOD.hits, taken: g.taken, afloat: true, heading: null, moves: 'drift', muzzle: g.y + MOOD.high + MOOD.mouth,
            ...(g.since === null || ctx.s.played - g.since < MOOD.out ? {} : { armed: { reach: MOOD.reach, lay: MOOD.lay, wait: MOOD.wait, reload: MOOD.reload, round: true } }),
          }),
        ),
      (id) => {
        const g = guns.find((q) => q.id === id);
        if (!g || ctx.townOf(g.town).joined) return;
        g.taken++;
        wrongTown(ctx, g.town, { x: g.x, z: g.z });
        if (g.taken >= MOOD.hits) falls(g.town);
      },
    );
    return {
      tick(dt) {
        if ((wait -= dt) > 0) return false;
        wait = 0.25;
        const her = herOf(ctx), now = ctx.s.played;
        if (her && now - her.at <= HER_STALE) comesBy(ctx, her.x, her.z);
        for (const t of ctx.townList) {
          let g = guns.find((q) => q.town === t.id);
          if (!g && !placed.has(t.id) && ctx.world && ctx.isWater) {
            placed.add(t.id);
            const at = shoreBy(ctx, t as Berthed);
            if (at) guns.push((g = { id: `${TOWN_GUNS}-${t.id}`, town: t.id, ...at, since: null, taken: 0 }));
          }
          if (!g) continue;
          const up = firesAt(ctx, t.id) && !ctx.townOf(t.id).joined;
          if (up) g.since ??= now;
          // (Left in peace again: mended.)
          else if (g.since !== null) [g.since, g.taken] = [null, 0];
        }
        return false;
      },
      api: { guns: () => guns, fell: () => fell, lost: (town) => lost.get(town) ?? null },
    };
  },
});
