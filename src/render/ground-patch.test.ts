// (Platform 33) The grounding picture drawn again only where something changed: every box marked is in a rectangle given
// back, the rectangles are few and near what was marked, and a pool and the slot table say what changed.

import { describe, expect, test } from 'vitest';
import { MeshBuilder, PATTERN } from '@/gen/mesh';
import { GroundPatch, PATCH_CELL, PATCH_MOST, texelsOf, type Rect } from './ground-patch';
import { VertexPool } from './pool';
import { SLOT_AIR, SlotTable } from './slots';

const SIZE = 1028;
const fresh = (): GroundPatch => {
  const p = new GroundPatch(-2, -2, SIZE);
  p.take();
  return p;
};
const holds = (r: Rect, b: Rect): boolean => r[0] <= b[0] && r[1] <= b[1] && r[2] >= b[2] && r[3] >= b[3];

describe('GroundPatch', () => {
  test('the first picture is drawn whole, and nothing after it until something changes', () => {
    const p = new GroundPatch(-2, -2, SIZE);
    expect(p.clean).toBe(false);
    expect(p.take()).toBeNull();
    expect(p.clean).toBe(true);
    expect(p.take()).toEqual([]);
  });

  test('every box marked lies in one of a few rectangles, none much bigger than what is in it', () => {
    let seed = 3;
    const rnd = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let round = 0; round < 20; round++) {
      const p = fresh(), boxes: Rect[] = [];
      for (let i = 0; i < 1 + round * 2; i++) {
        const x = rnd() * 300, z = 700 + rnd() * 300, b: Rect = [x, z, x + rnd() * 9, z + rnd() * 9];
        boxes.push(b);
        p.mark(...b);
      }
      const rects = p.take()!;
      expect(rects.length).toBeLessThanOrEqual(PATCH_MOST);
      for (const b of boxes) expect(rects.some((r) => holds(r, b))).toBe(true);
      for (const r of rects) expect(boxes.some((b) => b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1])).toBe(true);
      expect(p.clean).toBe(true);
    }
  });

  test('one boat is one small rectangle; most of the world is the whole picture; past the edge is nothing', () => {
    const p = fresh();
    p.markBall(500, 500, 2);
    const [r] = p.take()!;
    expect((r![2] - r![0]) * (r![3] - r![1])).toBeLessThanOrEqual((2 * PATCH_CELL) ** 2);
    p.mark(0, 0, 900, 900);
    expect(p.take()).toBeNull();
    p.mark(-50, -50, -10, -10);
    p.mark(Infinity, Infinity, -Infinity, -Infinity);
    expect(p.clean).toBe(true);
  });

  test('its texels are whole, cover it, and stay in the picture', () => {
    expect(texelsOf([-2, -2, 1026, 1026], -2, -2, SIZE, 4096, 3)).toEqual([0, 0, 4096, 4096]);
    const [x, y, w, h] = texelsOf([6, 14, 22, 30], -2, -2, SIZE, 4096, 0), k = 4096 / SIZE;
    expect(x <= 8 * k && x + w >= 24 * k && y <= 16 * k && y + h >= 32 * k).toBe(true);
    expect(w).toBeLessThan(16 * k + 2);
  });
});

test('a pool says what came, went and changed slot; the slot table which grounded slots moved', () => {
  const box = (x: number) => new MeshBuilder({ ink: 'a' }).setColor('#ff8040').setPattern(PATTERN.brick).box([x, 0, 0], [x + 2, 1, 1]).build();
  const pool = new VertexPool();
  pool.put('unasked', 1, box(0));
  expect(pool.changes).toBeNull();
  pool.changes = [];
  const e = pool.put('a', 1, box(10));
  expect(pool.changes).toEqual([{ slot: 0, x: 11, y: 0.5, z: 0.5, r: e.r }]);
  pool.changes = [];
  pool.put('a', 2, box(20));
  expect(pool.changes.map((c) => c.x)).toEqual([11, 21]);
  pool.changes = [];
  pool.setSlot(pool.entries.get('a')!, 5);
  expect(pool.changes.map((c) => c.slot)).toEqual([0, 5]);
  pool.changes = [];
  pool.remove('a');
  pool.clear();
  expect(pool.changes.map((c) => [c.slot, c.x])).toEqual([[5, 21], [0, 1]]);

  const slots = new SlotTable();
  const a = slots.alloc(), bird = slots.alloc(), actor = slots.alloc(true);
  slots.setKind(bird, SLOT_AIR);
  slots.touched = new Set();
  const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 3, 0, 4, 1];
  for (const s of [a, bird, actor]) slots.setMatrix(s, m);
  expect([...slots.touched]).toEqual([a]);
});
