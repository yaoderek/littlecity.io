// Turn back (Sea, order 20): which note shows for which of the voyage's numbers, none in lit water, "Safe water"
// once she is back, and the way home.

import { describe, expect, it } from 'vitest';
import { addLines } from '@/i18n';
import { darkAt, lampOf, seaAt, type RoughPatch } from '@/empire/lights/sea/water';
import { LIT_WATER, TAKING } from '@/empire/lights/sea/tuning';
import { createNoteClock, edgeAlong, TURNBACK, warningOf, wayHome, wordsOf, type Felt } from './turnback';
import lines from './turnback.lines';

addLines(lines.byLang);

/** What the first boat feels `d` columns into the dark, as the voyage works it out (one source: seaAt). */
const out = (d: number, patches: RoughPatch[] = [], kind: 'first' | 'cog' = 'first'): Felt => seaAt(kind, d, patches, 0, 0);
const reach = lampOf('first');

describe('which note for which numbers', () => {
  it('none in lit water, nor in the dark while her lamp is strong', () => {
    expect(warningOf(out(0))).toBeNull();
    expect(warningOf(out(reach * 0.5))).toBeNull();
    expect(warningOf(out(reach * (1 - TURNBACK.near) - 0.5))).toBeNull();
  });

  it('as she nears her reach (lamp low, no water yet): too rough beyond her light, turn back', () => {
    const f = out(reach * (1 - TURNBACK.near) + 0.5);
    expect(f.taking).toBe(0);
    expect(warningOf(f)).toBe('near');
    expect(warningOf(out(reach))).toBe('near');
  });

  it('past her reach she is taking water: a quarter, half, nearly full, by `taking`', () => {
    expect(warningOf(out(reach + 1))).toBe('taking-1');
    expect(warningOf(out(reach + TAKING * TURNBACK.half))).toBe('taking-2');
    expect(warningOf(out(reach + TAKING * TURNBACK.full))).toBe('taking-3');
    expect(warningOf(out(reach + TAKING))).toBe('taking-3');
  });

  it('in a rough patch she does not ride, her lamp still strong: rough here; a cog rides it: nothing', () => {
    const patch: RoughPatch = { x: 0, z: 0, radius: 5, adds: 6 };
    const f = out(2, [patch]);
    expect(f.heavy).toBe(1);
    expect(f.taking).toBe(0);
    expect(warningOf(f)).toBe('rough');
    expect(warningOf(out(2, [patch], 'cog'))).toBeNull();
  });

  it('the words never flicker: "near" holds till her lamp is past `clear`, a level goes down only `give` under it', () => {
    const between = out(reach * (1 - (TURNBACK.near + TURNBACK.clear) / 2));
    expect(warningOf(between)).toBeNull();
    expect(warningOf(between, 'near')).toBe('near');
    expect(warningOf(between, 'taking-1')).toBe('near');
    expect(warningOf(out(reach * (1 - TURNBACK.clear) - 0.5), 'near')).toBeNull();
    const justUnderHalf = { lamp: 0, heavy: 1, taking: TURNBACK.half - TURNBACK.give / 2 };
    expect(warningOf(justUnderHalf)).toBe('taking-1');
    expect(warningOf(justUnderHalf, 'taking-2')).toBe('taking-2');
    expect(warningOf({ ...justUnderHalf, taking: TURNBACK.half - TURNBACK.give * 2 }, 'taking-2')).toBe('taking-1');
  });
});

describe('the note over time', () => {
  it('one note at a time: the warning, worse, back, "Safe water" for a moment, then nothing', () => {
    const c = createNoteClock();
    const seen: (string | null)[] = [];
    const say = (f: Felt | null, dt = 0.1): void => {
      const n = c.step(dt, f);
      if (seen[seen.length - 1] !== n) seen.push(n);
    };
    say(out(0));
    say(out(reach * 0.9));
    say(out(reach + 2));
    say(out(reach + 5));
    say(out(reach + 2));
    say(out(reach * 0.5));
    for (let i = 0; i < 20; i++) say(out(0), 0.1);
    expect(seen).toEqual([null, 'near', 'taking-1', 'taking-2', 'taking-1', 'safe']);
    for (let i = 0; i < 10; i++) say(out(0), 0.1);
    expect(seen[seen.length - 1]).toBeNull();
    // (TURNBACK.safe seconds of "Safe water", not longer.)
    expect(TURNBACK.safe).toBeGreaterThan(2);
  });

  it('nothing at all in lit water, and nothing off the helm (or in the dinghy)', () => {
    const c = createNoteClock();
    for (let i = 0; i < 30; i++) expect(c.step(0.1, out(i))).toBeNull();
    c.step(0.1, out(reach + 3));
    expect(c.step(0.1, null)).toBeNull();
    // Taken again in safe water: no "Safe water" for a warning she left behind with the helm.
    expect(c.step(0.1, out(0))).toBeNull();
  });
});

describe('the words', () => {
  it('say it in English as Derek asked, and in every language', () => {
    expect(wordsOf('near')).toBe('The water is too rough beyond your light. Turn back.');
    expect(wordsOf('taking-2')).toBe('She is taking water: half full. Turn back now to stop it.');
    expect(wordsOf('safe')).toBe('Safe water.');
    for (const lang of Object.keys(lines.byLang)) expect(Object.keys((lines.byLang as Record<string, object>)[lang]!).sort()).toEqual(Object.keys(lines.byLang.en).sort());
  });
});

describe('the way home', () => {
  const home = [{ x: 0, z: 0 }];
  const dark = (x: number, z: number): number => darkAt(home, x, z);

  it('points at the nearest lit water, and is nothing inside it', () => {
    expect(wayHome(dark, 5, 5)).toBeNull();
    const w = wayHome(dark, LIT_WATER + 40, 0)!;
    expect(w.x).toBeCloseTo(-1, 5);
    expect(Math.abs(w.z)).toBeLessThan(1e-6);
    const v = wayHome(dark, 0, -(LIT_WATER + 30))!;
    expect(v.z).toBeGreaterThan(0.99);
    // Two lights: the nearer one.
    const two = [{ x: 0, z: 0 }, { x: 200, z: 0 }];
    expect(wayHome((x, z) => darkAt(two, x, z), 150, 0)!.x).toBeGreaterThan(0.99);
  });

  it('stands on the screen\'s edge, clear of the note above and the lines below', () => {
    const w = 1440, h = 900;
    const down = edgeAlong(0, 1, w, h)!;
    expect(down.x).toBe(w / 2);
    expect(down.y).toBe(h - TURNBACK.edge.bottom);
    expect(down.turn).toBe(90);
    const up = edgeAlong(0, -1, w, h)!;
    expect(up.y).toBe(TURNBACK.edge.top);
    const left = edgeAlong(-1, 0, w, h)!;
    expect(left.x).toBe(TURNBACK.edge.side);
    expect(edgeAlong(0, 0, w, h)).toBeNull();
  });
});
