// (Platform 22) A pool where nothing has a slot draws with one shared array of zeros for its slots; the first slot taken
// gives it its own array, with every vertex's slot as the pool holds it.

import { describe, expect, test } from 'vitest';
import * as THREE from 'three';
import { MeshBuilder, PATTERN } from '@/gen/mesh';
import { PoolMesh } from './poolmesh';

const box = (x: number) => new MeshBuilder({ ink: 'a' }).setColor('#ff8040').setPattern(PATTERN.brick).box([x, 0, 0], [x + 1, 1, 1]).build();
const material = new THREE.MeshBasicMaterial();
const slotOf = (p: PoolMesh): THREE.BufferAttribute => p.mesh.geometry.getAttribute('slot') as THREE.BufferAttribute;

describe('PoolMesh slots', () => {
  test('pools with no slot share one array of zeros, long enough for each', () => {
    const a = new PoolMesh(material, material, true), b = new PoolMesh(material, material, true);
    a.pool.put('a', 1, box(0));
    for (let i = 0; i < 80; i++) b.pool.put(`b${i}`, i, box(i));
    a.sync();
    b.sync();
    expect(a.pool.slotted).toBe(0);
    for (const p of [a, b]) {
      expect(slotOf(p).count).toBeGreaterThanOrEqual(p.pool.capacity);
      expect([...(slotOf(p).array as Uint16Array)].every((v) => v === 0)).toBe(true);
    }
    // b grew past a's: a longer one; a keeps the one it has until its arrays are made again.
    expect(slotOf(b).count).toBeGreaterThanOrEqual(b.pool.capacity);
    const c = new PoolMesh(material, material, true);
    c.pool.put('c', 1, box(0));
    c.sync();
    expect(slotOf(c)).toBe(slotOf(b));
  });

  test('the first slot taken gives the pool its own array, and its geometry keeps up', () => {
    const p = new PoolMesh(material, material, true);
    const e = p.pool.put('one', 1, box(0));
    p.pool.put('two', 2, box(2));
    p.sync();
    const shared = slotOf(p);
    p.pool.setSlot(e, 5);
    expect(p.pool.slotted).toBe(1);
    expect(p.sync()).toBe(true);
    const own = slotOf(p);
    expect(own).not.toBe(shared);
    expect(own.array).toBe(p.pool.slot);
    expect(own.array[e.offset]).toBe(5);
    expect(own.array[e.offset + e.count]).toBe(0);
    // Slots set after are uploaded as spans, as before.
    p.pool.setSlot(e, 7);
    p.sync();
    expect(slotOf(p)).toBe(own);
    expect(own.array[e.offset]).toBe(7);
    // Back to none, and the arrays made again: the shared zeros once more.
    p.pool.setSlot(e, 0);
    p.pool.remove('two');
    expect(p.pool.slotted).toBe(0);
    p.pool.release();
    p.pool.put('three', 3, box(4));
    p.sync();
    expect(slotOf(p)).not.toBe(own);
    expect([...(slotOf(p).array as Uint16Array)].every((v) => v === 0)).toBe(true);
  });

  test('a put with a slot, and a replaced entry, are counted', () => {
    const p = new PoolMesh(material, material, true);
    p.pool.put('a', 1, box(0), 3);
    expect(p.pool.slotted).toBe(1);
    p.pool.put('a', 2, box(0));
    expect(p.pool.slotted).toBe(1); // keeps its slot
    p.pool.put('a', 3, box(0), 0);
    expect(p.pool.slotted).toBe(0);
    p.pool.put('b', 1, box(1), 4);
    p.pool.remove('b');
    expect(p.pool.slotted).toBe(0);
  });
});
