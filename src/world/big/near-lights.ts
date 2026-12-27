// The small lighthouses' own islands (World 22; Derek, 2026-12-26: "the individual small lighthouses kind of are
// neglected ... we need to make it like feel cohesive"). Owner: World.
//
// From landing 12 each of the near sea's lights stands on an island composed for it, a recipe of the kind Haverstock's
// are (./near-places.ts), laid where the drawn island it stood on was; the bare islands in view of one are composed too.
// The world past them is made as before: the same landmasses, the same finds, each where it was or on its new island.
// The recipes are handed over by src/life/lights/lighthouses/places. An Empire begun before landing 12 keeps its own.
//
// An island is laid only where it fits: clear of every other landmass, find, seaway and pier. Where none fits, the
// drawn one stays as it was.

import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import { hash } from '@/core/rand';
import { MAT, type Block } from '@/core/world';
import type { PlanLand, WorldPlan } from './empire-world';
import { distanceToLand } from './finds';
import { OPEN_SEA, STAND } from './lighthouses';
import { laidPoint, layNear, nearPlace, turnToward, type Laid, type LaidAt, type NearPlace } from './near-places';

/** A composed island where it was laid; `n`: the light it is for (none: a neighbour of one). */
export interface LightPlace extends LaidAt {
  n?: number;
}

/** A recipe with room for the old empire's ruin a drawn island held: the middle of a level place 4 columns across. */
export interface LightIsle extends NearPlace {
  site?: { x: number; z: number };
}

/** A way on its own map (radians, 0 south) as it looks on the big one. */
export const laidYaw = (at: LightPlace, yaw: number): number => yaw - (at.turn * Math.PI) / 2;

/** Which recipe each light of the chain stands on (the numbers no save has as a goal are ordinary lights, burning already). */
export const LIGHT_ISLES: Readonly<Record<number, string>> = { 1: 'light-headland', 3: 'light-fallen', 4: 'light-needle', 2: 'light-pair', 7: 'light-sandbank', 8: 'light-steps' };
/** Those that are goals: their towers are drawn by the lighthouses' own show, none is laid as a piece. */
const GOALS: readonly number[] = [1, 3, 4];
/** What the bare islands in view of a goal become, largest first. */
const NEIGHBOURS: readonly { kind: string; least: number }[] = [
  { kind: 'isle-cove', least: 170 },
  { kind: 'wood', least: 150 },
  { kind: 'isle-stones', least: 60 },
  { kind: 'isle-chapel', least: 60 },
  { kind: 'isle-pines', least: 0 },
  { kind: 'fisher', least: 0 },
];
/** Columns from a goal within which a bare island is in its view; water kept round an island: to other land, to a find or the seaway. */
const VIEW = 38, GAP = 3, CLEAR = 3;
/** A light's island that finds no room so is tried once more: this near to other land and further off. */
const TIGHT = { gap: 2, shift: 24 };
/** How far an island may be shifted to fit (columns). */
const SHIFT = 16;
/** No nearer a light is worth lying (columns): well within reach of it (FIND_REACH, 6). */
const NEAR_ENOUGH = 5.5;
/** The seaway's last columns before Firstlight that may be cut short. */
const ENDS = 14;

export interface ComposeInput {
  plan: WorldPlan;
  height: Uint8Array;
  material: Uint8Array;
  owner: Int32Array;
  blocks: Map<CellKey, Block>;
  floors: Map<CellKey, FloorKind>;
  edges: Map<number, EdgeKind>;
  nextSeq: number;
  /** Columns kept from the map's edge. */
  margin: number;
  /** The material of a river's water. */
  river: number;
}

/** Lays the lights' islands (see the header). Changes the terrain, the pieces and the plan it is given; returns the next piece's number. */
export function composeLights(o: ComposeInput): number {
  const { plan, height, material, owner, blocks } = o, size = plan.size;
  let seq = o.nextSeq;
  const lights = plan.lighthouses;
  const places: LightPlace[] = (plan.lightPlaces = []);
  const done = new Set<number>([plan.landing.land, plan.capital.land, ...(plan.towns ?? []).map((t) => t.landmass), ...(plan.nations ?? []).map((n) => n.landmass), ...plan.lands.filter((l) => l.theirs).map((l) => l.id)]);

  /** Lays `kind` in place of landmass `land`, its middle as near (tx, tz) as it fits, its front to (fx, fz). */
  const relay = (land: PlanLand, kind: string, tx: number, tz: number, fx: number, fz: number, n?: number, gap = GAP, shift = SHIFT): (LightPlace & { middle: { x: number; z: number } }) | null => {
    const p: LightIsle = nearPlace(kind);
    const finds = plan.finds.filter((f) => f.landmass === land.id || Math.hypot(f.x - tx, f.z - tz) < 40);
    const ruins = finds.filter((f) => f.landmass === land.id && f.kind === 'ruin' && f.cells?.length);
    if (ruins.length > (p.site ? 1 : 0)) return null;
    // What it must keep clear of: finds in the water, the way by sea, everything that stands on or over other land.
    const keep: { x: number; z: number; r: number }[] = [];
    for (const f of finds) if (!ruins.includes(f) && !(f.landmass === land.id && owner[f.x + f.z * size] === land.id)) keep.push({ x: f.x, z: f.z, r: CLEAR });
    // (The way by sea ends at Firstlight: its last stretch, by the old headland, is cut short once the new one lies there.)
    for (const w of plan.seaway) if (n !== 1 || Math.hypot(w.x - tx, w.z - tz) > ENDS) keep.push({ x: w.x, z: w.z, r: CLEAR });
    for (const t of plan.towns ?? []) keep.push({ x: t.x, z: t.z, r: 15 }, { x: t.berth.x, z: t.berth.z, r: 7 });
    for (const l of lights) if (l.n !== n) keep.push({ x: l.off.x, z: l.off.z, r: CLEAR + 1 });
    const other = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && owner[x + z * size]! >= 0 && owner[x + z * size] !== land.id && height[x + z * size]! > 0;
    const first = turnToward(fx, fz);
    for (let r = 0; r <= shift; r += 2) {
      for (const turn of [first, (first + 1) % 4, (first + 3) % 4, (first + 2) % 4]) {
        const flat = layNear(kind, turn);
        // The columns of land with water beside them: enough to ask what lies near it.
        const shore: [number, number][] = [];
        for (let z = 0; z < flat.w; z++) for (let x = 0; x < flat.w; x++) {
          if (!flat.height[x + z * flat.w]) continue;
          if (x === 0 || z === 0 || x === flat.w - 1 || z === flat.w - 1 || !flat.height[x - 1 + z * flat.w] || !flat.height[x + 1 + z * flat.w] || !flat.height[x + (z - 1) * flat.w] || !flat.height[x + (z + 1) * flat.w]) shore.push([x, z]);
        }
        for (let k = 0; k < (r ? 12 : 1); k++) {
          const a = (k / 12) * Math.PI * 2;
          const lx = Math.round(tx + r * Math.cos(a)) - flat.middle.x, lz = Math.round(tz + r * Math.sin(a)) - flat.middle.z;
          if (!shore.every(([x, z]) => fits(x + lx, z + lz))) continue;
          return lay(land, kind, turn, lx, lz, ruins[0]);
        }
      }
    }
    return null;

    function fits(x: number, z: number): boolean {
      if (x < o.margin || z < o.margin || x >= size - o.margin || z >= size - o.margin) return false;
      for (let dz = -gap; dz <= gap; dz++) for (let dx = -gap; dx <= gap; dx++) if (other(x + dx, z + dz)) return false;
      return keep.every((q) => Math.hypot(q.x - x, q.z - z) >= q.r);
    }
  };

  const lay = (land: PlanLand, kind: string, turn: number, lx: number, lz: number, ruin?: WorldPlan['finds'][number]): LightPlace & { middle: { x: number; z: number } } => {
    const laid: Laid = layNear(kind, turn, lx, lz), p: LightIsle = nearPlace(kind), at: LightPlace = { kind, turn, x: lx, z: lz }, [x0, z0, x1, z1] = land.box;
    // The drawn island goes, with its rivers and whatever stood on it (but its ruin, which is moved).
    const kept = new Map<CellKey, Block>();
    for (const c of ruin?.cells ?? []) if (blocks.has(c)) kept.set(c, blocks.get(c)!);
    const gone = new Set<number>();
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      const c = x + z * size;
      if (owner[c] !== land.id && !(material[c] === o.river && owner[c] === -1)) continue;
      gone.add(c);
      owner[c] = -1;
      height[c] = 0;
      material[c] = MAT.water;
    }
    for (const c of [...blocks.keys()]) if (gone.has(keyX(c) + keyZ(c) * size)) blocks.delete(c);
    let sx = 0, sz = 0, area = 0, bx0 = size, bz0 = size, bx1 = 0, bz1 = 0;
    for (let z = 0; z < laid.w; z++) for (let x = 0; x < laid.w; x++) {
      const h = laid.height[x + z * laid.w]!;
      if (!h) continue;
      const wx = x + lx, wz = z + lz, c = wx + wz * size;
      height[c] = h;
      material[c] = laid.material[x + z * laid.w]!;
      owner[c] = land.id;
      area++;
      [sx, sz] = [sx + wx, sz + wz];
      [bx0, bz0, bx1, bz1] = [Math.min(bx0, wx), Math.min(bz0, wz), Math.max(bx1, wx + 1), Math.max(bz1, wz + 1)];
    }
    for (const [c, b] of laid.blocks) if (!blocks.has(c)) blocks.set(c, { ...b, seq: seq++ });
    for (const [c, f] of laid.floors) o.floors.set(c, f);
    for (const [e, k] of laid.edges) o.edges.set(e, k);
    Object.assign(land, { x: Math.round(sx / area), z: Math.round(sz / area), box: [bx0, bz0, bx1, bz1], area });
    // Its ruin, where the recipe keeps a level place for it: the same stones, carried over.
    if (ruin && p.site) {
      const to = laidPoint(at, p.site.x, p.site.z);
      const cs = [...kept.keys()], cx = Math.min(...cs.map(keyX)) + 2, cz = Math.min(...cs.map(keyZ)) + 2, low = Math.min(...cs.map(keyY));
      const dx = Math.floor(to.x) - cx, dz = Math.floor(to.z) - cz, y = height[Math.floor(to.x) + Math.floor(to.z) * size]!;
      ruin.cells = [];
      for (const [c, b] of kept) {
        const moved = key(keyX(c) + dx, keyY(c) - low + y, keyZ(c) + dz);
        blocks.set(moved, b);
        ruin.cells.push(moved);
      }
      [ruin.x, ruin.z] = [ruin.x + dx, ruin.z + dz];
    }
    // What the plan says the island holds is on it still.
    for (const h of land.holds) {
      if (h.kind === 'ruins' && ruin) [h.x, h.z] = [ruin.x, ruin.z];
      else if (gone.has(h.x + h.z * size)) [h.x, h.z] = [land.x, land.z];
    }
    done.add(land.id);
    return { ...at, middle: { x: laid.middle.x + lx, z: laid.middle.z + lz } };
  };

  // ── the lights ──
  for (const l of lights) {
    const kind = LIGHT_ISLES[l.n], land = plan.lands[l.landmass];
    if (!kind || !land || done.has(land.id)) continue;
    const was = { x: l.x, z: l.z };
    const [fx, fz] = [l.off.x - l.x, l.off.z - l.z];
    const laid = relay(land, kind, l.x, l.z, fx, fz, l.n) ?? relay(land, kind, l.x, l.z, fx, fz, l.n, TIGHT.gap, TIGHT.shift);
    if (!laid) continue;
    const { middle, ...at } = laid;
    [l.x, l.z] = [middle.x, middle.z];
    places.push({ ...at, n: l.n });
    for (const f of plan.finds) if (f.id === l.id) [f.x, f.z] = [l.x, l.z];
    for (const h of land.holds) if (h.kind === 'dead-beacon' && Math.hypot(h.x - was.x, h.z - was.z) < 30) [h.x, h.z] = [l.x, l.z];
  }
  // ── the bare islands in view of a goal: none beside another of its own kind ──
  const goals = lights.filter((l) => GOALS.includes(l.n)), used: string[] = [];
  const near = (l: PlanLand): number => Math.min(...goals.map((g) => Math.hypot(g.x - l.x, g.z - l.z)));
  for (const land of plan.lands.filter((l) => !done.has(l.id) && near(l) < VIEW).sort((a, b) => near(a) - near(b))) {
    if (lights.some((l) => l.landmass === land.id)) continue;
    const g = goals.reduce((a, b) => (Math.hypot(b.x - land.x, b.z - land.z) < Math.hypot(a.x - land.x, a.z - land.z) ? b : a));
    const may = NEIGHBOURS.filter((q) => land.area >= q.least);
    const times = (k: string): number => used.filter((u) => u === k).length + (hash(plan.lands.length, 'isle', land.id, k) >>> 0) / 2 ** 33;
    for (const q of may.sort((a, b) => times(a.kind) - times(b.kind))) {
      const laid = relay(land, q.kind, land.x, land.z, g.off.x - land.x, g.off.z - land.z);
      if (!laid) continue;
      used.push(q.kind);
      places.push({ kind: laid.kind, turn: laid.turn, x: laid.x, z: laid.z });
      break;
    }
  }
  const cut = plan.seaway.findIndex((w) => {
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (places.length && height[w.x + dx + (w.z + dz) * size]! > 0 && lights.some((l) => l.n === 1 && Math.hypot(l.x - w.x, l.z - w.z) < 30)) return true;
    return false;
  });
  if (cut > 1) plan.seaway.length = cut;
  // ── where she lies off each light, now the land has changed ──
  const dl = distanceToLand(height, size, OPEN_SEA + 1);
  const far = STAND.off + 4;
  for (const l of lights) {
    const at = places.find((p) => p.n === l.n);
    if (!at) continue;
    // The nearest such water, but off its front if there is any there: the side its landing and its cottage are on.
    const [a, b] = [laidPoint(at, 0, 1), laidPoint(at, 0, 0)], front = { x: b.x - a.x, z: b.z - a.z };
    let best = Infinity;
    for (let dz = -far; dz <= far; dz++) for (let dx = -far; dx <= far; dx++) {
      const d = Math.hypot(dx, dz), c = l.x + dx + (l.z + dz) * size;
      if (d > far || height[c] || dl[c]! < OPEN_SEA) continue;
      const cost = Math.max(d, NEAR_ENOUGH) - (1.5 * (dx * front.x + dz * front.z)) / d;
      if (cost >= best) continue;
      best = cost;
      l.off = { x: l.x + dx, z: l.z + dz };
    }
  }
  return seq;
}
