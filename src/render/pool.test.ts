import { describe, expect, test } from 'vitest';
import { identity, translation } from '@/core/mat4';
import { EDGE_FAR, MeshBuilder, PATTERN } from '@/gen/mesh';
import { AIRBORNE, MIST } from '@/gen/airborne';
import { EDGE_SCALE, hazy, packSteps, VertexPool } from './pool';
import { DEFAULT_PARAMS, SLOT_COLS, SlotTable } from './slots';

const box = (x: number, color = '#ff8040', ink = 'a') => new MeshBuilder({ ink }).setColor(color).setPattern(PATTERN.brick).box([x, 0, 0], [x + 1, 1, 1]).build();
const VERTS = 36;

describe('VertexPool', () => {
  test('(Platform 21) fit gives back the spare room and keeps every vertex as it was', () => {
    const pool = new VertexPool();
    // Filled until a good deal of its room is spare.
    let n = 0;
    while (n < 100 || pool.capacity - pool.count < Math.max(2000, pool.count * 0.2)) pool.put(`s${n}`, n, box(n++));
    pool.remove('s7');
    const keep = (p: VertexPool): string[] =>
      [...p.entries.values()].sort((a, b) => a.key.localeCompare(b.key)).map((e) => `${e.key} ${[...p.position.subarray(e.offset * 3, (e.offset + e.count) * 3)].join(',')} ${[...p.color.subarray(e.offset * 4, (e.offset + e.count) * 4)].join(',')} ${[...p.ink.subarray(e.offset * 2, (e.offset + e.count) * 2)].join(',')}`);
    const before = keep(pool);
    const generation = pool.generation;
        pool.fit();
    expect(pool.capacity).toBe((n - 1) * VERTS);
    expect(pool.count).toBe((n - 1) * VERTS);
    expect(pool.position.length).toBe((n - 1) * VERTS * 3);
    expect(pool.generation).toBe(generation + 1);
    expect(keep(pool)).toEqual(before);
    // Tight already: nothing is made again; and it still grows.
    pool.fit();
    expect(pool.generation).toBe(generation + 1);
    pool.put('more', 1, box(n));
    expect(pool.count).toBe(n * VERTS);
  });

  test('packs position, normal + sway, colour + pattern, ink id + edge, and the slot', () => {
    const pool = new VertexPool();
    const mesh = new MeshBuilder({ ink: 7 }).setColor([10, 20, 30]).setPattern(PATTERN.marble).setSway(0.5).setEdge(0.25).quad([0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]).build();
    const e = pool.put('q', 1, mesh, 5);
    expect(e).toMatchObject({ offset: 0, count: 6, slot: 5, beams: false, solid: true });
    expect([...pool.position.subarray(0, 3)]).toEqual([0, 0, 1]);
    expect([...pool.normal.subarray(0, 4)]).toEqual([0, 127, 0, 64]); // up, sway 0.5
    expect([...pool.color.subarray(0, 4)]).toEqual([10, 20, 30, PATTERN.marble]);
    expect(pool.ink[0]).toBe(mesh.inkId[0]);
    expect(pool.ink[1]).toBe(0.25 * EDGE_SCALE);
    expect([...pool.slot.subarray(0, 6)]).toEqual([5, 5, 5, 5, 5, 5]);
    // EDGE_FAR survives the trip; huge distances clamp instead of wrapping.
    pool.put('far', 1, new MeshBuilder().setEdge(EDGE_FAR).tri([0, 0, 0], [0, 0, 1], [1, 0, 0]).build());
    expect(pool.ink[6 * 2 + 1]).toBe(EDGE_FAR * EDGE_SCALE);
    pool.put('huge', 1, new MeshBuilder().setEdge(1e6).tri([0, 0, 0], [0, 0, 1], [1, 0, 0]).build());
    expect(pool.ink[9 * 2 + 1]).toBe(65535);
  });

  test('an edit costs what changed: replacing one entry touches only its old and new spans', () => {
    const pool = new VertexPool();
    for (let i = 0; i < 20; i++) pool.put(`s${i}`, i, box(i));
    pool.takeDirty();
    const generation = pool.generation;
    pool.put('s3', 99, box(50));
    const { data } = pool.takeDirty();
    const touched = data.reduce((n, [a, b]) => n + (b - a), 0);
    expect(touched).toBe(VERTS * 2);
    expect(pool.generation).toBe(generation);
    // The old span is collapsed to nothing, the new one sits at the end.
    expect(pool.position.subarray(3 * VERTS * 3, 4 * VERTS * 3).every((v) => v === 0)).toBe(true);
    expect(pool.entries.get('s3')).toMatchObject({ offset: 20 * VERTS, hash: 99 });
    expect(pool.garbage).toBe(VERTS);
    expect(pool.count).toBe(21 * VERTS);
  });

  test('replacing keeps the slot (a lifted structure stays lifted when it changes)', () => {
    const pool = new VertexPool();
    pool.put('a', 1, box(0), 9);
    const e = pool.put('a', 2, box(0, '#00ff00'));
    expect(e.slot).toBe(9);
    expect(pool.slot[e.offset]).toBe(9);
  });

  test('setSlot re-points an entry and reports only the slot span', () => {
    const pool = new VertexPool();
    pool.put('a', 1, box(0));
    const e = pool.put('b', 1, box(2));
    pool.takeDirty();
    pool.setSlot(e, 4);
    const d = pool.takeDirty();
    expect(d.data).toEqual([]);
    expect(d.slots).toEqual([[VERTS, VERTS * 2]]);
    expect(pool.slot[VERTS]).toBe(4);
    expect(pool.slot[0]).toBe(0);
  });

  test('compaction squeezes retired spans out and keeps every live entry intact', () => {
    const pool = new VertexPool();
    for (let i = 0; i < 10; i++) pool.put(`s${i}`, i, box(i * 2), i);
    for (const i of [0, 3, 4, 8]) pool.remove(`s${i}`);
    expect(pool.garbage).toBe(4 * VERTS);
    pool.compact();
    expect(pool.garbage).toBe(0);
    expect(pool.count).toBe(6 * VERTS);
    const order = [...pool.entries.values()].sort((a, b) => a.offset - b.offset);
    expect(order.map((e) => e.key)).toEqual(['s1', 's2', 's5', 's6', 's7', 's9']);
    for (const e of order) {
      const i = Number(e.key.slice(1));
      expect(pool.position[e.offset * 3]).toBe(i * 2); // its own first vertex
      expect(pool.slot[e.offset]).toBe(i);
      expect(pool.slot[e.offset + e.count - 1]).toBe(i);
    }
    expect(pool.takeDirty().data).toEqual([[0, 6 * VERTS]]);
  });

  test('(Platform 23) compaction sends again only what moved', () => {
    const pool = new VertexPool();
    for (let i = 0; i < 10; i++) pool.put(`s${i}`, i, box(i * 2), i);
    pool.takeDirty();
    for (const i of [6, 8]) pool.remove(`s${i}`);
    pool.compact();
    // s0 to s5 stayed where they were; s7 and s9 moved down.
    expect(pool.takeDirty().data).toEqual([[6 * VERTS, 8 * VERTS]]);
    pool.remove('s9');
    pool.compact();
    expect(pool.takeDirty().data).toEqual([]);
    expect(pool.count).toBe(7 * VERTS);
  });

  const bytes = (p: VertexPool, key: string): string => {
    const e = p.entries.get(key)!;
    const at = <T extends ArrayLike<number>>(a: T & { subarray(a: number, b: number): T }, size: number): string => [...(a.subarray(e.offset * size, (e.offset + e.count) * size) as unknown as number[])].join(',');
    return [at(p.position, 3), at(p.normal, 4), at(p.color, 4), at(p.ink, 2), at(p.slot, 1), e.beams, e.solid].join('|');
  };

  test('(Platform 23) a mesh packed a part at a time goes in as the very bytes put writes', () => {
    const big = new MeshBuilder({ ink: 'b' }).setColor('#406080').setPattern(PATTERN.marble).setSway(0.3).setEdge(0.7);
    for (let i = 0; i < 40; i++) big.box([i, 0, i % 3], [i + 1, 1 + (i % 5), i % 3 + 1]);
    const mesh = big.build();
    const a = new VertexPool(), b = new VertexPool();
    for (const p of [a, b]) p.put('first', 1, box(3), 2);
    a.put('big', 7, mesh, 4);
    const steps = packSteps(mesh, 100);
    let r = steps.next(), n = 1;
    while (!r.done) {
      r = steps.next();
      n++;
    }
    expect(n).toBe(Math.ceil(mesh.position.length / 3 / 100));
    b.putPacked('big', 7, r.value, 4);
    expect(bytes(b, 'big')).toBe(bytes(a, 'big'));
    expect([...b.min, ...b.max]).toEqual([...a.min, ...a.max]);
    expect(b.takeDirty()).toEqual(a.takeDirty());
    // Replacing an entry keeps its slot, as put does.
    b.putPacked('first', 9, r.value);
    expect(b.entries.get('first')!.slot).toBe(2);
  });

  test('(Platform 23) fitSteps packs as fit does, a part at a time, and gives up if the pool changes meanwhile', () => {
    const fill = (): VertexPool => {
      const p = new VertexPool();
      let n = 0;
      while (n < 100 || p.capacity - p.count < Math.max(2000, p.count * 0.2)) p.put(`s${n}`, n, box(n++), n % 4);
      p.remove('s7');
      p.remove('s50');
      return p;
    };
    const a = fill(), b = fill();
    a.fit();
    const it = b.fitSteps(0.1, 500);
    let r = it.next(), steps = 1;
    while (!r.done) {
      r = it.next();
      steps++;
    }
    expect(r.value).toBe(true);
    expect(steps).toBeGreaterThan(3);
    expect([b.capacity, b.count, b.garbage, b.generation]).toEqual([a.capacity, a.count, a.garbage, a.generation]);
    for (const k of a.entries.keys()) expect(`${k} ${b.entries.get(k)!.offset} ${bytes(b, k)}`).toBe(`${k} ${a.entries.get(k)!.offset} ${bytes(a, k)}`);
    // Changed between parts: nothing done.
    const c = fill(), generation = c.generation;
    const it2 = c.fitSteps(0.1, 500);
    it2.next();
    c.put('new', 1, box(0));
    let r2 = it2.next();
    while (!r2.done) r2 = it2.next();
    expect(r2.value).toBe(false);
    expect(c.generation).toBe(generation);
    expect(bytes(c, 'new')).toBe(bytes(c, 'new'));
  });

  test('growing replaces the arrays (a new generation) and keeps the data; churn does not grow for ever', () => {
    const pool = new VertexPool();
    pool.put('a', 1, box(3));
    const first = pool.generation;
    for (let i = 0; i < 200; i++) pool.put(`s${i}`, i, box(i));
    expect(pool.generation).toBeGreaterThan(first);
    expect(pool.position[0]).toBe(3);
    const capacity = pool.capacity;
    // The same 200 entries replaced 50 times over: retired spans are reclaimed, capacity stays put.
    for (let round = 0; round < 50; round++) for (let i = 0; i < 200; i++) pool.put(`s${i}`, round * 1000 + i, box(i));
    expect(pool.capacity).toBeLessThanOrEqual(capacity * 2);
    expect(pool.entries.size).toBe(201);
    expect(pool.count - pool.garbage).toBe(201 * VERTS);
  });

  test('entries with light beams are counted, so the overlay pass knows to draw this pool', () => {
    const pool = new VertexPool();
    const beam = new MeshBuilder().setPattern(PATTERN.beam).tri([0, 0, 0], [0, 0, 1], [1, 0, 0]).build();
    expect(pool.put('beam', 1, beam).beams).toBe(true);
    expect(pool.beamEntries).toBe(1);
    // Nothing but beams: the page's own pass has nothing to draw here.
    expect(pool.solidEntries).toBe(0);
    pool.put('beam', 2, box(0));
    expect(pool.beamEntries).toBe(0);
    expect(pool.solidEntries).toBe(1);
    pool.put('beam', 3, beam);
    pool.remove('beam');
    expect(pool.beamEntries).toBe(0);
    expect(pool.solidEntries).toBe(0);
  });

  test('a mesh that is smoke or a beam anywhere is hazy, in the air or not', () => {
    const of = (pattern: number): boolean => hazy(new MeshBuilder().tri([0, 0, 0], [0, 0, 1], [1, 0, 0]).setPattern(pattern).tri([0, 0, 0], [0, 0, 1], [1, 0, 0]).build());
    for (const p of [PATTERN.beam, MIST, PATTERN.beam | AIRBORNE, MIST | AIRBORNE]) expect(of(p)).toBe(true);
    for (const p of [PATTERN.none, PATTERN.glow, PATTERN.planks, AIRBORNE]) expect(of(p)).toBe(false);
  });

  test('bounds cover everything put', () => {
    const pool = new VertexPool();
    pool.put('a', 1, box(0));
    pool.put('b', 1, box(9));
    expect(pool.min).toEqual([0, 0, 0]);
    expect(pool.max).toEqual([10, 1, 1]);
  });
});

describe('SlotTable', () => {
  test('slot 0 is the identity with default params and is never handed out', () => {
    const t = new SlotTable();
    expect([...t.data.subarray(0, 16)]).toEqual([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...DEFAULT_PARAMS]);
    expect(t.alloc()).toBe(1);
    expect(t.alloc()).toBe(2);
  });

  test('a matrix is stored as three rows; hiding collapses it and showing restores it', () => {
    const t = new SlotTable();
    const s = t.alloc();
    t.setMatrix(s, translation(4, 5, 6));
    const row = (i: number): number[] => [...t.data.subarray(s * 16 + i * 4, s * 16 + i * 4 + 4)];
    expect(row(0)).toEqual([1, 0, 0, 4]);
    expect(row(1)).toEqual([0, 1, 0, 5]);
    expect(row(2)).toEqual([0, 0, 1, 6]);
    t.setVisible(s, false);
    expect(row(0)).toEqual([0, 0, 0, 0]);
    t.setMatrix(s, translation(7, 8, 9)); // moved while hidden
    expect(row(0)).toEqual([0, 0, 0, 0]);
    t.setVisible(s, true);
    expect(row(0)).toEqual([1, 0, 0, 7]);
  });

  test('params default to glow 1; a freed slot comes back clean', () => {
    const t = new SlotTable();
    const s = t.alloc();
    expect([...t.data.subarray(s * 16 + 12, s * 16 + 16)]).toEqual([1, 0, 0, 0]);
    t.setParams(s, 0.5, 2, 3, 4);
    t.setMatrix(s, translation(1, 1, 1));
    t.release(s);
    expect(t.alloc()).toBe(s);
    expect([...t.data.subarray(s * 16, s * 16 + 16)]).toEqual([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0]);
    expect(t.used).toBe(1);
  });

  test('it grows without losing anything, and says so', () => {
    const t = new SlotTable();
    const generation = t.generation;
    const first = t.alloc();
    t.setMatrix(first, translation(3, 2, 1));
    const n = SLOT_COLS * 4 + 10;
    for (let i = 0; i < n; i++) t.alloc();
    expect(t.generation).toBeGreaterThan(generation);
    expect(t.capacity).toBeGreaterThan(n);
    expect([...t.data.subarray(first * 16, first * 16 + 4)]).toEqual([1, 0, 0, 3]);
    expect(t.data.length).toBe(t.rows * SLOT_COLS * 16);
    t.setMatrix(first, identity());
    expect(t.dirty).toBe(true);
  });
});

describe('VertexPool.release', () => {
  test('gives its arrays back and bumps the generation, and can be filled again', () => {
    const pool = new VertexPool();
    pool.put('a', 1, box(0));
    const gen = pool.generation;
    pool.release();
    expect(pool.count).toBe(0);
    expect(pool.capacity).toBe(0);
    expect(pool.position.length).toBe(0);
    expect(pool.generation).toBeGreaterThan(gen);
    pool.put('b', 1, box(1));
    expect(pool.count).toBe(VERTS);
    expect(pool.position[0]).toBe(1);
  });
});

test('(Platform 33) with retired ranges reused, every entry holds its own vertices still, and the arrays stay short', () => {
  const plain = new VertexPool(), pool = new VertexPool();
  pool.reuse = true;
  const made = new Map<string, { x: number; tall: number }>();
  const mesh = (x: number, tall: number) => {
    const b = new MeshBuilder({ ink: 'a' }).setColor('#ff8040');
    for (let i = 0; i < tall; i++) b.box([x, i, 0], [x + 1, i + 1, 1]);
    return b.build();
  };
  let seed = 7, most = 0;
  const chance = (n: number): number => (seed = (seed * 16807) % 2147483647) % n;
  for (let step = 0; step < 3000; step++) {
    const key = `m${chance(120)}`;
    if (made.has(key) && chance(2) === 0) {
      made.delete(key);
      for (const p of [plain, pool]) p.remove(key);
    } else {
      const m = { x: chance(500), tall: 1 + chance(9) };
      made.set(key, m);
      for (const p of [plain, pool]) p.put(key, step, mesh(m.x, m.tall), chance(5));
    }
    most = Math.max(most, pool.garbage / Math.max(1, pool.count));
    if (step % 100 !== 99) continue;
    if (step === 1499) pool.compact();
    if (step === 1999) pool.fit(0);
    const list = pool.inOrder();
    let at = 0, live = 0;
    for (const e of list) {
      expect(e.offset).toBeGreaterThanOrEqual(at);
      // What lies between is retired: nothing of it is drawn.
      for (let i = at * 3; i < e.offset * 3; i++) if (pool.position[i] !== 0) throw new Error(`vertex ${i / 3} of a retired range`);
      at = e.offset + e.count;
      live += e.count;
      const m = made.get(e.key)!, want = mesh(m.x, m.tall);
      expect(e.count).toBe(want.position.length / 3);
      expect(pool.position.subarray(e.offset * 3, at * 3)).toEqual(Float32Array.from(want.position));
      expect(pool.slot.subarray(e.offset, at).every((s) => s === e.slot)).toBe(true);
    }
    expect(list.length).toBe(made.size);
    expect(pool.count - pool.garbage).toBe(live);
    expect(at).toBe(pool.count);
  }
  expect(pool.generation).toBeLessThan(plain.generation + 3);
  expect(most).toBeLessThan(0.6);
});
