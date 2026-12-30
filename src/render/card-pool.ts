// (Platform 33) A vertex pool whose vertices are on the card alone. A VertexPool (./pool.ts) keeps every vertex in the
// page too, though the page never reads one again once it is sent: on a big world that was a third of a gigabyte, most of
// what the page really held. Here an entry's packed vertices wait only until the next sync (./poolmesh.ts), go to the
// card straight from the arrays they were made in, and are let go. Growing, compacting and fitting only say where each
// entry lies from now on: the card copies what it has to there, once, however many of them there were in the frame.
//
// If the card loses its context the vertices are gone: the view makes them again from the town (index.ts, on
// 'webglcontextrestored'). What cannot be made again there (the movers, life's own meshes, and what stands about) is
// `kept`: packed, once for every ship, person or tree made from the same mesh, and sent from there again. (Platform 42) The things of
// the town's dressing in the same pool are each a mesh of their own, and the town makes them again: a pool may keep only some (`keeps`).

import type { MeshData } from '@/gen/mesh';
import { boundsOf, hazy, MIN_CAPACITY, packRange, unpackInto, VertexPool, type Packed, type PoolEntry, type Span } from './pool';

/** Vertices from which a pool is a big one (13 MB on the card). */
const BIG = 500_000;
/** The packed vertices of a mesh that is kept, for as long as it is: many entries are made from one. */
const packedOf = new WeakMap<MeshData, Packed>();
const LOOSE = ['normal', 'color', 'pattern', 'inkId', 'edge', 'sway'] as const;
/**
 * (Platform 35) A mesh that is kept packed lets go of the arrays it was packed from: whoever made it (a ship, a person,
 * a lamp) holds it for the next one of its kind, and the pool asks for no more than the packed ones. It was held twice,
 * 38 bytes a vertex loose and 24 packed. Somebody who reads one all the same (a mesh joined into another) finds
 * them unpacked again, and packed once more they are the same bytes.
 */
function spend(mesh: MeshData, packed: Packed): void {
  if (!Object.isExtensible(mesh)) return;
  const back = (): void => {
    const loose = unpackInto(packed);
    for (const k of LOOSE) Object.defineProperty(mesh, k, { value: loose[k], writable: true, enumerable: true, configurable: true });
  };
  for (const k of LOOSE)
    Object.defineProperty(mesh, k, {
      enumerable: true,
      configurable: true,
      get: () => (back(), mesh[k]),
      set: (v: never) => (back(), void (mesh[k] = v)),
    });
}
/** `hazy` (./pool.ts), without unpacking a mesh for it. */
export function isHazy(mesh: MeshData): boolean {
  const packed = packedOf.get(mesh);
  return packed ? packed.mist > 0 : hazy(mesh);
}

/**
 * (Platform 42) Of what is kept, the places and the normals once for every mesh of the same shape: crews, garrisons and pieces of ships are
 * built one by one in their own colours, seven thousand meshes of a thousand shapes in the last battle, 40 MB of them the same numbers.
 * Known by a hash and then number by number; a shape is let go with the last mesh made of it.
 */
const shapes = new Map<number, WeakRef<Float32Array | Int8Array>>();
const forgotten = typeof FinalizationRegistry === 'function' ? new FinalizationRegistry<number>((h) => void (shapes.get(h)?.deref() ?? shapes.delete(h))) : null;
function shared<T extends Float32Array | Int8Array>(a: T): T {
  if (!forgotten || a.length === 0 || a.byteOffset % 4 !== 0 || a.byteLength % 4 !== 0) return a;
  const bits = new Int32Array(a.buffer, a.byteOffset, a.byteLength / 4);
  let h = bits.length;
  for (let i = 0; i < bits.length; i++) h = Math.imul(h ^ bits[i]!, 16777619) ^ (h >>> 15);
  const had = shapes.get(h)?.deref();
  if (had === a) return a;
  if (had && had.constructor === a.constructor && had.byteLength === a.byteLength) {
    const was = new Int32Array(had.buffer, had.byteOffset, bits.length);
    let i = 0;
    while (i < bits.length && was[i] === bits[i]) i++;
    if (i === bits.length) return had as T;
  }
  if (!had) {
    shapes.set(h, new WeakRef(a));
    forgotten.register(a, h);
  }
  return a;
}

export class CardPool extends VertexPool {
  /** What each entry is made of (`keeps`), to be sent again after a lost context. */
  private readonly kept: Map<PoolEntry, Packed> | null;
  /** Entries not on the card yet, with their vertices. */
  readonly waiting = new Map<PoolEntry, Packed>();
  /** The one of them that is part sent (./poolmesh.ts `sync` with a `room`), and how many of its vertices are there. */
  begun: PoolEntry | null = null;
  begunTo = 0;
  /** Where the others, and that one, lie on the card now (their `offset` once the next sync is done). */
  readonly lies = new Map<PoolEntry, number>();
  /** Entries on the card, or on their way, whose slot is another than the card has. */
  readonly turned = new Set<PoolEntry>();
  /** Retired ranges to be collapsed on the card. */
  gone: Span[] = [];
  /** The entries moved, or the room changed, since the last sync: the card's buffers may have to be made again. */
  moved = false;

  /** `keeps`: whether it keeps what its entries are made of; or which of them, by key. */
  constructor(private readonly keeps: boolean | ((key: string) => boolean) = false) {
    super();
    this.kept = keeps ? new Map() : null;
  }

  override put(key: string, hash: number, mesh: MeshData, slot?: number): PoolEntry {
    return this.putPacked(key, hash, this.pack(mesh, this.keepsOne(key)), slot);
  }

  private keepsOne(key: string): boolean {
    return typeof this.keeps === 'function' ? this.keeps(key) : this.keeps;
  }

  /** What an entry is made of (a pool that keeps it). */
  madeOf(e: PoolEntry): Packed | undefined {
    return this.kept?.get(e);
  }

  /** A mesh packed as the pool takes it: once for all that are made from it, where the pool keeps them. */
  pack(mesh: MeshData, keep = this.kept !== null): Packed {
    const had = this.kept ? packedOf.get(mesh) : undefined;
    if (had) return had;
    const n = mesh.position.length / 3, { min, max } = boundsOf(mesh.position);
    const packed: Packed = { count: n, position: mesh.position, normal: new Int8Array(n * 4), color: new Uint8Array(n * 4), ink: new Uint16Array(n * 2), mist: 0, min: [...min], max: [...max] };
    packed.mist = packRange(packed, 0, mesh, 0, n);
    if (keep) {
      const same = shared(packed.position);
      if (same !== packed.position && Object.isExtensible(mesh)) mesh.position = packed.position = same;
      packed.normal = shared(packed.normal);
      packedOf.set(mesh, packed);
      spend(mesh, packed);
    }
    return packed;
  }

  /** (The arrays are the pool's until the next sync: not to be written, nor given to a worker.) */
  override putPacked(key: string, hash: number, packed: Packed, slot?: number): PoolEntry {
    const n = packed.count;
    const [offset, keepSlot] = this.admit(key, n, slot);
    const e = this.enter(key, hash, offset, n, keepSlot, packed.mist, packed.min, packed.max);
    if (n > 0) {
      this.waiting.set(e, packed);
      if (this.keepsOne(key)) this.kept?.set(e, packed);
    }
    return e;
  }

  override setSlot(entry: PoolEntry, slot: number): void {
    if (entry.slot === slot) return;
    super.setSlot(entry, slot);
    if (this.lies.has(entry)) this.turned.add(entry);
  }

  override hasDirty(): boolean {
    return this.moved || this.waiting.size > 0 || this.turned.size > 0 || this.gone.length > 0;
  }

  /** Vertices still to be sent. */
  get toSend(): number {
    let n = this.begun ? -this.begunTo : 0;
    for (const e of this.waiting.keys()) n += e.count;
    return n;
  }

  /** An entry's first `to` vertices are on the card, where it says: all of them, unless a frame's room ran out in it. */
  sent(e: PoolEntry, to = e.count): void {
    this.lies.set(e, e.offset);
    if (to < e.count) {
      this.begun = e;
      this.begunTo = to;
      return;
    }
    this.waiting.delete(e);
    if (this.begun === e) this.forget();
  }
  private forget(): void {
    this.begun = null;
    this.begunTo = 0;
  }

  /** The card is as the entries say, but for what still waits. */
  settled(): void {
    this.turned.clear();
    this.gone = [];
    this.moved = false;
    this.takeDirty();
  }

  /** The card has lost everything: what is kept waits to be sent once more; the rest is gone, to be put here again. */
  again(): void {
    if (!this.kept) return this.clear();
    for (const e of [...this.entries.values()]) if (e.count > 0 && !this.kept.has(e)) this.remove(e.key);
    this.forget();
    this.lies.clear();
    this.turned.clear();
    this.gone = [];
    for (const [e, packed] of this.kept) this.waiting.set(e, packed);
    this.moved = true;
  }

  override compact(): void {
    if (this.garbage === 0) return;
    this.flatIs = false;
    this.holes = [];
    let at = 0;
    for (const e of this.inOrder()) {
      if (e.offset !== at) {
        e.offset = at;
        this.moved = true;
      }
      at += e.count;
    }
    this.count = at;
    this.garbage = 0;
    // (What was retired lies past the end now, or under what moved there.)
    this.gone = [];
  }

  override fit(share = 0.1): void {
    this.compact();
    const spare = this.capacity - this.count;
    if (spare <= MIN_CAPACITY || spare <= this.count * share) return;
    this.setRoom(this.count);
  }

  // eslint-disable-next-line require-yield
  override *fitSteps(share = 0.1): Generator<void, boolean, void> {
    const room = this.capacity;
    this.fit(share);
    return this.capacity !== room;
  }

  override clear(): void {
    super.clear();
    this.forget();
    this.waiting.clear();
    this.lies.clear();
    this.turned.clear();
    this.gone = [];
    this.kept?.clear();
  }

  override release(): void {
    this.clear();
    this.setRoom(0);
  }

  protected override retire(e: PoolEntry): void {
    this.note(e);
    if (e.count > 0) {
      // (Not `mark`: past so many spans that makes two of them one, with what lies between. Here that would be collapsed too.)
      const last = this.gone.at(-1);
      if (last && last[1] === e.offset) last[1] += e.count;
      else this.gone.push([e.offset, e.offset + e.count]);
      this.garbage += e.count;
      if (this.reuse) this.addHole(e.offset, e.offset + e.count);
    }
    if (e.beams) this.beamEntries--;
    if (e.solid) this.solidEntries--;
    if (this.begun === e) this.forget();
    this.waiting.delete(e);
    this.lies.delete(e);
    this.turned.delete(e);
    this.kept?.delete(e);
  }

  protected override reserve(n: number): void {
    if (this.count + n <= this.capacity) return this.maybeCompact();
    // (With holes: little to be had by squeezing, it is given room at once.)
    if (!this.reuse || this.garbage > this.count * 0.25) this.compact();
    // (A big one by a quarter: what it holds is copied on the card, so growing more often costs little, and room for nothing a lot.)
    if (this.count + n > this.capacity) this.setRoom(Math.max(MIN_CAPACITY, Math.ceil((this.count + n) * (this.count > BIG ? 1.25 : 1.5))));
  }

  private setRoom(capacity: number): void {
    this.capacity = capacity;
    this.generation++;
    this.moved = true;
  }
}
