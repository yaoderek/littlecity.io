// (Platform 33) An OverMap reads as the copy it stands for: keys, values and their order, whatever is written to it.
import { afterEach, describe, expect, it } from 'vitest';
import { layerEdits, OverMap } from './over';

const rand = (seed: number) => () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32);
const base = (n: number): Map<number, { v: number }> => new Map(Array.from({ length: n }, (_, i) => [(i * 7919) % 100_003, { v: i }]));
const same = (a: ReadonlyMap<number, unknown>, b: ReadonlyMap<number, unknown>): void => {
  expect(a.size).toBe(b.size);
  expect([...a]).toEqual([...b]);
  expect([...a.keys()]).toEqual([...b.keys()]);
  expect([...a.values()]).toEqual([...b.values()]);
  const pairs: [number, unknown][] = [];
  a.forEach((v, k) => pairs.push([k, v]));
  expect(pairs).toEqual([...b]);
  expect([...a.entries()]).toEqual([...b.entries()]);
};

describe('OverMap', () => {
  afterEach(() => layerEdits(false));

  it('reads as a copy does through a long run of edits, each made from the one before', () => {
    layerEdits(true);
    const r = rand(7), first = base(4000), kept = new Map(first), keys = [...first.keys()];
    let over: Map<number, { v: number }> = first, copy = new Map(first), poured = 0;
    for (let i = 0; i < 1500; i++) {
      const next = OverMap.of(over);
      let nextCopy = new Map(copy);
      if (!(next instanceof OverMap)) poured++;
      for (let j = 0; j < 1 + Math.floor(r() * 3); j++) {
        // Known keys, some of them again and again (taken away and put back), and new ones.
        const k = r() < 0.6 ? keys[Math.floor(r() * (r() < 0.5 ? 12 : keys.length))]! : Math.floor(r() * 200_000);
        if (r() < 0.45) expect(next.delete(k)).toBe(nextCopy.delete(k));
        else {
          const v = { v: i };
          next.set(k, v);
          nextCopy.set(k, v);
        }
        expect(next.get(k)).toBe(nextCopy.get(k));
        expect(next.has(k)).toBe(nextCopy.has(k));
      }
      // (A stack carried a level up, now and then: other keys, the same places.)
      if (i % 3 === 0 && next instanceof OverMap) {
        const at = [...nextCopy.keys()][Math.floor(r() * nextCopy.size)]!, to = new Map<number, number>();
        for (let k = at; nextCopy.has(k); k += 4096) to.set(k, k + 4096);
        next.rename(to);
        nextCopy = new Map([...nextCopy].map(([k, v]) => [to.get(k) ?? k, v]));
        for (const k of [...to.keys(), ...to.values()]) expect(next.get(k)).toBe(nextCopy.get(k));
      }
      if (i % 50 === 0) {
        same(next, nextCopy);
        // The one it was made from is as it was.
        same(over, copy);
        for (let j = 0; j < 300; j++) {
          const k = Math.floor(r() * 200_000);
          expect(next.get(k)).toBe(nextCopy.get(k));
        }
      }
      over = next;
      copy = nextCopy;
    }
    same(over, copy);
    same(first, kept);
    expect(poured).toBeGreaterThan(1);
    over.clear();
    same(over, new Map());
  });

  it('is a plain copy for a small map, and until the game asks for it', () => {
    expect(OverMap.of(base(5000))).toBeInstanceOf(Map);
    layerEdits(true);
    expect(OverMap.of(base(100))).toBeInstanceOf(Map);
    expect(OverMap.of(base(5000))).toBeInstanceOf(OverMap);
  });
});
