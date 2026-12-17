// (Platform 25) A pool that keeps its own buffers on the card (PoolMesh given a context): after any puts, removes, slots,
// compactions, growing, fitting and giving back, synced now and then, every buffer on the card holds just what the pool
// holds, and a pool grown is copied on the card, not sent whole. The card here is a stand-in that keeps bytes.
import { describe, expect, test } from 'vitest';
import * as THREE from 'three';
import { hash } from '@/core/rand';
import { MeshBuilder, PATTERN } from '@/gen/mesh';
import { PoolMesh } from './poolmesh';

const COPY_READ_BUFFER = 0x8f36, COPY_WRITE_BUFFER = 0x8f37;
class FakeBuffer {
  bytes = new Uint8Array(0);
  deleted = false;
}
/** The calls a pool makes, on bytes; counts what was sent from the page and what was copied on the card. */
function fakeGl() {
  const bound = new Map<number, FakeBuffer | null>();
  const live = (t: number): FakeBuffer => {
    const b = bound.get(t);
    if (!b || b.deleted) throw new Error(`no live buffer bound to ${t}`);
    return b;
  };
  const gl = {
    COPY_READ_BUFFER, COPY_WRITE_BUFFER, STATIC_DRAW: 0x88e4, DYNAMIC_DRAW: 0x88e8,
    sent: 0,
    copied: 0,
    buffers: [] as FakeBuffer[],
    createBuffer(): FakeBuffer {
      const b = new FakeBuffer();
      gl.buffers.push(b);
      return b;
    },
    deleteBuffer(b: FakeBuffer | null): void {
      if (b) b.deleted = true;
    },
    bindBuffer(t: number, b: FakeBuffer | null): void {
      bound.set(t, b);
    },
    bufferData(t: number, size: number | ArrayBufferView, _usage: number): void {
      if (typeof size !== 'number') throw new Error('a pool never sends a whole array with bufferData');
      live(t).bytes = new Uint8Array(size);
    },
    bufferSubData(t: number, dst: number, src: ArrayBufferView & { BYTES_PER_ELEMENT: number }, srcOffset: number, length: number): void {
      if (!(length > 0)) throw new Error('a length of 0 sends the rest of the array');
      const per = src.BYTES_PER_ELEMENT;
      const from = new Uint8Array(src.buffer, src.byteOffset + srcOffset * per, length * per);
      const b = live(t);
      if (dst + from.length > b.bytes.length) throw new Error('past the end of the buffer');
      b.bytes.set(from, dst);
      gl.sent += from.length;
    },
    copyBufferSubData(r: number, w: number, ro: number, wo: number, size: number): void {
      const a = live(r), b = live(w);
      if (a === b) throw new Error('copy within one buffer');
      b.bytes.set(a.bytes.subarray(ro, ro + size), wo);
      gl.copied += size;
    },
  };
  return gl;
}

const tri = (x: number, n: number) => {
  const m = new MeshBuilder({ ink: 'a' }).setColor([(x * 7) & 255, 40, 90]).setPattern(PATTERN.brick);
  for (let i = 0; i < n; i++) m.tri([x + i, 0, 0], [x + i, 1, 0], [x + i + 1, 0, 1]);
  return m.build();
};

/** Every array on the card is the pool's, over the vertices it holds. */
function cardIsPool(p: PoolMesh): void {
  const g = p.mesh.geometry;
  const pool = p.pool;
  const arrays = { position: pool.position, normal: pool.normal, color: pool.color, ink: pool.ink, slot: pool.slot } as const;
  for (const [name, arr] of Object.entries(arrays)) {
    const a = g.getAttribute(name) as unknown as THREE.GLBufferAttribute;
    expect(a.isGLBufferAttribute, name).toBe(true);
    const buf = a.buffer as unknown as FakeBuffer;
    expect(buf.deleted, `${name} deleted`).toBe(false);
    const per = arr.length / Math.max(1, pool.capacity);
    const want = new Uint8Array(arr.buffer, arr.byteOffset, pool.count * per * arr.BYTES_PER_ELEMENT);
    // A pool with no slot draws with the shared zeros (a retired entry's slot is never drawn: its vertices are collapsed).
    const have = buf.bytes.subarray(0, want.length);
    expect(have.length, name).toBe(want.length);
    let same = true;
    if (name === 'slot') {
      // The slots read are the live entries' (a retired range is collapsed, its slot never read; a pool with no slot
      // reads the shared zeros).
      for (const e of pool.entries.values()) for (let v = e.offset * 2; v < (e.offset + e.count) * 2 && same; v++) same = have[v] === want[v];
    } else for (let i = 0; i < want.length && same; i++) same = have[i] === want[i];
    expect(same, `${name}: the card is the pool's`).toBe(true);
  }
}

describe('a pool with its own buffers on the card (Platform 25)', () => {
  test('after every kind of change, synced now and then, the card holds what the pool holds', () => {
    const gl = fakeGl();
    const m = new THREE.MeshBasicMaterial();
    for (let seed = 1; seed <= 6; seed++) {
      const p = new PoolMesh(m, m, true, gl as unknown as WebGL2RenderingContext);
      const keys: string[] = [];
      for (let i = 0; i < 1500; i++) {
        const r = hash(seed, 'op', i) % 100;
        if (r < 45 || keys.length < 5) {
          const k = `k${i}`;
          p.pool.put(k, i, tri(i % 50, 1 + (hash(seed, 'n', i) % 40)), hash(seed, 's', i) % 4 === 0 ? 1 + (i % 9) : undefined);
          keys.push(k);
        } else if (r < 75) {
          const k = keys.splice(hash(seed, 'rm', i) % keys.length, 1)[0]!;
          p.pool.remove(k);
        } else if (r < 85) {
          const e = p.pool.entries.get(keys[hash(seed, 'sl', i) % keys.length]!);
          if (e) p.pool.setSlot(e, hash(seed, 'v', i) % 3);
        } else if (r < 87) p.pool.compact();
        else if (r < 88) p.pool.fit();
        else if (r < 89) {
          // Fitted a part a step, synced between steps as frames would.
          const steps = p.pool.fitSteps(0.05, 200);
          for (let st = steps.next(); !st.done; st = steps.next()) if (hash(seed, 'fs', i, st.done ? 1 : 0) % 3 === 0) p.sync();
        }
        else if (r < 89.5 && i % 7 === 0) {
          p.pool.release();
          keys.length = 0;
        }
        if (hash(seed, 'sync', i) % 5 === 0) {
          p.sync();
          cardIsPool(p);
        }
      }
      p.sync();
      cardIsPool(p);
      p.dispose();
    }
  });

  test('a pool grown is copied on the card, and only its changes are sent', () => {
    const gl = fakeGl();
    const m = new THREE.MeshBasicMaterial();
    const p = new PoolMesh(m, m, false, gl as unknown as WebGL2RenderingContext);
    for (let i = 0; i < 2000; i++) p.pool.put(`a${i}`, i, tri(i % 50, 12));
    p.sync();
    cardIsPool(p);
    // Filled to its room, then a little more: it grows.
    const room = p.pool.capacity;
    let i = 0;
    while (p.pool.count + 36 <= room) p.pool.put(`b${i}`, i, tri(i++ % 50, 12));
    p.sync();
    const gen = p.pool.generation;
    gl.sent = 0;
    gl.copied = 0;
    p.pool.put('grows', 1, tri(3, 40));
    expect(p.pool.generation).toBe(gen + 1);
    p.sync();
    cardIsPool(p);
    // Copied on the card: what it held. Sent: the one new entry's 120 vertices of 26 bytes, not the pool.
    expect(gl.copied).toBeGreaterThan(room * 20);
    expect(gl.sent).toBe(120 * (12 + 4 + 4 + 4));
  });

  test('a few changes at either end send those, not everything between', () => {
    const gl = fakeGl();
    const m = new THREE.MeshBasicMaterial();
    const p = new PoolMesh(m, m, false, gl as unknown as WebGL2RenderingContext);
    for (let i = 0; i < 3000; i++) p.pool.put(`a${i}`, i, tri(i % 50, 12));
    p.sync();
    gl.sent = 0;
    // Twenty removed here and there (not enough to compact), and twenty put at the end.
    for (let i = 0; i < 20; i++) p.pool.remove(`a${i * 150}`);
    for (let i = 0; i < 20; i++) p.pool.put(`b${i}`, i, tri(i, 12));
    p.sync();
    cardIsPool(p);
    expect(gl.sent).toBeLessThan(p.pool.count * 24 * 0.1);
  });

  test('a compacted pool is moved on the card, not sent again', () => {
    const gl = fakeGl();
    const m = new THREE.MeshBasicMaterial();
    const p = new PoolMesh(m, m, false, gl as unknown as WebGL2RenderingContext);
    for (let i = 0; i < 3000; i++) p.pool.put(`a${i}`, i, tri(i % 50, 12), i === 5 ? 2 : undefined);
    p.sync();
    gl.sent = 0;
    gl.copied = 0;
    // Twenty taken out here and there in the first half, a few slots set and entries put, then compacted: everything
    // after the first gap moves.
    for (let i = 0; i < 1500; i += 75) p.pool.remove(`a${i}`);
    for (let i = 0; i < 10; i++) p.pool.setSlot(p.pool.entries.get(`a${2001 + i * 7}`)!, 3);
    for (let i = 0; i < 10; i++) p.pool.put(`b${i}`, i, tri(i, 12));
    p.pool.compact();
    p.sync();
    cardIsPool(p);
    expect(gl.copied).toBeGreaterThan(p.pool.count * 20);
    expect(gl.sent).toBeLessThan(p.pool.count * 26 * 0.05);
    // And compacted and grown in the same go (a few gone, then put on until there is no room): moved on the card too.
    for (let i = 1501; i < 1700; i += 66) p.pool.remove(`a${i}`);
    let i = 0;
    while (p.pool.capacity - p.pool.count > 400) p.pool.put(`c${i}`, i, tri(i++ % 50, 12));
    p.sync();
    const gen = p.pool.generation;
    gl.sent = 0;
    let k = 0;
    while (p.pool.generation === gen && k < 200) p.pool.put(`d${k}`, k, tri(k++, 12));
    expect(p.pool.generation).toBe(gen + 1);
    p.sync();
    cardIsPool(p);
    // Sent: the new entries (36 vertices of 26 bytes each), and the gaps' zeros; not the pool.
    expect(gl.sent).toBeLessThan(k * 36 * 26 + 4 * 36 * 26);
  });
});
