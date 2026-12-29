// (Platform 35) A phone's moving things that nobody sees, off the card. At home in a grown Empire the movers' pool held 1.9
// million vertices, 1.3 million of them hidden till a fight or a voyage wants them, or far over the sea: 35 MB of buffer,
// copied each time it grew as the town came in. Here such a one is only noted, with its packed vertices (which the page
// keeps in any case: ./card-pool.ts), and goes back to the pool in the frame it can be seen, before that frame is drawn.
// Its slot is its own all the while: whoever moves it knows nothing of this. Pure: no Three.js.

import { ballAt, CULL_MARGIN, type Ball, type Sides } from './cull';
import type { CardPool } from './card-pool';
import type { Packed } from './pool';

/** Fewer vertices than this are not worth the coming and going. */
export const LEAST = 300;
/** Columns past the view's sides a thing must lie to be put off the card, and to be brought back. */
const OFF = 48, BACK = 12;
/** Frames between two looks at who may go, and how many looks in a row must find it unseen. */
const LOOK = 30, LOOKS = 6;

interface Away extends Ball {
  hash: number;
  slot: number;
  packed: Packed;
}

export class Parked {
  private readonly away = new Map<string, Away>();
  /** How many looks in a row found an entry unseen. */
  private unseen = new Map<string, number>();
  private readonly ball = new Float64Array(4);
  private frames = 0;
  /** How many looks in a row found the pool with far more room than it uses. */
  private roomy = 0;

  constructor(private readonly pool: CardPool) {}

  /** Things off the card, and their vertices. */
  get held(): { n: number; vertices: number } {
    let vertices = 0;
    for (const a of this.away.values()) vertices += a.packed.count;
    return { n: this.away.size, vertices };
  }

  /** Put into the pool, or kept off the card until the next `frame` finds it in view. */
  put(key: string, hash: number, packed: Packed, slot: number): void {
    this.remove(key);
    if (packed.count < LEAST) return void this.pool.putPacked(key, hash, packed, slot);
    this.pool.remove(key);
    this.note(key, hash, packed, slot);
  }

  remove(key: string): void {
    this.away.delete(key);
    this.unseen.delete(key);
  }

  /** Before the pool is sent and drawn: what can be seen comes back; now and then, what has long been unseen goes. */
  frame(sides: Sides, slots: Float32Array): void {
    for (const [key, a] of this.away)
      if (this.near(a, sides, slots, BACK)) {
        this.away.delete(key);
        this.pool.putPacked(key, a.hash, a.packed, a.slot);
      }
    if (++this.frames % LOOK !== 0) return;
    const still = new Map<string, number>();
    for (const e of this.pool.inOrder()) {
      if (e.count < LEAST || this.near(e, sides, slots, OFF)) continue;
      const n = (this.unseen.get(e.key) ?? 0) + 1, packed = n >= LOOKS ? this.pool.madeOf(e) : undefined;
      if (!packed) still.set(e.key, n);
      else {
        this.pool.remove(e.key);
        this.note(e.key, e.hash, packed, e.slot);
      }
    }
    this.unseen = still;
    // (Platform 39) Room it has long had no use for is given back: the opening's film left it with 480,000 vertices for 177,000, for good.
    const live = this.pool.count - this.pool.garbage;
    this.roomy = this.pool.capacity > 1.5 * live + 60_000 ? this.roomy + 1 : 0;
    if (this.roomy < LOOKS) return;
    this.roomy = 0;
    this.pool.fit();
  }

  private note(key: string, hash: number, packed: Packed, slot: number): void {
    const { min, max } = packed;
    this.away.set(key, { hash, slot, packed, x: (min[0] + max[0]) / 2, y: (min[1] + max[1]) / 2, z: (min[2] + max[2]) / 2, r: Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 });
  }

  /** It is shown, and its ball is within `by` columns of the view's sides. */
  private near(e: Ball & { slot: number }, s: Sides, slots: Float32Array, by: number): boolean {
    const b = this.ball;
    if (!ballAt(e, slots, b)) return false;
    const reach = b[3]! + CULL_MARGIN + by;
    for (let i = 0; i < 16; i += 4) if (s[i]! * b[0]! + s[i + 1]! * b[1]! + s[i + 2]! * b[2]! + s[i + 3]! < -reach) return false;
    return true;
  }
}
