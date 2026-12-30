// Platform 33: a pool kept on the card alone holds on the card just what a pool that keeps its vertices in the page
// would, entry by entry, after any puts, removes, slots, compactions, growing, fitting and giving back, however many
// between two syncs; and it keeps no vertex in the page once it is sent. The card is a stand-in that keeps bytes.
import { describe, expect, test } from 'vitest';
import * as THREE from 'three';
import { hash } from '@/core/rand';
import { MeshBuilder, PATTERN } from '@/gen/mesh';
import { CardPool } from './card-pool';
import { packRange, packSteps, VertexPool } from './pool';
import { PoolMesh } from './poolmesh';

class FakeBuffer {
  bytes = new Uint8Array(0);
  deleted = false;
}
function fakeGl() {
  const bound = new Map<number, FakeBuffer | null>();
  const live = (t: number): FakeBuffer => {
    const b = bound.get(t);
    if (!b || b.deleted) throw new Error(`no live buffer bound to ${t}`);
    return b;
  };
  const gl = {
    COPY_READ_BUFFER: 0x8f36, COPY_WRITE_BUFFER: 0x8f37, STATIC_DRAW: 0x88e4, DYNAMIC_DRAW: 0x88e8,
    sent: 0,
    calls: 0,
    made: [] as FakeBuffer[],
    createBuffer(): FakeBuffer {
      const b = new FakeBuffer();
      gl.made.push(b);
      return b;
    },
    deleteBuffer: (b: FakeBuffer | null): void => void (b && (b.deleted = true)),
    bindBuffer: (t: number, b: FakeBuffer | null): void => void bound.set(t, b),
    bufferData(t: number, what: number | (ArrayBufferView & { BYTES_PER_ELEMENT: number }), _use?: number, from = 0, n = 0): void {
      if (typeof what === 'number') return void (live(t).bytes = new Uint8Array(what));
      live(t).bytes = new Uint8Array(what.buffer, what.byteOffset + from * what.BYTES_PER_ELEMENT, n * what.BYTES_PER_ELEMENT).slice();
      gl.sent += live(t).bytes.length;
      gl.calls++;
    },
    bufferSubData(t: number, dst: number, src: ArrayBufferView & { BYTES_PER_ELEMENT: number }, srcOffset: number, length: number): void {
      if (!(length > 0)) throw new Error('a length of 0 sends the rest of the array');
      const per = src.BYTES_PER_ELEMENT, from = new Uint8Array(src.buffer, src.byteOffset + srcOffset * per, length * per), b = live(t);
      if (dst + from.length > b.bytes.length) throw new Error('past the end of the buffer');
      b.bytes.set(from, dst);
      gl.sent += from.length;
      gl.calls++;
    },
    copyBufferSubData(r: number, w: number, ro: number, wo: number, size: number): void {
      const a = live(r), b = live(w);
      if (a === b || ro + size > a.bytes.length || wo + size > b.bytes.length) throw new Error('a copy the card refuses');
      b.bytes.set(a.bytes.subarray(ro, ro + size), wo);
    },
  };
  return gl;
}

const tri = (x: number, n: number, haze = false) => {
  const m = new MeshBuilder({ ink: 'a' }).setColor([(x * 7) & 255, 40, 90]).setPattern(haze ? PATTERN.beam : PATTERN.brick);
  for (let i = 0; i < n; i++) m.tri([x + i, 0, 0], [x + i, 1, 0], [x + i + 1, 0, 1]);
  return m.build();
};
const NAMES = { position: 12, normal: 4, color: 4, ink: 4, slot: 2 } as const;

/** Every live entry's bytes on the card are the page pool's, and everything else before the end is collapsed. */
function same(p: PoolMesh, page: VertexPool): void {
  const pool = p.pool as CardPool;
  expect([...pool.entries.keys()].sort()).toEqual([...page.entries.keys()].sort());
  expect(pool.slotted).toBe(page.slotted);
  expect([pool.beamEntries, pool.solidEntries, pool.count - pool.garbage]).toEqual([page.beamEntries, page.solidEntries, page.count - page.garbage]);
  const on = (name: keyof typeof NAMES): Uint8Array => {
    const b = (p.mesh.geometry.getAttribute(name) as unknown as THREE.GLBufferAttribute).buffer as unknown as FakeBuffer;
    if (b.deleted) throw new Error(`${name} deleted`);
    return b.bytes;
  };
  const covered = new Uint8Array(pool.count);
  for (const [key, e] of pool.entries) {
    const q = page.entries.get(key)!;
    expect([e.hash, e.count, e.slot, e.beams, e.solid, e.x, e.y, e.z, e.r]).toEqual([q.hash, q.count, q.slot, q.beams, q.solid, q.x, q.y, q.z, q.r]);
    covered.fill(1, e.offset, e.offset + e.count);
    for (const [name, per] of Object.entries(NAMES) as [keyof typeof NAMES, number][]) {
      const arr = page[name], want = new Uint8Array(arr.buffer, arr.byteOffset + q.offset * per, q.count * per), have = on(name);
      for (let i = 0; i < want.length; i++) if (have[e.offset * per + i] !== want[i]) throw new Error(`${key} ${name} byte ${i}`);
    }
  }
  const position = on('position');
  for (let v = 0; v < pool.count; v++) if (!covered[v]) for (let i = v * 12; i < v * 12 + 12; i++) if (position[i] !== 0) throw new Error(`vertex ${v} not collapsed`);
}

describe('a pool kept on the card alone', () => {
  test('after every kind of change, synced now and then, the card holds what a pool in the page would', () => {
    const gl = fakeGl(), m = new THREE.MeshBasicMaterial();
    for (let seed = 1; seed <= 8; seed++) {
      const p = new PoolMesh(m, m, true, gl as unknown as WebGL2RenderingContext, true), page = new VertexPool();
      const both = (fn: (q: VertexPool) => void): void => [p.pool, page].forEach(fn);
      let keys: string[] = [];
      for (let i = 0; i < 1500; i++) {
        const r = hash(seed, 'op', i) % 100;
        if (r < 45 || keys.length < 5) {
          const old = hash(seed, 'again', i) % 4 === 0 && keys.length > 0, k = old ? keys[i % keys.length]! : `k${i}`;
          const mesh = tri(i % 50, 1 + (hash(seed, 'n', i) % 40), i % 11 === 0), slot = hash(seed, 's', i) % 4 === 0 ? 1 + (i % 9) : undefined;
          const steps = packSteps(mesh);
          if (i % 3 === 0) {
            let s = steps.next();
            while (!s.done) s = steps.next();
            const packed = s.value;
            both((q) => q.putPacked(k, i, packed, slot));
          } else both((q) => q.put(k, i, mesh, slot));
          if (!old) keys.push(k);
        } else if (r < 75) {
          const k = keys.splice(hash(seed, 'rm', i) % keys.length, 1)[0]!;
          both((q) => q.remove(k));
        } else if (r < 85) {
          const k = keys[hash(seed, 'sl', i) % keys.length]!;
          both((q) => q.setSlot(q.entries.get(k)!, hash(seed, 'v', i) % 3));
        } else if (r < 87) both((q) => q.compact());
        else if (r < 88) both((q) => q.fit());
        else if (r < 89) for (const s = p.pool.fitSteps(0.05); !s.next().done; );
        else if (r < 89.5 && i % 7 === 0) {
          both((q) => q.release());
          keys = [];
        }
        if (hash(seed, 'sync', i) % 5 === 0) {
          p.sync();
          expect(p.pool.hasDirty()).toBe(false);
          expect(p.sync()).toBe(false);
          if (i % 3 === 0) same(p, page);
        }
      }
      p.sync();
      same(p, page);
      // Nothing of it is left in the page.
      expect(p.pool.position.length + p.pool.normal.length + p.pool.color.length + p.pool.ink.length + p.pool.slot.length).toBe(0);
      expect((p.pool as CardPool).waiting.size).toBe(0);
      p.dispose();
    }
    expect(gl.made.filter((b) => !b.deleted).length).toBeLessThanOrEqual(1); // (the shared zero slots)
  });

  test('out of sight it goes up a share a frame, a big piece in parts, whatever comes and goes meanwhile', () => {
    const gl = fakeGl(), m = new THREE.MeshBasicMaterial();
    for (let seed = 1; seed <= 6; seed++) {
      const p = new PoolMesh(m, m, true, gl as unknown as WebGL2RenderingContext, true), page = new VertexPool();
      const both = (fn: (q: VertexPool) => void): void => [p.pool, page].forEach(fn);
      p.held = true;
      const keys: string[] = [];
      for (let i = 0; i < 160; i++) {
        const r = hash(seed, 'op', i) % 100;
        if (r < 12) {
          // (A piece of up to 200,000 vertices among small ones; now and then one there already, drawn again.)
          const big = hash(seed, 'big', i) % 3 === 0, k = r < 3 && keys.length > 0 ? keys[i % keys.length]! : `k${i}`;
          const mesh = tri(i % 50, big ? 20000 + (hash(seed, 'n', i) % 45000) : 1 + (hash(seed, 'n', i) % 400), i % 11 === 0);
          both((q) => q.put(k, i, mesh, hash(seed, 's', i) % 5 === 0 ? 3 : 0));
          if (!keys.includes(k)) keys.push(k);
        } else if (r < 16 && keys.length > 0) {
          const k = keys.splice(hash(seed, 'rm', i) % keys.length, 1)[0]!;
          both((q) => q.remove(k));
        } else if (r < 19 && keys.length > 0) both((q) => q.setSlot(q.entries.get(keys[i % keys.length]!)!, hash(seed, 'v', i) % 3));
        else if (r < 21) both((q) => q.compact());
        else if (r < 23) both((q) => q.fit());
        const room = { left: 40000 };
        gl.sent = 0;
        p.syncHeld(room, r % 2 === 0 ? 'now' : 'quiet');
        // (Slots and zeros aside: 24 bytes a vertex, and no more than the room and one lot over it.)
        expect(40000 - room.left).toBeLessThanOrEqual(40000 + 32768);
        expect(p.mesh.visible).toBe(false);
        if ((p.pool as CardPool).toSend === 0 && !p.pool.hasDirty() && p.pool.count > 0) same(p, page);
      }
      for (let i = 0; (p.pool as CardPool).toSend > 0; i++) {
        expect(i).toBeLessThan(200);
        p.syncHeld({ left: 40000 }, 'now');
      }
      p.held = false;
      p.sync();
      same(p, page);
      p.dispose();
    }
  });

  test('out of sight, it is given its room once, when nothing more is put there; shown, all of it goes up', () => {
    const gl = fakeGl(), m = new THREE.MeshBasicMaterial();
    const p = new PoolMesh(m, m, true, gl as unknown as WebGL2RenderingContext, true), page = new VertexPool();
    p.held = true;
    for (let i = 0; i < 30; i++) {
      for (const q of [p.pool, page]) q.put(`k${i}`, i, tri(i, 900));
      p.syncHeld({ left: 1e6 }, 'quiet');
    }
    expect(gl.made.length).toBe(0);
    for (let i = 0; i < 20; i++) p.syncHeld({ left: 20000 }, 'quiet');
    expect(gl.made.length).toBe(5); // (four of its own, and the zero slots)
    expect((p.pool as CardPool).toSend).toBe(0);
    same(p, page);
    for (const q of [p.pool, page]) q.put('last', 1, tri(7, 60000));
    p.syncHeld({ left: 50000 }, 'now');
    expect((p.pool as CardPool).toSend).toBe(130000);
    p.held = false;
    p.sync();
    expect(p.mesh.visible).toBe(true);
    same(p, page);
  });

  test('growing many times in a frame sends each vertex once, side by side ones together', () => {
    const gl = fakeGl(), m = new THREE.MeshBasicMaterial();
    const p = new PoolMesh(m, m, true, gl as unknown as WebGL2RenderingContext, true);
    for (let i = 0; i < 400; i++) p.pool.put(`k${i}`, i, tri(i % 50, 20));
    p.sync();
    expect(gl.sent).toBe(400 * 60 * 24);
    expect(gl.calls).toBe(4);
    gl.sent = 0;
    p.pool.remove('k7');
    p.pool.put('k8', 1, tri(3, 5));
    p.sync();
    expect(gl.sent).toBe(120 * 12 + 15 * 24);
  });

  test('many pieces gone in one frame leave those between them as they were', () => {
    const gl = fakeGl(), m = new THREE.MeshBasicMaterial();
    const p = new PoolMesh(m, m, true, gl as unknown as WebGL2RenderingContext, true), page = new VertexPool();
    for (const q of [p.pool, page]) for (let i = 0; i < 300; i++) q.put(`k${i}`, i, tri(i % 50, 3));
    p.sync();
    for (const q of [p.pool, page]) for (let i = 0; i < 300; i += 3) q.remove(`k${i}`);
    expect(p.pool.garbage).toBeGreaterThan(0); // (not squeezed)
    p.sync();
    same(p, page);
  });

  test('kept: what is gone leaves room for the next, and a context given back is given everything again', () => {
    const gl = fakeGl(), m = new THREE.MeshBasicMaterial();
    const meshes = Array.from({ length: 24 }, (_, i) => tri(i, 1 + (hash(3, 'kept', i) % 60), i % 5 === 0));
    const p = new PoolMesh(m, m, false, gl as unknown as WebGL2RenderingContext, true, true), page = new VertexPool();
    p.pool.reuse = page.reuse = true;
    const both = (fn: (q: VertexPool) => void): void => [p.pool, page].forEach(fn);
    const keys: string[] = [];
    for (let i = 0; i < 4000; i++) {
      const r = hash(9, 'op', i) % 100;
      if (r < 48 || keys.length < 5) {
        both((q) => q.put(`k${i}`, i, meshes[hash(9, 'mesh', i) % 24]!, 1 + (i % 9)));
        keys.push(`k${i}`);
      } else if (r < 90) {
        const k = keys.splice(hash(9, 'rm', i) % keys.length, 1)[0]!;
        both((q) => q.remove(k));
      } else if (r < 98) both((q) => q.setSlot(q.entries.get(keys[i % keys.length]!)!, hash(9, 'v', i) % 3));
      if (hash(9, 'sync', i) % 7 === 0) {
        p.sync();
        if (i % 5 === 0) same(p, page);
      }
      if (i % 900 === 899) {
        // (The card forgets everything it had.)
        for (const b of gl.made) b.deleted = true;
        p.restored();
        p.sync();
        same(p, page);
      }
    }
    // Room is found again: about as much as the page's pool has, not one more for each that ever came.
    expect(p.pool.count).toBe(page.count);
    p.dispose();
  });

  test('(Platform 42) kept in part: a context given back is given those again; the others are gone, to be put here again', () => {
    const gl = fakeGl(), m = new THREE.MeshBasicMaterial();
    const p = new PoolMesh(m, m, false, gl as unknown as WebGL2RenderingContext, true, (key) => key.startsWith('g')), page = new VertexPool();
    p.pool.reuse = page.reuse = true;
    const put = (q: VertexPool, key: string, x: number): void => void q.put(key, 1, tri(x, 40 + x), 3);
    for (const [i, key] of ['i1', 'g1', 'i2', 'g2', 'i3'].entries()) put(p.pool, key, i);
    p.sync();
    p.restored();
    expect([...p.pool.entries.keys()].sort()).toEqual(['g1', 'g2']);
    for (const [i, key] of ['i1', 'i2', 'i3'].entries()) put(p.pool, key, i * 2);
    for (const [key, x] of [['g1', 1], ['g2', 3], ['i1', 0], ['i2', 2], ['i3', 4]] as const) put(page, key, x);
    p.sync();
    same(p, page);
  });

  test('a context given back finds it empty, to be filled again', () => {
    const gl = fakeGl(), m = new THREE.MeshBasicMaterial();
    const p = new PoolMesh(m, m, true, gl as unknown as WebGL2RenderingContext, true), page = new VertexPool();
    p.pool.put('a', 1, tri(1, 9), 4);
    p.sync();
    p.restored();
    expect(p.pool.count).toBe(0);
    for (const q of [p.pool, page]) {
      q.put('b', 2, tri(2, 700), 0);
      q.put('c', 3, tri(4, 3), 2);
    }
    p.sync();
    same(p, page);
  });
});

test('a kept mesh, its loose arrays let go, is packed again the same bytes when somebody has read it', () => {
  const mesh = new MeshBuilder().setColor([13, 200, 77]).tri([0, 0, 0], [0.3, 0, 1], [1, 0.7, 0]).tri([2, 0, 0], [2, 1, 1], [1, 0.2, 5]).build();
  const n = mesh.position.length / 3, pack = (m: typeof mesh) => {
    const p = { normal: new Int8Array(n * 4), color: new Uint8Array(n * 4), ink: new Uint16Array(n * 2) };
    packRange(p, 0, m, 0, n);
    return p;
  };
  const before = pack(mesh), pool = new CardPool(true);
  pool.put('a', 0, mesh);
  expect(Object.getOwnPropertyDescriptor(mesh, 'normal')!.get).toBeDefined();
  expect(pack({ ...mesh })).toEqual(before);
});
