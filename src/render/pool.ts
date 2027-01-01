// A vertex pool (Look, Stage 1): many meshes packed into one set of GPU
// buffers, drawn with one call. Pure data, no Three.js, so it is unit-tested
// in Node; poolmesh.ts turns a pool into a BufferGeometry.
//
// Each 16 × 16 chunk of static geometry is one pool; props, actors and
// spawned things share another. An entry is one structure, one layer chunk
// or one prop: `put` appends it (and retires the version it replaces),
// `remove` retires it. Retired ranges are collapsed to nothing (their
// positions are zeroed) and reclaimed later by compaction, so an edit costs
// the size of what changed, not the size of the chunk.
//
// The packed vertex (26 bytes):
//   position  3 × float32
//   normal    4 × int8, normalised     xyz, and sway in w
//   color     4 × uint8, normalised    rgb (sRGB), and the pattern id in a (as id / 255)
//   ink       2 × uint16               ink id, and edge distance × EDGE_SCALE
//   slot      1 × uint16               0 = fixed in the world; otherwise a row of the slot table
//                                      (slots.ts) that gives the vertex a matrix and four params

import { MIST } from '@/gen/airborne';
import { PATTERN, type MeshData } from '@/gen/mesh';

/** Bytes a vertex takes (the layout above). */
export const VERTEX_BYTES = 26;
/** `edge` is stored as a uint16 in units of 1 / EDGE_SCALE. */
export const EDGE_SCALE = 256;
const EDGE_MAX = 65535;

export interface PoolEntry {
  readonly key: string;
  hash: number;
  /** First vertex and vertex count. */
  offset: number;
  count: number;
  slot: number;
  /** Holds PATTERN.beam vertices, which the overlay pass draws. */
  beams: boolean;
  /** Holds other vertices, which the page's own pass draws. */
  solid: boolean;
  /** (Platform 33) A ball round its vertices as they were made (its slot moves it: ./cull.ts): the middle and the radius. */
  x: number;
  y: number;
  z: number;
  r: number;
}

/** (Platform 33) A ball something fills or filled, in the space of its slot (0: the world's). */
export interface Change {
  slot: number;
  x: number;
  y: number;
  z: number;
  r: number;
}

/** (Platform 33) A pool's entries that hold anything, in their order in the arrays, four numbers each in two lists. */
export interface Laid {
  n: number;
  /** x, y, z, r (as `PoolEntry`). */
  ball: Float64Array;
  /** First vertex, vertex count, slot, and 1 for solid + 2 for beams. */
  what: Int32Array;
  /** (Fighting 57) Of an entry with a slot: its ball where the slot has it (r below 0: hidden), and the slot's count of moves it was worked out at (0: not yet). Kept by ./cull.ts. */
  lies: Float64Array;
  as: Uint32Array;
}

/** A dirty span of vertices: [start, end). */
export type Span = [start: number, end: number];

export const MIN_CAPACITY = 1536;
/** (Platform 25) The most spans of changes a pool keeps for the card (a span is one upload call). */
const MAX_SPANS = 32;

export class VertexPool {
  capacity = 0;
  /** Vertices in use, retired ones included. Draw this many. */
  count = 0;
  /** Vertices in retired ranges. */
  garbage = 0;
  position = new Float32Array(0);
  normal = new Int8Array(0);
  color = new Uint8Array(0);
  ink = new Uint16Array(0);
  slot = new Uint16Array(0);
  readonly entries = new Map<string, PoolEntry>();
  /** Goes up when the arrays are replaced by larger ones: the GPU buffers must be recreated. */
  generation = 0;
  /** Bounds of everything ever put (they only grow, until compaction). */
  readonly min: [number, number, number] = [Infinity, Infinity, Infinity];
  readonly max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  /** Entries holding beam vertices, and entries or slots that the overlay pass must draw. */
  beamEntries = 0;
  /** Entries the page's own pass must draw: a pool of nothing but smoke has none. */
  solidEntries = 0;
  /** (Platform 22) Goes up with every put, remove and slot set: a pool whose count stays the same has stood still. */
  edits = 0;
  /**
   * (Platform 22) Entries pointed at a slot (not 0). While there are none the slot array is all 0, and the view leaves
   * it off the card (./poolmesh.ts): a chunk's land and pieces stand still, two bytes a vertex for nothing.
   */
  slotted = 0;

  /**
   * (Platform 33) What came, went or changed slot since the view last looked (./ground-patch.ts), each as the ball it is or
   * was in its slot's own space, for a view that asks (`changes` set to a list); null: nobody asks.
   */
  changes: Change[] | null = null;
  /**
   * (Platform 33) Retired ranges are given to the next entry that fits (the view asks it of a big world's movers): what is
   * thrown up by every shot and gone a second later no longer runs the arrays full, to be squeezed or grown (3 to 14 ms of
   * the frame it fell in). An entry's place among the others is then no longer the order they came in.
   */
  reuse = false;
  /** With `reuse`: the retired ranges in order, none touching another. */
  protected holes: Span[] = [];
  /** (Platform 33) Told when something is put here: a pool that held nothing is looked at again (render/index.ts). */
  woke: (() => void) | null = null;
  /** (Platform 33) The entries in the order they lie in the arrays, as `inOrder` last gave them; null: to be made again. */
  protected order: PoolEntry[] | null = null;
  /** (Platform 33) What `laid` last gave, and that it is so still (no entry come, gone, moved in the arrays or pointed at another slot). */
  private flat: Laid = { n: 0, ball: new Float64Array(0), what: new Int32Array(0), lies: new Float64Array(0), as: new Uint32Array(0) };
  protected flatIs = false;

  protected dirty: Span[] = [];
  protected slotDirty: Span[] = [];
  /**
   * (Platform 25) Set by a view that keeps its own buffers on the card (./poolmesh.ts given a context): moving vertices
   * then says how they moved (`plan`) instead of marking them to be sent again.
   */
  cardPlans = false;
  /**
   * (Platform 25) How to make the card's buffers anew from what they hold, since the last takeDirty: runs of
   * [from, to, count] vertices, copied on the card from the old buffers into new ones, after which the marks are sent.
   * Growing keeps what there was ([0, 0, count]); compaction (with `cardPlans`) its moves, and the marks move with the
   * vertices. `planned` false: nothing to make anew, the buffers stay. null: nothing carried, all `count` go up (made
   * again by fitting or giving back). A big pool grown by half, or compacted, sent most of itself again before.
   */
  plan: number[] | null = [];
  planned = false;

  /** Adds or replaces an entry. The entry keeps its slot unless one is given. */
  put(key: string, hash: number, mesh: MeshData, slot?: number): PoolEntry {
    const n = mesh.position.length / 3;
    const [offset, keepSlot] = this.admit(key, n, slot);
    const mist = pack(this, offset, mesh, keepSlot);
    const { min, max } = boundsOf(mesh.position);
    return this.enter(key, hash, offset, n, keepSlot, mist, min, max);
  }

  /**
   * (Platform 23) As put, for a mesh already packed a part at a time (`packSteps`): only copies here, so a big
   * world's wonder of a million vertices goes in without the one long frame of packing it.
   */
  putPacked(key: string, hash: number, packed: Packed, slot?: number): PoolEntry {
    const n = packed.count;
    const [offset, keepSlot] = this.admit(key, n, slot);
    this.position.set(packed.position, offset * 3);
    this.normal.set(packed.normal, offset * 4);
    this.color.set(packed.color, offset * 4);
    this.ink.set(packed.ink, offset * 2);
    this.slot.fill(keepSlot, offset, offset + n);
    return this.enter(key, hash, offset, n, keepSlot, packed.mist, packed.min, packed.max);
  }

  /** Makes way for `n` vertices of an entry (the version it replaces retired): where they go, and its slot. */
  protected admit(key: string, n: number, slot?: number): [offset: number, slot: number] {
    const old = this.entries.get(key);
    const keepSlot = slot ?? old?.slot ?? 0;
    this.edits++;
    this.woke?.();
    if (old) {
      this.retire(old);
      if (old.slot !== 0) this.slotted--;
      this.entries.delete(key); // before reserve(), so a compaction reclaims its range
      this.unlist(old);
      this.flatIs = false;
    }
    const hole = this.takeHole(n);
    if (hole >= 0) return [hole, keepSlot];
    this.reserve(n);
    return [this.count, keepSlot];
  }

  /** A retired range for `n` vertices: the smallest that holds them, or −1. */
  private takeHole(n: number): number {
    let best = -1, room = Infinity;
    for (let i = 0; n > 0 && i < this.holes.length; i++) {
      const size = this.holes[i]![1] - this.holes[i]![0];
      if (size < n || size >= room) continue;
      best = i;
      room = size;
    }
    if (best < 0) return -1;
    const h = this.holes[best]!, at = h[0];
    h[0] += n;
    if (h[0] === h[1]) this.holes.splice(best, 1);
    return at;
  }
  protected addHole(start: number, end: number): void {
    const holes = this.holes;
    let i = holes.length;
    while (i > 0 && holes[i - 1]![0] > start) i--;
    const left = i > 0 && holes[i - 1]![1] === start ? holes[i - 1]! : null, right = i < holes.length && holes[i]![0] === end ? holes[i]! : null;
    if (left && right) {
      left[1] = right[1];
      holes.splice(i, 1);
    } else if (left) left[1] = end;
    else if (right) right[0] = start;
    else holes.splice(i, 0, [start, end]);
    // (At the arrays' end: the end moves back.)
    const last = holes.at(-1)!;
    if (last[1] !== this.count) return;
    holes.pop();
    this.count = last[0];
    this.garbage -= last[1] - last[0];
  }

  /** Notes an entry whose `n` vertices are in place at `offset` (the end, or a retired range), `mist` of them the overlay pass's. */
  protected enter(key: string, hash: number, offset: number, n: number, slot: number, mist: number, min: Triple, max: Triple): PoolEntry {
    const beams = mist > 0, solid = mist < n;
    if (offset === this.count) this.count += n;
    else this.garbage -= n;
    const entry: PoolEntry = { key, hash, offset, count: n, slot, beams, solid, x: 0, y: 0, z: 0, r: 0 };
    this.entries.set(key, entry);
    this.order?.splice(this.placeOf(offset), 0, entry);
    this.flatIs = false;
    if (slot !== 0) this.slotted++;
    if (beams) this.beamEntries++;
    if (solid) this.solidEntries++;
    if (n > 0) {
      this.mark(this.dirty, offset, offset + n);
      this.mark(this.slotDirty, offset, offset + n);
      this.growTo(entry, min, max);
    }
    return entry;
  }

  /** The pool's bounds grown to hold an entry's, and the entry's ball from them. */
  protected growTo(e: PoolEntry, lo: Triple, hi: Triple): void {
    const { min, max } = this;
    for (let a = 0; a < 3; a++) {
      if (lo[a]! < min[a]!) min[a] = lo[a]!;
      if (hi[a]! > max[a]!) max[a] = hi[a]!;
    }
    e.x = (lo[0] + hi[0]) / 2;
    e.y = (lo[1] + hi[1]) / 2;
    e.z = (lo[2] + hi[2]) / 2;
    e.r = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
    this.note(e);
  }
  protected note(e: PoolEntry): void {
    if (e.count > 0) this.changes?.push({ slot: e.slot, x: e.x, y: e.y, z: e.z, r: e.r });
  }

  /** (Platform 43) Where in `order` the entries from `offset` on begin. */
  private placeOf(offset: number): number {
    const list = this.order!;
    let a = 0, b = list.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (list[m]!.offset < offset) a = m + 1;
      else b = m;
    }
    return a;
  }
  /** (Platform 43) An entry taken out of `order`, the rest as they lie: each thing that came or went had all of a pool's thousands sorted again. */
  private unlist(e: PoolEntry): void {
    if (!this.order) return;
    let i = this.placeOf(e.offset);
    while (i < this.order.length && this.order[i] !== e) i++;
    this.order.splice(i, 1);
  }

  /** (Platform 33) The entries in the order their vertices lie in the arrays (the same list until one comes, goes or is made again). */
  inOrder(): readonly PoolEntry[] {
    // (Compacting and fitting move entries but never past one another.)
    return (this.order ??= [...this.entries.values()].sort((a, b) => a.offset - b.offset));
  }

  /** (Platform 33) `inOrder` as flat numbers, for who goes through them all several times a frame (./cull.ts). */
  laid(): Readonly<Laid> {
    const f = this.flat;
    if (this.flatIs) return f;
    const list = this.inOrder();
    if (f.what.length < list.length * 4) {
      const room = Math.ceil(list.length * 1.25) * 4;
      f.ball = new Float64Array(room);
      f.what = new Int32Array(room);
      f.lies = new Float64Array(room);
      f.as = new Uint32Array(room / 4);
    }
    f.as.fill(0);
    let n = 0;
    for (const e of list) {
      if (e.count === 0) continue;
      const o = 4 * n++;
      f.ball[o] = e.x;
      f.ball[o + 1] = e.y;
      f.ball[o + 2] = e.z;
      f.ball[o + 3] = e.r;
      f.what[o] = e.offset;
      f.what[o + 1] = e.count;
      f.what[o + 2] = e.slot;
      f.what[o + 3] = (e.solid ? 1 : 0) | (e.beams ? 2 : 0);
    }
    f.n = n;
    this.flatIs = true;
    return f;
  }

  remove(key: string): boolean {
    const old = this.entries.get(key);
    if (!old) return false;
    this.edits++;
    this.retire(old);
    if (old.slot !== 0) this.slotted--;
    this.entries.delete(key);
    this.unlist(old);
    this.flatIs = false;
    this.maybeCompact();
    return true;
  }

  /** Points every vertex of an entry at a slot (0 = fixed in the world). */
  setSlot(entry: PoolEntry, slot: number): void {
    if (entry.slot === slot) return;
    this.edits++;
    if (this.entries.get(entry.key) === entry) this.slotted += (slot !== 0 ? 1 : 0) - (entry.slot !== 0 ? 1 : 0);
    this.note(entry);
    entry.slot = slot;
    this.flatIs = false;
    this.note(entry);
    this.slot.fill(slot, entry.offset, entry.offset + entry.count);
    this.mark(this.slotDirty, entry.offset, entry.offset + entry.count);
  }

  /** (Platform 25) Anything marked to go to the card since the last takeDirty (most pools, most frames: nothing). */
  hasDirty(): boolean {
    return this.dirty.length > 0 || this.slotDirty.length > 0;
  }

  /** The spans changed since the last call: [position / normal / color / ink spans, slot spans]. */
  takeDirty(): { data: Span[]; slots: Span[] } {
    const out = { data: this.dirty, slots: this.slotDirty };
    this.dirty = [];
    this.slotDirty = [];
    this.plan = [];
    this.planned = false;
    return out;
  }

  /** Squeezes retired ranges out. Offsets change; slots and keys do not. */
  compact(): void {
    if (this.garbage === 0) return;
    this.flatIs = false;
    this.holes = [];
    const live = [...this.entries.values()].sort((a, b) => a.offset - b.offset);
    let at = 0;
    /** (Platform 23) The first vertex that moved: what lies before it is as it was, on the card too. */
    let from = -1;
    /** (Platform 25) The moves, as runs of [from, to, count] (entries side by side moving as far, one run). */
    const runs: number[] = [];
    for (const e of live) {
      if (e.offset !== at) {
        if (from < 0) from = at;
        this.position.copyWithin(at * 3, e.offset * 3, (e.offset + e.count) * 3);
        this.normal.copyWithin(at * 4, e.offset * 4, (e.offset + e.count) * 4);
        this.color.copyWithin(at * 4, e.offset * 4, (e.offset + e.count) * 4);
        this.ink.copyWithin(at * 2, e.offset * 2, (e.offset + e.count) * 2);
        this.slot.copyWithin(at, e.offset, e.offset + e.count);
        const n = runs.length;
        if (n > 0 && runs[n - 3]! + runs[n - 1]! === e.offset && runs[n - 2]! + runs[n - 1]! === at) runs[n - 1]! += e.count;
        else if (e.count > 0) runs.push(e.offset, at, e.count);
        e.offset = at;
      }
      at += e.count;
    }
    const before = this.count;
    this.count = at;
    this.garbage = 0;
    // (Platform 25) A view keeping its own buffers moves them on the card: what moved is not sent, its marks move with it.
    if (this.planMoves(runs, from, before)) return;
    // (Platform 23) Only the moved part goes to the card again (before, all of it: a big chunk's pool, tens of MB in
    // one frame). Nothing is drawn past `count`, so the tail left behind needs nothing. Spans already marked before
    // `from` stay (cut at it).
    const end = from >= 0 ? from : at;
    const keep = (list: Span[]): Span[] => {
      const out = list.filter((d) => d[0] < end).map((d): Span => [d[0], Math.min(d[1], end)]);
      if (from >= 0 && from < at) out.push([from, at]);
      return out;
    };
    this.dirty = keep(this.dirty);
    this.slotDirty = keep(this.slotDirty);
  }

  /**
   * (Platform 25) The vertices moved by `runs` ([from, to, count]; all before `from` stayed where they were; `before`
   * vertices were held) said to the card as its plan, with the marks moved along. Only from the card's buffers as they
   * are (or as growing keeps them): a second move before the card has had the first is sent as before. False: not
   * planned (no view keeps its buffers, nothing moved, or a move already waits), and the caller marks what moved.
   */
  private planMoves(runs: readonly number[], from: number, before: number): boolean {
    const plan = this.plan;
    const kept = plan !== null && (!this.planned || (plan.length === 3 && plan[0] === 0 && plan[1] === 0));
    if (!this.cardPlans || !kept || from < 0) return false;
    const had = this.planned ? plan[2]! : before;
    const next: number[] = [0, 0, Math.min(from, had)];
    for (let i = 0; i < runs.length; i += 3) {
      const n = Math.min(runs[i + 2]!, had - runs[i]!);
      if (n > 0) next.push(runs[i]!, runs[i + 1]!, n);
    }
    this.plan = next;
    this.planned = true;
    const move = (list: Span[]): Span[] => {
      const out: Span[] = [];
      for (const d of list) {
        if (d[0] < from) out.push([d[0], Math.min(d[1], from)]);
        for (let i = 0; i < runs.length; i += 3) {
          const a = Math.max(d[0], runs[i]!), b = Math.min(d[1], runs[i]! + runs[i + 2]!);
          if (b > a) out.push([a - runs[i]! + runs[i + 1]!, b - runs[i]! + runs[i + 1]!]);
        }
      }
      const merged: Span[] = [];
      for (const d of out) this.mark(merged, d[0], d[1]);
      return merged;
    };
    this.dirty = move(this.dirty);
    this.slotDirty = move(this.slotDirty);
    return true;
  }

  /** (Platform 25) The arrays made again with every vertex where it was (grown, or cut to fit): the card's kept as they are. */
  private keepPlace(): void {
    if (this.plan && !this.planned) this.plan = [0, 0, this.count];
    this.planned = true;
  }

  clear(): void {
    if (this.changes) for (const e of this.entries.values()) this.note(e);
    this.entries.clear();
    this.order = null;
    this.flatIs = false;
    this.slotted = 0;
    this.holes = [];
    this.count = 0;
    this.garbage = 0;
    this.beamEntries = 0;
    this.solidEntries = 0;
    this.dirty = [];
    this.slotDirty = [];
    this.min.fill(Infinity);
    this.max.fill(-Infinity);
  }

  /**
   * (Platform 21) Gives back the room the pool grew into but does not use: a pool filled once and seldom changed (a
   * big world's far land) would keep a third more than it holds, on the card and in the page, for good. Only when
   * more than a tenth (and more than MIN_CAPACITY) is spare: the arrays are made again, and the GPU buffers with them.
   * (Platform 22) `share`: the least spare share worth it (a tenth when not given); the view packs a chunk that has
   * stood still a while closer (./index.ts `fitStill`).
   */
  fit(share = 0.1): void {
    this.compact();
    const spare = this.capacity - this.count;
    if (spare <= MIN_CAPACITY || spare <= this.count * share) return;
    const capacity = this.count;
    const cut = <T extends Float32Array | Int8Array | Uint8Array | Uint16Array>(old: T, size: number): T => old.slice(0, capacity * size) as T;
    this.position = cut(this.position, 3);
    this.normal = cut(this.normal, 4);
    this.color = cut(this.color, 4);
    this.ink = cut(this.ink, 2);
    this.slot = cut(this.slot, 1);
    this.capacity = capacity;
    this.generation++;
    // (Platform 25) Every vertex where it was: the card's buffers are cut on the card, the marks kept.
    this.keepPlace();
  }

  /**
   * (Platform 23) As fit, a part a step for a big pool: the live entries copied into tight new arrays `part` vertices
   * a step (each `next()` one part), put in place on the last. False if the pool changed meanwhile (nothing done) or
   * was not worth it. A chunk's pool of two million vertices was 40 ms in one frame.
   */
  *fitSteps(share = 0.1, part = 131072): Generator<void, boolean, void> {
    const edits = this.edits, generation = this.generation, live = this.count - this.garbage;
    const changed = (): boolean => this.edits !== edits || this.generation !== generation || this.count - this.garbage !== live;
    const spare = this.capacity - live;
    if (spare <= MIN_CAPACITY || spare <= live * share) return false;
    const entries = [...this.entries.values()].sort((a, b) => a.offset - b.offset);
    const offsets: number[] = [];
    let at = 0;
    for (const e of entries) {
      offsets.push(at);
      at += e.count;
    }
    // One array at a time, made when its turn comes and filled `part` vertices a step: a big pool's five new arrays
    // made and filled at once were 28 ms.
    type Arr = Float32Array<ArrayBuffer> | Int8Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Uint16Array<ArrayBuffer>;
    const copy = function* (old: Arr, size: number): Generator<void, Arr, void> {
      const to = new (old.constructor as new (n: number) => Arr)(live * size);
      let step = 0;
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i]!;
        // (A wonder's one entry of a million vertices, a part at a time too.)
        for (let v = 0; v < e.count; ) {
          const n = Math.min(e.count - v, Math.max(1, part - step));
          to.set(old.subarray((e.offset + v) * size, (e.offset + v + n) * size), (offsets[i]! + v) * size);
          v += n;
          step += n;
          if (step >= part) {
            step = 0;
            yield;
            if (changed()) return to;
          }
        }
      }
      yield;
      return to;
    };
    const position = (yield* copy(this.position as Float32Array<ArrayBuffer>, 3)) as Float32Array<ArrayBuffer>;
    if (changed()) return false;
    const normal = (yield* copy(this.normal as Int8Array<ArrayBuffer>, 4)) as Int8Array<ArrayBuffer>;
    if (changed()) return false;
    const color = (yield* copy(this.color as Uint8Array<ArrayBuffer>, 4)) as Uint8Array<ArrayBuffer>;
    if (changed()) return false;
    const ink = (yield* copy(this.ink as Uint16Array<ArrayBuffer>, 2)) as Uint16Array<ArrayBuffer>;
    if (changed()) return false;
    const slot = (yield* copy(this.slot as Uint16Array<ArrayBuffer>, 1)) as Uint16Array<ArrayBuffer>;
    if (changed()) return false;
    // (Platform 25) The moves, as compaction says them (entries side by side moving as far, one run).
    const runs: number[] = [];
    let from = -1;
    entries.forEach((e, i) => {
      const to = offsets[i]!, n = runs.length;
      if (e.offset !== to) {
        if (from < 0) from = to;
        if (n > 0 && runs[n - 3]! + runs[n - 1]! === e.offset && runs[n - 2]! + runs[n - 1]! === to) runs[n - 1]! += e.count;
        else if (e.count > 0) runs.push(e.offset, to, e.count);
      }
      e.offset = to;
    });
    this.flatIs = false;
    const before = this.count;
    this.position = position;
    this.normal = normal;
    this.color = color;
    this.ink = ink;
    this.slot = slot;
    this.count = at;
    this.garbage = 0;
    this.holes = [];
    this.capacity = at;
    this.generation++;
    // (Platform 25) Moved on the card as compaction is (nothing moved: cut there); else sent whole, as before.
    if (from < 0) this.keepPlace();
    else if (!this.planMoves(runs, from, before)) {
      this.dirty = [];
      this.slotDirty = [];
      this.plan = null;
      this.planned = true;
    }
    return true;
  }

  /** Empties the pool and gives its arrays back: a big world's chunk gone back to its silhouette (render/stream.ts). */
  release(): void {
    this.clear();
    this.position = new Float32Array(0);
    this.normal = new Int8Array(0);
    this.color = new Uint8Array(0);
    this.ink = new Uint16Array(0);
    this.slot = new Uint16Array(0);
    this.capacity = 0;
    this.generation++;
    this.plan = null;
    this.planned = true;
  }

  protected retire(e: PoolEntry): void {
    this.note(e);
    if (e.count > 0) {
      this.position.fill(0, e.offset * 3, (e.offset + e.count) * 3);
      this.mark(this.dirty, e.offset, e.offset + e.count);
      this.garbage += e.count;
      if (this.reuse) this.addHole(e.offset, e.offset + e.count);
    }
    if (e.beams) this.beamEntries--;
    if (e.solid) this.solidEntries--;
  }

  protected maybeCompact(): void {
    if (this.garbage > 4096 && this.garbage > this.count * 0.4) this.compact();
  }

  /** Makes room for `n` more vertices, reclaiming retired ranges before growing. */
  protected reserve(n: number): void {
    if (this.count + n <= this.capacity) {
      this.maybeCompact();
      return;
    }
    // (Little to be had by squeezing: grown at once.)
    if (!this.reuse || this.garbage > this.count * 0.25) this.compact();
    if (this.count + n <= this.capacity) return;
    const capacity = Math.max(MIN_CAPACITY, Math.ceil((this.count + n) * 1.5));
    const grow = <T extends Float32Array | Int8Array | Uint8Array | Uint16Array>(old: T, size: number): T => {
      const next = new (old.constructor as new (n: number) => T)(capacity * size);
      next.set(old.subarray(0, this.count * size));
      return next;
    };
    this.position = grow(this.position, 3);
    this.normal = grow(this.normal, 4);
    this.color = grow(this.color, 4);
    this.ink = grow(this.ink, 2);
    this.slot = grow(this.slot, 1);
    this.capacity = capacity;
    this.generation++;
    // (Platform 25) The marks are kept: what lies before them is on the card already, copied there into the bigger
    // buffers (`plan`), unless the card's buffers are being made anew another way already.
    this.keepPlace();
  }

  protected mark(list: Span[], start: number, end: number): void {
    for (const s of list) {
      if (start <= s[1] && end >= s[0]) {
        s[0] = Math.min(s[0], start);
        s[1] = Math.max(s[1], end);
        return;
      }
    }
    list.push([start, end]);
    if (list.length <= MAX_SPANS) return;
    // (Platform 25) Too many: the two with the least between them made one. Before, all of them were made one, from
    // the first to the last: a pool's every vertex sent again for a few changes at either end (the movers' pool, 15 MB
    // in one frame back from the map).
    list.sort((a, b) => a[0] - b[0]);
    let at = 1, gap = Infinity;
    for (let i = 1; i < list.length; i++) {
      const g = list[i]![0] - list[i - 1]![1];
      if (g < gap) {
        at = i;
        gap = g;
      }
    }
    list[at - 1]![1] = Math.max(list[at - 1]![1], list[at]![1]);
    list.splice(at, 1);
  }
}

export type Triple = readonly [number, number, number];

/** The bounds of a mesh's vertices. */
export function boundsOf(p: Float32Array): { min: Triple; max: Triple } {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i]!, y = p[i + 1]!, z = p[i + 2]!;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return { min: [x0, y0, z0], max: [x1, y1, z1] };
}

/** True if a mesh holds beam or mist vertices, which the overlay pass draws. */
export function hazy(mesh: MeshData): boolean {
  return mesh.pattern.some(isHaze);
}
/** As the shader reads it: the pattern without its AIRBORNE bit (src/gen/airborne.ts). */
const isHaze = (pattern: number): boolean => (pattern & 127) === PATTERN.beam || (pattern & 127) === MIST;

/** Writes a mesh into the pool's arrays at a vertex offset. Returns how many of its vertices are beam or mist (the overlay pass's). */
function pack(pool: VertexPool, offset: number, mesh: MeshData, slot: number): number {
  const n = mesh.position.length / 3;
  pool.position.set(mesh.position, offset * 3);
  const mist = packRange(pool, offset, mesh, 0, n);
  pool.slot.fill(slot, offset, offset + n);
  return mist;
}

/** Vertices [from, to) of a mesh packed into normal, colour and ink arrays at `offset` + their index. Their mist and beams. */
export function packRange(into: { normal: Int8Array; color: Uint8Array; ink: Uint16Array }, offset: number, mesh: MeshData, from: number, to: number): number {
  const { normal, color, ink } = into;
  const mn = mesh.normal, mc = mesh.color, mp = mesh.pattern, mi = mesh.inkId, me = mesh.edge, ms = mesh.sway;
  let mist = 0;
  for (let v = from; v < to; v++) {
    const o4 = (offset + v) * 4;
    normal[o4] = Math.round(mn[v * 3]! * 127);
    normal[o4 + 1] = Math.round(mn[v * 3 + 1]! * 127);
    normal[o4 + 2] = Math.round(mn[v * 3 + 2]! * 127);
    normal[o4 + 3] = Math.round(ms[v]! * 127);
    color[o4] = mc[v * 3]!;
    color[o4 + 1] = mc[v * 3 + 1]!;
    color[o4 + 2] = mc[v * 3 + 2]!;
    const pattern = mp[v]!;
    color[o4 + 3] = pattern;
    if (isHaze(pattern)) mist++;
    const o2 = (offset + v) * 2;
    ink[o2] = mi[v]!;
    const e = me[v]! * EDGE_SCALE;
    ink[o2 + 1] = e >= EDGE_MAX ? EDGE_MAX : e <= 0 ? 0 : Math.round(e);
  }
  return mist;
}

/** (Platform 23) A mesh packed as the pool holds it, outside any pool (`putPacked` copies it in). */
export interface Packed {
  count: number;
  /** The mesh's own positions (not copied). */
  position: Float32Array;
  normal: Int8Array;
  color: Uint8Array;
  ink: Uint16Array;
  mist: number;
  min: [number, number, number];
  max: [number, number, number];
}

/** (Platform 35) A mesh's arrays from its packed ones (all but the positions): as fine as the card has them, and packed again the same. */
export function unpackInto({ count: n, normal: pn, color: pc, ink }: Packed): Omit<MeshData, 'position'> {
  const m = { normal: new Float32Array(n * 3), color: new Uint8Array(n * 3), pattern: new Uint8Array(n), inkId: new Uint16Array(n), edge: new Float32Array(n), sway: new Float32Array(n) };
  for (let v = 0; v < n; v++) {
    for (let d = 0; d < 3; d++) {
      m.normal[v * 3 + d] = pn[v * 4 + d]! / 127;
      m.color[v * 3 + d] = pc[v * 4 + d]!;
    }
    m.sway[v] = pn[v * 4 + 3]! / 127;
    m.pattern[v] = pc[v * 4 + 3]!;
    m.inkId[v] = ink[v * 2]!;
    m.edge[v] = ink[v * 2 + 1]! / EDGE_SCALE;
  }
  return m;
}

/** (Platform 23) Vertices packed a step: a few milliseconds' worth. */
export const PACK_PART = 32768;

/**
 * (Platform 23) A mesh packed `part` vertices a step (each `next()` one part; the last returns it): the same bytes
 * `put` writes, made over several frames.
 */
export function* packSteps(mesh: MeshData, part = PACK_PART): Generator<void, Packed, void> {
  const n = mesh.position.length / 3;
  const packed: Packed = {
    count: n,
    position: mesh.position,
    normal: new Int8Array(n * 4),
    color: new Uint8Array(n * 4),
    ink: new Uint16Array(n * 2),
    mist: 0,
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  };
  for (let v = 0; v < n; v += part) {
    const to = Math.min(n, v + part);
    packed.mist += packRange(packed, 0, mesh, v, to);
    const p = mesh.position, { min, max } = packed;
    for (let i = v * 3; i < to * 3; i += 3) {
      const x = p[i]!, y = p[i + 1]!, z = p[i + 2]!;
      if (x < min[0]) min[0] = x;
      if (x > max[0]) max[0] = x;
      if (y < min[1]) min[1] = y;
      if (y > max[1]) max[1] = y;
      if (z < min[2]) min[2] = z;
      if (z > max[2]) max[2] = z;
    }
    if (to < n) yield;
  }
  return packed;
}
