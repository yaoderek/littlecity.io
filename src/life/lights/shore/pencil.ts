// Pencil on the ground (discovery-a proposal 8). Owner: Shore. Pure, but for the recipe's footprint (built
// once per entry from the almanac's own recipe town) and a registry the interface reads.
//
// After each discovery the town marks ONE next building on the ground beside what was just built: a still
// pencil outline of its footprint, its little picture over it (src/ui/lights/pencil.ts). Chosen: the first of
// The town asks' suggestions (the cheapest the Blocks held can pay for). It fades by itself after five
// minutes of play, or once that building is discovered. Built inside it within the five minutes, its prize is
// half as much again: the rules' (asked of the Rules owner: `Empire.pencil`, docs/lights/requests/shore.md).

import { keyX, keyY, keyZ, MAP_DEFAULT, setMapSize, SIZE_X, unedge } from '@/core/grid';
import { EMPIRE_ENTRIES, ENTRIES, guideScenario } from '@/guide/entries';
import type { LifeStage } from '@/life/api';
import { hash } from '@/core/rand';
import { buildScenario } from '@/scenario';

/** Seconds of play an outline stays (and the prize bonus holds). */
export const PENCIL_FOR = 300;
/** The largest outline drawn, columns a side (a bigger recipe is drawn at this). */
const MOST = 6;

/** An outline on the ground: columns x0..x1, z0..z1 (inclusive), for an almanac entry. */
export interface Pencil {
  entry: string;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** The ground's height there (world units), for the outline and the picture. */
  y: number;
  /**
   * (Slice 04b, Derek: the plot "should disappear once building the orchard") Her first piece is down inside it: the
   * outline and its picture are no longer drawn, though the plot is still known (the rules' bonus, the guide's
   * next square).
   */
  started?: boolean;
}

const feet = new Map<string, { w: number; d: number } | null>();

/** The footprint of an entry's recipe (columns wide and deep), from the almanac's own recipe town; null if none. */
export function footprintOf(entry: string): { w: number; d: number } | null {
  if (feet.has(entry)) return feet.get(entry)!;
  const e = [...ENTRIES, ...EMPIRE_ENTRIES].find((x) => x.id === entry);
  let out: { w: number; d: number } | null = null;
  if (e) {
    const was = SIZE_X;
    try {
      setMapSize(MAP_DEFAULT);
      const world = buildScenario(guideScenario(e)).world;
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const c of [...world.blocks.keys(), ...world.floors.keys()]) {
        x0 = Math.min(x0, keyX(c));
        x1 = Math.max(x1, keyX(c));
        z0 = Math.min(z0, keyZ(c));
        z1 = Math.max(z1, keyZ(c));
      }
      if (x1 >= x0) out = { w: Math.min(MOST, x1 - x0 + 1), d: Math.min(MOST, z1 - z0 + 1) };
    } catch {
      out = null;
    } finally {
      setMapSize(was);
    }
  }
  feet.set(entry, out);
  return out;
}

/**
 * Where a w × d outline goes beside (x, z): the nearest rectangle (either way round) a column or more away,
 * every column of it free to build on (`free`), on ground within one level (`height`). Null if none within 8.
 */
export function placeBeside(
  x: number,
  z: number,
  w: number,
  d: number,
  free: (x: number, z: number) => boolean,
  height: (x: number, z: number) => number,
  step = 1,
  /** (Home 06a4) More asked of the whole rectangle (its marked trees would make an Orchard; it is not behind the bar), and how far out to look. */
  o: { fits?: (r: { x0: number; z0: number; x1: number; z1: number }) => boolean; reach?: number } = {},
): { x0: number; z0: number; x1: number; z1: number } | null {
  let best: { x0: number; z0: number; x1: number; z1: number; s: number } | null = null;
  const reach = o.reach ?? 8;
  for (const [a, b] of w === d ? [[w, d]] : [[w, d], [d, w]]) {
    for (let r = 1; r <= reach; r++) {
      for (let oz = -r - b + 1; oz <= r; oz++) {
        for (let ox = -r - a + 1; ox <= r; ox++) {
          const x0 = x + ox, z0 = z + oz, x1 = x0 + a - 1, z1 = z0 + b - 1;
          // Not on the building itself, and on the ring r away.
          if (x >= x0 && x <= x1 && z >= z0 && z <= z1) continue;
          const gap = Math.max(x0 - x, x - x1, z0 - z, z - z1);
          if (gap !== r) continue;
          let ok = true, lo = Infinity, hi = -Infinity;
          for (let cz = z0; cz <= z1 && ok; cz++)
            for (let cx = x0; cx <= x1 && ok; cx++) {
              if (!free(cx, cz)) ok = false;
              const h = height(cx, cz);
              lo = Math.min(lo, h);
              hi = Math.max(hi, h);
            }
          if (!ok || hi - lo > step) continue;
          if (o.fits && !o.fits({ x0, z0, x1, z1 })) continue;
          const s = r * 10 + Math.hypot(x0 + a / 2 - x, z0 + b / 2 - z);
          if (!best || s < best.s) best = { x0, z0, x1, z1, s };
        }
      }
      if (best) break;
    }
  }
  const b = best as { x0: number; z0: number; x1: number; z1: number } | null;
  return b ? { x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1 } : null;
}

/**
 * (Home 06a2) The squares of an Orchard's plot where its trees go: six, the fewest that make an orchard, in two
 * rows of three along the plot's longer side, two squares apart each way, from the plot's own corner. (The
 * almanac's recipe town plants twelve on seven columns, more than the plot's six columns hold: marked from the
 * recipe, the guide's squares strayed off the plot and the sixth tree planted did not make the Orchard.)
 */
export function plotTrees(p: { x0: number; z0: number; x1: number; z1: number }): { x: number; z: number }[] {
  const alongX = p.x1 - p.x0 >= p.z1 - p.z0;
  const out: { x: number; z: number }[] = [];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 3; i++) out.push(alongX ? { x: p.x0 + i * 2, z: p.z0 + row * 2 } : { x: p.x0 + row * 2, z: p.z0 + i * 2 });
  return out;
}

/**
 * (Home 06a2) Good ground for a plot's column: open grass, with nothing on it or touching it. `taken`: a
 * column something stands on (a building, a tree, a floor); `sand`: the strand; `keep`: things of the landing
 * that are not Blocks (the wreck, the fire), each with how many columns to keep clear of its middle.
 * `touching`: a column beside something taken will do (where the lit land is too small for better).
 */
export function goodGround(x: number, z: number, o: { taken(x: number, z: number): boolean; sand(x: number, z: number): boolean; keep: readonly { x: number; z: number; r: number }[] }, touching = false): boolean {
  if (o.sand(x, z) || o.taken(x, z)) return false;
  if (!touching) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (o.taken(x + dx, z + dz)) return false;
  for (const k of o.keep) if (Math.hypot(x + 0.5 - k.x, z + 0.5 - k.z) < k.r) return false;
  return true;
}

/**
 * (Home 06a4) Asked before an Orchard's plot is pencilled: would its six marked squares, planted, be an Orchard
 * by the rules (src/rules/urban/orchards.fact.ts)? All six on one level of grass with nothing on them, and no
 * tree right beside any of them (a tree with a neighbour one square off is no tree of a lattice, and five are
 * not an orchard). On seed 12 the plot lay across a step and the sixth tree planted found nothing.
 *
 * (Home 06a6) Two more things the rules hold, found by sweeping 300 worlds (landing.sweep.test.ts), where a
 * quarter of the plots were planted whole and never told:
 *   the seam     the orchards fact (src/rules/urban/orchards.fact.ts) steps from tree to tree by adding to the
 *                cell's key, which holds a column's place in bands of 64: trees either side of column 64
 *                (or 128) are no lattice to it. The six squares stay in one band each way.
 *   the ladder   the Orchard is proven by a ladder (src/guide/entries.ts, `U18.orchard`), and U18 leans one on
 *                a tree only by its roll (`hash(world seed, 'U18.orchard', 'tree', cell) % 4 === 0`): six trees
 *                with no ladder among them (one plot in six) are an orchard nobody is told of. `ladder`: that
 *                roll for a tree at that column and level (absent: not asked).
 */
export function orchardWouldBe(
  p: { x0: number; z0: number; x1: number; z1: number },
  o: { height(x: number, z: number): number; grass(x: number, z: number): boolean; taken(x: number, z: number): boolean; tree(x: number, z: number, level: number): boolean; ladder?(x: number, z: number, level: number): boolean },
): boolean {
  const trees = plotTrees(p);
  const level = o.height(trees[0]!.x, trees[0]!.z);
  const band = (v: number): number => Math.floor(v / SEAM);
  for (const q of trees) {
    if (q.x > p.x1 || q.z > p.z1 || o.height(q.x, q.z) !== level || !o.grass(q.x, q.z) || o.taken(q.x, q.z)) return false;
    if (band(q.x) !== band(trees[0]!.x) || band(q.z) !== band(trees[0]!.z)) return false;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (o.tree(q.x + dx, q.z + dz, level)) return false;
  }
  return !o.ladder || trees.some((q) => o.ladder!(q.x, q.z, level));
}

/** (Home 06a6) Columns in one band of a cell's key (src/core/grid.ts `key`: x & 63, then x >> 6 apart). */
const SEAM = 64;

/** (Home 06a6) Would U18 lean a ladder on a tree in this cell (src/rules/urban/U18.orchard.rule.ts, its roll)? */
export function ladderRoll(seed: number, cell: number): boolean {
  return hash(seed, 'U18.orchard', 'tree', cell) % 4 === 0;
}

// (Home 06a4) What of the ground is behind the bar, as the screen stands: the guide's word (it knows the
// screen; the town does not). A plot is not pencilled where she could not see it for the bar.
const sights = new WeakMap<LifeStage, (x: number, y: number, z: number) => boolean>();

/** `hidden(x, y, z)`: that point of the world is under the bar on the screen now. Null: nothing is known of the screen. */
export function setPlotHidden(stage: LifeStage, hidden: ((x: number, y: number, z: number) => boolean) | null): void {
  if (hidden) sights.set(stage, hidden);
  else sights.delete(stage);
}

export function plotHiddenOf(stage: LifeStage): ((x: number, y: number, z: number) => boolean) | null {
  return sights.get(stage) ?? null;
}

/** How strongly the outline is drawn `age` seconds of play after it was made: in over a second, out over the last ten. */
export function pencilStrength(age: number): number {
  if (age < 0 || age >= PENCIL_FOR) return 0;
  return Math.min(1, age / 1, (PENCIL_FOR - age) / 10);
}

// ── where the interface reads it ────────────────────────────────────────

const shown = new WeakMap<LifeStage, () => (Pencil & { strength: number }) | null>();

export function setPencilSource(stage: LifeStage, at: (() => (Pencil & { strength: number }) | null) | null): void {
  if (at) shown.set(stage, at);
  else shown.delete(stage);
}

/** The outline on the ground now (with how strongly it is drawn), or null. */
export function pencilOn(stage: LifeStage): (Pencil & { strength: number }) | null {
  return shown.get(stage)?.() ?? null;
}

/** One piece of an entry's recipe: where (from the recipe's own corner), what, and whether it lies flat (a floor). */
export interface RecipePiece {
  x: number;
  y: number;
  z: number;
  kind: string;
  flat: boolean;
  /** A fence or wall along one side of its square (its east or its south), not a Block. */
  side?: 'E' | 'S';
}

const recipesDrawn = new Map<string, readonly RecipePiece[]>();

/**
 * An almanac entry's recipe as its pieces in the order they are set down (Home 05: the Empire's almanac
 * draws them), from the recipe's own corner and lowest level. Empty when the almanac has no such entry.
 */
export function recipePieces(entry: string): readonly RecipePiece[] {
  const had = recipesDrawn.get(entry);
  if (had) return had;
  const e = [...ENTRIES, ...EMPIRE_ENTRIES].find((x) => x.id === entry);
  let out: RecipePiece[] = [];
  if (e) {
    const was = SIZE_X;
    try {
      setMapSize(MAP_DEFAULT);
      const world = buildScenario(guideScenario(e)).world;
      const raw: (RecipePiece & { seq: number })[] = [];
      let n = 0;
      for (const [c, f] of world.floors) raw.push({ x: keyX(c), y: keyY(c), z: keyZ(c), kind: typeof f === 'string' ? f : String((f as { kind?: unknown }).kind ?? 'floor'), flat: true, seq: Number((f as { seq?: unknown }).seq ?? n++) });
      for (const [c, b] of world.blocks) raw.push({ x: keyX(c), y: keyY(c), z: keyZ(c), kind: String(b.kind), flat: false, seq: Number(b.seq) });
      // A fence or wall stands on a square's side (a Paddock is nothing but its fence).
      for (const [e, kind] of world.edges) {
        const { cell, side } = unedge(e);
        raw.push({ x: keyX(cell), y: keyY(cell), z: keyZ(cell), kind: String(kind), flat: false, side, seq: 1e9 + n++ });
      }
      raw.sort((a, b) => a.seq - b.seq);
      const x0 = Math.min(...raw.map((r) => r.x)), y0 = Math.min(...raw.map((r) => r.y)), z0 = Math.min(...raw.map((r) => r.z));
      out = raw.map((r) => ({ x: r.x - x0, y: r.y - y0, z: r.z - z0, kind: r.kind, flat: r.flat, ...(r.side ? { side: r.side } : {}) }));
    } catch {
      out = [];
    } finally {
      setMapSize(was);
    }
  }
  recipesDrawn.set(entry, out);
  return out;
}
