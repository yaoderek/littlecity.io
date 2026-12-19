// Light and mist (lights design section 6): which columns a light reaches, the clear and seen masks,
// kept up to date as lights come and go.

import { FULL } from '../../tests/helpers/tier';
import { describe, expect, test } from 'vitest';
import { edgeKey, key, type CellKey } from '@/core/grid';
import { isFloorKind, type Kind, type StructureKind } from '@/core/kinds';
import type { Role } from '@/core/vocab';
import type { Block, Edit, World } from '@/core/world';
import { resolveShape } from '@/resolve';
import type { ShapePlan, Structure } from '@/resolve/plan';
import { terrainOf } from '@/terrain/terrain';
import { packRuin } from '@/world/damage';
import { applyEdit, emptyWorld, groundAt } from '@/world/world';
import { BOAT_SIGHT, BRIDGE_REACH, FIRE_REACH, LIGHTHOUSE_REACH, lightsOf, maskOf, mayBuild, MIST_REFUSAL, seeFrom, seeNear, SMALL_REACH, TETHER, type Light } from './light';

const great = (id: string, x: number, z: number, reach = LIGHTHOUSE_REACH): Light => ({ id, x, z, great: true, reach });
const small = (id: string, x: number, z: number): Light => ({ id, x, z, great: false, reach: SMALL_REACH });
const blank = (size: number): Uint8Array => new Uint8Array(size * size);

describe('the clear mask', () => {
  test('a great light clears every column within its reach, and nothing past it', () => {
    const m = maskOf(128, [great('g', 40, 40)], blank(128));
    expect(m.clear(40, 40)).toBe(true);
    expect(m.clear(40 + 22, 40)).toBe(true);
    expect(m.clear(40 + 23, 40)).toBe(false);
    // Euclidean: (15, 15) is 21.2 away, (16, 16) is 22.6 away.
    expect(m.clear(55, 55)).toBe(true);
    expect(m.clear(56, 56)).toBe(false);
  });

  test('a small light reaches 5 columns', () => {
    const m = maskOf(128, [great('g', 10, 10), small('h', 40, 10)], blank(128));
    expect(m.clear(45, 10)).toBe(true);
    expect(m.clear(46, 10)).toBe(false);
    expect(m.clear(43, 14)).toBe(true); // 5 away
    expect(m.clear(44, 14)).toBe(false); // 5.66 away
  });

  test('a small light needs a great light within 45', () => {
    const near = maskOf(200, [great('g', 10, 10), small('h', 10 + 45, 10)], blank(200));
    expect(near.clear(55, 10)).toBe(true);
    const far = maskOf(200, [great('g', 10, 10), small('h', 10 + 46, 10)], blank(200));
    expect(far.clear(56, 10)).toBe(false);
    const none = maskOf(200, [small('h', 50, 50)], blank(200));
    expect(none.clear(50, 50)).toBe(false);
    // Euclidean: (32, 32) away is 45.25 columns.
    expect(maskOf(200, [great('g', 10, 10), small('h', 42, 42)], blank(200)).clear(42, 42)).toBe(false);
    expect(maskOf(200, [great('g', 10, 10), small('h', 41, 41)], blank(200)).clear(41, 41)).toBe(true);
  });

  test('a chain of huts cannot creep past 45 + 5 from the last great light', () => {
    const huts: Light[] = [];
    for (let x = 14; x < 190; x += 4) huts.push(small(`h${x}`, x, 20));
    const m = maskOf(200, [great('g', 10, 20), ...huts], blank(200));
    let furthest = 0;
    for (let x = 0; x < 200; x++) if (m.clear(x, 20)) furthest = x;
    expect(furthest).toBe(10 + TETHER + SMALL_REACH - 1); // the last hut stands at 54 (58 is 48 away), its light ends at 59
    expect(furthest).toBeLessThanOrEqual(10 + 45 + 5);
    for (let x = 61; x < 200; x++) expect(m.clear(x, 20)).toBe(false);
  });

  test("two great lights' domains join: a hut between them lit by either", () => {
    const m = maskOf(256, [great('a', 20, 20), great('b', 100, 20), small('h', 60, 20)], blank(256));
    // 40 from each: lit. Without either one, still lit by the other.
    expect(m.clear(60, 20)).toBe(true);
    expect(maskOf(256, [great('b', 100, 20), small('h', 60, 20)], blank(256)).clear(60, 20)).toBe(true);
    expect(maskOf(256, [great('a', 20, 20), small('h', 60, 20)], blank(256)).clear(60, 20)).toBe(true);
    // Huts tethered to different great lights meet in the middle.
    const row = maskOf(256, [great('a', 20, 20), great('b', 110, 20), small('h1', 62, 20), small('h2', 70, 20)], blank(256));
    for (let x = 57; x <= 75; x++) expect(row.clear(x, 20)).toBe(true);
  });

  test('a light at a footprint middle (half columns) measures from the middle', () => {
    const m = maskOf(64, [great('g', 10.5, 10.5, 2)], blank(64));
    expect(m.clear(10, 10) && m.clear(11, 11) && m.clear(9, 11) && m.clear(12, 10)).toBe(true);
    expect(m.clear(8, 10)).toBe(false); // 2.55 away
  });

  test('outside the map nothing is clear or seen, and nothing throws', () => {
    const m = maskOf(32, [great('g', 1, 1, 10)], blank(32));
    expect(m.clear(-1, 0)).toBe(false);
    expect(m.seen(40, 0)).toBe(false);
    expect(m.clear(0, 0)).toBe(true);
  });

  test('bytes: row-major, 0 unknown, 1 seen, 2 clear', () => {
    const m = maskOf(64, [great('g', 20, 30, 3)], blank(64));
    expect(m.bytes.length).toBe(64 * 64);
    expect(m.bytes[20 + 30 * 64]).toBe(2);
    expect(m.bytes[24 + 30 * 64]).toBe(1); // within 8 of clear land: seen
    expect(m.bytes[20 + 42 * 64]).toBe(0); // 12 from the light, 9 from clear land
    for (let z = 0; z < 64; z++) for (let x = 0; x < 64; x++) {
      const b = m.bytes[x + z * 64];
      expect(b).toBe(m.clear(x, z) ? 2 : m.seen(x, z) ? 1 : 0);
    }
  });

  test('version changes only when an answer changes', () => {
    const m = maskOf(64, [great('g', 20, 20, 6)], blank(64));
    const v0 = m.version;
    expect(m.setLights([great('g', 20, 20, 6)])).toBe(false);
    expect(m.version).toBe(v0);
    // A hut wholly inside the lit land changes no answer.
    expect(m.setLights([great('g', 20, 20, 6), small('h', 20, 20)])).toBe(false);
    expect(m.version).toBe(v0);
    expect(m.setLights([great('g', 20, 20, 6), small('h', 24, 20)])).toBe(true);
    expect(m.version).not.toBe(v0);
  });
});

// ─────────────────────────────────────────────── the lights of a town ──

/** A shape plan with only what lightsOf reads: structures, their roles, and the world's blocks. */
function fakeShape(parts: { id: number; kind: StructureKind; cols: [number, number][]; role?: Role; ruin?: number }[]): { world: World; shape: ShapePlan } {
  const blocks = new Map<CellKey, Block>();
  const structures = new Map<number, Structure>();
  const structureAt = new Map<CellKey, number>();
  const roles = new Map<number, { role: Role; rule: string }>();
  for (const p of parts) {
    const cells = p.cols.map(([x, z]) => key(x, 1, z));
    structures.set(p.id, { id: p.id, kind: p.kind, color: 0, seed: 0, cells, edges: [], hash: 0 });
    for (const c of cells) {
      structureAt.set(c, p.id);
      if (!isFloorKind(p.kind)) blocks.set(c, { kind: p.kind as Kind, color: 0, rot: 0, seq: p.id, ...(p.ruin ? { ruin: p.ruin } : {}) });
    }
    if (p.role) roles.set(p.id, { role: p.role, rule: 'test' });
  }
  const world: World = { version: 1, seed: 1, nextSeq: 99, blocks, floors: new Map(), edges: new Map() };
  return { world, shape: { world, structures, structureAt, roles } as unknown as ShapePlan };
}

describe('the lights of a town', () => {
  const fire = great('fire', 5, 5, FIRE_REACH);

  test('one small light per building people live or work in, at its footprint middle', () => {
    const { world, shape } = fakeShape([
      { id: 1, kind: 'house', cols: [[10, 10], [11, 10], [10, 11], [11, 11]] },
      { id: 2, kind: 'tower', cols: [[20, 20], [20, 20]] },
      { id: 3, kind: 'windmill', cols: [[30, 4]] },
      { id: 4, kind: 'marble', cols: [[12, 30], [13, 30], [14, 30]], role: 'temple' },
    ]);
    const ls = lightsOf(world, shape, [fire]);
    expect(ls).toContainEqual(fire);
    expect(ls.filter((l) => !l.great).map((l) => [l.id, l.x, l.z, l.reach]).sort()).toEqual(
      [
        ['s:1', 10.5, 10.5, SMALL_REACH],
        ['s:2', 20, 20, SMALL_REACH],
        ['s:3', 30, 4, SMALL_REACH],
        ['s:4', 13, 30, SMALL_REACH],
      ].sort(),
    );
  });

  test('fences and bridges are not lights', () => {
    const not: StructureKind[] = ['fence', 'wall', 'path', 'plaza', 'garden', 'field', 'dock', 'stairs', 'arch', 'pillar', 'tree', 'stall', 'fountain', 'cannon', 'flag'];
    const { world, shape } = fakeShape(not.map((kind, i) => ({ id: i + 1, kind, cols: [[10 + i, 10]] })));
    expect(lightsOf(world, shape, [])).toEqual([]);
    // Nor is marble laid as steps, a quay wall, a plinth or a terrace: nobody lives or works in those.
    const marble = fakeShape(
      (['grand-steps', 'quay-wall', 'plinth', 'terrace'] as Role[]).map((role, i) => ({ id: i + 1, kind: 'marble' as const, cols: [[10 + i, 10]] as [number, number][], role })),
    );
    expect(lightsOf(marble.world, marble.shape, [])).toEqual([]);
  });

  test('Stage 5a: a bridge square (an Arch over water, or Path or Plaza laid over it) is a small light of reach 3; over land it is nothing', () => {
    const { world, shape } = fakeShape([
      { id: 1, kind: 'arch', cols: [[20, 10]] },
      { id: 2, kind: 'arch', cols: [[21, 10]] },
      { id: 3, kind: 'arch', cols: [[30, 10]] },
    ]);
    // The sea west of x = 25; land from there.
    const height = new Uint8Array(48 * 48);
    for (let z = 0; z < 48; z++) for (let x = 25; x < 48; x++) height[x + z * 48] = 1;
    const floors = new Map([[key(22, 1, 10), 'path' as const]]);
    const w = { ...world, floors };
    const s = { ...shape, world: w, terrain: { seed: 1, height, material: new Uint8Array(48 * 48) } } as unknown as ShapePlan;
    const lights = lightsOf(w, s, []);
    expect(lights.map((l) => [l.id, l.x, l.z, l.great, l.reach])).toEqual([
      ['br:20,10', 20, 10, false, BRIDGE_REACH],
      ['br:21,10', 21, 10, false, BRIDGE_REACH],
      ['br:22,10', 22, 10, false, BRIDGE_REACH],
    ]);
    // Tethered as a house is: lit near a great light, dark far from every one.
    const near = maskOf(48, [great('fire', 20, 30, 10), ...lights], new Uint8Array(48 * 48));
    expect(near.clear(20, 13)).toBe(true);
    expect(near.clear(20, 14)).toBe(false);
    const far = maskOf(48, lights, new Uint8Array(48 * 48));
    expect(far.clear(20, 10)).toBe(false);
  });

  test('a placed Lighthouse is a great light, reach 22', () => {
    const { world, shape } = fakeShape([{ id: 7, kind: 'lighthouse', cols: [[40, 40], [40, 40]] }]);
    expect(lightsOf(world, shape, [])).toEqual([{ id: 'lh:7', x: 40, z: 40, great: true, reach: LIGHTHOUSE_REACH }]);
  });

  test('a ruin (half-destroyed or worse) gives no light; a scorched one still does', () => {
    const { world, shape } = fakeShape([
      { id: 1, kind: 'house', cols: [[10, 10]], ruin: packRuin({ stage: 2 }) },
      { id: 2, kind: 'house', cols: [[20, 10]], ruin: packRuin({ stage: 3, cause: 'blast' }) },
      { id: 3, kind: 'house', cols: [[30, 10]], ruin: packRuin({ stage: 1 }) },
    ]);
    expect(lightsOf(world, shape, []).map((l) => l.id)).toEqual(['s:3']);
  });

  test('a burnt Lighthouse sleeps: it lights nothing but stays where it is', () => {
    const { world, shape } = fakeShape([{ id: 7, kind: 'lighthouse', cols: [[40, 40]], ruin: packRuin({ stage: 3 }) }]);
    expect(lightsOf(world, shape, [])).toEqual([{ id: 'lh:7', x: 40, z: 40, great: true, reach: LIGHTHOUSE_REACH, asleep: true }]);
  });

  test("in the real resolver: a house and a lighthouse are lights, a fence and a path are not", () => {
    const w0 = emptyWorld(3);
    const t = terrainOf(w0);
    const land: [number, number][] = [];
    for (let z = 4; z < 44; z += 2) for (let x = 4; x < 44; x += 2) if (groundAt(t, x, z) > 0) land.push([x, z]);
    expect(land.length).toBeGreaterThan(8);
    const at = (i: number): CellKey => key(land[i]![0], groundAt(t, land[i]![0], land[i]![1]), land[i]![1]);
    let w = applyEdit(w0, t, { type: 'placeBlock', cell: at(0), kind: 'house', color: 0, from: null });
    w = applyEdit(w, t, { type: 'placeBlock', cell: at(3), kind: 'lighthouse', color: 0, from: null });
    w = applyEdit(w, t, { type: 'placeBlock', cell: at(6), kind: 'fence', color: 0, from: null });
    w = applyEdit(w, t, { type: 'placeFloor', cell: at(8), floor: 'path' });
    const shape = resolveShape(w, t);
    const ls = lightsOf(w, shape, []);
    expect(ls.map((l) => [l.great, l.x, l.z])).toEqual([
      [false, land[0]![0], land[0]![1]],
      [true, land[3]![0], land[3]![1]],
    ]);
  });
});

// ─────────────────────────────────────────────────────────────── seeing ──

/** A deterministic sequence in [0, 1). */
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

/** A big world's lights: a few great lights and huts scattered within 45 of them (some beyond). */
function townLights(size: number, n: number, seed: number): Light[] {
  const r = lcg(seed);
  const greats: Light[] = [];
  for (let i = 0; i < 8; i++) greats.push(great(`g${i}`, Math.floor(20 + r() * (size - 40)), Math.floor(20 + r() * (size - 40))));
  const out: Light[] = [...greats];
  for (let i = 0; i < n; i++) {
    const g = greats[i % greats.length]!;
    const a = r() * Math.PI * 2;
    const d = r() * 50;
    const x = Math.round(Math.min(size - 1, Math.max(0, g.x + Math.cos(a) * d)));
    const z = Math.round(Math.min(size - 1, Math.max(0, g.z + Math.sin(a) * d)));
    out.push(r() < 0.3 ? { ...small(`h${i}`, x + 0.5, z), x: x + 0.5 } : small(`h${i}`, x, z));
  }
  return out;
}

/** What the rules say, column by column, the slow way. */
function bruteBytes(size: number, lights: readonly Light[], seenBefore: Uint8Array): Uint8Array {
  const awake = lights.filter((l) => l.great && !l.asleep);
  const on = lights.filter((l) => (l.great ? !l.asleep : awake.some((g) => (g.x - l.x) ** 2 + (g.z - l.z) ** 2 <= TETHER * TETHER)));
  const clear = new Uint8Array(size * size);
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (on.some((l) => (l.x - x) ** 2 + (l.z - z) ** 2 <= l.reach * l.reach)) clear[x + z * size] = 1;
  const out = new Uint8Array(size * size);
  for (let z = 0; z < size; z++)
    for (let x = 0; x < size; x++) {
      const i = x + z * size;
      if (clear[i]) out[i] = 2;
      else {
        let near = seenBefore[i] !== 0;
        for (let dz = -8; dz <= 8 && !near; dz++)
          for (let dx = -8; dx <= 8 && !near; dx++) {
            const xx = x + dx;
            const zz = z + dz;
            if (xx >= 0 && zz >= 0 && xx < size && zz < size && clear[xx + zz * size] && dx * dx + dz * dz <= 64) near = true;
          }
        out[i] = near ? 1 : 0;
      }
    }
  return out;
}

describe('seeing', () => {
  test('the boat sees 14 columns round it, and clears nothing; seeing twice changes nothing', () => {
    const seen = blank(64);
    expect(seeFrom(seen, 64, 30, 30, BOAT_SIGHT)).toBeGreaterThan(600);
    expect(seen[30 + 44 * 64]).toBe(1);
    expect(seen[30 + 45 * 64]).toBe(0);
    expect(seeFrom(seen, 64, 30, 30, BOAT_SIGHT)).toBe(0);

    const m = maskOf(64, [], blank(64));
    const v = m.version;
    expect(m.look(30, 30)).toBe(true);
    expect(m.version).not.toBe(v);
    expect(m.seen(30, 44) && !m.clear(30, 30)).toBe(true);
    expect(m.bytes[30 + 30 * 64]).toBe(1);
    const v2 = m.version;
    expect(m.look(30, 30)).toBe(false);
    expect(m.version).toBe(v2);
  });

  test('everything within 8 of clear land is seen, and only that (with what was seen before)', () => {
    const before = blank(96);
    seeFrom(before, 96, 80, 80, 6);
    const lights = townLights(96, 30, 4);
    const m = maskOf(96, lights, before.slice());
    expect([...m.bytes]).toEqual([...bruteBytes(96, lights, before)]);
    // seeNear on its own agrees.
    const seen = before.slice();
    seeNear(seen, m);
    for (let i = 0; i < seen.length; i++) expect(seen[i] !== 0).toBe(m.bytes[i] !== 0);
    expect(seeNear(seen, m)).toBe(0);
  });

  test('kept up to date light by light, the mask is what a recompute gives', () => {
    const size = 128;
    const all = townLights(size, 120, 9);
    const r = lcg(2);
    const m = maskOf(size, [], blank(size));
    let now: Light[] = [];
    for (let step = 0; step < 200; step++) {
      const l = all[Math.floor(r() * all.length)]!;
      now = now.some((x) => x.id === l.id) ? now.filter((x) => x.id !== l.id) : [...now, l];
      m.setLights(now);
    }
    // Seen never goes back, so compare against a recompute that keeps what was seen.
    const seen = new Uint8Array(size * size);
    for (let i = 0; i < seen.length; i++) seen[i] = m.bytes[i] ? 1 : 0;
    expect([...m.bytes]).toEqual([...maskOf(size, now, seen).bytes]);
    const brute = bruteBytes(size, now, blank(size));
    for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) expect(m.clear(x, z)).toBe(brute[x + z * size] === 2);
  });

  // A wall-clock budget: the full run only (docs/swarm/test-diet.md); the gate's shared runners miss it by a fraction.
  test.runIf(FULL)('cheap: a full 256 mask with 400 lights under 4 ms; one edit after it under 0.5 ms', () => {
    const lights = townLights(256, 400, 1);
    const best = (fn: () => void, n: number): number => {
      let b = Infinity;
      for (let i = 0; i < n; i++) {
        const t0 = performance.now();
        fn();
        b = Math.min(b, performance.now() - t0);
      }
      return b;
    };
    const full = best(() => maskOf(256, lights, blank(256)), 15);
    const m = maskOf(256, lights, blank(256));
    const hut = small('new', lights[3]!.x + 3, lights[3]!.z + 2);
    const withHut = [...lights, hut];
    let flip = false;
    const edit = best(() => {
      flip = !flip;
      m.setLights(flip ? withHut : lights);
    }, 40);
    console.log(`light mask, 256 map, 400 lights: full ${full.toFixed(2)} ms, one edit ${edit.toFixed(3)} ms`);
    expect(full).toBeLessThan(4);
    expect(edit).toBeLessThan(0.5);
  });
});

// ─────────────────────────────────────────────────────────── a lost light ──

describe('a lost light (Review Focus 2)', () => {
  const town = (lighthouseRuin?: number) =>
    fakeShape([
      { id: 1, kind: 'lighthouse', cols: [[60, 20]], ...(lighthouseRuin ? { ruin: lighthouseRuin } : {}) },
      { id: 2, kind: 'house', cols: [[90, 20], [91, 20]] }, // 30.5 from the lighthouse, 80.5 from the fire
      { id: 3, kind: 'house', cols: [[30, 20]] }, // 20 from the fire: lit either way
    ]);
  const fire = great('fire', 10, 20, FIRE_REACH);

  test('a lost light sleeps its land and wakes it whole', () => {
    const size = 128;
    const lit = town();
    const m = maskOf(size, lightsOf(lit.world, lit.shape, [fire]), blank(size));
    const whole = m.bytes.slice();
    expect(m.clear(60, 20) && m.clear(95, 20) && m.clear(30, 20)).toBe(true);

    // Burnt: its land and the house it tethered go under mist; the fire's land does not.
    const burnt = town(packRuin({ stage: 3 }));
    const v = m.version;
    expect(m.setLights(lightsOf(burnt.world, burnt.shape, [fire]))).toBe(true);
    expect(m.version).not.toBe(v);
    expect(m.clear(60, 20) || m.clear(95, 20) || m.clear(90, 20)).toBe(false);
    expect(m.clear(30, 20) && m.clear(10, 20)).toBe(true);
    // Seen never goes back: what was clear shows through the mist.
    for (let i = 0; i < whole.length; i++) expect(m.bytes[i] === 0).toBe(whole[i] === 0);
    expect(m.bytes[60 + 20 * size]).toBe(1);
    // The burnt lighthouse can be mended through the mist; nothing round it can be built.
    expect(m.mendable(60, 20)).toBe(true);
    expect(m.mendable(61, 20)).toBe(false);

    // Mended: exactly the same land, clear again.
    expect(m.setLights(lightsOf(lit.world, lit.shape, [fire]))).toBe(true);
    expect([...m.bytes]).toEqual([...whole]);
    expect(m.mendable(60, 20)).toBe(false);
  });

  test('removing a great light un-clears only what it alone lit; another great light keeps its huts', () => {
    const size = 128;
    const lights = [great('a', 20, 20), great('b', 70, 20), small('h', 45, 20), small('far', 100, 20)];
    const m = maskOf(size, lights, blank(size));
    expect(m.clear(45, 20) && m.clear(100, 20)).toBe(true);
    m.setLights(lights.filter((l) => l.id !== 'b'));
    expect(m.clear(45, 20)).toBe(true); // 25 from a
    expect(m.clear(70, 20) || m.clear(100, 20)).toBe(false);
    m.setLights(lights);
    expect([...m.bytes]).toEqual([...maskOf(size, lights, blank(size)).bytes]);
  });

  test('losing a great light in a 400-light world is still cheap', () => {
    const lights = townLights(256, 400, 1);
    const m = maskOf(256, lights, blank(256));
    const without = lights.filter((l) => l.id !== 'g0');
    let b = Infinity;
    for (let i = 0; i < 20; i++) {
      const t0 = performance.now();
      m.setLights(i % 2 ? lights : without);
      b = Math.min(b, performance.now() - t0);
    }
    console.log(`light mask, 256 map, 400 lights: a great light lost or relit ${b.toFixed(3)} ms`);
    expect(b).toBeLessThan(2);
  });
});

// ─────────────────────────────────────────────────────── the gate on edits ──

describe('only clear land can be built on', () => {
  // A 48 map, as the grid is in the tests: clear round (10, 10) to 6 columns.
  const m = maskOf(48, [great('g', 10, 10, 6)], blank(48));
  const lit = key(12, 2, 10);
  const dark = key(30, 2, 30);
  const refused = { ok: false, reason: MIST_REFUSAL };

  test('the refusal is the one line', () => {
    expect(MIST_REFUSAL).toBe('The mist is too thick to build here: build nearer first, every house lights the land around it.');
  });

  test('placing, erasing and every tool: yes on clear land, the refusal over mist', () => {
    const on = (cell: CellKey): Edit[] => [
      { type: 'placeBlock', cell, kind: 'house', color: 0, from: null },
      { type: 'placeFloor', cell, floor: 'path' },
      { type: 'eraseBlock', cell },
      { type: 'eraseFloor', cell },
      { type: 'setKind', cell, kind: 'tower' },
      { type: 'setRot', cell, rot: 1 },
      { type: 'paint', cell, color: 3 },
      { type: 'repair', cell },
    ];
    for (const e of on(lit)) expect(mayBuild(m, e)).toEqual({ ok: true });
    for (const e of on(dark)) expect(mayBuild(m, e)).toEqual(refused);
  });

  test('an edge piece needs both its columns clear', () => {
    expect(mayBuild(m, { type: 'placeEdge', edge: edgeKey(12, 2, 10, 'E'), kind: 'fence' })).toEqual({ ok: true });
    // (16, 10) is clear (6 away), (17, 10) is not.
    expect(mayBuild(m, { type: 'placeEdge', edge: edgeKey(16, 2, 10, 'E'), kind: 'fence' })).toEqual(refused);
    expect(mayBuild(m, { type: 'eraseEdge', edge: edgeKey(16, 2, 10, 'E') })).toEqual(refused);
  });

  test('shaping the land: every column it raises or lowers', () => {
    expect(mayBuild(m, { type: 'land', up: [10 + 10 * 48, 11 + 10 * 48], down: [] })).toEqual({ ok: true });
    expect(mayBuild(m, { type: 'land', up: [10 + 10 * 48], down: [30 + 30 * 48] })).toEqual(refused);
  });

  test("the town's own damage is not the player's: it goes on in the mist", () => {
    expect(mayBuild(m, { type: 'setRuin', cell: dark, ruin: packRuin({ stage: 2 }) })).toEqual({ ok: true });
  });

  test('a burnt Lighthouse can be mended through the mist, and nothing else there', () => {
    const f = maskOf(48, [great('g', 10, 10, 6), { ...great('lh', 30, 30), asleep: true }], blank(48));
    expect(mayBuild(f, { type: 'repair', cell: key(30, 3, 30) })).toEqual({ ok: true });
    expect(mayBuild(f, { type: 'placeBlock', cell: key(30, 5, 30), kind: 'house', color: 0, from: null })).toEqual(refused);
    expect(mayBuild(f, { type: 'repair', cell: key(31, 3, 30) })).toEqual(refused);
  });
});
