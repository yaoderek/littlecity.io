// (Platform 33) A vertex pool whose vertices are on the card alone. A VertexPool (./pool.ts) keeps every vertex in the
// page too, though the page never reads one again once it is sent: on a big world that was a third of a gigabyte, most of
// what the page really held. Here an entry's packed vertices wait only until the next sync (./poolmesh.ts), go to the
// card straight from the arrays they were made in, and are let go. Growing, compacting and fitting only say where each
// entry lies from now on: the card copies what it has to there, once, however many of them there were in the frame.
//
// If the card loses its context the vertices are gone: the view makes them again from the town (index.ts, on
// 'webglcontextrestored'). What cannot be made again there (the movers, life's own meshes) stays in a VertexPool.

import type { MeshData } from '@/gen/mesh';
import { boundsOf, MIN_CAPACITY, packRange, VertexPool, type Packed, type PoolEntry, type Span } from './pool';

export class CardPool extends VertexPool {
  /** Entries not on the card yet, with their vertices. */
  readonly waiting = new Map<PoolEntry, Packed>();
  /** Where the others lie on the card now (their `offset` once the next sync is done). */
  readonly lies = new Map<PoolEntry, number>();
  /** Entries on the card, or on their way, whose slot is another than the card has. */
  readonly turned = new Set<PoolEntry>();
  /** Retired ranges to be collapsed on the card. */
  gone: Span[] = [];
  /** The entries moved, or the room changed, since the last sync: the card's buffers may have to be made again. */
  moved = false;

  override put(key: string, hash: number, mesh: MeshData, slot?: number): PoolEntry {
    const n = mesh.position.length / 3, { min, max } = boundsOf(mesh.position);
    const packed: Packed = { count: n, position: mesh.position, normal: new Int8Array(n * 4), color: new Uint8Array(n * 4), ink: new Uint16Array(n * 2), mist: 0, min: [...min], max: [...max] };
    packed.mist = packRange(packed, 0, mesh, 0, n);
    return this.putPacked(key, hash, packed, slot);
  }

  /** (The arrays are the pool's until the next sync: not to be written, nor given to a worker.) */
  override putPacked(key: string, hash: number, packed: Packed, slot?: number): PoolEntry {
    const n = packed.count;
    const [offset, keepSlot] = this.admit(key, n, slot);
    const e = this.enter(key, hash, offset, n, keepSlot, packed.mist, packed.min, packed.max);
    if (n > 0) this.waiting.set(e, packed);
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

  /** Everything is on the card, where its entry says. */
  settled(): void {
    for (const e of this.waiting.keys()) this.lies.set(e, e.offset);
    this.waiting.clear();
    this.turned.clear();
    this.gone = [];
    this.moved = false;
    this.takeDirty();
  }

  override compact(): void {
    if (this.garbage === 0) return;
    this.flatIs = false;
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
    this.waiting.clear();
    this.lies.clear();
    this.turned.clear();
    this.gone = [];
  }

  override release(): void {
    this.clear();
    this.setRoom(0);
  }

  protected override retire(e: PoolEntry): void {
    this.note(e);
    if (e.count > 0) {
      this.mark(this.gone, e.offset, e.offset + e.count);
      this.garbage += e.count;
    }
    if (e.beams) this.beamEntries--;
    if (e.solid) this.solidEntries--;
    this.waiting.delete(e);
    this.lies.delete(e);
    this.turned.delete(e);
  }

  protected override reserve(n: number): void {
    if (this.count + n <= this.capacity) return this.maybeCompact();
    this.compact();
    if (this.count + n > this.capacity) this.setRoom(Math.max(MIN_CAPACITY, Math.ceil((this.count + n) * 1.5)));
  }

  private setRoom(capacity: number): void {
    this.capacity = capacity;
    this.generation++;
    this.moved = true;
  }
}
