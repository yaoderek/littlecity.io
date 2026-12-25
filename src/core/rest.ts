// (Platform 33) What a burst of work leaves behind. Opening a big world makes and drops some 500 MB of tables and drawn
// pieces; a browser looks for memory nobody holds any more only as more of it is asked for, and a town at rest asks for
// little, so all of that stayed for as long as the page was open (Chrome 1.1 GB on a phone's page at sea, of which it
// needed half; an iPhone closes a page for less). There is no way to say "look now"; but a browser counts what is held,
// and large buffers bring it to look: they take no memory (their pages are never touched) and a millisecond or two, and
// the looking itself is done beside the page. How many it takes is the browser's own affair, so it is handed one after
// another until an old object nobody holds is seen to be gone, and then they are given back. (Each is held till then:
// Chrome counts only what has lasted, and one dropped at once was gone again before it counted.)

const ASKED = 64 * 1024 * 1024;
const AGAIN_MS = 1500, ASK_MOST = 6;
/** A burst in the middle of play is worth it from so many frames of work, and so long after the last (ms). */
const WORTH = 60, APART_MS = 60_000;
/** Buffers a frame while Safari has not looked. */
const A_FRAME = 4;

function muchHeld(): ArrayBuffer | null {
  try {
    return new ArrayBuffer(ASKED);
  } catch {
    // No room for it: then the browser has just looked.
    return null;
  }
}

/**
 * Says when to ask: `worked` for every frame (or message) of work, `rest` for the others. After `after` ms without work
 * the browser is asked until it has looked. The first burst counts whatever its length; a later one if it was long and
 * the browser has not looked by itself since.
 */
export class Rest {
  private last = -Infinity;
  private looked = -Infinity;
  private work = 0;
  private asks = 0;
  private asked = -Infinity;
  /** An object held until the first ask, then only watched: small collections, which keep what is old, do not take it. */
  private held: object | null = {};
  private seen: WeakRef<object> | null = null;
  private readonly taken: (ArrayBuffer | null)[] = [];
  /** `apart`: how long after the browser has looked it may be asked again (ms): a worker's looking holds up no frame, and may be asked sooner. */
  constructor(private readonly after: number, private readonly take: () => ArrayBuffer | null = muchHeld, private readonly apart = APART_MS) {}

  worked(now: number): void {
    this.last = now;
    this.work++;
  }

  /** True while there is something to wait for or to ask. */
  rest(now: number): boolean {
    if (this.asks === 0) {
      if (this.work < (this.looked === -Infinity ? 1 : WORTH)) return false;
      if (now - this.last < this.after || now - this.looked < this.apart) return true;
      if (typeof WeakRef === 'function' && this.held) this.seen = new WeakRef(this.held);
      this.held = null;
    } else if (now - this.asked < AGAIN_MS) return true;
    else if (this.asks >= ASK_MOST || !this.seen || this.seen.deref() === undefined) {
      this.asks = this.work = 0;
      this.looked = now;
      this.held = {};
      this.seen = null;
      // (Given back now, where the browser can; else when it next looks.)
      for (const b of this.taken) (b as { transfer?(n: number): ArrayBuffer } | null)?.transfer?.(0);
      this.taken.length = 0;
      return false;
    }
    this.asks++;
    this.asked = now;
    this.taken.push(this.take());
    return true;
  }
}

/**
 * (Platform 35) Safari on a phone, looked after frame by frame. After it has looked through everything Safari lets up to
 * three times what is held be made before it looks once more (where there is memory to spare): 1.8 GB on some openings, when that
 * look fell while the town was coming in, and the page grew 150 MB a second to 2.2 GB. So when it has not looked for `every` ms it is handed
 * buffers, a few a frame, until an object nobody holds is seen to be gone. They are not kept as Rest keeps them: Safari
 * counts what is made, and what is kept raises how much more it lets by.
 */
export class Looks {
  private seen: WeakRef<object> | null = null;
  private since = -Infinity;
  constructor(private readonly every: number, private readonly take: () => unknown = muchHeld) {}

  frame(now: number): void {
    if (typeof WeakRef !== 'function') return;
    if (!this.seen || this.seen.deref() === undefined) {
      this.seen = new WeakRef({});
      this.since = now;
    } else if (now - this.since >= this.every) for (let i = 0; i < A_FRAME; i++) this.take();
  }
}
