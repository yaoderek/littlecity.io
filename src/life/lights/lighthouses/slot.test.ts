// The slot's screen half (./slot.ts): a lighthouse's own drawing, defined here in the test, speaks for its number;
// the plain drawing steps aside for that number and no other, and takes it up again when the drawing is given back.
import { afterEach, describe, expect, test } from 'vitest';
import type { LifeStage } from '@/life/api';
import { drawingOf, drawLighthouse, lampOf, type LighthouseSeen, ownTower, tell } from './slot';

const stage = {} as LifeStage;
const seen = (n: number, over: Partial<LighthouseSeen> = {}): LighthouseSeen => ({ n, id: n === 1 ? 'beacon' : `beacon-${n}`, state: 'contested', given: { oil: 2 }, owed: { oil: 2 }, foot: { x: n * 10 + 0.5, y: 1, z: 7.5 }, front: 0.5, ...over });

let offs: (() => void)[] = [];
afterEach(() => {
  for (const off of offs) off();
  offs = [];
});

/** The chain's numbers 1 to 3 told the way ./plain.show.ts tells them, the plain drawing a list of what it was asked to draw. */
function world() {
  const told = new Map<number, string>();
  const plain: [number, LighthouseSeen | null][] = [];
  const look = (ls: LighthouseSeen[]) => ls.map((l) => tell(told, l.n, l, stage, (s) => plain.push([l.n, s])));
  return { told, plain, look };
}

describe("a lighthouse's own drawing", () => {
  test('with no drawing of its own every number is drawn the plain way, once, and again only when something of it changes', () => {
    const w = world();
    expect(w.look([seen(1, { state: 'lit' }), seen(2), seen(3, { state: 'dead', given: {} })])).toEqual([true, true, true]);
    expect(w.plain.map(([n, s]) => [n, s?.state])).toEqual([[1, 'lit'], [2, 'contested'], [3, 'dead']]);
    expect(w.look([seen(1, { state: 'lit' }), seen(2), seen(3, { state: 'dead', given: {} })])).toEqual([false, false, false]);
    expect(w.plain).toHaveLength(3);
    // Two more casks set down at number 2: it alone is drawn again.
    expect(w.look([seen(1, { state: 'lit' }), seen(2, { given: { oil: 4 }, owed: {} }), seen(3, { state: 'dead', given: {} })])).toEqual([false, true, false]);
    expect(w.plain[3]).toEqual([2, seen(2, { given: { oil: 4 }, owed: {} })]);
  });

  test('a drawing defined for number 2 is told its tower and its price; the plain drawing steps aside for 2 and no other', () => {
    const mine: (LighthouseSeen | null)[] = [];
    offs.push(drawLighthouse({ n: 2, tower: true, show: (s) => void mine.push(s) }));
    expect(drawingOf(2)?.n).toBe(2);
    expect(drawingOf(1)).toBeNull();
    expect(drawingOf(3)).toBeNull();
    expect([ownTower(1), ownTower(2), ownTower(3)]).toEqual([false, true, false]);
    const w = world();
    w.look([seen(1, { state: 'lit' }), seen(2), seen(3, { state: 'dead', given: {} })]);
    // The plain drawing drew 1 and 3 and was told to take away whatever it had at 2.
    expect(w.plain.map(([n, s]) => [n, s?.state ?? null])).toEqual([[1, 'lit'], [2, null], [3, 'dead']]);
    expect(mine).toEqual([seen(2)]);
    // Its price being paid: each change is told to it, and never to the plain drawing.
    w.look([seen(1, { state: 'lit' }), seen(2, { given: { oil: 4 }, owed: {} }), seen(3, { state: 'dead', given: {} })]);
    w.look([seen(1, { state: 'lit' }), seen(2, { state: 'lit', given: { oil: 4 }, owed: {} }), seen(3, { state: 'dead', given: {} })]);
    expect(mine.map((s) => [s?.state, s?.given.oil])).toEqual([['contested', 2], ['contested', 4], ['lit', 4]]);
    expect(w.plain.filter(([n, s]) => n === 2 && s !== null)).toEqual([]);
    expect(w.plain.filter(([n]) => n !== 2)).toHaveLength(2);
  });

  test('a drawing without a tower of its own leaves the plain tower standing', () => {
    offs.push(drawLighthouse({ n: 3, show: () => {} }));
    expect(ownTower(3)).toBe(false);
    expect(drawingOf(3)).not.toBeNull();
  });

  test('two drawings for one number throw; given back, the plain drawing takes the number up again', () => {
    const off = drawLighthouse({ n: 2, tower: true, show: () => {} });
    offs.push(off);
    expect(() => drawLighthouse({ n: 2, show: () => {} })).toThrow(/number 2 is already drawn/);
    const w = world();
    w.look([seen(2)]);
    expect(w.plain).toEqual([[2, null]]);
    off();
    expect(drawingOf(2)).toBeNull();
    expect(ownTower(2)).toBe(false);
    w.look([seen(2)]);
    expect(w.plain[1]).toEqual([2, seen(2)]);
  });

  test("a drawing that draws its tower tells the finds its own lamp's height; one that does not, or none, tells nothing", () => {
    expect(lampOf(3)).toBeNull();
    offs.push(drawLighthouse({ n: 3, tower: true, lamp: { bowl: 4.4, top: 5.2 }, show: () => {} }));
    offs.push(drawLighthouse({ n: 4, lamp: { bowl: 1, top: 2 }, show: () => {} }));
    offs.push(drawLighthouse({ n: 5, tower: true, show: () => {} }));
    expect(lampOf(3)).toEqual({ bowl: 4.4, top: 5.2 });
    expect(lampOf(4)).toBeNull();
    expect(lampOf(5)).toBeNull();
    offs.pop()!();
    offs.pop()!();
    offs.pop()!();
    expect(lampOf(3)).toBeNull();
  });
});
