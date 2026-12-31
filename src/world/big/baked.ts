// (Platform 44) The world every new Empire opens in (src/app/lights.ts THE_WORLD, LANDING), made once as the beta is built
// (tools/bake-world.main.ts) and fetched with the page: it is the same for all, and took a first visit two workers' and a second
// or more of its own time, five on a slow laptop. `packWorld` writes it down, `unpackWorld` gives back the very world
// `generateEmpireWorldSoon` makes (./baked.test.ts), its map open. A file that is not whole, or of another world, is null:
// the page then makes it itself, as before.
//
// The file: a mark, the length of its words (JSON: the plan, and what the numbers after it are), the words, the numbers.

import { setMapSize, type CellKey } from '@/core/grid';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import type { Block } from '@/core/world';
import type { EmpireWorld, WorldPlan } from './empire-world';
import type { PortLaid } from './ports';

const MARK = 0x3157434c, RUNS = 0x3152434c;

type Cells = readonly (readonly [CellKey, Block])[];
type Row = [kind: Block['kind'], color: number, rot: Block['rot'], more: Omit<Block, 'kind' | 'color' | 'rot' | 'seq'>];

interface Words {
  seed: number;
  landing: number;
  size: number;
  world: { version: 1; terrainGen?: 1 | 2; nextSeq: number };
  terrainSeed: number;
  plan: WorldPlan;
  /** What a piece can be, but its number. */
  looks: Row[];
  floors: FloorKind[];
  edges: EdgeKind[];
  ports: (Pick<PortLaid, 'id' | 'version' | 'box'> & { shelf: boolean; roofs: [CellKey, number][] })[] | null;
  /** How long each run of numbers is (bytes), in the order they are read. */
  runs: number[];
}

/** Each number as what it is beyond the one before it. */
const steps = (list: readonly number[], usual = 0): Int32Array => Int32Array.from(list, (v, i) => v - (i ? list[i - 1]! : 0) - usual);
const unstep = (d: Int32Array, usual = 0): Int32Array => {
  let v = 0;
  for (let i = 0; i < d.length; i++) d[i] = v += d[i]! + usual;
  return d;
};

/** A map of shades written as what each is beyond the guess its neighbours give (as a picture file does): half the size, squeezed. */
const guess = (a: Uint8Array, i: number, n: number): number => {
  const x = i % n, l = x ? a[i - 1]! : 0, u = i >= n ? a[i - n]! : 0, c = x && i >= n ? a[i - n - 1]! : 0;
  return c >= Math.max(l, u) ? Math.min(l, u) : c <= Math.min(l, u) ? Math.max(l, u) : l + u - c;
};
const shaded = (a: Uint8Array, n: number): Uint8Array => a.map((v, i) => v - guess(a, i, n));
const unshade = (a: Uint8Array, n: number): Uint8Array => {
  let c = 0, l = 0;
  for (let i = 0; i < a.length; i++) {
    if (i % n === 0) c = l = 0;
    const u = i >= n ? a[i - n]! : 0;
    a[i] = a[i]! + (c >= l && c >= u ? (l < u ? l : u) : c <= l && c <= u ? (l > u ? l : u) : l + u - c);
    l = a[i]!;
    c = u;
  }
  return a;
};

export function packWorld(g: EmpireWorld, landing: number): Uint8Array<ArrayBuffer> {
  const runs: Uint8Array[] = [];
  const put = (a: Uint8Array | Int32Array): void => void runs.push(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
  const n = g.plan.size, looks: Row[] = [], known = new Map<string, number>();
  const cells = (list: Cells): void => {
    put(steps(list.map(([c]) => c)));
    put(steps(list.map(([, b]) => b.seq), 1));
    const of = list.map(([, { kind, color, rot, seq: _, ...more }]) => {
      const row: Row = [kind, color, rot, more], k = JSON.stringify(row);
      if (!known.has(k)) known.set(k, looks.push(row) - 1);
      return known.get(k)!;
    });
    put(Uint8Array.from([...of.map((i) => i & 255), ...of.map((i) => i >> 8)]));
  };
  const floors: FloorKind[] = [], edges: EdgeKind[] = [];
  const kinds = <K>(list: readonly (readonly [number, K])[], names: K[]): void => {
    put(steps(list.map(([c]) => c)));
    put(Uint8Array.from(list, ([, k]) => (names.includes(k) ? names.indexOf(k) : names.push(k) - 1)));
  };
  cells([...g.world.blocks]);
  kinds([...g.world.floors], floors);
  kinds([...g.world.edges], edges);
  put(g.terrain.height);
  put(g.terrain.material);
  put(g.terrain.shelf ? shaded(g.terrain.shelf, n) : new Uint8Array(0));
  for (const w of g.plan.wonders) put(steps(w.cells ?? []));
  for (const p of g.ports ?? []) {
    put(p.height);
    put(p.material);
    put(p.shelf ?? new Uint8Array(0));
    cells(p.blocks);
    cells(p.gone);
    kinds(p.floors, floors);
    kinds(p.edges, edges);
  }
  const words: Words = {
    seed: g.world.seed, landing, size: n,
    world: { version: 1, ...(g.world.terrainGen ? { terrainGen: g.world.terrainGen } : {}), nextSeq: g.world.nextSeq },
    terrainSeed: g.terrain.seed,
    plan: { ...g.plan, wonders: g.plan.wonders.map((w) => (w.cells ? { ...w, cells: [] } : w)) },
    looks, floors, edges,
    ports: g.ports?.map((p) => ({ id: p.id, version: p.version, box: p.box, shelf: !!p.shelf, roofs: [...p.roofs] })) ?? null,
    runs: runs.map((r) => r.length),
  };
  const said = new TextEncoder().encode(JSON.stringify(words)), pad = (k: number): number => (k + 3) & ~3;
  const out = new Uint8Array(8 + pad(said.length) + runs.reduce((s, r) => s + pad(r.length), 0));
  new Uint32Array(out.buffer, 0, 2).set([MARK, said.length]);
  out.set(said, 8);
  let at = 8 + pad(said.length);
  for (const r of runs) {
    out.set(r, at);
    at += pad(r.length);
  }
  return out;
}

/** The world written down in `file`, if it is `seed`'s with this landing: its own arrays, the map open at its size. Null: not that, or not whole. */
export function unpackWorld(file: ArrayBuffer, seed: number, landing: number): EmpireWorld | null {
  if (file.byteLength < 8) return null;
  const [mark, long] = new Uint32Array(file, 0, 2);
  if (mark !== MARK || file.byteLength < 8 + long!) return null;
  const w = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 8, long))) as Words, pad = (k: number): number => (k + 3) & ~3;
  let at = 8 + pad(long!), run = 0;
  if (w.seed !== seed || w.landing !== landing || file.byteLength !== at + w.runs.reduce((s, r) => s + pad(r), 0)) return null;
  const next = (): [number, number] => {
    const from = at, n = w.runs[run++]!;
    at += pad(n);
    return [from, n];
  };
  const bytes = (): Uint8Array => new Uint8Array(file, ...next()).slice();
  const ints = (): Int32Array => {
    const [from, n] = next();
    return new Int32Array(file, from, n / 4).slice();
  };
  const cells = (): [CellKey, Block][] => {
    const c = unstep(ints()), seq = unstep(ints(), 1), look = bytes(), n = c.length, out = new Array<[CellKey, Block]>(n);
    for (let i = 0; i < n; i++) {
      const [kind, color, rot, more] = w.looks[look[i]! | (look[n + i]! << 8)]!;
      const b: Block = { kind, color, rot, seq: seq[i]! };
      if (more.style !== undefined) b.style = more.style;
      if (more.front !== undefined) b.front = more.front;
      if (more.ruin !== undefined) b.ruin = more.ruin;
      out[i] = [c[i]!, b];
    }
    return out;
  };
  const kinds = <K>(names: readonly K[]): [number, K][] => {
    const c = unstep(ints()), k = bytes();
    return Array.from(c, (v, i) => [v, names[k[i]!]!]);
  };
  const blocks = new Map(cells()), floors = new Map(kinds(w.floors)), edges = new Map(kinds(w.edges));
  const height = bytes(), material = bytes(), shelf = unshade(bytes(), w.size);
  for (const q of w.plan.wonders) {
    const c = unstep(ints());
    if (q.cells) q.cells = Array.from(c);
  }
  const ports = w.ports?.map((p): PortLaid => {
    const ground = bytes(), of = bytes(), shallows = bytes();
    return { id: p.id, version: p.version, box: p.box, height: ground, material: of, ...(p.shelf ? { shelf: shallows } : {}), blocks: cells(), gone: cells(), floors: kinds(w.floors), edges: kinds(w.edges), roofs: new Map(p.roofs) };
  });
  setMapSize(w.size);
  return {
    ...(ports ? { ports } : {}),
    world: { ...w.world, seed: w.seed, blocks, floors, edges },
    terrain: { seed: w.terrainSeed, height, material, ...(shelf.length ? { shelf } : {}) },
    plan: w.plan,
  };
}

/** Several runs of bytes as one file, and back (null: not such a file, or not whole). */
export function packRuns(runs: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  const pad = (k: number): number => (k + 3) & ~3, head = 4 * (runs.length + 2);
  const out = new Uint8Array(head + runs.reduce((s, r) => s + pad(r.length), 0));
  new Uint32Array(out.buffer, 0, runs.length + 2).set([RUNS, runs.length, ...runs.map((r) => r.length)]);
  let at = head;
  for (const r of runs) {
    out.set(r, at);
    at += pad(r.length);
  }
  return out;
}
export function unpackRuns(file: ArrayBuffer): ArrayBuffer[] | null {
  if (file.byteLength < 8) return null;
  const [mark, n] = new Uint32Array(file, 0, 2), pad = (k: number): number => (k + 3) & ~3;
  if (mark !== RUNS || n! > 64 || file.byteLength < 4 * (n! + 2)) return null;
  const long = new Uint32Array(file, 8, n);
  let at = 4 * (n! + 2);
  if (file.byteLength !== at + long.reduce((s, k) => s + pad(k), 0)) return null;
  return Array.from(long, (k) => {
    const run = file.slice(at, at + k);
    at += pad(k);
    return run;
  });
}
