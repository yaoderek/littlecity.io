// How a building comes down (Look 06): what its pieces are, how they lie, and that mending gives it back whole.

import { describe, expect, test } from 'vitest';
import { CELL_H, DIR4, keyX, keyY, keyZ, SEA_Y, setMapSize, type Dir4 } from '@/core/grid';
import type { PlacedKind } from '@/core/kinds';
import type { MeshData } from '@/gen/mesh';
import { allGenerators, allParts } from '@/gen/discover';
import { resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { packRuin } from '@/world/damage';
import { emptyWorld } from '@/world/world';
import { blastChunks } from './damage';
import { flightMatrix, restMatrix, type Chunk } from './debris';
import { fallSeconds, landsAt, restsAt } from './fall';
import { profileOf } from './field';
import { type Poly } from './poly';

const land = flatTerrain(3);
const SHAFTS: PlacedKind[] = ['tower', 'lighthouse', 'windmill'];

interface Fallen {
  chunks: Chunk[];
  floors: number;
  ruined: MeshData;
  whole: MeshData;
}

/** A building of `floors` blown up at storey `at` (all above it gone too), its fall toward `dir` (0: not said). */
function fell(kind: PlacedKind, floors: number, at: number, fall: number, opts: { sea?: boolean; color?: number; extra?: number } = {}): Fallen {
  const terrain = opts.sea ? { ...land, height: new Uint8Array(land.height.length) as typeof land.height } : land;
  const make = (ruined: boolean) => {
    const b = new TownBuilder(emptyWorld(3), terrain);
    b.stack(kind, 20, 20, { floors, w: 1, color: opts.color ?? 2 });
    const cells = [...b.world.blocks.keys()].sort((p, q) => keyY(p) - keyY(q));
    if (ruined) for (const [i, c] of cells.entries()) if (i >= at) b.edit({ type: 'setRuin', cell: c, ruin: packRuin({ stage: 3, cause: 'blast', fall }) + (opts.extra ?? 0) });
    const shape = resolveShape(b.world, terrain);
    return { shape, s: [...shape.structures.values()].find((x) => x.kind === kind)! };
  };
  const intact = make(false), broken = make(true);
  const whole = allGenerators().build(intact.s, intact.shape, allParts()).mesh;
  return { chunks: blastChunks(whole, broken.s, broken.shape), floors, whole, ruined: allGenerators().build(broken.s, broken.shape, allParts()).mesh };
}

/** Its extent along its own long and thin ways: [thickness, length], by its faces' normals. */
function sizes(polys: readonly Poly[]): { thin: number; long: number } {
  const pts = polys.flatMap((p) => p.v.map((v) => [v[0]!, v[1]!, v[2]!] as const));
  let thin = Infinity, long = 0;
  for (let i = 0; i < 60; i++) {
    const y = 1 - (i + 0.5) / 60, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const d = [Math.cos(a) * r, y, Math.sin(a) * r];
    let lo = Infinity, hi = -Infinity;
    for (const p of pts) {
      const s = p[0] * d[0]! + p[1] * d[1]! + p[2] * d[2]!;
      lo = Math.min(lo, s);
      hi = Math.max(hi, s);
    }
    thin = Math.min(thin, hi - lo);
    long = Math.max(long, hi - lo);
  }
  return { thin, long };
}

const lying = (ch: Chunk, m = restMatrix(ch)): [number, number, number][] => ch.polys.flatMap((p) => p.v.map((v): [number, number, number] => [
  m[0]! * v[0]! + m[4]! * v[1]! + m[8]! * v[2]! + m[12]!,
  m[1]! * v[0]! + m[5]! * v[1]! + m[9]! * v[2]! + m[13]!,
  m[2]! * v[0]! + m[6]! * v[1]! + m[10]! * v[2]! + m[14]!,
]));

const CASES = SHAFTS.flatMap((kind) => [[2, 0], [4, 0], [4, 3], [9, 1], [9, 7]].filter(([f]) => kind !== 'windmill' || f! < 5).map(([floors, at]) => ({ kind, floors: floors!, at: at! })));

/** Every piece lies on the ground, on the stub and heap at the foot, or on another piece; none is in the ground. */
function supported(chunks: readonly Chunk[], foot: number, what: string): void {
  const down = chunks.filter((ch) => !ch.gone).map((ch) => ({ ch, pts: lying(ch) }));
  for (const { ch, pts } of down) {
    const low = Math.min(...pts.map((p) => p[1]));
    expect(low, what).toBeGreaterThan(foot - 0.2);
    if (low < foot + 0.12) continue;
    // The heap at the foot is under it, or another piece is, a finger's breadth away.
    const heap = pts.some((p) => Math.hypot(p[0] - 20.5, p[2] - 20.5) < 0.62 && p[1] < foot + 0.75);
    const on = down.some((o) => o.ch !== ch && o.pts.some((q) => q[1] > low - 0.25 && pts.some((p) => Math.hypot(p[0] - q[0], p[2] - q[2]) < 0.35 && p[1] > q[1] - 0.2)));
    expect(heap || on, `${what}: a piece at ${(low - foot).toFixed(2)} over the ground`).toBe(true);
  }
}

describe('a tower brought down', () => {
  test('breaks into blocks of masonry: no piece is a splinter', () => {
    for (const c of CASES) for (const color of [2, 4]) {
      const { chunks } = fell(c.kind, c.floors, c.at, 2, { color });
      expect(chunks.length, JSON.stringify(c)).toBeGreaterThan(5);
      for (const ch of chunks) {
        const { thin, long } = sizes(ch.polys);
        expect(thin / long, `${JSON.stringify(c)} ${long.toFixed(2)} long`).toBeGreaterThan(0.12);
        expect(long, JSON.stringify(c)).toBeLessThan(1.9);
      }
    }
  });

  test('every piece comes to rest on something, and none is in the ground', () => {
    for (const c of CASES) {
      const { chunks } = fell(c.kind, c.floors, c.at, 2);
      expect(chunks.filter((ch) => !ch.gone).length).toBeGreaterThan(4);
      supported(chunks, CELL_H, JSON.stringify(c));
    }
  });

  test('its pieces fly from where they stood to where they lie, and lie still by the time the rubble is drawn', () => {
    for (const c of CASES) {
      const { chunks } = fell(c.kind, c.floors, c.at, 3);
      const till = fallSeconds(true, (c.floors - c.at) * CELL_H, c.at * CELL_H);
      for (const ch of chunks) {
        const s = flightMatrix(ch, 0), e = flightMatrix(ch, till);
        expect(Math.hypot(s[12]!, s[13]!, s[14]!), 'starts as it stood').toBeLessThan(0.05);
        expect(ch.path!.sunk ? restsAt(ch.path!) : landsAt(ch.path!), JSON.stringify(c)).toBeLessThan(till + (ch.path!.sunk ? 0.3 : 0));
        expect(restsAt(ch.path!), JSON.stringify(c)).toBeLessThanOrEqual(till);
        if (!ch.gone) restMatrix(ch).forEach((v, i) => expect(e[i]!).toBeCloseTo(v, 4));
      }
    }
  });

  test('it lies the way it fell', () => {
    for (let dir = 0; dir < 4; dir++) {
      const { chunks } = fell('tower', 5, 0, dir + 1);
      const [dx, dz] = DIR4[dir as Dir4]!;
      const far = chunks.filter((ch) => !ch.gone).map((ch) => (ch.to[0] - 20.5) * dx + (ch.to[2] - 20.5) * dz);
      expect(Math.max(...far)).toBeGreaterThan(2);
      expect(Math.min(...far)).toBeGreaterThan(-1.3);
    }
  });

  test('in the sea it goes over into the water, and nothing is left hanging over it', () => {
    const { chunks } = fell('tower', 6, 1, 2, { sea: true });
    expect(chunks.filter((ch) => ch.gone === 'sunk').length).toBeGreaterThan(chunks.length / 2);
    for (const ch of chunks) if (!ch.gone) expect(Math.hypot(ch.to[0] - 20.5, ch.to[2] - 20.5)).toBeLessThan(1);
    expect(Math.max(...chunks.map((ch) => (ch.path!.p1[0] - 20.5) * DIR4[1]![0] + (ch.path!.p1[2] - 20.5) * DIR4[1]![1]))).toBeGreaterThan(2);
    expect(SEA_Y).toBeGreaterThan(0);
  });

  test('a ruin of an old save (no way said) breaks and lies too', () => {
    for (const kind of SHAFTS) expect(fell(kind, 4, 0, 0).chunks.length).toBeGreaterThan(6);
  });
});

test('on the Empire’s big map a building’s columns are told apart (told as one, rubble on land went under as if in water)', () => {
  setMapSize(640);
  try {
    const b = new TownBuilder(emptyWorld(3), { ...land, height: new Uint8Array(640 * 640).fill(1), material: new Uint8Array(640 * 640).fill(2) } as typeof land);
    b.stack('tower', 314, 311, { floors: 2, color: 2 });
    const shape = resolveShape(b.world, b.terrain);
    const profile = profileOf([...shape.structures.values()][0]!, shape);
    const seen = new Set<number>();
    for (let x = 306; x < 322; x++) for (let z = 304; z < 318; z++) seen.add(profile.colKey(x, z));
    expect(seen.size).toBe(16 * 14);
  } finally {
    setMapSize(48);
  }
});

test('a house’s pieces lie on the ground or on each other', () => {
  for (const floors of [1, 2, 4]) {
    supported(fell('house', floors, 0, 0).chunks, CELL_H, `house of ${floors}`);
  }
});

describe('a castle keep hit high up', () => {
  const town = (ruined: boolean) => {
    const b = new TownBuilder(emptyWorld(3), land);
    b.fill('marble', 20, 20, 22, 22, { floors: 4 });
    if (ruined) for (const c of [...b.world.blocks.keys()]) {
      const near = Math.abs(keyX(c) - 21) + Math.abs(keyZ(c) - 22);
      if (near < 2 && keyY(c) >= 5 - (near === 0 ? 1 : 0)) b.edit({ type: 'setRuin', cell: c, ruin: packRuin({ stage: near === 0 ? 3 : 2, cause: 'blast' }) });
    }
    const shape = resolveShape(b.world, land);
    return { shape, s: [...shape.structures.values()].find((x) => x.kind === 'marble')! };
  };
  const intact = town(false), hit = town(true);
  const whole = allGenerators().build(intact.s, intact.shape, allParts()).mesh;
  const all = blastChunks(whole, hit.s, hit.shape), chunks = all.filter((c) => !c.gone);
  const foot = 3 * CELL_H, inside = (x: number, z: number): boolean => x > 20 && x < 23 && z > 20 && z < 23;

  test('its pieces are blocks, on the floor of the breach or at the foot of the wall, none hung over the edge', () => {
    expect(chunks.length, `${chunks.length} of ${all.length} lie`).toBeGreaterThanOrEqual(Math.max(5, all.length * 0.7));
    expect(chunks.some((c) => !inside(c.to[0], c.to[2]))).toBe(true);
    for (const ch of chunks) {
      const pts = lying(ch);
      const { thin, long } = sizes(ch.polys);
      expect(thin / long, `${ch.key}`).toBeGreaterThan(0.08);
      const low = Math.min(...pts.map((p) => p[1]));
      if (inside(ch.to[0], ch.to[2])) for (const p of pts) expect(inside(p[0] - Math.sign(p[0] - 21.5) * 0.25, p[2] - Math.sign(p[2] - 21.5) * 0.25), `${ch.key} hangs out`).toBe(true);
      else expect(low, `${ch.key} at the foot`).toBeLessThan(foot + 1);
    }
  });
});
