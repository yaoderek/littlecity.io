// (Platform 33) The mist's fields brought on in place, only where they change, are the fields made over the whole map at
// every change, as the view made them before: byte for byte, whatever comes while a light still spreads.
import { describe, expect, test } from 'vitest';
import { blendField, exploredInto, frontAt, maskChange, mistField, mistFieldWhole, revealOf, seenPatch, type MistLight, type Reveal } from './mist';
import { MistFields } from './mist-fields';

const size = 144;
const all = [0, 0, size, size] as const;
const same = (a: Uint8Array, b: Uint8Array): boolean => Buffer.from(a).equals(Buffer.from(b));
function disc(bytes: Uint8Array, x: number, z: number, r: number, v: number): void {
  for (let zz = 0; zz < size; zz++) for (let xx = 0; xx < size; xx++) if (Math.hypot(xx - x, zz - z) <= r) bytes[zz * size + xx] = Math.max(bytes[zz * size + xx]!, v);
}

/** The view's setMist before: every field whole. */
class Whole {
  field: Uint8Array;
  old: Uint8Array;
  spread: { r: Reveal; from: number } | null = null;
  constructor(public bytes: Uint8Array, public lights: readonly MistLight[]) {
    this.field = mistField(size, bytes);
    this.old = this.field;
  }
  change(bytes: Uint8Array, lights: readonly MistLight[], now: number): void {
    const ch = maskChange(size, this.bytes, bytes);
    if (!ch) return void (this.lights = lights);
    if (!ch.clear) {
      seenPatch(size, bytes, this.field, ch.rect);
      if (this.old !== this.field) seenPatch(size, bytes, this.old, ch.rect);
    } else {
      const next = mistField(size, bytes), r = revealOf(size, this.bytes, bytes, this.lights, lights)!;
      const old = this.spread ? this.old.slice() : this.field.slice();
      if (this.spread) blendField(size, old, this.field, this.spread.r, frontAt(this.spread.r, now - this.spread.from).radius);
      this.spread = { r, from: now };
      this.old = old;
      exploredInto(size, old, next, all);
      this.field = next;
    }
    this.bytes = bytes.slice();
    this.lights = lights;
  }
}

/** Both told the same; the front's end told to both, as the view does each frame. */
function both(bytes: Uint8Array, lights: MistLight[]) {
  const a = new Whole(bytes.slice(), lights), b = new MistFields(size, bytes, lights);
  return {
    a,
    b,
    tell(now: number): ReturnType<MistFields['change']> {
      for (const m of [a, b]) if (m.spread && frontAt(m.spread.r, now - m.spread.from).done) m.spread = null;
      a.change(bytes, [...lights], now);
      return b.change(bytes, lights, now);
    },
  };
}

describe('the mist kept in place', () => {
  test('houses at the light\'s edge, a boat sailing, a light lost: the same bytes as made whole, at every step', () => {
    let seed = 7;
    const rnd = (): number => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const bytes = new Uint8Array(size * size), lights: MistLight[] = [{ id: 'fire', x: 60, z: 60, great: true, reach: 14 }];
    disc(bytes, 60, 60, 20, 1);
    disc(bytes, 60, 60, 14, 2);
    const m = both(bytes, lights);
    let now = 0, spreading = 0;
    for (let k = 0; k < 60; k++) {
      // (Often before the last one's front is done, sometimes long after.)
      now += rnd() < 0.7 ? rnd() * 0.4 : 4;
      const what = rnd();
      if (what < 0.5) {
        const x = Math.round(20 + rnd() * 100), z = Math.round(20 + rnd() * 100);
        disc(bytes, x, z, 9, 1);
        disc(bytes, x, z, 5, 2);
        lights.push({ x, z, great: false, reach: 5 });
      } else if (what < 0.85) disc(bytes, rnd() * size, rnd() * size, 4 + rnd() * 6, 1);
      else if (what < 0.95 && lights.length > 2) {
        const gone = lights.splice(1 + Math.floor(rnd() * (lights.length - 1)), 1)[0]!;
        for (let i = 0; i < bytes.length; i++) if (bytes[i] === 2 && Math.hypot((i % size) - gone.x, Math.floor(i / size) - gone.z) <= 5) bytes[i] = 1;
      }
      m.tell(now);
      expect(m.b.spread, `step ${k}`).toEqual(m.a.spread);
      expect(same(m.b.field, m.a.field), `the field at step ${k}`).toBe(true);
      expect(same(m.b.bytes, bytes)).toBe(true);
      if (m.a.spread) {
        spreading++;
        expect(same(m.b.old, m.a.old), `the field before, at step ${k}`).toBe(true);
      }
    }
    expect(spreading).toBeGreaterThan(20);
    expect(same(m.b.field, mistFieldWhole(size, bytes))).toBe(true);
  });

  test('what was written is told: a copy brought on by the told columns alone is the field', () => {
    const bytes = new Uint8Array(size * size), lights: MistLight[] = [];
    disc(bytes, 40, 40, 10, 2);
    const m = new MistFields(size, bytes, lights), field = m.field.slice(), old = m.old.slice();
    const copy = (into: Uint8Array, from: Uint8Array, [x0, z0, x1, z1]: readonly [number, number, number, number]): void => {
      for (let z = z0; z < z1; z++) into.set(from.subarray((z * size + x0) * 4, (z * size + x1) * 4), (z * size + x0) * 4);
    };
    const steps: [number, number, number, number, number][] = [[50, 44, 6, 2, 0.1], [58, 50, 6, 2, 0.3], [100, 100, 9, 1, 0.4], [30, 30, 6, 2, 9], [110, 90, 8, 1, 20]];
    for (const [x, z, r, v, at] of steps) {
      if (m.spread && frontAt(m.spread.r, at - m.spread.from).done) m.spread = null;
      disc(bytes, x, z, r, v);
      const ch = m.change(bytes, lights, at)!;
      expect(ch.light).toBe(v === 2);
      copy(field, m.field, ch.field);
      copy(old, m.old, ch.old);
      expect(same(field, m.field)).toBe(true);
      expect(same(old, m.old)).toBe(true);
    }
    expect(m.change(bytes, lights, 30)).toBeNull();
  });

  test('the chunks that show, kept, are those found by looking at every column of both fields', () => {
    const bytes = new Uint8Array(size * size), m = new MistFields(size, bytes);
    const look = (): number[] => {
      const n = size / 16, on = new Array<number>(n * n).fill(0);
      for (const f of [m.field, m.old]) for (let i = 0; i < size * size; i++) if (f[i * 4 + 1]! > 0 || f[i * 4 + 3]! > 0 || f[i * 4]! < 255) on[Math.floor(i / size / 16) * n + Math.floor((i % size) / 16)] = 1;
      return on;
    };
    expect([...m.showing(16)]).toEqual(look());
    let now = 0;
    for (const [x, z, r, v] of [[40, 40, 8, 2], [90, 40, 5, 1], [46, 46, 8, 2], [130, 130, 3, 1]] as const) {
      disc(bytes, x, z, r, v);
      m.change(bytes, [], (now += 0.2));
      expect([...m.showing(16)]).toEqual(look());
    }
    bytes.fill(0);
    m.change(bytes, [], 30);
    expect([...m.showing(16)]).toEqual(look());
  });
});
