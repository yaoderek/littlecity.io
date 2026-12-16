// A guarded wonder's guns of blocks (Slice 02, item 2). Pure.
//
// A guarded wonder (the chart's slots with `guarded`, @/world/big/chart) may stand gun towers of blocks: a tower of
// stone with a cannon block on its top (the Colossus's four round its harbour, ../../wonders/colossus.ts). Each is
// found in the world by its cannon (`gunsIn`, once the wonder is in the world) and stands while its cannon is
// whole (under stage 2) and the storey under it is not rubble. A gun that stands is an armed foe (the duel's,
// ../duel/duel.rules.ts): it fires on the nearest of her ships within WGUN.reach, a ring closing round her and the
// ball on its way, a hit the duel's own; it never moves, and always shows her its side. Each ball that falls is a
// blast where it falls (../blast/blast.show.ts reads the duel's falls of these guns: `isWonderGun`).
//
// A ball of hers (or her fleet's) that strikes a gun is a blast on its tower (`blasts`, drawn and done by the blast
// show). Only blasts break a tower: a tower blasted to rubble loses its gun, and the gun is gone for good (its
// tower is the world's, and the world keeps its ruins: src/life/mischief, `keep`). A gun lost is told (`lost`):
// the wreckage of its tower floats where it fell (`gunsLostOf`, read by ../wreckage).
//
// While any gun of a wonder stands its light cannot be lit: `gunsStanding(ctx, id)` says how many stand, for the
// wonder's light to ask (its guard).
//
// (World 11) A lookout tower (@/world/big/towers) is a guarded box too: its guns see farther (`sight`: they turn to
// her and the pins say "!" at TOWER_WATCH.sight) and a ball on the tower or the rock right under it strikes them
// (their hull TOWER_WATCH.gunR: a tower is three columns across). There are dozens of them across the chart: a
// tower's gun is a foe only while a ship of hers is within its sight and WGUN.wake more (`awake`), so the far ones
// cost the fight's rules nothing.
//
// (World 08) A guarded place of the chart (an outpost, an armed watchtower: @/world/big/places `isGuarded`) has
// guns of blocks too, found and fought the same way: `guardedBoxes` is the one list looked through, the guarded
// slots and the guarded places, and `gunsStanding(ctx, id)` answers for a place's id as for a wonder's. A gun's
// `wonder` is the id of what it guards, whichever it is.
//
// Its bag (`state.content['wonder-guns']`) is empty: everything is read from the world.

import { CELL_H, key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import type { FoeClaim } from '@/empire/lights/fighting/foes';
import { shipsSeen } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { defineRules } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { SLOTS, slotBox } from '@/world/big/chart';
import { WONDER_N } from '@/world/big/lighthouses';
import { isGuarded, placesOn } from '@/world/big/places';
import { REGIONS } from '@/world/big/regions';
import { TOWER_WATCH, towersOn } from '@/world/big/towers';
import { ruinStage } from '@/world/damage';

export const WGUN = {
  /** Its reach (columns, the tower to her middle), seconds to lay it, seconds after which it fires whatever its ring, its reload. */
  reach: 18,
  /** (2026-12-15) How near she comes before a gun turns to her and shows its "!" (columns): a little past its reach, so it is seen to turn before it fires. */
  sight: 22,
  lay: 2.4,
  wait: 4,
  reload: 6,
  /** Its hull as a foe (columns): small, a tower's. */
  r: 0.6,
  /** Seconds of play between looks for a wonder's guns while none is found (the wonder not yet in the world). */
  look: 3,
  /** Levels looked through for cannons (Babel's ledges and the Floating Isles' rims stand high: World 05). */
  levels: 64,
  /** (World 11) Columns past its sight within which a lookout's gun is a foe (else it sleeps: no claim). */
  wake: 12,
} as const;

/** The owner's name of its foes, and the start of each gun's id. */
export const OWNER = 'wonder-guns';
export const isWonderGun = (id: string): boolean => id.startsWith('wgun-');

/** A gun of a wonder: its id, its wonder's, its cannon's cell, where it stands (columns) and its muzzle's height (world units). */
export interface WonderGun {
  id: string;
  /** What it guards: a wonder's slot id, or (World 08) a guarded place's id. */
  wonder: string;
  cell: CellKey;
  x: number;
  z: number;
  muzzle: number;
  /** (World 08) What it guards: its middle and half its width (columns), for the pins (../pins). */
  near: { x: number; z: number; r: number };
  /** (World 11) How near she comes before it turns to her and shows its "!" (columns): its box's, else WGUN.sight. */
  sight: number;
  /** (World 11) Its hull as a foe (columns): its box's, else WGUN.r. */
  r: number;
}

/** (World 08) A thing with guns of blocks: a guarded wonder's slot, or a guarded place; its box and middle (columns). */
export interface GuardedBox {
  id: string;
  box: readonly [number, number, number, number];
  x: number;
  z: number;
  r: number;
  /** (World 11) Its guns' sight and hull (columns), where they are not WGUN's: a lookout tower's. */
  sight?: number;
  gunR?: number;
}

/** (World 08) Every box looked through for guns: the guarded slots, then the guarded places of the chart's regions; (World 11) then the lookout towers. */
export function guardedBoxes(seed: number): GuardedBox[] {
  const out: GuardedBox[] = SLOTS.filter((s) => s.guarded).map((s) => ({ id: s.id, box: slotBox(s), x: s.x, z: s.z, r: s.across / 2 }));
  for (const p of placesOn(REGIONS, seed)) if (isGuarded(p)) out.push({ id: p.id, box: p.box, x: p.x, z: p.z, r: (p.box[2] - p.box[0]) / 2 });
  for (const p of towersOn()) out.push({ id: p.id, box: p.box, x: p.x, z: p.z, r: (p.box[2] - p.box[0]) / 2, sight: TOWER_WATCH.sight, gunR: TOWER_WATCH.gunR });
  return out;
}

/** A blast due on a gun's tower: where (world units) and when (seconds of play). */
export interface TowerBlast {
  x: number;
  y: number;
  z: number;
  at: number;
}

/** A gun lost: where its tower stood, when (seconds of play), and its cannon's cell if the cannon is still up there (not yet rubble). */
export interface GunLost {
  id: string;
  wonder: string;
  x: number;
  z: number;
  at: number;
  up: CellKey | null;
}

export interface WonderGuns {
  /** Every gun found, standing or not. */
  readonly all: readonly WonderGun[];
  /** The guns that stand now. */
  standing(wonder?: string): readonly WonderGun[];
  /** Blasts due on towers (a strike on a gun), the last few seconds'. */
  readonly blasts: readonly TowerBlast[];
  /** Guns lost, the last minute's. */
  readonly lost: readonly GunLost[];
}

/** The cannons inside a box of columns (x0 ≤ x < x1, z0 ≤ z < z1) in the world: each gun's cell, sorted. */
export function gunsIn(w: World, box: readonly [number, number, number, number]): CellKey[] {
  const out: CellKey[] = [];
  for (let z = box[1]; z < box[3]; z++)
    for (let x = box[0]; x < box[2]; x++)
      for (let y = 1; y < WGUN.levels; y++) {
        const c = key(x, y, z);
        if (w.blocks.get(c)?.kind === 'cannon') out.push(c);
      }
  return out.sort((a, b) => a - b);
}

/** A gun stands: its cannon is whole (under stage 2) and the storey under it stands (not rubble). */
export function gunStands(w: World, cell: CellKey): boolean {
  const gun = w.blocks.get(cell);
  if (!gun || gun.kind !== 'cannon' || ruinStage(gun.ruin) >= 2) return false;
  const under = w.blocks.get(key(keyX(cell), keyY(cell) - 1, keyZ(cell)));
  return !!under && ruinStage(under.ruin) < 3;
}

const byCtx = new WeakMap<Ctx, () => readonly WonderGun[]>();
const lostBy = new WeakMap<Ctx, () => readonly GunLost[]>();
const allBy = new WeakMap<Ctx, readonly WonderGun[]>();

/** How many of a wonder's guns were found in the world, standing or not (0: not looked for yet, or it has none): ../conquest reads it. */
export const gunsFound = (ctx: Ctx, wonder: string): number => (allBy.get(ctx) ?? []).filter((g) => g.wonder === wonder).length;

/** The guns lost on this context, the last minute's (the wreckage of their towers: ../wreckage). */
export const gunsLostOf = (ctx: Ctx): readonly GunLost[] => lostBy.get(ctx)?.() ?? [];

/** How many of a wonder's guns stand now (0: none, or it has none): while any stands, its light cannot be lit. */
export function gunsStanding(ctx: Ctx, wonder: string): number {
  return (byCtx.get(ctx)?.() ?? []).filter((g) => g.wonder === wonder).length;
}

export default defineRules<Record<string, never>, WonderGuns>({
  name: 'wonder-guns',
  read: () => ({}),
  install({ ctx, seed }) {
    const s = ctx.s;
    const all: WonderGun[] = [];
    let boxes: GuardedBox[] | null = null;
    /** The wonders whose guns were found (a wonder with none found is looked for again, every WGUN.look seconds). */
    const found = new Set<string>();
    let lookedAt = -Infinity, lookedIn: World | null = null;
    let up: WonderGun[] = [];
    let upIn: World | null = null;
    let blasts: TowerBlast[] = [];
    let lost: GunLost[] = [];
    /** The guns that stood at the last tick (a gun gone from it since is lost). */
    let stood = new Set<WonderGun>();
    /** Each gun's heading: its side to the nearest of her ships (it never moves; the duel fires from its side). */
    const headings = new Map<string, number>();
    /** (Platform 17b) Bumped when a heading changes: the foes' claims are made again only then (or when guns fall). */
    let turned = 0;
    let claimed: { up: readonly WonderGun[]; turned: number; list: FoeClaim[] } | null = null;
    /** (World 11) Lookout guns a ship of hers is near now (see the header): the only ones of them claimed. */
    let awake = new Set<string>();
    const sleeps = (g: WonderGun): boolean => g.sight !== WGUN.sight && !awake.has(g.id);

    const look = (): void => {
      const w = ctx.world;
      if (!w || w === lookedIn || s.played - lookedAt < WGUN.look) return;
      lookedAt = s.played;
      lookedIn = w;
      for (const g of (boxes ??= guardedBoxes(seed))) {
        if (found.has(g.id)) continue;
        const cells = gunsIn(w, g.box);
        if (!cells.length) continue;
        found.add(g.id);
        const near = { x: g.x, z: g.z, r: g.r };
        const sight = g.sight ?? WGUN.sight, r = g.gunR ?? WGUN.r;
        cells.forEach((cell, i) =>
          all.push({ id: `wgun-${g.id}-${i}`, wonder: g.id, cell, x: keyX(cell) + 0.5, z: keyZ(cell) + 0.5, muzzle: (keyY(cell) + 0.45) * CELL_H, near, sight, r }),
        );
        upIn = null;
      }
    };
    const standingNow = (): WonderGun[] => {
      const w = ctx.world;
      if (!w) return [];
      if (w !== upIn) {
        up = all.filter((g) => gunStands(w, g.cell));
        upIn = w;
      }
      return up;
    };
    byCtx.set(ctx, standingNow);
    allBy.set(ctx, all);
    // Each guarded wonder's light (numbered as src/world/big/lighthouses.ts `wonderLights`) waits for its guns.
    SLOTS.filter((sl) => sl.id !== 'great-lighthouse').forEach((slot, i) => {
      if (slot.guarded) ctx.claimLighthouse({ n: WONDER_N + i, name: `wonder-${slot.id}`, ready: () => gunsStanding(ctx, slot.id) === 0, gift: () => {} });
    });
    lostBy.set(ctx, () => lost);

    ctx.claimFoes(
      OWNER,
      // (Platform 17b) The same list while nothing changed: every foe is listed many times a frame, and the guns'
      // claims were made again each time (a sixth of what the sea's frames threw away).
      () => {
        const up = standingNow();
        if (claimed && claimed.up === up && claimed.turned === turned) return claimed.list;
        claimed = {
          up,
          turned,
          list: up.filter((g) => !sleeps(g)).map(
            (g): FoeClaim => ({
              id: g.id,
              x: g.x,
              z: g.z,
              r: g.r,
              hits: 999,
              taken: 0,
              afloat: true,
              heading: headings.get(g.id) ?? 0,
              armed: { reach: WGUN.reach, lay: WGUN.lay, wait: WGUN.wait, reload: WGUN.reload },
              moves: 'drift',
              muzzle: g.muzzle,
            }),
          ),
        };
        return claimed.list;
      },
      (id) => {
        // A ball on a gun: a blast on its tower, a little under the cannon.
        const g = all.find((x) => x.id === id);
        if (g) blasts.push({ x: g.x, y: g.muzzle - CELL_H, z: g.z, at: s.played });
      },
    );

    return {
      tick() {
        look();
        if (!all.length) return false;
        const now = standingNow();
        let changed = false;
        for (const g of stood) {
          if (now.includes(g)) continue;
          const cannon = ctx.world?.blocks.get(g.cell);
          lost.push({ id: g.id, wonder: g.wonder, x: g.x, z: g.z, at: s.played, up: cannon && ruinStage(cannon.ruin) < 3 ? g.cell : null });
          changed = true;
        }
        stood = new Set(now);
        // Each gun's side to the nearest of her ships.
        const ships = now.length ? shipsSeen(ctx) : [];
        const woke = new Set<string>();
        for (const g of now) {
          let best: { x: number; z: number } | null = null, d = Infinity;
          for (const o of ships) {
            const dd = Math.hypot(o.x - g.x, o.z - g.z);
            if (dd < d) {
              best = o;
              d = dd;
            }
          }
          if (!best) continue;
          if (g.sight !== WGUN.sight) {
            if (d > g.sight + WGUN.wake) continue;
            woke.add(g.id);
          }
          const hd = (headingOf(best.x - g.x, best.z - g.z) + 90) % 360;
          if (headings.get(g.id) !== hd) {
            headings.set(g.id, hd);
            turned++;
          }
        }
        if (woke.size !== awake.size || [...woke].some((id) => !awake.has(id))) {
          awake = woke;
          turned++;
        }
        if (blasts.length && blasts[0]!.at < s.played - 5) blasts = blasts.filter((b) => b.at >= s.played - 5);
        if (lost.length && lost[0]!.at < s.played - 60) lost = lost.filter((l) => l.at >= s.played - 60);
        return changed;
      },
      api: {
        get all() {
          return all;
        },
        standing: (wonder) => standingNow().filter((g) => !wonder || g.wonder === wonder),
        get blasts() {
          return blasts;
        },
        get lost() {
          return lost;
        },
      },
    };
  },
});
