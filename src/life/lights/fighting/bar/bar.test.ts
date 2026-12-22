// The one health bar (Fighting 24): which foe and which ship it is of, the kraken's segments in order, where it stands.
import { describe, expect, test } from 'vitest';
import { chooseFoes, chooseShip, placeOwn, placeTop, STAY, viewOf, type BarFoe, type BarShip } from './bar';
import { barOfKraken, BREAK, krakenBar } from '../kraken/kraken.bar';
import type { KrakenNow } from '../kraken/kraken.rules';

const ship = (id: string, x: number, more: Partial<BarShip> = {}): BarShip => ({ id, name: id, x, z: 0, left: 4, of: 8, sunk: false, ...more });
const her = { x: 0, z: 0 };
const none = { target: null, aimed: null, hit: null, now: null };

describe('whose bar it is', () => {
  const patrol: BarFoe = { id: 'patrol', ships: [ship('a', 10), ship('b', 20), ship('c', 30), ship('d', 5, { sunk: true })] };
  test('the marked target, else under her aim, else just hit, else as it was, else the nearest', () => {
    expect(chooseShip(patrol, her, none)).toBe('a');
    expect(chooseShip(patrol, her, { ...none, now: 'c' })).toBe('c');
    expect(chooseShip(patrol, her, { ...none, now: 'c', hit: 'b' })).toBe('b');
    expect(chooseShip(patrol, her, { ...none, now: 'c', hit: 'b', aimed: 'a' })).toBe('a');
    expect(chooseShip(patrol, her, { target: 'c', hit: 'b', aimed: 'a', now: 'a' })).toBe('c');
  });
  test('never a sunk one, nor one limping home while another fights', () => {
    expect(chooseShip(patrol, her, { ...none, now: 'd', aimed: 'd' })).toBe('a');
    expect(chooseShip({ id: 'p', ships: [ship('a', 5, { away: true }), ship('b', 30)] }, her, none)).toBe('b');
    expect(chooseShip({ id: 'p', ships: [ship('a', 5, { sunk: true })] }, her, none)).toBeNull();
  });
  test('two foes: the nearer has the bar, the other the thin one; it changes only for one well nearer; the target wins; no third', () => {
    const at = (id: string, x: number): BarFoe => ({ id, ships: [ship(`${id}-1`, x)] });
    expect(chooseFoes([at('far', 20), at('near', 10)], her, null, null).map((f) => f.id)).toEqual(['near', 'far']);
    expect(chooseFoes([at('far', 12), at('near', 10)], her, null, 'far').map((f) => f.id)).toEqual(['far', 'near']);
    expect(chooseFoes([at('far', 10 + STAY + 1), at('near', 10)], her, null, 'far').map((f) => f.id)).toEqual(['near', 'far']);
    expect(chooseFoes([at('far', 40), at('near', 10)], her, 'far-1', 'near').map((f) => f.id)).toEqual(['far', 'near']);
    expect(chooseFoes([at('a', 1), at('b', 2), at('c', 3)], her, null, null)).toHaveLength(2);
    const k: BarFoe = { id: 'kraken', prefix: 'kraken-1-', x: 30, z: 0, parts: [] };
    expect(chooseFoes([at('near', 10), k], her, 'kraken-1-arm-2', 'near')[0]!.id).toBe('kraken');
  });
  test('a pip a ship under a group, none under a lone one', () => {
    const v = viewOf(patrol, 'b')!;
    expect(v.name).toBe('b');
    expect(v.segs).toEqual([{ id: 'b', share: 0.5, gone: false }]);
    expect(v.pips.map((p) => [p.on, p.sunk])).toEqual([[false, false], [true, false], [false, false], [false, true]]);
    expect(viewOf({ id: 'x', ships: [ship('a', 1)] }, 'a')!.pips).toEqual([]);
  });
});

describe('the kraken: a segment an arm, its head last', () => {
  const make = (taken: number[], head = 0, t = 10): KrakenNow =>
    ({ n: 1, t, endAt: 0, ending: null, armOf: 3, head: { x: 0, z: 0, taken: head, of: 6 }, arms: taken.map((t, i) => ({ i, taken: t })) }) as unknown as KrakenNow;
  const ids = (f: BarFoe | null): string[] => f!.parts!.map((p) => p.id);
  test('they drain in the order she hits them, the head always last', () => {
    const st = krakenBar();
    expect(ids(barOfKraken(st, make([0, 0, 0, 0]), 'K', 'H'))).toEqual(['arm-0', 'arm-1', 'arm-2', 'arm-3', 'head']);
    expect(ids(barOfKraken(st, make([0, 0, 1, 0]), 'K', 'H'))).toEqual(['arm-2', 'arm-0', 'arm-1', 'arm-3', 'head']);
    const f = barOfKraken(st, make([0, 2, 3, 0], 1), 'K', 'H')!;
    expect(ids(f)).toEqual(['arm-2', 'arm-1', 'arm-0', 'arm-3', 'head']);
    expect(f.parts!.map((p) => p.gone)).toEqual([true, false, false, false, false]);
    expect(viewOf(f, null)!.segs.map((s) => Number(s.share.toFixed(2)))).toEqual([0, 0.33, 1, 1, 0.83]);
  });
  test('its arms gone, the bar fills again once for the head, full at what the head had left', () => {
    const st = krakenBar();
    barOfKraken(st, make([3, 3, 3, 2], 3), 'K', 'H');
    // (The last arm's segment breaks off first.)
    const broke = viewOf(barOfKraken(st, make([3, 3, 3, 3], 4), 'K', 'H')!, null)!;
    expect(broke.segs.map((s) => s.gone)).toEqual([true, true, true, true, false]);
    const v = viewOf(barOfKraken(st, make([3, 3, 3, 3], 4, 10 + BREAK), 'K', 'H')!, null)!;
    expect(v).toMatchObject({ name: 'H', refill: true, segs: [{ share: 1, gone: false }] });
    expect(viewOf(barOfKraken(st, make([3, 3, 3, 3], 5, 12), 'K', 'H')!, null)!.segs[0]!.share).toBe(0.5);
    expect(viewOf(barOfKraken(st, make([3, 3, 3, 3], 5, 12), 'K', 'H')!, null)!.key).toBe(v.key);
  });
  test('another kraken begins again; given up, no bar', () => {
    const st = krakenBar();
    barOfKraken(st, make([0, 0, 3, 0]), 'K', 'H');
    expect(ids(barOfKraken(st, { ...make([0, 0, 0, 0]), n: 2 }, 'K', 'H'))[0]).toBe('arm-0');
    expect(barOfKraken(st, { ...make([0, 0, 0, 0]), ending: 'fled' }, 'K', 'H')).toBeNull();
    expect(barOfKraken(st, null, 'K', 'H')).toBeNull();
  });
});

describe('where it stands', () => {
  const box = (left: number, top: number, w: number, h: number) => ({ left, top, right: left + w, bottom: top + h });
  test('at the middle, clear of Leave and the Missions, at every size', () => {
    for (const [w, leave, missions] of [[1440, null, box(1162, 14, 264, 74)], [1280, null, box(1002, 14, 264, 74)], [844, box(10, 10, 72, 40), box(566, 14, 264, 74)]] as const) {
      const at = placeTop(w, leave, missions);
      expect(at.push).toBe(false);
      expect(Math.abs(at.left + at.width / 2 - w / 2)).toBeLessThanOrEqual(1);
      expect(at.left).toBeGreaterThan(leave?.right ?? 0);
      expect(at.left + at.width).toBeLessThan(missions.left);
      expect(at.width).toBeGreaterThanOrEqual(230);
    }
  });
  test('a phone held up: beside Leave, the Missions under it', () => {
    // (An upright phone's chart is in the top corner: the bar ends short of it.)
    const beside = placeTop(390, box(10, 10, 44, 44), null, box(286, 12, 90, 90));
    expect(beside.left).toBeGreaterThanOrEqual(54);
    expect(beside.left + beside.width).toBeLessThanOrEqual(286);
    expect(beside.width).toBeGreaterThan(180);
    const at = placeTop(390, box(10, 10, 72, 40), box(112, 14, 264, 74));
    expect(at.push).toBe(true);
    expect(at.left).toBeGreaterThan(82);
    expect(at.left + at.width).toBeLessThanOrEqual(390);
  });
  test('hers: at the bottom, over the chart only where the chart is in its way', () => {
    const chart = box(16, 706, 178, 178);
    expect(placeOwn(1440, 900, 210, 12, [chart])).toBe(14);
    const low = box(196, 650, 178, 178), stick = box(30, 706, 104, 104);
    const b = placeOwn(390, 844, 210, 12, [low, stick]);
    expect(844 - b).toBeLessThan(650);
    expect(placeOwn(844, 390, 210, 12, [box(650, 196, 178, 178), box(30, 252, 104, 104)])).toBe(14);
  });
});
