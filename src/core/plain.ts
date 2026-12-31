// (Platform 44) Plain data as text and back: what JSON has, and Maps, Sets, the number arrays, Infinity, −0, undefined and one
// object held in two places, as a message between threads carries them. For what a build writes down and a page reads.

const MARK = '$';
const TYPED = { U1: Uint8Array, I2: Int16Array, U2: Uint16Array, I4: Int32Array, U4: Uint32Array, F4: Float32Array, F8: Float64Array } as const;
type Typed = InstanceType<(typeof TYPED)[keyof typeof TYPED]>;

export function toPlain(value: unknown): string {
  const known = new Map<object, number>();
  const put = (v: unknown): unknown => {
    if (typeof v === 'number') return Number.isFinite(v) && !Object.is(v, -0) ? v : { [MARK]: 'n', v: Object.is(v, -0) ? '-0' : String(v) };
    if (v === undefined) return { [MARK]: 'u' };
    if (typeof v === 'function' || typeof v === 'symbol' || typeof v === 'bigint') throw new Error(`toPlain: a ${typeof v}`);
    if (typeof v !== 'object' || v === null) return v;
    const had = known.get(v);
    if (had !== undefined) return { [MARK]: 'r', v: had };
    known.set(v, known.size);
    if (Array.isArray(v)) return Array.from(v, put);
    if (v instanceof Map) return { [MARK]: 'M', v: [...(v as Map<unknown, unknown>)].flatMap(([k, x]) => [put(k), put(x)]) };
    if (v instanceof Set) return { [MARK]: 'S', v: [...(v as Set<unknown>)].map(put) };
    if (ArrayBuffer.isView(v)) {
      const t = Object.entries(TYPED).find(([, T]) => v instanceof T);
      if (!t) throw new Error(`toPlain: a ${v.constructor.name}`);
      return { [MARK]: t[0], v: Array.from(v as Typed) };
    }
    const proto = Object.getPrototypeOf(v) as object | null;
    if ((proto !== null && proto !== Object.prototype) || MARK in v) throw new Error(`toPlain: a ${proto?.constructor.name}`);
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, put(x)]));
  };
  return JSON.stringify(put(value));
}

export function fromPlain(text: string): unknown {
  // (Numbered in the order `toPlain` met them.)
  const known: unknown[] = [];
  const get = (v: unknown): unknown => {
    if (typeof v !== 'object' || v === null) return v;
    if (Array.isArray(v)) {
      known.push(v);
      for (let i = 0; i < v.length; i++) if (typeof v[i] === 'object') v[i] = get(v[i]);
      return v;
    }
    const o = v as Record<string, unknown>, mark = o[MARK];
    if (mark === undefined) {
      known.push(o);
      for (const k in o) if (typeof o[k] === 'object') o[k] = get(o[k]);
      return o;
    }
    if (mark === 'n') return Number(o.v);
    if (mark === 'u') return undefined;
    if (mark === 'r') return known[o.v as number];
    const list = o.v as unknown[];
    if (mark === 'M') {
      const m = new Map<unknown, unknown>();
      known.push(m);
      for (let i = 0; i < list.length; i += 2) {
        const k = get(list[i]);
        m.set(k, get(list[i + 1]));
      }
      return m;
    }
    if (mark === 'S') {
      const s = new Set<unknown>();
      known.push(s);
      for (const x of list) s.add(get(x));
      return s;
    }
    const a = new TYPED[mark as keyof typeof TYPED](list as number[]);
    known.push(a);
    return a;
  };
  return get(JSON.parse(text));
}
