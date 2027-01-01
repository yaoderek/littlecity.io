// (Platform 33) A pool drawn by what an eye sees: every entry with a vertex in view is in the runs, whatever its slot does
// to it; what is hidden or out of sight is not; the runs come in order and hold no more than the pool does.

import { describe, expect, test } from 'vitest';
import * as THREE from 'three';
import { MeshBuilder, PATTERN } from '@/gen/mesh';
import { ballAt, CULL_GAP, CULL_MARGIN, cullPool, Runs, seenRuns, sidesOf } from './cull';
import { CardPool } from './card-pool';
import { VertexPool } from './pool';
import { SlotTable } from './slots';

const box = (x: number, y: number, z: number, pattern: number = PATTERN.brick) => new MeshBuilder({ ink: 'a' }).setColor('#ff8040').setPattern(pattern).box([x, y, z], [x + 1, y + 1, z + 1]).build();
/** A piece of the size most are (more vertices than a gap): the same box many times over. */
const piece = (x: number, y: number, z: number) => {
  const b = new MeshBuilder({ ink: 'a' }).setColor('#ff8040').setPattern(PATTERN.brick);
  for (let i = 0; i < 24; i++) b.box([x, y, z], [x + 1, y + 1, z + 1]);
  return b.build();
};
let seed = 7;
const rnd = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;

const eyes: [string, THREE.Camera][] = [];
{
  const o = new THREE.OrthographicCamera(-20, 20, 12, -12, 1, 400);
  o.position.set(120, 90, 120);
  o.lookAt(40, 0, 40);
  const p = new THREE.PerspectiveCamera(50, 1.8, 0.1, 500);
  p.position.set(30, 6, 70);
  p.lookAt(50, 2, 20);
  for (const [n, c] of [['the builder', o], ['the helm', p]] as const) {
    c.updateMatrixWorld(true);
    eyes.push([n, c]);
  }
}

describe('what an eye sees of a pool', () => {
  test.each(eyes)('no entry in view is left out (%s)', (_, eye) => {
    const pool = new VertexPool(), slots = new SlotTable(), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < 600; i++) {
      if (i % 3 === 0) {
        const s = slots.alloc();
        m.compose(new THREE.Vector3(rnd() * 100, rnd() * 8, rnd() * 100), q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)), new THREE.Vector3(1 + rnd() * 2, 1, 0.3 + rnd()));
        slots.setMatrix(s, m.elements);
        if (i % 30 === 0) slots.setVisible(s, false);
        pool.put(`k${i}`, i, piece(-0.5, 0, 3 * rnd()), s);
      } else pool.put(`k${i}`, i, piece(rnd() * 100, rnd() * 8, rnd() * 100));
    }
    for (let i = 0; i < 600; i += 7) pool.remove(`k${i}`);
    const vp = new THREE.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    const out = seenRuns();
    cullPool(pool, sidesOf(vp.elements), slots.data, CULL_MARGIN, out);
    const { solid } = out;
    const drawn = (v: number): boolean => {
      for (let i = 0; i < solid.n; i++) if (v >= solid.starts[i]! && v < solid.starts[i]! + solid.counts[i]!) return true;
      return false;
    };
    let inView = 0, left = 0;
    const v = new THREE.Vector4();
    for (const e of pool.entries.values()) {
      const o = e.slot * 16, d = slots.data;
      let seen = false;
      for (let i = e.offset; i < e.offset + e.count; i++) {
        const [x, y, z] = [pool.position[i * 3]!, pool.position[i * 3 + 1]!, pool.position[i * 3 + 2]!];
        if (e.slot) v.set(d[o]! * x + d[o + 1]! * y + d[o + 2]! * z + d[o + 3]!, d[o + 4]! * x + d[o + 5]! * y + d[o + 6]! * z + d[o + 7]!, d[o + 8]! * x + d[o + 9]! * y + d[o + 10]! * z + d[o + 11]!, 1);
        else v.set(x, y, z, 1);
        if (e.slot && !slots.isVisible(e.slot)) continue;
        v.applyMatrix4(vp);
        if (v.w > 0 && Math.abs(v.x) <= v.w && Math.abs(v.y) <= v.w) seen = true;
      }
      if (seen) {
        inView++;
        expect(drawn(e.offset) && drawn(e.offset + e.count - 1)).toBe(true);
      } else if (!drawn(e.offset)) left++;
    }
    expect(inView).toBeGreaterThan(20);
    expect(left).toBeGreaterThan(100);
    for (let i = 1; i < solid.n; i++) expect(solid.starts[i]! - solid.starts[i - 1]! - solid.counts[i - 1]!).toBeGreaterThan(CULL_GAP);
    expect(solid.total).toBe([...solid.counts.subarray(0, solid.n)].reduce((a, b) => a + b, 0));
  });

  test('beams and mist go to the overlay, and what is cut at the edge of the map is told apart', () => {
    const pool = new VertexPool(), slots = new SlotTable();
    const a = slots.alloc(), b = slots.alloc();
    slots.setParams(b, 1, 0, 0, -2);
    pool.put('wall', 1, box(0, 0, 0));
    pool.put('beam', 2, box(0, 0, 0, PATTERN.beam), a);
    pool.put('ship', 3, box(0, 0, 0), b);
    const out = seenRuns();
    const all = new Float64Array(16).map((_, i) => (i % 4 === 3 ? 100 : 0));
    cullPool(pool, all, slots.data, 0, out);
    const at = (k: string) => pool.entries.get(k)!;
    expect([out.beams.starts[0], out.beams.total]).toEqual([at('beam').offset, at('beam').count]);
    expect([out.cut.starts[0], out.cut.total]).toEqual([at('ship').offset, at('ship').count]);
    expect(out.solid.total).toBe(pool.count);   // (The beam between the two is less than a gap: one run.)
  });

  test.each([['the page', VertexPool], ['the card', CardPool]] as const)('the very runs a walk entry by entry gives, as entries come, go, move in the arrays and change slot (a pool of %s)', (_, Pool) => {
    const pool = new Pool(), slots = new SlotTable(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), ball = new Float64Array(4);
    const place = (s: number): void => slots.setMatrix(s, m.compose(new THREE.Vector3(rnd() * 100, rnd() * 8, rnd() * 100), q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)), new THREE.Vector3(1 + rnd() * 2, 1, rnd() < 0.5 ? 1 : 0.3 + rnd())).elements);
    const all = Array.from({ length: 40 }, () => slots.alloc());
    all.forEach(place);
    let seen = 0;
    for (let k = 0; k < 400; k++) {
      const key = `k${Math.floor(rnd() * 160)}`, what = rnd(), e = pool.entries.get(key);
      if (what < 0.5) pool.put(key, k, what < 0.06 ? box(rnd() * 100, 0, rnd() * 100, PATTERN.beam) : piece(rnd() * 100, rnd() * 8, rnd() * 100), rnd() < 0.4 ? all[Math.floor(rnd() * 40)] : 0);
      else if (what < 0.75) pool.remove(key);
      else if (what < 0.85 && e) pool.setSlot(e, rnd() < 0.5 ? 0 : all[Math.floor(rnd() * 40)]!);
      else if (what < 0.9) place(all[Math.floor(rnd() * 40)]!);
      else if (what < 0.93) slots.setVisible(all[Math.floor(rnd() * 40)]!, rnd() < 0.5);
      else if (what < 0.96) slots.setParams(all[Math.floor(rnd() * 40)]!, 1, 0, 0, rnd() < 0.5 ? -2 : 0);
      else if (what < 0.98) pool.fit(0);
      const eye = eyes[k % 2]![1], sides = sidesOf(new THREE.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).elements), out = seenRuns(), was = seenRuns();
      cullPool(pool, sides, slots.data, 1, out, slots.moves);
      for (const x of [...pool.entries.values()].sort((a, b) => a.offset - b.offset)) {
        if (x.count === 0 || !ballAt(x, slots.data, ball)) continue;
        if ([0, 4, 8, 12].some((i) => sides[i]! * ball[0]! + sides[i + 1]! * ball[1]! + sides[i + 2]! * ball[2]! + sides[i + 3]! < -ball[3]! - 1)) continue;
        if (x.solid) was.solid.add(x.offset, x.count);
        if (x.beams) was.beams.add(x.offset, x.count);
        if (x.slot > 0 && slots.data[x.slot * 16 + 15]! < -1.5) was.cut.add(x.offset, x.count);
      }
      for (const r of ['solid', 'beams', 'cut'] as const) {
        const list = (o: typeof out): number[] => [o[r].total, ...o[r].starts.subarray(0, o[r].n), ...o[r].counts.subarray(0, o[r].n)];
        expect(list(out), `${k} ${r}`).toEqual(list(was));
      }
      seen += out.solid.n;
    }
    expect(seen).toBeGreaterThan(1000);
  });

  test('runs grow past the room they began with', () => {
    const r = new Runs();
    for (let i = 0; i < 100; i++) r.add(i * 10000, 36);
    expect([r.n, r.total, r.starts[99], r.counts[99]]).toEqual([100, 3600, 990000, 36]);
  });
});
