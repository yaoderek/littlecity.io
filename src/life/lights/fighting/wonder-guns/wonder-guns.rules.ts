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
// (Fighting 16) A lookout's guns are ARMOURED (Derek, 2026-12-16: a two-gun tower fell to three ships in six seconds):
// each takes ARMOUR strikes before the blast that brings it down. A strike short of that is a CHIP: a blast of
// ARMOUR.chip power on the tower's seaward face a little under and before the gun (toward her), where it cracks and
// crumbles the masonry but leaves the gun and the storey it stands on; her own ball that comes down on the tower by an
// armoured gun is that chip too (`shield`, asked by ../blast/blast.show.ts), never a blast at the gun. The strike
// that spends its armour is a blast at the cannon itself (ARMOUR.last), strong enough for that gun alone. A near one-gun tower is quick (ARMOUR.near); the far
// towers take longer the further they stand from her home corner (`armourOf`). Places' guns as before; (Fighting 29) a wonder's have WGUN.wonderArmour.
//
// (World 13) The Iron City's slot is split into three boxes by where each cannon stands (../iron-city/iron-guns.ts: its
// gate towers', its outer wall's, its inner ring's, the last the wonder's own id, so its light and its conquest wait for
// the inner ring alone); a box may carry its guns' own arms (farther, faster, `power` hits a ball) and armour, and its
// guns' pins stand by each gun (`pinBy`), not by the whole box. Other rules may shield blocks of theirs from her balls
// (`shieldWith`: the city's boom while its gate towers stand).
//
// (Fighting 25) A wonder with a fight of its own (../wonder-fights: the Colossus's chains) has quiet guns: found, but never
// standing, so they are no foes, fire at nothing and wear no pin; its light waits for the fight (`fightOf`).
//
// Its bag (`state.content['wonder-guns']`): the strikes each armoured gun has taken (`struck`, by id), so a tower half
// broken stays so; everything else is read from the world. A broken bag reads as none taken.

import { hyp } from '@/core/hyp';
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
import { TOWER_WATCH, towerSite, towersOn } from '@/world/big/towers';
import { ruinStage } from '@/world/damage';
import { cellsOfKind } from '@/world/standing';
import type { FoeArms } from '@/empire/lights/fighting/foes';
import { ironBoxes, IRON_GUNS, isIronBox } from '../iron-city/iron-guns';
import { isLastBox, LAST, lastBoxes, LAST_GUNS } from '../last-battle/last-guns';
import { arrivalsOf } from '../duel/arrivals';
import { fightOf } from '../wonder-fights/fights';

export const WGUN = {
  /** Its reach (columns, the tower to her middle), seconds to lay it, seconds after which it fires whatever its ring, its reload. */
  reach: 22.5,
  /** (2026-12-15) How near she comes before a gun turns to her and shows its "!" (columns): a little past its reach, so it is seen to turn before it fires. */
  sight: 27.5,
  lay: 2.4,
  wait: 4,
  reload: 6,
  /**
   * (Fighting 29) A far lookout's guns (two or more): four balls a shot by a drilled crew's line, one gun after the other
   * and never both at once. (The near towers' one gun, and the outposts', as above.)
   */
  far: { reach: 22.5, lay: 2, wait: 4, reload: 4, volley: 4, drilled: true } as FoeArms,
  /** (Fighting 29) A guarded wonder's guns: two balls a shot, a drilled crew, and strikes each takes before the one that brings it down. */
  wonder: { reach: 22.5, lay: 2.4, wait: 5, reload: 5, volley: 2, drilled: true } as FoeArms,
  wonderArmour: 10,
  /** Its hull as a foe (columns): small, a tower's. */
  r: 0.6,
  /** Seconds of play between looks for a wonder's guns while none is found (the wonder not yet in the world). */
  look: 3,
  /** Levels looked through for cannons (Babel's ledges and the Floating Isles' rims stand high: World 05). */
  levels: 64,
  /** (World 11) Columns past its sight within which a lookout's gun is a foe (else it sleeps: no claim). */
  wake: 12,
} as const;

/**
 * (Fighting 16) A lookout gun's armour: strikes before the one that brings it down, a near one-gun tower's and the far
 * towers' (from `far.from` strikes at `far.at` columns from her home corner, `far.step` more each `far.per` columns,
 * to `far.most`: tuned by play, a far two-gun tower holds about 50 s against three upgraded ships and costs or cripples one (Fighting 29)); a chip's power (the blast's own is SHOT.power, 1.5), how far before the gun and how many cells under its
 * muzzle it falls; and how near a gun her own ball must come down to be a chip.
 */
export const ARMOUR = {
  near: 2,
  far: { from: 95, at: 550, per: 70, step: 8, most: 143 },
  // (World 15) Measured from the chart's north-west, where home lay when this was tuned: home is in the middle now,
  // but the far towers stand where they stood, so each keeps the armour it was played with.
  home: { x: 112, z: 112 },
  chip: 0.55,
  before: 1.6,
  under: 2,
  r: 2.8,
  /** The strike that spends its armour: a blast at the cannon itself, this strong (it takes its own gun, not the next). */
  last: 0.9,
} as const;

/** A lookout's guns' armour (strikes): see ARMOUR. */
export function armourOf(t: { x: number; z: number; guns: number }): number {
  if (t.guns <= 1) return ARMOUR.near;
  const d = hyp(t.x - ARMOUR.home.x, t.z - ARMOUR.home.z);
  return Math.max(ARMOUR.far.from, Math.min(ARMOUR.far.most, ARMOUR.far.from + ARMOUR.far.step * Math.floor((d - ARMOUR.far.at) / ARMOUR.far.per)));
}

/** (Platform 37) How far a gun's ball cracks stone (columns): the blast's farthest reach, 2.7 of its power (SHOT.power, ../blast/arc.ts). */
const OWN = 2.7 * 1.5;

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
  /** (World 08) What it guards: its middle and half its width (columns), for ../under-fire. */
  near: { x: number; z: number; r: number };
  /** (World 11) How near she comes before it turns to her and shows its "!" (columns): its box's, else WGUN.sight. */
  sight: number;
  /** (World 11) Its hull as a foe (columns): its box's, else WGUN.r. */
  r: number;
  /** (Fighting 16) Strikes it takes before the one that brings it down (a lookout's); left out: none, the first does. */
  armour?: number;
  /** (World 13) Its gun, where it is not WGUN's (the Iron City's). */
  arms?: FoeArms;
}

/** (Fighting 45) The place whose guns count as one battery with it: the Iron City's three boxes are one, (Fighting 52) and the last ring's works. */
const batteryOf = (g: WonderGun): string => (g.wonder.startsWith('iron-city') ? 'iron-city' : isLastBox(g.wonder) ? LAST : g.wonder);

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
  /** (Fighting 16) Its guns' armour (a lookout's: `armourOf`). */
  armour?: number;
  /** (World 13) Only the cannons it picks (chart columns) are its own: a box the slot shares with others. */
  pick?: (x: number, z: number) => boolean;
  /** (World 13) Its guns' own arms, where they are not WGUN's. */
  arms?: FoeArms;
  /** (World 13) Its guns are pinned by each gun (within PIN.near less this of it), not by the whole box. */
  pinBy?: number;
}

/** (World 08) Every box looked through for guns: the guarded slots, then the guarded places of the chart's regions; (World 11) then the lookout towers. */
export function guardedBoxes(seed: number): GuardedBox[] {
  const iron = ironBoxes();
  const out: GuardedBox[] = SLOTS.filter((s) => s.guarded && s.id !== LAST && !iron.some((b) => b.id === s.id)).map((s) => ({ id: s.id, box: slotBox(s), x: s.x, z: s.z, r: s.across / 2, arms: WGUN.wonder, armour: WGUN.wonderArmour }));
  for (const b of iron) {
    const g = IRON_GUNS[b.part];
    out.push({ id: b.id, box: b.box, x: b.x, z: b.z, r: (b.box[2] - b.box[0]) / 2, sight: g.sight, gunR: g.r, armour: g.armour, arms: g.arms, pick: b.pick, pinBy: 10 });
  }
  for (const b of lastBoxes()) {
    const g = LAST_GUNS[b.part];
    out.push({ id: b.id, box: b.box, x: b.x, z: b.z, r: b.r, sight: g.sight, gunR: g.r, armour: g.armour, arms: g.arms, pick: b.pick, pinBy: 10 });
  }
  for (const p of placesOn(REGIONS, seed)) if (isGuarded(p)) out.push({ id: p.id, box: p.box, x: p.x, z: p.z, r: (p.box[2] - p.box[0]) / 2 });
  for (const p of towersOn()) {
    const site = towerSite(p.id);
    out.push({ id: p.id, box: p.box, x: p.x, z: p.z, r: (p.box[2] - p.box[0]) / 2, sight: TOWER_WATCH.sight, gunR: TOWER_WATCH.gunR, ...(site ? { armour: armourOf(site), ...(site.guns > 1 ? { arms: WGUN.far } : {}) } : {}) });
  }
  return out;
}

/** A blast due on a gun's tower: where (world units) and when (seconds of play); (Fighting 16) a chip's power. */
export interface TowerBlast {
  x: number;
  y: number;
  z: number;
  at: number;
  power?: number;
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
  /** (Fighting 16) Strikes an armoured gun has taken, and its armour (0 for a gun with none). */
  struck(id: string): { taken: number; armour: number };
  /**
   * (Fighting 16) Her ball come down at (x, z) by a standing armoured gun with armour left: the chip it is instead (where,
   * its power); null: a blast where it fell, as ever.
   */
  shield(x: number, z: number): { x: number; y: number; z: number; power: number } | null;
  /** (Platform 37) Whether a ball of one of these guns fell so near standing stone of its own place that a blast there would crack it (asked of a fall once: the answer stays). */
  ownNear(fall: { foe: string; x: number; z: number }): boolean;
}

/** The cannons inside a box of columns (x0 ≤ x < x1, z0 ≤ z < z1) in the world: each gun's cell, sorted. */
export function gunsIn(w: World, box: readonly [number, number, number, number]): CellKey[] {
  return gunsAmong(cellsOfKind(w, 'cannon'), box);
}
/** (Platform 33) The same of the world's cannons already listed: a hundred boxes were read cell by cell after every edit. */
const gunsAmong = (cannons: readonly CellKey[], box: readonly [number, number, number, number]): CellKey[] =>
  cannons
    .filter((c) => {
      const x = keyX(c), z = keyZ(c), y = keyY(c);
      return x >= box[0] && x < box[2] && z >= box[1] && z < box[3] && y >= 1 && y < WGUN.levels;
    })
    .sort((a, b) => a - b);

/** A gun stands: its cannon is whole (under stage 2) and the storey under it stands (not rubble). */
export function gunStands(w: World, cell: CellKey): boolean {
  const gun = w.blocks.get(cell);
  if (!gun || gun.kind !== 'cannon' || ruinStage(gun.ruin) >= 2) return false;
  const under = w.blocks.get(key(keyX(cell), keyY(cell) - 1, keyZ(cell)));
  return !!under && ruinStage(under.ruin) < 3;
}

const byCtx = new WeakMap<Ctx, () => readonly WonderGun[]>();
/** (World 13) Other rules' shields on this context: her ball come down at (x, z) is the chip one says instead, else null. */
const shieldsBy = new WeakMap<Ctx, ((x: number, z: number) => { x: number; y: number; z: number; power: number } | null)[]>();
/** (World 13) Shields blocks of another's rules from her balls: `fn` says the chip a ball come down at (x, z) is instead, or null. */
export function shieldWith(ctx: Ctx, fn: (x: number, z: number) => { x: number; y: number; z: number; power: number } | null): void {
  const list = shieldsBy.get(ctx) ?? [];
  list.push(fn);
  shieldsBy.set(ctx, list);
}
const lostBy = new WeakMap<Ctx, () => readonly GunLost[]>();
const allBy = new WeakMap<Ctx, readonly WonderGun[]>();

/** How many of a wonder's guns were found in the world, standing or not (0: not looked for yet, or it has none): ../conquest reads it. */
export const gunsFound = (ctx: Ctx, wonder: string): number => (allBy.get(ctx) ?? []).filter((g) => g.wonder === wonder).length;

const beatenBy = new WeakMap<Ctx, (g: WonderGun) => boolean>();
/** (Fighting 52) Guns another's save says were beaten before: they go without a word, and leave nothing. */
export const beatenBefore = (ctx: Ctx, was: (g: WonderGun) => boolean): void => void beatenBy.set(ctx, was);

/** (Fighting 52) Every gun found of a place of many works (the last ring's), standing or not. */
export const gunsAll = (ctx: Ctx): readonly WonderGun[] => allBy.get(ctx) ?? [];

/** The guns lost on this context, the last minute's (the wreckage of their towers: ../wreckage). */
export const gunsLostOf = (ctx: Ctx): readonly GunLost[] => lostBy.get(ctx)?.() ?? [];

/** (Sea 48) Every gun of blocks that stands in the world, awake or not: what a way home keeps off (../fleet/guns-known.ts). */
export const standingGuns = (ctx: Ctx): readonly WonderGun[] => byCtx.get(ctx)?.() ?? [];

/** How many of a wonder's guns stand now (0: none, or it has none): while any stands, its light cannot be lit. */
export function gunsStanding(ctx: Ctx, wonder: string): number {
  return (byCtx.get(ctx)?.() ?? []).filter((g) => g.wonder === wonder).length;
}

export interface WonderGunsBag {
  /** (Fighting 16) Strikes each armoured gun has taken, by its id. */
  struck: Record<string, number>;
}

export default defineRules<WonderGunsBag, WonderGuns>({
  name: 'wonder-guns',
  read(saved) {
    const o = saved && typeof saved === 'object' && !Array.isArray(saved) ? (saved as Record<string, unknown>) : {};
    const raw = o.struck && typeof o.struck === 'object' && !Array.isArray(o.struck) ? (o.struck as Record<string, unknown>) : {};
    const struck: Record<string, number> = {};
    for (const [k, v] of Object.entries(raw)) if (typeof v === 'number' && Number.isFinite(v) && v > 0) struck[k] = Math.floor(v);
    return { struck };
  },
  install({ ctx, seed, bag }) {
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
    let claimed: { up: readonly WonderGun[]; won: boolean; turned: number; list: FoeClaim[] } | null = null;
    /** (World 11) Lookout guns a ship of hers is near now (see the header): the only ones of them claimed. */
    let awake = new Set<string>();
    const sleeps = (g: WonderGun): boolean => g.sight !== WGUN.sight && !awake.has(g.id);

    let lookedOver: readonly CellKey[] | null = null;
    const look = (): void => {
      const w = ctx.world;
      if (!w || w === lookedIn || s.played - lookedAt < WGUN.look) return;
      lookedAt = s.played;
      lookedIn = w;
      // (Platform 33) The world's cannons, the same list while none comes or goes: then no box holds one it did not.
      const guns = cellsOfKind(w, 'cannon');
      if (guns === lookedOver) return;
      lookedOver = guns;
      for (const g of (boxes ??= guardedBoxes(seed))) {
        if (found.has(g.id)) continue;
        const cells = gunsAmong(guns, g.box).filter((c) => !g.pick || g.pick(keyX(c), keyZ(c)));
        if (!cells.length) continue;
        found.add(g.id);
        const near = { x: g.x, z: g.z, r: g.r };
        const sight = g.sight ?? WGUN.sight, r = g.gunR ?? WGUN.r;
        cells.forEach((cell, i) => {
          const x = keyX(cell) + 0.5, z = keyZ(cell) + 0.5;
          all.push({ id: `wgun-${g.id}-${i}`, wonder: g.id, cell, x, z, muzzle: (keyY(cell) + 0.45) * CELL_H, near: g.pinBy ? { x, z, r: -g.pinBy } : near, sight, r, ...(g.armour ? { armour: g.armour } : {}), ...(g.arms ? { arms: g.arms } : {}) });
        });
        upIn = null;
      }
    };
    /** (Platform 37) Whether stone of the box `b` stands within OWN columns of (x, z), low enough for a blast on the water to reach. */
    const stoneBy = (b: GuardedBox['box'], x: number, z: number): boolean => {
      const w = ctx.world, n = Math.ceil(OWN);
      for (let cx = Math.max(b[0], Math.floor(x) - n); w && cx < Math.min(b[2], Math.floor(x) + n + 1); cx++)
        for (let cz = Math.max(b[1], Math.floor(z) - n); cz < Math.min(b[3], Math.floor(z) + n + 1); cz++) {
          if (hyp(cx + 0.5 - x, cz + 0.5 - z) > OWN) continue;
          for (let y = 0; y * CELL_H < OWN; y++) {
            const bl = w.blocks.get(key(cx, y, cz));
            if (bl && ruinStage(bl.ruin) < 3) return true;
          }
        }
      return false;
    };
    const nearOwn = new WeakMap<object, boolean>();
    const standingNow = (): WonderGun[] => {
      const w = ctx.world;
      if (!w) return [];
      if (w !== upIn) {
        up = all.filter((g) => !fightOf(ctx, g.wonder) && gunStands(w, g.cell));
        upIn = w;
      }
      return up;
    };
    byCtx.set(ctx, standingNow);
    allBy.set(ctx, all);
    // Each guarded wonder's light (numbered as src/world/big/lighthouses.ts `wonderLights`) waits for its guns.
    SLOTS.filter((sl) => sl.id !== 'great-lighthouse').forEach((slot, i) => {
      if (slot.guarded) ctx.claimLighthouse({ n: WONDER_N + i, name: `wonder-${slot.id}`, won: () => fightOf(ctx, slot.id)?.won() ?? gunsStanding(ctx, slot.id) === 0 });
    });
    lostBy.set(ctx, () => lost);
    /**
     * (Fighting 16) Where a chip on an armoured gun's tower falls: ARMOUR.under cells under its muzzle, ARMOUR.before
     * columns out from it toward `from` (where her ball came down), else toward the nearest ship of hers it sees.
     */
    const chipOf = (g: WonderGun, from: { x: number; z: number } | null): { x: number; y: number; z: number } => {
      let to = from;
      if (!to) {
        let d = Infinity;
        for (const o of shipsSeen(ctx)) {
          const dd = hyp(o.x - g.x, o.z - g.z);
          if (dd < d) [to, d] = [o, dd];
        }
      }
      const dx = to ? to.x - g.x : 0, dz = to ? to.z - g.z : 0, len = hyp(dx, dz);
      const k = len > 1e-6 ? ARMOUR.before / len : 0;
      return { x: g.x + dx * k, y: g.muzzle - ARMOUR.under * CELL_H, z: g.z + dz * k };
    };

    ctx.claimFoes(
      OWNER,
      // (Platform 17b) The same list while nothing changed: every foe is listed many times a frame, and the guns'
      // claims were made again each time (a sixth of what the sea's frames threw away).
      () => {
        const up = standingNow();
        // (Fighting 47) The Iron City won, what is left of its rings falls silent.
        const won = ctx.lighthouseLit('wonder-iron-city');
        if (claimed && claimed.up === up && claimed.turned === turned && claimed.won === won) return claimed.list;
        claimed = {
          up,
          won,
          turned,
          list: up.filter((g) => !sleeps(g) && !(won && isIronBox(g.wonder))).map(
            (g): FoeClaim => ({
              id: g.id,
              x: g.x,
              z: g.z,
              r: g.r,
              hits: 999,
              taken: 0,
              afloat: true,
              heading: headings.get(g.id) ?? 0,
              armed: g.arms ?? { reach: WGUN.reach, lay: WGUN.lay, wait: WGUN.wait, reload: WGUN.reload },
              moves: 'drift',
              muzzle: g.muzzle,
              place: batteryOf(g),
            }),
          ),
        };
        return claimed.list;
      },
      (id) => {
        // A ball on a gun: a blast on its tower, a little under the cannon; (Fighting 16) on an armoured gun with
        // armour left, a chip on its face instead.
        const g = all.find((x) => x.id === id);
        if (!g) return;
        arrivalsOf(ctx).struck(batteryOf(g));
        const armour = g.armour ?? 0;
        if (armour > 0 && (bag.struck[g.id] ?? 0) < armour) {
          bag.struck[g.id] = (bag.struck[g.id] ?? 0) + 1;
          ctx.emit('changed', null);
          blasts.push({ ...chipOf(g, null), at: s.played, power: ARMOUR.chip });
          return;
        }
        // (An armoured gun's last: at the cannon, strong enough for it alone; the gun beside it stands.)
        blasts.push(armour > 0 ? { x: g.x, y: g.muzzle, z: g.z, at: s.played, power: ARMOUR.last } : { x: g.x, y: g.muzzle - CELL_H, z: g.z, at: s.played });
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
          if (beatenBy.get(ctx)?.(g)) {
            changed = true;
            continue;
          }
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
            const dd = hyp(o.x - g.x, o.z - g.z);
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
        struck: (id) => ({ taken: bag.struck[id] ?? 0, armour: all.find((g) => g.id === id)?.armour ?? 0 }),
        ownNear(f) {
          let near = nearOwn.get(f);
          if (near === undefined) {
            const g = all.find((x) => x.id === f.foe), box = boxes?.find((b) => b.id === g?.wonder)?.box;
            nearOwn.set(f, (near = !!box && stoneBy(box, f.x, f.z)));
          }
          return near;
        },
        shield(x, z) {
          for (const fn of shieldsBy.get(ctx) ?? []) {
            const c = fn(x, z);
            if (c) return c;
          }
          let best: WonderGun | null = null, d: number = ARMOUR.r;
          for (const g of standingNow()) {
            if (!g.armour || (bag.struck[g.id] ?? 0) >= g.armour) continue;
            const dd = hyp(g.x - x, g.z - z);
            if (dd <= d) [best, d] = [g, dd];
          }
          return best ? { ...chipOf(best, { x, z }), power: ARMOUR.chip } : null;
        },
      },
    };
  },
});
