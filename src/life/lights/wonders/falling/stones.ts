// A mass of buildings broken into the pieces it falls in (Fighting 38). Owner: World. Pure.
//
// The buildings as the town draws them, sorted face by face into lumps a few columns across; a lump shows a pale broken
// inside where it is open. Drawn in their places they are the mass again, to the last window.

import { rand } from '@/core/rand';
import { above, CELL_H, type CellKey } from '@/core/grid';
import { AIRBORNE } from '@/gen/airborne';
import { allGenerators, allParts } from '@/gen/discover';
import { keepReady } from '@/gen/damage/damage';
import { cellBehind } from '@/gen/damage/whose';
import { PATTERN, type MeshData } from '@/gen/mesh';
import type { ShapePlan, Structure, StructureId } from '@/resolve/plan';
import { rgb } from '@/style/damage';
import type { Stone } from '../../lighthouses/fall/cut';

/** Lumps at most; a lump's least size (columns, world units high). */
const MOST = 150, LUMP = { wide: 5, high: 4 } as const;
/** Corners sorted between two rests. */
const PART = 9000;

const made = new WeakMap<Structure, MeshData>();
/** A building's drawing, kept while its town is (made ready while the missile flies: `./wonder-falls.show.ts`). */
export function* drawingOf(shape: ShapePlan, id: StructureId): Generator<void, MeshData | null> {
  const s = shape.structures.get(id);
  if (!s) return null;
  let m = made.get(s);
  if (!m) {
    // (Platform 38) In its kind's own steps: an arch of a few hundred cells was a frame of 70 ms.
    const steps = allGenerators().steps(s, shape, allParts());
    let r = steps.next();
    for (; !r.done; r = steps.next()) yield;
    const out = r.value;
    made.set(s, (m = out.mesh));
    if (!s.cells.some((c) => shape.world.blocks.get(c)?.ruin)) keepReady(s, shape, out);
  }
  return m;
}

export interface Mass {
  /** Its stones. */
  stones: number[];
  ids: readonly StructureId[];
  cells: ReadonlySet<CellKey>;
  /** What of it is drawn and not built (the Colossus's body), in the world's own place. */
  drawn?: readonly (() => MeshData)[];
  /** Its lumps so many times as great (what is drawn is wider than its blocks). */
  grow?: number;
  /** The colour it is broken open in (else a pale stone). */
  inside?: string;
}

/** `from`: the world point the stones' places are told from. Fills `masses` with which stones are whose. */
export function* lumpsOf(shape: ShapePlan, masses: readonly Mass[], from: readonly [number, number, number], seed: number): Generator<void, Stone[]> {
  const out: Stone[] = [];
  const all = masses.reduce((n, m) => n + m.cells.size, 0);
  // (A great mass in greater lumps: as many as there may be.)
  const grow = Math.max(1, (all / 22 / MOST) ** (1 / 3)) * Math.max(1, ...masses.map((m) => m.grow ?? 1)), wide = LUMP.wide * grow, high = LUMP.high * grow;
  for (const [mi, m] of masses.entries()) {
    const inside = rgb(m.inside ?? '#b9a68f');
    const lumps = new Map<number, { mesh: MeshData; corner: number }[]>();
    let n = 0;
    // (The floors laid on its decks go with it.)
    const decks = new Set<CellKey>(), floors = new Set<StructureId>();
    for (const c of m.cells) {
      const f = shape.floorAt.get(above(c));
      if (f === undefined || shape.world.blocks.has(above(c))) continue;
      floors.add(f);
      decks.add(above(c));
    }
    const sort = function* (mesh: MeshData, mine: ((i: number) => boolean) | null): Generator<void, void> {
      const p = mesh.position;
      for (let i = 0; i < p.length; i += 9) {
        const x = (p[i]! + p[i + 3]! + p[i + 6]!) / 3, y = (p[i + 1]! + p[i + 4]! + p[i + 7]!) / 3, z = (p[i + 2]! + p[i + 5]! + p[i + 8]!) / 3;
        // (Only what is of this mass: the rest of the building stands.)
        if (mine && !mine(i)) continue;
        const row = Math.floor(y / high), gx = Math.floor((x + (row % 2) * wide * 0.5) / wide), gz = Math.floor((z + (row % 2) * wide * 0.5) / wide);
        const k = row * 1048576 + gx * 1024 + gz, l = lumps.get(k), t = { mesh, corner: i / 3 };
        if (l) l.push(t);
        else lumps.set(k, [t]);
        if ((n += 3) > PART) {
          n = 0;
          yield;
        }
      }
    };
    for (const part of m.drawn ?? []) {
      yield* sort(part(), null);
      yield;
    }
    for (const id of [...m.ids, ...floors]) {
      const of = floors.has(id) ? decks : m.cells, cells = new Set(shape.structures.get(id)?.cells), all = [...cells].every((c) => of.has(c)), has = (c: CellKey): boolean => cells.has(c);
      const mesh = yield* drawingOf(shape, id);
      if (!mesh) continue;
      yield;
      yield* sort(mesh, all ? null : (i) => of.has(cellBehind(mesh, i, has)));
    }
    for (const faces of lumps.values()) {
      const c = faces.length * 3, v = c * 2;
      const mesh: MeshData = { position: new Float32Array(v * 3), normal: new Float32Array(v * 3), color: new Uint8Array(v * 3), pattern: new Uint8Array(v), inkId: new Uint16Array(v), edge: new Float32Array(v), sway: new Float32Array(v) };
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      let o = 0;
      for (const f of faces) for (let q = 0; q < 3; q++, o++) {
        const i = f.corner + q, w = f.mesh, b = c + o - q + (2 - q);
        for (let d = 0; d < 3; d++) {
          const a = w.position[i * 3 + d]!;
          lo[d] = Math.min(lo[d]!, a);
          hi[d] = Math.max(hi[d]!, a);
          mesh.position[o * 3 + d] = mesh.position[b * 3 + d] = a;
          mesh.normal[o * 3 + d] = w.normal[i * 3 + d]!;
          mesh.normal[b * 3 + d] = -w.normal[i * 3 + d]!;
          mesh.color[o * 3 + d] = w.color[i * 3 + d]!;
          mesh.color[b * 3 + d] = inside[d]!;
        }
        mesh.pattern[o] = w.pattern[i]! | AIRBORNE;
        mesh.pattern[b] = PATTERN.none | AIRBORNE;
        mesh.inkId[o] = mesh.inkId[b] = w.inkId[i]!;
        mesh.edge[o] = mesh.edge[b] = w.edge[i]!;
      }
      const mid = [0, 1, 2].map((d) => (lo[d]! + hi[d]!) / 2) as [number, number, number], size = [0, 1, 2].map((d) => hi[d]! - lo[d]!);
      for (let i = 0; i < mesh.position.length; i++) mesh.position[i] = mesh.position[i]! - mid[i % 3]!;
      const a = rand(seed, out.length, 'out') * 6.28;
      m.stones.push(out.length);
      out.push({ stage: mi, from: [mid[0] - from[0], mid[1] - from[1], mid[2] - from[2]], half: Math.max(...size) / 2, thin: Math.max(CELL_H * 0.5, size[1]! * 0.8), out: [Math.cos(a) * 0.3, 0.954, Math.sin(a) * 0.3], mesh });
      if ((n += v) > PART) {
        n = 0;
        yield;
      }
    }
  }
  return out;
}
