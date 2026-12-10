// Light and mist (lights design section 6): which columns a light reaches, the clear and seen masks,
// kept up to date as lights come and go.

import { describe, expect, test } from 'vitest';
import { key, type CellKey } from '@/core/grid';
import { isFloorKind, type Kind, type StructureKind } from '@/core/kinds';
import type { Role } from '@/core/vocab';
import type { Block, World } from '@/core/world';
import { resolveShape } from '@/resolve';
import type { ShapePlan, Structure } from '@/resolve/plan';
import { terrainOf } from '@/terrain/terrain';
import { packRuin } from '@/world/damage';
import { applyEdit, emptyWorld, groundAt } from '@/world/world';
import { FIRE_REACH, LIGHTHOUSE_REACH, lightsOf, maskOf, SMALL_REACH, TETHER, type Light } from './light';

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
