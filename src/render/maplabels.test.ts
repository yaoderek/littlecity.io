import { afterEach, describe, expect, test } from 'vitest';
import { besideMark, clearLabels, labelChoice, placeFound, placeLabels, publishLabels, RANK, resolveLabels, seenNear, type Box, type LabelAsk } from './maplabels';

const box = (x: number, y: number, w = 60, h = 14): Box => ({ x, y, w, h });
const overlap = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

afterEach(clearLabels);

describe('the names on the map (World 16)', () => {
  test('crowded: home over the wonders over the towns over the rest; the least hides first, whatever the order given', () => {
    const one = [box(100, 100)];
    const asks: LabelAsk[] = [
      { id: 'wreck', rank: RANK.find, at: one },
      { id: 'place', rank: RANK.place, at: one },
      { id: 'region', rank: RANK.region, at: one },
      { id: 'town', rank: RANK.town, at: one },
      { id: 'wonder', rank: RANK.wonder, at: one },
      { id: 'home', rank: RANK.home, at: one },
    ];
    expect([...placeLabels(asks, []).keys()]).toEqual(['home']);
    expect([...placeLabels(asks.filter((a) => a.id !== 'home'), []).keys()]).toEqual(['wonder']);
    expect([...placeLabels(asks.filter((a) => a.rank > RANK.wonder), []).keys()]).toEqual(['town']);
    expect([...placeLabels(asks.filter((a) => a.rank > RANK.town), []).keys()]).toEqual(['region']);
  });

  test('a name takes its next place when the first is taken, never covers a mark, and stays on the screen', () => {
    const mark = box(200, 200, 20, 20);
    const a: LabelAsk = { id: 'a', rank: RANK.town, at: besideMark(mark, 50, 14) };
    const b: LabelAsk = { id: 'b', rank: RANK.find, at: besideMark(mark, 50, 14) };
    const got = placeLabels([a, b], [mark]);
    expect(got.get('a')).toBe(0);
    expect(got.get('b')).toBe(1);
    for (const [id, k] of got) expect(overlap((id === 'a' ? a : b).at[k]!, mark)).toBe(false);
    // A mark where its first place would be: the next.
    expect(placeLabels([a], [mark, box(225, 200, 10, 20)]).get('a')).toBe(1);
    // Off the screen's right: the left place.
    expect(placeLabels([{ id: 'edge', rank: 0, at: besideMark(box(1420, 400, 20, 20), 50, 14) }], [], { w: 1440, h: 900 }).get('edge')).toBe(1);
  });

  test('the writers’ names are laid together with the view’s: none over another', () => {
    publishLabels('places', [{ id: 'place:x', rank: RANK.place, at: [box(100, 100)] }], [box(90, 100, 8, 8)]);
    const got = resolveLabels([{ id: 'mark:town', rank: RANK.town, at: [box(120, 104), box(300, 300)] }], [], { w: 1440, h: 900 });
    expect(got.get('mark:town')).toBe(0);
    expect(labelChoice('place:x')).toBeUndefined();
    expect(labelChoice('mark:town')).toBe(0);
    // A writer that hides hands nothing.
    publishLabels('places', [], []);
    resolveLabels([], [], { w: 1440, h: 900 });
    expect(labelChoice('place:x')).toBeUndefined();
  });

  test('found: any explored column within the reach, sampled', () => {
    const seen = new Set(['107,100']);
    const at = (x: number, z: number): boolean => seen.has(`${x},${z}`);
    expect(seenNear(at, 100, 100, 8)).toBe(false);
    seen.add('106,100');
    expect(seenNear(at, 100, 100, 8)).toBe(true);
    expect(seenNear(at, 100, 100, 4)).toBe(false);
    expect(seenNear(at, 106.7, 100.2, 0)).toBe(true);
  });

  test('a chart place (a Red Sails outpost, a lookout, a town of the regions) is found once the ground round it was explored, by its size', () => {
    const outpost = { x: 200, z: 200, box: [190, 190, 210, 210] as [number, number, number, number] };
    const seen = new Set<string>();
    const at = (x: number, z: number): boolean => seen.has(`${x},${z}`);
    // What her boat sees is a disc (two columns across here, smaller than any real look).
    const look = (x: number, z: number): void => {
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) seen.add(`${x + dx},${z + dz}`);
    };
    expect(placeFound(outpost, at)).toBe(false);
    // Explored 30 columns off: still not found.
    look(230, 200);
    expect(placeFound(outpost, at)).toBe(false);
    // Its shore (within its box's half-width): found.
    look(208, 200);
    expect(placeFound(outpost, at)).toBe(true);
    // A big place reaches at most PLACE_FOUND.max; a tiny one at least PLACE_FOUND.min.
    const tiny = { x: 50, z: 50, box: [50, 50, 51, 51] as [number, number, number, number] };
    look(54, 50);
    expect(placeFound(tiny, at)).toBe(true);
  });
});
