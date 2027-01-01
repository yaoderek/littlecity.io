// A map with a few things different, and no copy made (Platform 33). Owner: Logic (Perf).
//
// A world is never written to: an edit makes a new one, and copied the whole map of its blocks for it. In a grown
// empire that is 78,000 entries, for one house: 15 to 40 times a walk through them, at every click and at every square
// the pointer crossed (the ghost tries its house in a world of its own), and one more copy kept for every step back.
// An `OverMap` holds the map it was made from and, beside it, what is different. It reads as the copy would have: the
// same keys, values and ORDER (a changed entry keeps its place, a new one comes last, one taken away and put back
// comes last too), so what is worked out from a world is the same to the last bit.
//
// The map under it must stay as it is (worlds do). When much is different (`MOST`), the next edit pours it all into a
// new map as before. Off until the game is played (`layerEdits`): a world being made is sent between threads and put by
// as plain maps, which an OverMap does not survive (structuredClone keeps no class).

/** From this many entries on a copy costs more than looking in two places. */
const LEAST = 2048;
/** So many differences, and the next edit pours them in. */
const MOST = 384;

let on = false, least = LEAST;
/** From now on edits to big maps are laid over them, not copied. (The page asks for it once the world is made; `from`: how big, for a test's small world.) */
export function layerEdits(yes: boolean, from = LEAST): void {
  on = yes;
  least = from;
}

/** Edits are laid over (the game is being played): what a world holds may be kept from edit to edit (./standing.ts). */
export const layered = (): boolean => on;

const GONE = Symbol('gone');
/** An entry of the map under that reads under another key, in its old place (a block its column of land carried up or down). */
class Rode {
  constructor(readonly to: number) {}
}

/** Where a key leaves its mark: no mark, no difference, and the map under is asked at once. */
const mark = (k: number): number => (k ^ (k >>> 9)) & 511;

export class OverMap<V> implements Map<number, V> {
  readonly [Symbol.toStringTag] = 'OverMap';
  private constructor(
    private readonly under: ReadonlyMap<number, V>,
    /** Entries of the map under that are not as there: the new value, or gone. */
    private readonly other: Map<number, V | typeof GONE | Rode>,
    /** Entries that come after all of those. */
    private more: Map<number, V>,
    private readonly marks: Uint8Array,
    private count: number,
    /** By the key they read under now: what rode, and its key in the map under. */
    private readonly rode: Map<number, { from: number; v: V }>,
  ) {}

  /** A map that reads as `m` does and can be written to without `m` changing. */
  static of<V>(m: ReadonlyMap<number, V>): Map<number, V> {
    if (m instanceof OverMap) {
      const o = m as OverMap<V>;
      if (o.other.size + o.more.size > MOST) return new Map(o);
      return new OverMap(o.under, new Map(o.other), new Map(o.more), o.marks.slice(), o.count, new Map(o.rode));
    }
    return on && m.size >= least ? new OverMap(m, new Map(), new Map(), new Uint8Array(512), m.size, new Map()) : new Map(m);
  }

  get size(): number {
    return this.count;
  }
  get(k: number): V | undefined {
    if (this.marks[mark(k)]) {
      const r = this.rode.get(k);
      if (r !== undefined) return r.v;
      const o = this.other.get(k), left = o === GONE || o instanceof Rode;
      if (o !== undefined && !left) return o as V;
      const v = this.more.get(k);
      if (v !== undefined || left) return v;
    }
    return this.under.get(k);
  }
  has(k: number): boolean {
    if (this.marks[mark(k)]) {
      if (this.more.has(k) || this.rode.has(k)) return true;
      const o = this.other.get(k);
      if (o !== undefined) return o !== GONE && !(o instanceof Rode);
    }
    return this.under.has(k);
  }
  set(k: number, v: V): this {
    const there = this.has(k), r = this.rode.get(k);
    this.marks[mark(k)] = 1;
    if (r) this.rode.set(k, { from: r.from, v });
    else if (there && !this.more.has(k)) this.other.set(k, v);
    else this.more.set(k, v);
    if (!there) this.count++;
    return this;
  }
  delete(k: number): boolean {
    if (!this.has(k)) return false;
    this.marks[mark(k)] = 1;
    const r = this.rode.get(k);
    if (r) {
      this.rode.delete(k);
      this.other.set(r.from, GONE);
    } else if (!this.more.delete(k)) this.other.set(k, GONE);
    this.count--;
    return true;
  }
  /** These entries read under other keys from now on, each in its old place, all at once. (No other entry has one of the new keys.) */
  rename(to: ReadonlyMap<number, number>): void {
    const moves: { from: number; k: number; v: V }[] = [];
    let late = false;
    for (const [k, next] of to) {
      if (this.more.has(k)) late = true;
      else if (this.has(k)) moves.push({ from: this.rode.get(k)?.from ?? k, k: next, v: this.get(k)! });
    }
    for (const k of to.keys()) this.rode.delete(k);
    for (const { from, k, v } of moves) {
      this.other.set(from, new Rode(k));
      this.rode.set(k, { from, v });
      this.marks[mark(from)] = this.marks[mark(k)] = 1;
    }
    if (!late) return;
    this.more = new Map([...this.more].map(([k, v]): [number, V] => [to.get(k) ?? k, v]));
    for (const k of this.more.keys()) this.marks[mark(k)] = 1;
  }
  clear(): void {
    for (const k of [...this.keys()]) this.delete(k);
  }

  forEach(fn: (value: V, key: number, map: Map<number, V>) => void): void {
    const { marks, other, rode } = this;
    this.under.forEach((v, k) => {
      if (marks[mark(k)]) {
        const o = other.get(k);
        if (o === GONE) return;
        if (o instanceof Rode) v = rode.get((k = o.to))!.v;
        else if (o !== undefined) v = o as V;
      }
      fn(v, k, this);
    });
    this.more.forEach((v, k) => fn(v, k, this));
  }
  entries(): MapIterator<[number, V]> {
    return new Walk<V, [number, V]>(this.under, this.marks, this.other, this.more, this.rode, 0) as unknown as MapIterator<[number, V]>;
  }
  keys(): MapIterator<number> {
    return new Walk<V, number>(this.under, this.marks, this.other, this.more, this.rode, 1) as unknown as MapIterator<number>;
  }
  values(): MapIterator<V> {
    return new Walk<V, V>(this.under, this.marks, this.other, this.more, this.rode, 2) as unknown as MapIterator<V>;
  }
  [Symbol.iterator](): MapIterator<[number, V]> {
    return this.entries();
  }
}

/** A walk through an OverMap, made by hand: a generator is four times slower, and these walks are long. */
class Walk<V, T> implements IterableIterator<T> {
  private readonly first: Iterator<[number, V]>;
  private last: Iterator<unknown> | null = null;
  constructor(
    under: ReadonlyMap<number, V>,
    private readonly marks: Uint8Array,
    private readonly other: ReadonlyMap<number, V | typeof GONE | Rode>,
    private readonly more: ReadonlyMap<number, V>,
    private readonly rode: ReadonlyMap<number, { v: V }>,
    /** 0: entries, 1: keys, 2: values. */
    private readonly what: 0 | 1 | 2,
  ) {
    this.first = under.entries();
  }
  next(): IteratorResult<T> {
    while (!this.last) {
      const r = this.first.next();
      if (r.done) {
        this.last = this.what === 0 ? this.more.entries() : this.what === 1 ? this.more.keys() : this.more.values();
        break;
      }
      const e = r.value;
      let k = e[0];
      if (this.marks[mark(k)]) {
        const o = this.other.get(k);
        if (o === GONE) continue;
        // (The entry is this walk's own: the map under makes a new one at every step.)
        if (o instanceof Rode) [e[0], e[1]] = [(k = o.to), this.rode.get(o.to)!.v];
        else if (o !== undefined) e[1] = o as V;
      }
      return (this.what === 0 ? r : { done: false, value: this.what === 1 ? k : e[1] }) as IteratorResult<T>;
    }
    return this.last.next() as IteratorResult<T>;
  }
  [Symbol.iterator](): this {
    return this;
  }
}
