// Where each find's things stand (pure; src/life/lights/finds/finds.system.ts draws them). Owner: Finds.
//
//   wreckLay    the wreck on her reef: lying by the find's water column, her bow run up toward the nearest
//               land, heeled; the reef under her; where her gulls perch
//   ruinLay     the old empire's buildings round a ruin find (real blocks of the world, damaged), where ivy
//               hangs on their walls, moss lies, a fallen column, a carved stone, a lone arch or a
//               temple's steps stand on free ground between them, and crows sit on their broken tops
//   beaconLay   the beacon's foot on its headland, its door turned inland, the keeper's fire beside it
//   timberTrees the trees of the good timber's stand (the jobs pay more for felling these)
//
// From the shape alone (the terrain and the world's blocks), so a find is laid out the same each time.

import { hyp } from '@/core/hyp';
import { CELL_H, columnIndex, inColumnBounds, key, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { rand } from '@/core/rand';
import { partBox, shapeParts, structuresOf } from '@/resolve/parts';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { damagedCells } from '@/resolve/ruins';
import type { Find } from './finds';

export interface Spot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

const heightAt = (shape: ShapePlan, x: number, z: number): number => (inColumnBounds(x, z) ? (shape.terrain.height[columnIndex(x, z)] ?? 0) : 0);

/** The nearest land column to (x, z) within r, or null. */
function nearestLand(shape: ShapePlan, x: number, z: number, r: number): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null, bd = Infinity;
  for (let dz = -r; dz <= r; dz++) {
    for (let dx = -r; dx <= r; dx++) {
      if (heightAt(shape, x + dx, z + dz) <= 0) continue;
      const d = hyp(dx, dz);
      if (d < bd) [bd, best] = [d, { x: x + dx, z: z + dz }];
    }
  }
  return best;
}

export interface WreckLay {
  /** The hull: its middle on the water, heading (bow) toward the land, heeled. */
  hull: Spot & { pitch: number; roll: number };
  reef: Spot;
  /** Where gulls perch on her (world points). */
  perches: Spot[];
  /** Where the crates are handed down into the rowing boat (on the water beside her). */
  side: { x: number; z: number };
}

export function wreckLay(shape: ShapePlan, f: Find, seed: number): WreckLay {
  const cx = f.x + 0.5, cz = f.z + 0.5;
  const land = nearestLand(shape, f.x, f.z, 6);
  const yaw = land ? Math.atan2(land.x + 0.5 - cx, land.z + 0.5 - cz) : rand(seed, 'wreck', f.id) * Math.PI * 2;
  const roll = 0.32 + rand(seed, 'roll', f.id) * 0.12;
  // The middle of her kept off the shore: half a column back from the find, away from the land.
  const back = land ? 0.4 : 0;
  const hx = cx - Math.sin(yaw) * back, hz = cz - Math.cos(yaw) * back;
  const s = Math.sin(yaw), c = Math.cos(yaw);
  // Perches along her rail and on the mast stump, in her own frame (x across, z along), turned to the world.
  const own = (x: number, y: number, z: number, turn: number): Spot => ({ x: hx + c * x + s * z, y: SEA_Y + y, z: hz - s * x + c * z, yaw: yaw + turn });
  return {
    hull: { x: hx, y: SEA_Y - 0.06, z: hz, yaw, pitch: -0.08, roll },
    reef: { x: hx + s * 0.3, y: SEA_Y, z: hz + c * 0.3, yaw: yaw + 0.4 },
    perches: [own(-0.45, 0.52, 0.65, 1.2), own(-0.26, 0.45, -0.4, -0.6), own(0, 1.85, 0.85, 2.2)],
    // The seaward side (the side away from the land).
    side: ((): { x: number; z: number } => {
      const a = { x: hx + c * -1.6, z: hz - s * -1.6 }, b = { x: hx + c * 1.6, z: hz - s * 1.6 };
      const wet = (p: { x: number; z: number }): boolean => heightAt(shape, Math.floor(p.x), Math.floor(p.z)) <= 0;
      if (wet(a) !== wet(b)) return wet(a) ? a : b;
      return land && hyp(a.x - land.x, a.z - land.z) < hyp(b.x - land.x, b.z - land.z) ? b : a;
    })(),
  };
}

/** A ruin find's buildings: every structure with damaged blocks within this many columns of it. */
export const RUIN_NEAR = 6;

export interface RuinLay {
  /** The old empire's buildings (structures of damaged blocks) near the find, and their cells. */
  buildings: { sid: StructureId; cells: readonly CellKey[]; top: { x: number; y: number; z: number } }[];
  ivy: Spot[];
  moss: Spot[];
  /** The props of the old empire standing on free ground: a fallen column, a carved stone, an arch or steps. */
  props: (Spot & { kind: 'column' | 'carved' | 'arch' | 'steps' })[];
  crows: Spot[];
  /** Where the mend bubble stands: at the foot of the biggest building (its middle, a little over the ground), or at the find. */
  bubble: { x: number; y: number; z: number };
}

/** Free ground at a column: land, flat with its four neighbours, nothing standing in its first cell. */
function freeGround(shape: ShapePlan, x: number, z: number): boolean {
  const h = heightAt(shape, x, z);
  if (h <= 0) return false;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (heightAt(shape, x + dx, z + dz) !== h) return false;
  return !shape.kinds.has(key(x, h, z)) && !shape.world.blocks.has(key(x, h, z));
}

export function ruinLay(shape: ShapePlan, f: Find, seed: number, hut: boolean): RuinLay {
  const near = (c: CellKey): boolean => hyp(keyX(c) - f.x, keyZ(c) - f.z) <= RUIN_NEAR;
  const bySid = new Map<StructureId, CellKey[]>();
  for (const cell of damagedCells(shape.world)) {
    if (!near(cell)) continue;
    const sid = shape.structureAt.get(cell);
    if (sid === undefined) continue;
    let l = bySid.get(sid);
    if (!l) bySid.set(sid, (l = []));
    l.push(cell);
  }
  const buildings = [...bySid].sort((a, b) => b[1].length - a[1].length || a[0] - b[0]).map(([sid, cells]) => {
    const all = shape.structures.get(sid)?.cells ?? cells;
    let top = all[0]!;
    for (const c of all) if (keyY(c) > keyY(top)) top = c;
    return { sid, cells: all, top: { x: keyX(top) + 0.5, y: (keyY(top) + 1) * CELL_H, z: keyZ(top) + 0.5 } };
  });
  const taken = new Set<string>();
  for (const b of buildings) for (const c of b.cells) taken.add(`${keyX(c)},${keyZ(c)}`);

  // Ivy: on the outer faces of the buildings' lower cells, a few per building, seeded.
  const ivy: Spot[] = [];
  for (const b of buildings) {
    const faces: Spot[] = [];
    for (const c of b.cells) {
      const x = keyX(c), y = keyY(c), z = keyZ(c);
      for (const [dx, dz, yaw] of [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]] as const) {
        const n = key(x + dx, y, z + dz);
        if (shape.world.blocks.has(n) || heightAt(shape, x + dx, z + dz) > y) continue;
        faces.push({ x: x + 0.5 + dx * 0.5, y: y * CELL_H + 0.05, z: z + 0.5 + dz * 0.5, yaw });
      }
    }
    faces.sort((p, q) => rand(seed, 'ivy', p.x, p.z, p.y) - rand(seed, 'ivy', q.x, q.z, q.y));
    ivy.push(...faces.slice(0, hut ? 2 : 3));
  }

  // Free ground round the find, nearest first (then seeded), for the props and the moss.
  const free: { x: number; z: number; d: number }[] = [];
  for (let dz = -RUIN_NEAR; dz <= RUIN_NEAR; dz++) {
    for (let dx = -RUIN_NEAR; dx <= RUIN_NEAR; dx++) {
      const x = f.x + dx, z = f.z + dz, d = hyp(dx, dz);
      if (d > RUIN_NEAR || taken.has(`${x},${z}`) || !freeGround(shape, x, z)) continue;
      free.push({ x, z, d: d + rand(seed, 'free', x, z) * 1.5 });
    }
  }
  free.sort((a, b) => a.d - b.d);
  const placed: { x: number; z: number; r: number }[] = [];
  const room = (x: number, z: number, r: number): boolean =>
    placed.every((p) => hyp(p.x - x, p.z - z) >= p.r + r) && buildings.every((b) => b.cells.every((c) => hyp(keyX(c) + 0.5 - x, keyZ(c) + 0.5 - z) >= r + 0.6));
  const kinds: RuinLay['props'][number]['kind'][] = hut ? ['carved'] : ['steps', 'column', 'carved', 'arch'];
  // A bigger ruin has either the arch or the steps as its great piece, never both crowded in.
  if (!hut && rand(seed, 'great', f.id) < 0.5) kinds.reverse();
  const props: RuinLay['props'] = [];
  const size = { steps: 1.4, arch: 1.1, column: 1.1, carved: 0.5 } as const;
  for (const kind of kinds) {
    if (props.some((p) => p.kind === 'arch' || p.kind === 'steps') && (kind === 'arch' || kind === 'steps')) continue;
    const at = free.find((g) => room(g.x + 0.5, g.z + 0.5, size[kind]));
    if (!at) continue;
    const x = at.x + 0.5, z = at.z + 0.5;
    placed.push({ x, z, r: size[kind] });
    // Turned to face the find's middle (steps rising toward it), a little out of true.
    const yaw = Math.atan2(f.x + 0.5 - x, f.z + 0.5 - z) + (rand(seed, 'turn', kind, f.id) - 0.5) * 0.4;
    props.push({ kind, x, y: heightAt(shape, at.x, at.z) * CELL_H, z, yaw });
  }
  const moss: Spot[] = [];
  for (const g of free) {
    if (moss.length >= (hut ? 2 : 5)) break;
    if (!room(g.x + 0.5, g.z + 0.5, 0.3)) continue;
    moss.push({ x: g.x + 0.5, y: heightAt(shape, g.x, g.z) * CELL_H, z: g.z + 0.5, yaw: rand(seed, 'moss', g.x, g.z) * 6.28 });
    placed.push({ x: g.x + 0.5, z: g.z + 0.5, r: 0.4 });
  }
  // Crows on the broken tops, and one on the arch.
  const crows: Spot[] = buildings.slice(0, hut ? 1 : 2).map((b, i) => ({ ...b.top, yaw: rand(seed, 'crow', i, f.id) * 6.28 }));
  const arch = props.find((p) => p.kind === 'arch');
  if (arch) crows.push({ x: arch.x - Math.cos(arch.yaw) * 0.6, y: arch.y + 1.22, z: arch.z + Math.sin(arch.yaw) * 0.6, yaw: arch.yaw + 1.4 });
  const big = buildings[0];
  const ground = heightAt(shape, f.x, f.z) * CELL_H;
  const foot = (b: (typeof buildings)[number]): { x: number; y: number; z: number } => {
    let x = 0, z = 0, y = Infinity;
    for (const c of b.cells) {
      x += keyX(c) + 0.5;
      z += keyZ(c) + 0.5;
      y = Math.min(y, keyY(c) * CELL_H);
    }
    return { x: x / b.cells.length, y: y + 0.55, z: z / b.cells.length };
  };
  const bubble = big ? foot(big) : { x: f.x + 0.5, y: ground + 0.55, z: f.z + 0.5 };
  return { buildings, ivy, moss, props, crows, bubble };
}

export interface BeaconLay {
  foot: Spot;
  /** The keeper's fire, on free ground beside the tower, or null. */
  fire: { x: number; y: number; z: number } | null;
}

export function beaconLay(shape: ShapePlan, f: Pick<Find, 'x' | 'z'>): BeaconLay {
  const h = Math.max(1, heightAt(shape, f.x, f.z));
  // The door turned toward the land's middle: the way with the most land within 6.
  let best = 0, bestYaw = 0;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    let n = 0;
    for (let r = 1; r <= 6; r++) if (heightAt(shape, Math.round(f.x + Math.sin(a) * r), Math.round(f.z + Math.cos(a) * r)) > 0) n++;
    if (n > best) [best, bestYaw] = [n, a];
  }
  let fire: BeaconLay['fire'] = null;
  for (const d of [1.6, -1.6]) {
    const a = bestYaw + d * 0.6;
    const x = f.x + 0.5 + Math.sin(a) * 1.6, z = f.z + 0.5 + Math.cos(a) * 1.6;
    const cx = Math.floor(x), cz = Math.floor(z);
    if (heightAt(shape, cx, cz) > 0 && !shape.world.blocks.has(key(cx, heightAt(shape, cx, cz), cz))) {
      fire = { x, y: heightAt(shape, cx, cz) * CELL_H, z };
      break;
    }
  }
  return { foot: { x: f.x + 0.5, y: h * CELL_H, z: f.z + 0.5, yaw: bestYaw }, fire };
}

/** The good timber's stand: the trees within this many columns of the find. */
export const TIMBER_NEAR = 2.6;

/** The cells of the trees of the good timber's stand still standing. */
export function timberTrees(shape: ShapePlan, f: Find): CellKey[] {
  const out: CellKey[] = [];
  // (Platform 33: in the districts by the find, not every tree of the world for each find after every edit.)
  for (const part of shapeParts(shape)) {
    const [x0, z0, x1, z1] = partBox(part);
    if (f.x < x0 - TIMBER_NEAR || f.x > x1 + TIMBER_NEAR || f.z < z0 - TIMBER_NEAR || f.z > z1 + TIMBER_NEAR) continue;
    for (const s of structuresOf(part, 'tree')) {
      const c = s.cells[0]!;
      if (hyp(keyX(c) - f.x, keyZ(c) - f.z) <= TIMBER_NEAR) out.push(c);
    }
  }
  return out.sort((a, b) => a - b);
}
