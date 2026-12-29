// (Platform 33) What a burst of work leaves behind. Opening a big world makes and drops some 500 MB of tables and drawn
// pieces; a browser looks for memory nobody holds any more only as more of it is asked for, and a town at rest asks for
// little, so all of that stayed for as long as the page was open (Chrome 1.1 GB on a phone's page at sea, of which it
// needed half; an iPhone closes a page for less). There is no way to say "look now"; but a browser counts what is held,
// and large buffers bring it to look: they take no memory (their pages are never touched) and a millisecond or two, and
// the looking itself is done beside the page. How many it takes is the browser's own affair, so it is handed one after
// another until an old object nobody holds is seen to be gone, and then they are given back. (Each is held till then:
// Chrome counts only what has lasted, and one dropped at once was gone again before it counted.)

/**
 * (Platform 41) A large array that is done with, given back now where the browser can (else when it next looks): in a battle a page made half a
 * gigabyte of them in half a minute, and Chrome looked for the first after twenty-five seconds. Only for whoever made it and gave it to nobody.
 */
export function doneWith(b: ArrayBufferLike): void {
  if (b.byteLength > 0) (b as { transfer?(n: number): ArrayBuffer }).transfer?.(0);
}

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
      for (const b of this.taken) if (b) doneWith(b);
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

/** A thing begun and never heard of again (ms): its turn is over. What one leaves is drawn over some frames first (ms). */
const LOST_MS = 4000, AFTER_MS = 400;

/**
 * (Platform 35) A start's work on a phone, one thing after another: what a district worked out leaves behind is as large
 * as what it is, and seventeen of them on top of one another were the page's highest. `take` gives the turn to a few, `done`
 * says it is there; the next has it once Safari has looked through everything since (asked for, as Looks), or `most` ms later.
 */
export class Turns {
  /** An object as old as what was made: a small collection, which keeps what is old, does not take it. */
  private held: object | null = {};
  private seen: WeakRef<object> | null = null;
  private state: 'free' | 'taken' | 'drawn' | 'looking' = 'free';
  private since = -Infinity;
  private left = 0;
  /** `asks`: how a browser is brought to look; null: it is only given the time. */
  constructor(private readonly most: number, private readonly asks: (() => unknown) | null = muchHeld, private readonly each = 1) {}

  /** The turn, if it is free; `each` may share one, but a large thing has it alone. */
  take(now: number, large = false): boolean {
    if (this.state === 'free') this.left = this.each;
    else if (this.state !== 'taken' || this.left === 0 || large) return false;
    this.left = large ? 0 : this.left - 1;
    this.to('taken', now);
    return true;
  }
  done(now: number): void {
    this.to('drawn', now);
  }
  private to(state: Turns['state'], now: number): void {
    this.state = state;
    this.since = now;
  }

  frame(now: number): void {
    const t = now - this.since;
    if (this.state === 'taken' && t > LOST_MS) this.to('drawn', now);
    else if (this.state === 'drawn' && t > AFTER_MS) {
      if (!this.asks || typeof WeakRef !== 'function') return this.to('free', now);
      // (None: another was done while the browser was asked for the last.)
      this.seen = new WeakRef(this.held ?? {});
      this.held = null;
      this.to('looking', now);
    } else if (this.state === 'looking') {
      if (this.seen!.deref() !== undefined && t < this.most) for (let i = 0; i < A_FRAME; i++) this.asks!();
      else {
        this.seen = null;
        this.held = {};
        this.to('free', now);
      }
    }
  }
}
