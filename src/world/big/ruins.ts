// The ruins worth mending (Home 35): which building each ruin was, and the ground it stands on. Owner: Home. Pure.
//
// A ruin is a find of the world's plan (./finds.ts, kind `ruin`) with `what` it was: a building of its own, drawn by the
// life layer (src/life/lights/ruins, src/parts/lights/ruins), that nobody can place from the menu. It is no block of the
// world: nothing of it is in the town's save but which are mended and where they stand, so no town can be lost by it. Its
// ground is kept free by the build gate (`onRuin`).
//
// `layRuins` runs as an Empire opens, new or kept, and may run again: the old ruins (a few blasted marble blocks) not yet
// mended become these, their blocks and the world's own trees on the ground taken up; one mended before them stays hers as
// it is; nothing she built is ever touched (a ruin that would stand on it stands on the nearest free ground instead). Where
// each stands is kept in the record (`state.ruins`), so it never moves again.

import { columnIndex, edgeCells, inColumnBounds, key, keyX, keyZ, NO_CELL, type CellKey } from '@/core/grid';
import { hyp } from '@/core/hyp';
import type { Block, Edit, EditResult, World } from '@/core/world';
import type { Find } from './finds';
import { worldsSeq } from './save';

export type RuinWhat = 'observatory' | 'watermill' | 'carillon' | 'glasshouse' | 'bathhouse' | 'library' | 'aviary' | 'sundial' | 'arena';

/** The ruins out over the chart, by hand (chart columns; each on the nearest free level ground): on coasts she sails by, clear of its places. */
const OUTER: readonly { what: RuinWhat; x: number; z: number }[] = [
  { what: 'bathhouse', x: 204, z: 290 }, // the Stilt Shallows' warm water
  { what: 'library', x: 166, z: 176 }, // the Drowned Reach
  { what: 'aviary', x: 224, z: 480 }, // the south of the shallows, a small green isle
  { what: 'sundial', x: 174, z: 608 }, // the Banks, all sun
  { what: 'arena', x: 478, z: 876 }, // the Old Country, across from the Colossus
];
/** What each of the plan's ruins was, by its find's id: home's own, the three on the near isles, the outer ones. */
const WAS: Readonly<Record<string, RuinWhat>> = { hut: 'observatory', 'ruin-1': 'watermill', 'ruin-2': 'carillon', 'ruin-3': 'glasshouse', ...Object.fromEntries(OUTER.map((o) => [`ruin-${o.what}`, o.what])) };

/** Columns from a ruin's middle one that it stands on, each way; and those kept clear round it as its place is chosen. */
export const RUIN_FOOT = 2;
const CLEAR = RUIN_FOOT + 1;
/** How far from the old ruin its ground may be looked for. */
const LOOK = 16;
/** Storeys looked at over the ground for something standing there. */
const TALL = 14;

/** Where a ruin stands, as kept: its middle column, and the way its door looks (radians from +Z toward +X). */
type Kept = [x: number, z: number, face: number];

interface Ground {
  height: Uint8Array;
  world: World;
  hers(b: Block): boolean;
  /** The old ruins' own blocks. */
  old: ReadonlySet<CellKey>;
}

const each = (x: number, z: number, r: number, fn: (x: number, z: number) => boolean): boolean => {
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (!fn(x + dx, z + dz)) return false;
  return true;
};
const level = (g: Ground, x: number, z: number): number => (inColumnBounds(x, z) ? (g.height[columnIndex(x, z)] ?? 0) : 0);

/** How uneven the ground at (x, z) is (0: level; 1: a step, which its terrace takes up), or null: it cannot stand there. */
function fits(g: Ground, x: number, z: number): number | null {
  let lo = 99, hi = 0;
  if (!each(x, z, RUIN_FOOT, (a, b) => {
    const h = level(g, a, b);
    [lo, hi] = [Math.min(lo, h), Math.max(hi, h)];
    return h > 0 && hi - lo <= 1;
  })) return null;
  const free = each(x, z, CLEAR, (a, b) => {
    for (let y = 0; y < TALL; y++) {
      const c = key(a, y, b), at = g.world.blocks.get(c);
      if (at && (g.hers(at) || (at.kind !== 'tree' && !g.old.has(c)))) return false;
      if (g.world.floors.has(c)) return false;
    }
    return true;
  });
  return free ? hi - lo : null;
}

/** Nothing the world has laid since stands on the kept place at (x, z): a port of a later version may be laid over it. */
const clearOf = (g: Ground, x: number, z: number): boolean =>
  each(x, z, RUIN_FOOT, (a, b) => {
    for (let y = 0; y < TALL; y++) {
      const c = key(a, y, b), at = g.world.blocks.get(c);
      if (at && at.kind !== 'tree' && !g.hers(at) && !g.old.has(c)) return false;
    }
    return true;
  });

/** The way to the nearest open water within 12 columns, of the three that show its front in the town's view; straight toward that eye if none. */
function toWater(g: Ground, x: number, z: number): number {
  let best = Infinity, face = Math.PI / 4;
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 4, s = Math.sin(a), c = Math.cos(a);
    for (let d = RUIN_FOOT + 1; d <= 12; d++) {
      if (level(g, Math.round(x + s * d), Math.round(z + c * d)) > 0) continue;
      if (d < best) [best, face] = [d, a];
      break;
    }
  }
  return face;
}

function siteNear(g: Ground, x: number, z: number, taken: readonly Kept[]): Kept | null {
  let best: Kept | null = null, bestS = Infinity;
  for (let dz = -LOOK; dz <= LOOK; dz++)
    for (let dx = -LOOK; dx <= LOOK; dx++) {
      const d = hyp(dx, dz);
      if (d > LOOK || d >= bestS || taken.some((t) => hyp(t[0] - x - dx, t[1] - z - dz) < 9)) continue;
      const step = fits(g, x + dx, z + dz);
      if (step !== null && d + step * 5 < bestS) [best, bestS] = [[x + dx, z + dz, 0], d + step * 5];
    }
  return best;
}

const readKept = (o: unknown): Kept | null =>
  Array.isArray(o) && o.length >= 3 && o.slice(0, 3).every((n) => typeof n === 'number' && Number.isFinite(n)) && inColumnBounds(o[0] as number, o[1] as number) ? [o[0] as number, o[1] as number, o[2] as number] : null;

/** What `layRuins` reads and answers of an Empire being opened. */
export interface RuinsOf<P extends { finds: Find[] }> {
  world: World;
  terrain: { height: Uint8Array };
  plan: P;
  state: Record<string, unknown>;
}

/** The ruins laid (see the header): the world and the plan as they are to be played, and `state.ruins` written. */
export function layRuins<P extends { finds: Find[] }>(boot: RuinsOf<P>): { world: World; plan: P } {
  const e = (boot.state.empire ?? {}) as { baseSeq?: unknown; laid?: unknown; mended?: unknown };
  const base = typeof e.baseSeq === 'number' ? e.baseSeq : null;
  const laid = Array.isArray(e.laid) ? (e.laid as [number, number][]) : undefined;
  const was = (boot.state.ruins ?? {}) as Record<string, unknown>;
  const mended = new Set(Array.isArray(e.mended) ? e.mended.map((m: { id?: unknown } | null) => m?.id) : []);
  const outer = OUTER.filter((o) => !boot.plan.finds.some((f) => f.id === `ruin-${o.what}`)).map((o): Find => ({ id: `ruin-${o.what}`, kind: 'ruin', x: o.x, z: o.z, landmass: -1 }));
  const mine = [...boot.plan.finds, ...outer].filter((f) => f.kind === 'ruin' && WAS[f.id] && (f.what || was[f.id] !== undefined || !mended.has(f.id)));
  if (!mine.length) return boot;
  const old = new Set(mine.flatMap((f) => f.cells ?? []));
  const g: Ground = { height: boot.terrain.height, world: boot.world, hers: (b) => base !== null && !worldsSeq(b.seq, base, laid), old };
  const kept: Record<string, Kept> = {};
  const finds = new Map<string, Find>();
  for (const f of mine) {
    const k = readKept(was[f.id]) ?? (f.what ? ([f.x, f.z, f.face ?? 0] as Kept) : null);
    // (Kept where it stood, unless the sea was laid anew under it, or a town over it.)
    let at = k && each(k[0], k[1], RUIN_FOOT, (x, z) => level(g, x, z) > 0) && clearOf(g, k[0], k[1]) ? k : null;
    if (!at) {
      at = siteNear(g, k?.[0] ?? f.x, k?.[1] ?? f.z, Object.values(kept));
      // (No ground for it: the old ruin stays as it was.)
      if (!at) continue;
      at[2] = f.id === 'hut' ? Math.PI / 4 : toWater(g, at[0], at[1]);
    }
    kept[f.id] = at;
    const { cells: _, ...rest } = f;
    finds.set(f.id, { ...rest, x: at[0], z: at[1], what: WAS[f.id]!, face: at[2] });
  }
  if (!finds.size) return boot;
  boot.state.ruins = { ...was, ...kept };
  // Taken up: the old ruins' blasted blocks, and the world's trees where the new ones stand.
  const gone: CellKey[] = [];
  for (const f of mine) if (finds.has(f.id)) for (const c of f.cells ?? []) {
    const b = boot.world.blocks.get(c);
    if (b && !g.hers(b)) gone.push(c);
  }
  for (const [x, z] of Object.values(kept)) each(x, z, RUIN_FOOT, (a, b) => {
    for (let y = 0; y < TALL; y++) {
      const c = key(a, y, b), t = boot.world.blocks.get(c);
      if (t?.kind === 'tree' && !g.hers(t)) gone.push(c);
    }
    return true;
  });
  let world = boot.world;
  if (gone.length) {
    const blocks = new Map(world.blocks);
    for (const c of gone) blocks.delete(c);
    world = { ...world, blocks };
  }
  return { world, plan: { ...boot.plan, finds: [...boot.plan.finds.map((f) => finds.get(f.id) ?? f), ...outer.flatMap((f) => finds.get(f.id) ?? [])] } };
}

/** The columns the ruins stand on. */
export function ruinGround(finds: readonly Find[]): ReadonlySet<number> {
  const out = new Set<number>();
  for (const f of finds) if (f.what) each(f.x, f.z, RUIN_FOOT, (x, z) => (inColumnBounds(x, z) && out.add(columnIndex(x, z)), true));
  return out;
}

const HERE: EditResult = { ok: false, reason: 'something is already there' };

/** The refusal of an edit on a ruin's ground, or null: none of it is there. */
export function onRuin(ground: ReadonlySet<number>, e: Edit): EditResult | null {
  if (!ground.size || e.type === 'setRuin') return null;
  const on = (c: CellKey): boolean => c !== NO_CELL && ground.has(columnIndex(keyX(c), keyZ(c)));
  if (e.type === 'land') return e.up.some((i) => ground.has(i)) || e.down.some((i) => ground.has(i)) ? HERE : null;
  if (e.type === 'placeEdge' || e.type === 'eraseEdge') return edgeCells(e.edge).some(on) ? HERE : null;
  return on(e.cell) ? HERE : null;
}
