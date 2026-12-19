// (Tiles 1) What is built of each tile (docs/performance/05-quadtree-tiles.md §4.4): one record per tile in typed
// arrays (state, bytes, the content hash it was built at, the frame it was last drawn, its measured error), and an
// LRU over a memory budget. Eviction never takes a tile drawn this frame, the ancestor that stands in for a drawn
// region, or a tile the caller keeps (the root). Pure: the view frees the geometry in `onEvict`.

import { sortIndicesBy } from './sort';

/** A tile's state. `stale`: built from an old picture of the world; it keeps drawing until its rebuild is in. */
export const TILE = { absent: 0, queued: 1, building: 2, ready: 3, stale: 4 } as const;
export type TileState = (typeof TILE)[keyof typeof TILE];

export class TileCache {
  readonly state: Uint8Array;
  readonly bytes: Float64Array;
  readonly hash: Float64Array;
  readonly used: Uint32Array;
  readonly error: Float32Array;
  /** Frame stamp of the tiles pinned this frame (stand-in ancestors, the root). */
  private readonly pinned: Uint32Array;
  /** Bytes held by all ready and stale tiles. */
  held = 0;
  /** Tiles evicted so far (the view's stats). */
  evictions = 0;
  /** Goes up with every change of a tile's state (a cut over the same states and view would come out the same). */
  version = 0;

  constructor(
    /** Tiles in all (Quadtree.total). */
    readonly total: number,
    /** A key's flat index (Quadtree.index). */
    private readonly indexOf: (key: number) => number,
    /** The keys by flat index (Quadtree.keys). */
    private readonly keys: Int32Array,
  ) {
    this.state = new Uint8Array(total);
    this.bytes = new Float64Array(total);
    this.hash = new Float64Array(total).fill(NaN);
    this.used = new Uint32Array(total);
    this.error = new Float32Array(total).fill(NaN);
    this.pinned = new Uint32Array(total);
  }

  stateOf(key: number): TileState {
    const i = this.indexOf(key);
    return (i < 0 ? TILE.absent : this.state[i]!) as TileState;
  }
  /** Built (stale counts: it still draws). */
  ready(key: number): boolean {
    const i = this.indexOf(key);
    return i >= 0 && this.state[i]! >= TILE.ready;
  }
  isStale(key: number): boolean {
    const i = this.indexOf(key);
    return i >= 0 && this.state[i] === TILE.stale;
  }

  /** A tile's build was asked for. */
  queue(key: number): void {
    const i = this.indexOf(key);
    if (i >= 0 && this.state[i] === TILE.absent) {
      this.state[i] = TILE.queued;
      this.version++;
    }
  }
  /** A tile's content is in: `bytes` of it, built at `hash`, with its measured error. */
  set(key: number, bytes: number, hash: number, error: number): void {
    const i = this.indexOf(key);
    if (i < 0) return;
    if (this.state[i]! >= TILE.ready) this.held -= this.bytes[i]!;
    this.state[i] = TILE.ready;
    this.bytes[i] = bytes;
    this.hash[i] = hash;
    this.error[i] = error;
    this.held += bytes;
    this.version++;
  }
  /** Built from an old picture: keeps drawing until rebuilt. */
  stale(key: number): void {
    const i = this.indexOf(key);
    if (i >= 0 && this.state[i] === TILE.ready) {
      this.state[i] = TILE.stale;
      this.version++;
    }
  }
  /** Taken down (evicted, or under a full chunk). */
  drop(key: number): void {
    const i = this.indexOf(key);
    if (i < 0) return;
    if (this.state[i]! >= TILE.ready) this.held -= this.bytes[i]!;
    if (this.state[i] !== TILE.absent) this.version++;
    this.state[i] = TILE.absent;
    this.bytes[i] = 0;
    this.hash[i] = NaN;
    this.error[i] = NaN;
  }
  /** Drawn this frame. */
  touch(key: number, frame: number): void {
    const i = this.indexOf(key);
    if (i >= 0) this.used[i] = frame;
  }
  /** Kept this frame whatever its age (an ancestor standing in for a drawn region, the root). */
  pin(key: number, frame: number): void {
    const i = this.indexOf(key);
    if (i >= 0) this.pinned[i] = frame;
  }

  /**
   * Evicts the least recently drawn tiles until at most `budget` bytes are held. Never a tile drawn or pinned this
   * `frame`, nor one `keep` says to keep. Returns the bytes freed. Sorts only when over budget (seldom).
   */
  evict(budget: number, frame: number, onEvict: (key: number) => void, keep?: (key: number) => boolean): number {
    if (this.held <= budget) return 0;
    // (Tiles 5) Over budget with nothing it may let go (every tile drawn, pinned or kept) it is asked again every frame:
    // the candidates go into arrays made once, sorted without making any (it was an array and a sort a frame).
    const order = (this.order ??= new Int32Array(this.total)), spare = (this.spare ??= new Int32Array(this.total));
    let n = 0;
    for (let i = 0; i < this.total; i++) {
      if (this.state[i]! < TILE.ready || this.used[i] === frame || this.pinned[i] === frame) continue;
      if (keep && keep(this.keys[i]!)) continue;
      order[n++] = i;
    }
    const sorted = sortIndicesBy(order, n, this.used, spare);
    let freed = 0;
    for (let j = 0; j < n; j++) {
      if (this.held <= budget) break;
      const i = sorted[j]!;
      const k = this.keys[i]!, b = this.bytes[i]!;
      this.drop(k);
      freed += b;
      this.evictions++;
      onEvict(k);
    }
    return freed;
  }
  private order: Int32Array | null = null;
  private spare: Int32Array | null = null;
}
